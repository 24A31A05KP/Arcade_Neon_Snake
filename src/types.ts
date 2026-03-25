export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ThemeColor = 'cyan' | 'fuchsia' | 'amber' | 'emerald' | 'violet';
export type GameMode = 'Single' | 'VersusAI';

export interface GameStats {
  highestScore: number;
  lowestScore: number;
  history: { score: number; date: string; mode: GameMode }[];
}

export interface PowerUp {
  type: 'SlowMo' | 'Invincible' | 'DoubleScore';
  x: number;
  y: number;
  expiresAt: number;
}

export interface Obstacle {
  x: number;
  y: number;
}
