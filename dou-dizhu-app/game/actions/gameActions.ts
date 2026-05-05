// src/game/actions/gameActions.ts

import type { GameState } from "../state/gameState";
import type { Card } from "../rules/cards";
import { createDeck, shuffle } from "../rules/cards";
import { detectCombination } from "../rules/combinations";
import { beats } from "../rules/compare";

function removeCardsFromHand(hand: Card[], cardsToRemove: Card[]): Card[] {
  const removeIds = new Set(cardsToRemove.map((card) => card.id));
  return hand.filter((card) => !removeIds.has(card.id));
}

function nextPlayerIndex(currentIndex: number, playerCount: number): number {
  return (currentIndex + 1) % playerCount;
}

export function startGame(): GameState {
  const deck = shuffle(createDeck());

  const players = [
    { id: "p1", hand: deck.slice(0, 17) },
    { id: "p2", hand: deck.slice(17, 34) },
    { id: "p3", hand: deck.slice(34, 51) },
  ];

  return {
    players,
    currentPlayer: 0,
    tableCards: [],
    lastPlay: null,
    lastPlayPlayer: null,
    passCount: 0,
    phase: "playing",
  };
}

export function playCards(state: GameState, cards: Card[]): GameState {
  if (state.phase !== "playing") return state;

  const currentIndex = state.currentPlayer;
  const currentPlayer = state.players[currentIndex];
  if (!currentPlayer) return state;

  // Make sure all selected cards belong to the current player
  const currentHandIds = new Set(currentPlayer.hand.map((card) => card.id));
  const allOwned = cards.every((card) => currentHandIds.has(card.id));
  if (!allOwned) return state;

  const newPlay = detectCombination(cards);
  if (newPlay.type === "invalid") return state;

  // If there is a play on the table, this must beat it
  if (state.lastPlay) {
    const previousPlay = detectCombination(state.lastPlay);
    if (!beats(newPlay, previousPlay)) return state;
  }

  const updatedPlayers = state.players.map((player, index) => {
    if (index !== currentIndex) return player;
    return {
      ...player,
      hand: removeCardsFromHand(player.hand, cards),
    };
  });

  const remainingCards = updatedPlayers[currentIndex].hand.length;

  // Winning condition
  if (remainingCards === 0) {
    return {
      ...state,
      players: updatedPlayers,
      tableCards: cards,
      lastPlay: cards,
      lastPlayPlayer: currentIndex,
      passCount: 0,
      phase: "round-end",
    };
  }

  return {
    ...state,
    players: updatedPlayers,
    tableCards: cards,
    lastPlay: cards,
    lastPlayPlayer: currentIndex,
    passCount: 0, // reset pass chain after a successful play
    currentPlayer: nextPlayerIndex(currentIndex, state.players.length),
  };
}

export function passTurn(state: GameState): GameState {
  if (state.phase !== "playing") return state;

  // You cannot pass if nobody has played yet in the current trick
  if (!state.lastPlay || state.lastPlayPlayer === null) {
    return state;
  }

  const currentIndex = state.currentPlayer;
  const nextPassCount = state.passCount + 1;

  // In a 3-player game, 2 passes after a play means the trick resets
  if (nextPassCount >= state.players.length - 1) {
    return {
      ...state,
      tableCards: [],
      lastPlay: null,
      passCount: 0,
      currentPlayer: state.lastPlayPlayer, // last player who played starts next trick
    };
  }

  return {
    ...state,
    passCount: nextPassCount,
    currentPlayer: nextPlayerIndex(currentIndex, state.players.length),
  };
}