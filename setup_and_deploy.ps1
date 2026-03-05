param(
  [Parameter(Mandatory=$true)]
  [string]$RepoUrl,

  [string]$Branch = "main"
)

Write-Host "===== Setup & Deploy (Windows PowerShell) ====="

function Require-Command($cmd) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    throw "Missing command: $cmd. Please install it and try again."
  }
}

Require-Command git
Require-Command npm

# Derive repo name from URL: https://github.com/user/repo.git -> repo
$repoName = ($RepoUrl.TrimEnd("/") -split "/")[-1]
$repoName = $repoName -replace "\.git$",""

Write-Host "Repo URL : $RepoUrl"
Write-Host "Repo Name: $repoName"
Write-Host "Branch  : $Branch"

# 1) .gitignore
Write-Host "`n[1/7] Writing .gitignore..."
$gitignore = @"
node_modules
dist
.env
.env.local
.DS_Store
"@
$gitignore | Out-File -Encoding utf8 .gitignore

# 2) Ensure vite.config.ts base
Write-Host "`n[2/7] Ensuring vite.config.ts has base '/$repoName/' ..."
$vitePath = Join-Path (Get-Location) "vite.config.ts"
if (-not (Test-Path $vitePath)) {
  throw "vite.config.ts not found in current folder. Please run this in your project root."
}

$viteText = Get-Content $vitePath -Raw -Encoding utf8

# If base already exists, replace it; else insert near top-level return object.
$baseLine = "base: '/$repoName/',"

if ($viteText -match "base\s*:\s*['""]\/.*?\/['""]\s*,?") {
  $viteText = [regex]::Replace($viteText, "base\s*:\s*['""]\/.*?\/['""]\s*,?", $baseLine)
} else {
  # Try to insert after "return {"
  if ($viteText -match "return\s*\{\s*") {
    $viteText = [regex]::Replace($viteText, "return\s*\{\s*", "return {`n    $baseLine`n", 1)
  } else {
    Write-Warning "Could not auto-insert base. Please add: $baseLine in Vite config return object."
  }
}

Set-Content -Path $vitePath -Value $viteText -Encoding utf8

# 3) Ensure gh-pages installed
Write-Host "`n[3/7] Ensuring gh-pages is installed (devDependency)..."
$pkgJsonPath = Join-Path (Get-Location) "package.json"
if (-not (Test-Path $pkgJsonPath)) {
  throw "package.json not found. Please run this in your project root."
}
$pkg = Get-Content $pkgJsonPath -Raw -Encoding utf8 | ConvertFrom-Json

$hasGhPages = $false
if ($pkg.devDependencies -and $pkg.devDependencies.PSObject.Properties.Name -contains "gh-pages") { $hasGhPages = $true }
if (-not $hasGhPages) {
  npm install -D gh-pages
}

# 4) Ensure package.json scripts
Write-Host "`n[4/7] Ensuring package.json scripts predeploy/deploy..."
$pkg = Get-Content $pkgJsonPath -Raw -Encoding utf8 | ConvertFrom-Json

if (-not $pkg.scripts) {
  $pkg | Add-Member -MemberType NoteProperty -Name scripts -Value (New-Object psobject)
}

$pkg.scripts | Add-Member -MemberType NoteProperty -Name predeploy -Value "npm run build" -Force
$pkg.scripts | Add-Member -MemberType NoteProperty -Name deploy -Value "gh-pages -d dist" -Force

# Write back pretty JSON
$pkg | ConvertTo-Json -Depth 20 | Out-File -Encoding utf8 $pkgJsonPath

# 5) Git init + remote
Write-Host "`n[5/7] Git init / remote..."
if (-not (Test-Path (Join-Path (Get-Location) ".git"))) {
  git init
}

# Ensure branch name
git branch -M $Branch | Out-Null

# Add remote if missing
$remotes = git remote
if ($remotes -notcontains "origin") {
  git remote add origin $RepoUrl
} else {
  # If origin exists but different, show it
  $currentOrigin = git remote get-url origin
  if ($currentOrigin -ne $RepoUrl) {
    Write-Warning "origin already set to: $currentOrigin"
    Write-Warning "You wanted: $RepoUrl"
    Write-Warning "If you want to change it: git remote set-url origin $RepoUrl"
  }
}

# 6) Commit + push main
Write-Host "`n[6/7] Commit & push to $Branch..."
git add .
# commit may fail if nothing changed
git commit -m "update" 2>$null
git push -u origin $Branch

# 7) Deploy
Write-Host "`n[7/7] Deploying to gh-pages..."
npm run deploy

Write-Host "`n===== DONE ====="
Write-Host "Next: GitHub Repo -> Settings -> Pages -> Source: Deploy from a branch -> Branch: gh-pages /(root)"
Write-Host "Your URL will be: https://<your-username>.github.io/$repoName/"
