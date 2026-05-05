// Represents a single card
export type Card = {
    id: string;
    rank: number;
    suit?: string;
};

// ordered ranks of cards
// 3-10 numbers, J, Q, K, A, 2, LJ, BJ
export const CARD_RANKS = [
    3, 4, 5, 6, 7, 8, 9, 10, 
    11, 12, 13, 14, 15, 16, 17
];

// Create deck of cards
// fix later - probably need to adjust jack-2 ui wise.
export function createDeck(): Card[] {

    const suits = ["♠", "♥", "♣", "♦"];
    const deck: Card[] = [];

    let counter = 0;
    
    for (let rank = 3; rank <= 15; rank++) {
        for (let suit of suits) {
            deck.push({
                id: `${counter++}`,
                rank,
                suit,
            });
        }
    }
    
    deck.push ({ id: `${counter++}`, rank: 16, suit: "LJ" });
    deck.push ({ id: `${counter++}`, rank: 17, suit: "BJ" });

    return deck;
};

// Fisher-Yates shuffle
export function shuffle(deck: Card[]): Card[] {
    const copy = [...deck];
  
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
  
    return copy;
};