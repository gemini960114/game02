import { LevelConfig, Point } from './types';

export const GRID_SIZE = 20;
export const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: "Neon Genesis",
    speed: 150,
    targetScore: 10,
    obstacles: [],
    color: "from-cyan-400 to-blue-500",
  },
  {
    id: 2,
    name: "Cyber Grid",
    speed: 120,
    targetScore: 15,
    obstacles: [
      { x: 5, y: 5 }, { x: 5, y: 6 }, { x: 5, y: 7 },
      { x: 14, y: 12 }, { x: 14, y: 13 }, { x: 14, y: 14 },
    ],
    color: "from-emerald-400 to-teal-500",
  },
  {
    id: 3,
    name: "Plasma Pulse",
    speed: 100,
    targetScore: 20,
    obstacles: [
      { x: 2, y: 10 }, { x: 3, y: 10 }, { x: 4, y: 10 },
      { x: 15, y: 10 }, { x: 16, y: 10 }, { x: 17, y: 10 },
      { x: 10, y: 2 }, { x: 10, y: 3 }, { x: 10, y: 4 },
      { x: 10, y: 15 }, { x: 10, y: 16 }, { x: 10, y: 17 },
    ],
    color: "from-purple-400 to-pink-500",
  },
  {
    id: 4,
    name: "Voltage Valley",
    speed: 80,
    targetScore: 25,
    obstacles: [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 },
      { x: 19, y: 0 }, { x: 18, y: 0 }, { x: 19, y: 1 },
      { x: 0, y: 19 }, { x: 1, y: 19 }, { x: 0, y: 18 },
      { x: 19, y: 19 }, { x: 18, y: 19 }, { x: 19, y: 18 },
      { x: 9, y: 9 }, { x: 10, y: 9 }, { x: 9, y: 10 }, { x: 10, y: 10 },
    ],
    color: "from-orange-400 to-red-500",
  },
  {
    id: 5,
    name: "Zenith Zero",
    speed: 60,
    targetScore: 30,
    obstacles: Array.from({ length: 20 }).map((_, i) => ({ x: i, y: i === 9 || i === 10 ? -1 : 5 })).filter(p => p.y !== -1)
      .concat(Array.from({ length: 20 }).map((_, i) => ({ x: i, y: i === 9 || i === 10 ? -1 : 14 })).filter(p => p.y !== -1)),
    color: "from-yellow-400 to-amber-600",
  },
];
