import type { Card } from "../rules/cards";

export type Player = {
  id: string;
  hand: Card[];
};

export type GamePhase = "dealing" | "playing" | "round-end";

export type GameState = {
  players: Player[];
  currentPlayer: number;      // whose turn it is now
  tableCards: Card[];         // current active table play
  lastPlay: Card[] | null;    // last valid play
  lastPlayPlayer: number | null; // who made the last valid play
  passCount: number;          // consecutive passes since last valid play
  phase: GamePhase;
};