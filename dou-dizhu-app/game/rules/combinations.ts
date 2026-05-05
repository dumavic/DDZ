import type { Card } from "./cards";

// All possible house rules combinations

export type CombinationType =
  | "single"
  | "pair"
  | "triplet"
  | "triplet_single"
  | "triplet_pair"
  | "sequence"
  | "pair_sequence"
  | "triplet_sequence"
  | "triplet_sequence_singles"
  | "triplet_sequence_pairs"
  | "bomb"
  | "bomb_singles"
  | "bomb_pairs"
  | "rocket"
  | "invalid";


  export type Combination = {
    type: CombinationType;
    mainRank: number;
    cards: Card[];
  };

  // Function count how many of each rank exists
  function getRankCounts(cards: Card[]) {
    // create a map to store the count of each rank
    const map = new Map<number, number>();

    // Count each rank
    for (const card of cards) {
        map.set(card.rank, (map.get(card.rank) || 0) + 1); // increment count for each rank
      }  
      return map;
  }

  /** Ranks that may appear in straights / triplet sequences (3 through Ace; excludes 2 and jokers). */
  const SEQUENCE_RANK_MIN = 3;
  const SEQUENCE_RANK_MAX = 14;

  /**
   * From rank counts, finds one contiguous run of ranks where each appears exactly `countPerRank` times
   * (e.g. three 7s, three 8s, three 9s for a triplet sequence body).
   * Returns null if there is no such run of at least `minGroups`, or if triplet ranks are not consecutive.
   */
  function findTripletSequenceRanks(
    counts: Map<number, number>,
    options?: { countPerRank?: number; minGroups?: number },
  ): { startRank: number; endRank: number; length: number; ranks: number[] } | null {
    const countPerRank = options?.countPerRank ?? 3;
    const minGroups = options?.minGroups ?? 2;

    const tripletRanks = [...counts.entries()]
      .filter(
        ([rank, n]) =>
          n === countPerRank &&
          rank >= SEQUENCE_RANK_MIN &&
          rank <= SEQUENCE_RANK_MAX,
      )
      .map(([rank]) => rank)
      .sort((a, b) => a - b);

    if (tripletRanks.length < minGroups) {
      return null;
    }

    for (let i = 0; i < tripletRanks.length - 1; i++) {
      if (tripletRanks[i + 1] !== tripletRanks[i] + 1) {
        return null;
      }
    }

    const startRank = tripletRanks[0];
    const endRank = tripletRanks[tripletRanks.length - 1];

    return {
      startRank,
      endRank,
      length: tripletRanks.length,
      ranks: tripletRanks,
    };
  }

  /**
   * Pure triplet sequence (no wings): k consecutive triplets → 3k cards, k ranks each with count 3.
   */
  function tryPureTripletSequence(
    counts: Map<number, number>,
    cardCount: number,
  ): { startRank: number; endRank: number; length: number; ranks: number[] } | null {
    const info = findTripletSequenceRanks(counts, { minGroups: 2 });
    if (!info) {
      return null;
    }
    const k = info.length;
    if (cardCount !== 3 * k || counts.size !== k) {
      return null;
    }
    for (const r of info.ranks) {
      if (counts.get(r) !== 3) {
        return null;
      }
    }
    return info;
  }

  /**
   * 飞机带单张: k consecutive triplets + k single kickers → 4k cards (k ≥ 2).
   */
  function tryTripletSequenceWithSingles(
    counts: Map<number, number>,
    cardCount: number,
  ): { startRank: number; endRank: number; length: number; ranks: number[] } | null {
    const info = findTripletSequenceRanks(counts, { minGroups: 2 });
    if (!info) {
      return null;
    }
    const k = info.length;
    if (cardCount !== 4 * k || counts.size !== 2 * k) {
      return null;
    }
    const body = new Set(info.ranks);
    for (const r of info.ranks) {
      if (counts.get(r) !== 3) {
        return null;
      }
    }
    const wings = [...counts.entries()].filter(([r]) => !body.has(r));
    if (wings.length !== k || wings.some(([, n]) => n !== 1)) {
      return null;
    }
    return info;
  }

  /**
   * 飞机带对子: k consecutive triplets + k pair kickers → 5k cards (k ≥ 2).
   * Wing pairs must be disjoint from the triplet body; each wing rank appears exactly twice.
   */
  function tryTripletSequenceWithPairs(
    counts: Map<number, number>,
    cardCount: number,
  ): { startRank: number; endRank: number; length: number; ranks: number[] } | null {
    const info = findTripletSequenceRanks(counts, { minGroups: 2 });
    if (!info) {
      return null;
    }
    const k = info.length;
    if (cardCount !== 5 * k || counts.size !== 2 * k) {
      return null;
    }
    const body = new Set(info.ranks);
    for (const r of info.ranks) {
      if (counts.get(r) !== 3) {
        return null;
      }
    }
    const wings = [...counts.entries()].filter(([r]) => !body.has(r));
    if (wings.length !== k || wings.some(([, n]) => n !== 2)) {
      return null;
    }
    return info;
  }
  
  function isSequence(cards: Card[]): boolean {
    // no LJ and BJ in a sequence
    if (cards.some((c) => c.rank === 16 || c.rank === 17)) {
      return false;
    }
    // check if the sequence is consecutive
    const sorted = [...cards].sort((a, b) => a.rank - b.rank);
    for (let i = 0; i < sorted.length - 1; i++) {
      if (sorted[i].rank + 1 !== sorted[i + 1].rank) {
        return false;
      }
    }
    return true;
  }

  // function to detect what the player played
  export function detectCombination(cards: Card[]): Combination {

    // invalid combination if no cards
    if (cards.length === 0) {
        return { type: "invalid", mainRank: 0, cards };
      }

    const counts = getRankCounts(cards);

    // Single
    if (cards.length === 1) {
        return { type: "single", mainRank: cards[0].rank, cards};
    }

    // Pair
    if (cards.length === 2 && counts.size === 1) {
        return { type: "pair", mainRank: cards[0].rank, cards};
    }

    // Triplet
    if (cards.length === 3 && counts.size === 1) {
        return { type: "triplet", mainRank: cards[0].rank, cards};
    }

    // Triplet + Single (order-independent: single may be cards[0])
    if (cards.length === 4 && counts.size === 2) {
      const tripletRank = [...counts.entries()].find(([, n]) => n === 3)?.[0] // the triplet’s rank (works if the single is cards[0]).
      if (tripletRank !== undefined) {
        return { type: "triplet_single", mainRank: tripletRank, cards }
      }
    }

    // Triplet + Pair (same: triplet cards need not be first)
    if (cards.length === 5 && counts.size === 2) {
      const tripletRank = [...counts.entries()].find(([, n]) => n === 3)?.[0]
      if (tripletRank !== undefined) {
        return { type: "triplet_pair", mainRank: tripletRank, cards }
      }
    }

    // Sequence
    if (cards.length >= 5 && isSequence(cards)) {
        return { type: "sequence", mainRank: cards[0].rank, cards};
    }

    // Pair Sequence
    if (cards.length >= 6 && isSequence(cards.slice(0, 2)) && isSequence(cards.slice(2))) {
        return { type: "pair_sequence", mainRank: cards[0].rank, cards};
    }

    // Triplet sequence (pure): 6+ cards, only consecutive triplets (no wings)
    const pureTripletSeq = tryPureTripletSequence(counts, cards.length);
    if (pureTripletSeq) {
      return { type: "triplet_sequence", mainRank: pureTripletSeq.startRank, cards };
    }

    // Triplet sequence + singles (4k cards): k consecutive triplets + k singles
    const triSeqSingles = tryTripletSequenceWithSingles(counts, cards.length);
    if (triSeqSingles) {
      return { type: "triplet_sequence_singles", mainRank: triSeqSingles.startRank, cards };
    }

    // Triplet sequence + pairs (5k cards): k consecutive triplets + k pairs
    const triSeqPairs = tryTripletSequenceWithPairs(counts, cards.length);
    if (triSeqPairs) {
      return { type: "triplet_sequence_pairs", mainRank: triSeqPairs.startRank, cards };
    }

    // Bomb
    if (cards.length === 4 && counts.size === 1) {
      const bombRank = [...counts.entries()].find(([, n]) => n === 4)?.[0]
      if (bombRank !== undefined) {
        return { type: "bomb", mainRank: bombRank, cards }
      }
    }

    // Bomb + Single
    if (cards.length === 5 && counts.size === 2) {
      const bombRank = [...counts.entries()].find(([, n]) => n === 4)?.[0]
      if (bombRank !== undefined) {
        return { type: "bomb_singles", mainRank: bombRank, cards }
      }
    }

    // Bomb + Pair
    if (cards.length === 6 && counts.size === 2) {
      const bombRank = [...counts.entries()].find(([, n]) => n === 4)?.[0]
      if (bombRank !== undefined) {
        return { type: "bomb_pairs", mainRank: bombRank, cards }
      }
    }
    
    // Rocket (LJ 16 + BJ 17): order-independent; must run before generic pair
    if (cards.length === 2 && counts.get(16) === 1 && counts.get(17) === 1) {
        return { type: "rocket", mainRank: 17, cards };
      }

    // invalid combination
    return { type: "invalid", mainRank: 0, cards };
  };