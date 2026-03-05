/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, ChevronRight, ChevronLeft, Pause, Settings, Info } from 'lucide-react';
import { Point, Direction, GameStatus, LevelConfig, ScoreEntry } from './types';
import { GRID_SIZE, INITIAL_SNAKE, LEVELS } from './constants';

export default function App() {
  const [level, setLevel] = useState<number>(0);
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('UP');
  const [status, setStatus] = useState<GameStatus>('IDLE');
  const [score, setScore] = useState<number>(0);
  const [highScores, setHighScores] = useState<ScoreEntry[]>([]);
  const [isShaking, setIsShaking] = useState(false);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const lastProcessedDirection = useRef<Direction>('UP');

  const currentLevel = LEVELS[level];

  // Load high scores
  useEffect(() => {
    const saved = localStorage.getItem('neon-snake-scores');
    if (saved) {
      setHighScores(JSON.parse(saved));
    }
  }, []);

  const triggerCrash = useCallback((finalScore: number) => {
    setStatus('GAME_OVER');
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
    saveScore(finalScore);
  }, [level, highScores]);

  const saveScore = useCallback((finalScore: number) => {
    const newEntry: ScoreEntry = {
      level: level + 1,
      score: finalScore,
      date: new Date().toLocaleDateString(),
    };
    const updated = [...highScores, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    setHighScores(updated);
    localStorage.setItem('neon-snake-scores', JSON.stringify(updated));
  }, [highScores, level]);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      const isOnSnake = currentSnake.some(p => p.x === newFood.x && p.y === newFood.y);
      const isOnObstacle = currentLevel.obstacles.some(p => p.x === newFood.x && p.y === newFood.y);
      if (!isOnSnake && !isOnObstacle) break;
    }
    setFood(newFood);
  }, [currentLevel]);

  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection('UP');
    lastProcessedDirection.current = 'UP';
    setScore(0);
    setStatus('PLAYING');
    generateFood(INITIAL_SNAKE);
  };

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      lastProcessedDirection.current = direction;

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Wall collision
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        triggerCrash(score);
        return prevSnake;
      }

      // Self collision
      if (prevSnake.some(p => p.x === newHead.x && p.y === newHead.y)) {
        triggerCrash(score);
        return prevSnake;
      }

      // Obstacle collision
      if (currentLevel.obstacles.some(p => p.x === newHead.x && p.y === newHead.y)) {
        triggerCrash(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        const newScore = score + 1;
        setScore(newScore);
        if (newScore >= currentLevel.targetScore) {
          setStatus('LEVEL_COMPLETE');
          saveScore(newScore);
        } else {
          generateFood(newSnake);
        }
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, score, currentLevel, generateFood, triggerCrash, saveScore]);

  useEffect(() => {
    if (status === 'PLAYING') {
      gameLoopRef.current = setInterval(moveSnake, currentLevel.speed);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [status, moveSnake, currentLevel.speed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const lastDir = lastProcessedDirection.current;
      switch (e.key) {
        case 'ArrowUp': if (lastDir !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (lastDir !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (lastDir !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (lastDir !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': 
          if (status === 'PLAYING') setStatus('PAUSED');
          else if (status === 'PAUSED') setStatus('PLAYING');
          else if (status === 'IDLE' || status === 'GAME_OVER') startGame();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status]);

  const nextLevel = () => {
    if (level < LEVELS.length - 1) {
      setLevel(level + 1);
      setStatus('IDLE');
      setSnake(INITIAL_SNAKE);
      setScore(0);
    }
  };

  const prevLevel = () => {
    if (level > 0) {
      setLevel(level - 1);
      setStatus('IDLE');
      setSnake(INITIAL_SNAKE);
      setScore(0);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] from-zinc-900">
      {/* Header */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center mb-8"
      >
        <h1 className="text-6xl font-black tracking-tighter italic uppercase bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-500 mb-2">
          Neon Snake
        </h1>
        <div className="flex items-center justify-center gap-4 text-zinc-400 font-mono text-sm tracking-widest uppercase">
          <span className="flex items-center gap-1"><Trophy size={14} /> High Score: {highScores[0]?.score || 0}</span>
          <span className="w-1 h-1 bg-zinc-700 rounded-full" />
          <span>Level {level + 1}/5</span>
        </div>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Game Board Container */}
        <motion.div 
          animate={isShaking ? {
            x: [0, -10, 10, -10, 10, 0],
            y: [0, 5, -5, 5, -5, 0],
          } : {}}
          transition={{ duration: 0.4 }}
          className="relative group"
        >
          <div className={`absolute -inset-1 bg-gradient-to-r ${currentLevel.color} rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200`}></div>
          
          <div className="relative glass-panel rounded-xl p-4 overflow-hidden">
            {/* Grid Background */}
            <div 
              className="grid gap-px bg-zinc-900/50 border border-zinc-800"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                width: 'min(80vw, 500px)',
                aspectRatio: '1/1'
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const isSnake = snake.some(p => p.x === x && p.y === y);
                const isHead = snake[0].x === x && snake[0].y === y;
                const isFood = food.x === x && food.y === y;
                const isObstacle = currentLevel.obstacles.some(p => p.x === x && p.y === y);

                return (
                  <div 
                    key={i} 
                    className={`relative rounded-sm transition-all duration-200 ${
                      isSnake ? (isHead ? 'z-10' : 'z-0') : ''
                    }`}
                  >
                    {isSnake && (
                      <motion.div 
                        layoutId={`snake-${x}-${y}`}
                        className={`absolute inset-0 rounded-sm shadow-lg ${
                          isHead ? `bg-white neon-glow` : `bg-gradient-to-br ${currentLevel.color} opacity-80`
                        }`}
                        initial={false}
                      />
                    )}
                    {isFood && (
                      <motion.div 
                        animate={{ scale: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        className="absolute inset-1 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)]"
                      />
                    )}
                    {isObstacle && (
                      <div className="absolute inset-0 bg-zinc-800 border border-zinc-700 rounded-sm" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Overlays */}
            <AnimatePresence>
              {status !== 'PLAYING' && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/80 backdrop-blur-sm p-8 text-center"
                >
                  {status === 'IDLE' && (
                    <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}>
                      <h2 className={`text-4xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r ${currentLevel.color}`}>
                        {currentLevel.name}
                      </h2>
                      <p className="text-zinc-400 mb-6 font-mono text-sm">Target: {currentLevel.targetScore} points</p>
                      <button 
                        onClick={startGame}
                        className="flex items-center gap-2 px-8 py-3 bg-white text-zinc-950 rounded-full font-bold hover:scale-105 transition-transform"
                      >
                        <Play size={20} fill="currentColor" /> Start Level
                      </button>
                    </motion.div>
                  )}

                  {status === 'PAUSED' && (
                    <div className="flex flex-col items-center">
                      <h2 className="text-4xl font-bold mb-6">Paused</h2>
                      <button 
                        onClick={() => setStatus('PLAYING')}
                        className="flex items-center gap-2 px-8 py-3 bg-white text-zinc-950 rounded-full font-bold hover:scale-105 transition-transform"
                      >
                        <Play size={20} fill="currentColor" /> Resume
                      </button>
                    </div>
                  )}

                  {status === 'GAME_OVER' && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                      <h2 className="text-5xl font-black mb-2 text-red-500">CRASHED</h2>
                      <p className="text-zinc-400 mb-6 font-mono">Final Score: {score}</p>
                      <button 
                        onClick={startGame}
                        className="flex items-center gap-2 px-8 py-3 bg-white text-zinc-950 rounded-full font-bold hover:scale-105 transition-transform"
                      >
                        <RotateCcw size={20} /> Try Again
                      </button>
                    </motion.div>
                  )}

                  {status === 'LEVEL_COMPLETE' && (
                    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                      <h2 className="text-5xl font-black mb-2 text-emerald-400">CLEARED</h2>
                      <p className="text-zinc-400 mb-6 font-mono">Perfect Run! Score: {score}</p>
                      <div className="flex gap-4">
                        <button 
                          onClick={startGame}
                          className="flex items-center gap-2 px-6 py-3 border border-white/20 rounded-full font-bold hover:bg-white/10 transition-colors"
                        >
                          <RotateCcw size={18} /> Replay
                        </button>
                        {level < LEVELS.length - 1 && (
                          <button 
                            onClick={nextLevel}
                            className="flex items-center gap-2 px-8 py-3 bg-emerald-500 text-white rounded-full font-bold hover:scale-105 transition-transform"
                          >
                            Next Level <ChevronRight size={20} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Sidebar Controls & Stats */}
        <div className="w-full lg:w-72 flex flex-col gap-6">
          {/* Score Card */}
          <div className="glass-panel rounded-xl p-6 relative overflow-hidden">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${currentLevel.color} opacity-10 blur-3xl`} />
            <div className="relative">
              <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Current Score</span>
              <div className="text-5xl font-black mt-1 tabular-nums">{score}</div>
              <div className="mt-4 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  className={`h-full bg-gradient-to-r ${currentLevel.color}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${(score / currentLevel.targetScore) * 100}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-[10px] font-mono text-zinc-500">
                <span>0</span>
                <span>TARGET: {currentLevel.targetScore}</span>
              </div>
            </div>
          </div>

          {/* Level Selector */}
          <div className="glass-panel rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Select Level</span>
              <div className="flex gap-1">
                <button 
                  onClick={prevLevel} 
                  disabled={level === 0 || status === 'PLAYING'}
                  className="p-1 hover:bg-white/10 rounded disabled:opacity-20"
                >
                  <ChevronLeft size={18} />
                </button>
                <button 
                  onClick={nextLevel} 
                  disabled={level === LEVELS.length - 1 || status === 'PLAYING'}
                  className="p-1 hover:bg-white/10 rounded disabled:opacity-20"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {LEVELS.map((l, i) => (
                <div 
                  key={l.id}
                  className={`flex items-center justify-between p-2 rounded-lg text-sm transition-colors ${
                    level === i ? 'bg-white/10 text-white' : 'text-zinc-500'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${level === i ? `bg-gradient-to-r ${l.color}` : 'bg-zinc-800'}`} />
                    {l.name}
                  </span>
                  <span className="text-[10px] opacity-50">LVL {l.id}</span>
                </div>
              ))}
            </div>
          </div>

          {/* High Scores */}
          <div className="glass-panel rounded-xl p-4 flex-1">
            <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest block mb-4">Leaderboard</span>
            <div className="space-y-3">
              {highScores.length === 0 ? (
                <div className="text-center py-8 text-zinc-600 text-sm italic">No scores yet</div>
              ) : (
                highScores.map((s, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <span className="w-4 text-zinc-600 font-mono text-xs">{i + 1}</span>
                      <span className="font-medium">LVL {s.level}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-zinc-500 text-[10px]">{s.date}</span>
                      <span className="font-bold tabular-nums">{s.score}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Hint */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-12 flex gap-8 text-[10px] font-mono text-zinc-500 uppercase tracking-[0.2em]"
      >
        <span className="flex items-center gap-2"><kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-300">ARROWS</kbd> MOVE</span>
        <span className="flex items-center gap-2"><kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-300">SPACE</kbd> PAUSE/START</span>
      </motion.div>
    </div>
  );
}
