
export enum Suit {
  HEARTS = 'HEARTS',
  DIAMONDS = 'DIAMONDS',
  CLUBS = 'CLUBS',
  SPADES = 'SPADES'
}

export enum Rank {
  ACE = 1,
  TWO = 2,
  THREE = 3,
  FOUR = 4,
  FIVE = 5,
  SIX = 6,
  SEVEN = 7,
  EIGHT = 8,
  NINE = 9,
  TEN = 10,
  JACK = 11,
  QUEEN = 12,
  KING = 13
}

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  isFaceUp: boolean;
}

export type PileType = 'TABLEAU' | 'FOUNDATION' | 'STOCK' | 'WASTE' | 'CELL';

export type GameView = 'MENU' | 'GAME';
export type GameMode = 'KLONDIKE' | 'SPIDER' | 'FREECELL';

export interface GameState {
  tableau: Card[][];
  foundation: Card[][];
  stock: Card[];
  waste: Card[];
  cells: Card[][];
  moves: number;
  score: number;
  mode: GameMode;
  spiderSuits?: 1 | 2 | 4;
  time: number; // in seconds
  isActive: boolean;
}

export interface Move {
  from: { type: PileType; index?: number };
  to: { type: PileType; index?: number };
  cardIds: string[];
}
