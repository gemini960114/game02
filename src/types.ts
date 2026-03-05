export type Point = {
  x: number;
  y: number;
};

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'LEVEL_COMPLETE';

export interface LevelConfig {
  id: number;
  name: string;
  speed: number;
  targetScore: number;
  obstacles: Point[];
  color: string;
}

export interface ScoreEntry {
  level: number;
  score: number;
  date: string;
}
