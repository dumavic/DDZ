import { create } from "zustand";
import type { GameState } from "../game/state/gameState";
import { startGame, playCards, passTurn } from "../game/actions/gameActions";
import type { Card } from "../game/rules/cards";

type GameStore = {
  state: GameState | null;
  start: () => void;
  play: (cards: Card[]) => void;
  pass: () => void;
};

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,

  start: () => {
    set({ state: startGame() });
  },

  play: (cards) => {
    const current = get().state;
    if (!current) return;

    const next = playCards(current, cards);
    set({ state: next });
  },

  pass: () => {
    const current = get().state;
    if (!current) return;

    const next = passTurn(current);
    set({ state: next });
  },
}));