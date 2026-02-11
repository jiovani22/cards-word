
import { Card, Suit, Rank, GameState, GameMode } from '../types';
import { SUITS, RANKS } from '../constants';

export const createDeck = (count: number = 1): Card[] => {
  const deck: Card[] = [];
  for (let d = 0; d < count; d++) {
    SUITS.forEach(suit => {
      RANKS.forEach(rank => {
        deck.push({
          id: `${d}-${suit}-${rank}`,
          suit,
          rank,
          isFaceUp: false,
        });
      });
    });
  }
  return shuffle(deck);
};

export const createSpiderDeck = (suitCount: 1 | 2 | 4): Card[] => {
  const deck: Card[] = [];
  const suitsToUse = suitCount === 1 
    ? [Suit.SPADES] 
    : suitCount === 2 
      ? [Suit.SPADES, Suit.HEARTS] 
      : SUITS;
  
  // Total cards must be 104.
  // 1 suit: 8 sets of 13 cards.
  // 2 suits: 4 sets of 13 cards each.
  // 4 suits: 2 sets of 13 cards each.
  const setsPerSuit = 8 / suitsToUse.length;
  
  suitsToUse.forEach(suit => {
    for (let i = 0; i < setsPerSuit; i++) {
      RANKS.forEach(rank => {
        deck.push({
          id: `spider-${suit}-${rank}-${i}`,
          suit,
          rank,
          isFaceUp: false,
        });
      });
    }
  });
  return shuffle(deck);
};

export const shuffle = (array: any[]) => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

export const initializeGame = (mode: GameMode = 'KLONDIKE', spiderSuits: 1 | 2 | 4 = 4): GameState => {
  if (mode === 'SPIDER') return initializeSpider(spiderSuits);
  if (mode === 'FREECELL') return initializeFreecell();
  return initializeKlondike();
};

const initializeKlondike = (): GameState => {
  const deck = createDeck(1);
  const tableau: Card[][] = Array.from({ length: 7 }, () => []);
  
  let cardIndex = 0;
  for (let i = 0; i < 7; i++) {
    for (let j = i; j < 7; j++) {
      const card = deck[cardIndex++];
      if (j === i) card.isFaceUp = true;
      tableau[j].push(card);
    }
  }

  return {
    tableau,
    foundation: [[], [], [], []],
    stock: deck.slice(cardIndex),
    waste: [],
    cells: [],
    moves: 0,
    score: 0,
    mode: 'KLONDIKE',
    time: 0,
    isActive: false
  };
};

const initializeSpider = (suitCount: 1 | 2 | 4): GameState => {
  const deck = createSpiderDeck(suitCount);
  const tableau: Card[][] = Array.from({ length: 10 }, () => []);
  
  let cardIndex = 0;
  for (let i = 0; i < 10; i++) {
    const count = i < 4 ? 6 : 5;
    for (let j = 0; j < count; j++) {
      const card = deck[cardIndex++];
      if (j === count - 1) card.isFaceUp = true;
      tableau[i].push(card);
    }
  }

  return {
    tableau,
    foundation: Array.from({ length: 8 }, () => []),
    stock: deck.slice(cardIndex),
    waste: [],
    cells: [],
    moves: 0,
    score: 0,
    mode: 'SPIDER',
    spiderSuits: suitCount,
    time: 0,
    isActive: false
  };
};

const initializeFreecell = (): GameState => {
  const deck = createDeck(1);
  const tableau: Card[][] = Array.from({ length: 8 }, () => []);
  
  let cardIndex = 0;
  // 52 cards into 8 columns: 4 piles of 7, 4 piles of 6
  for (let i = 0; i < 52; i++) {
    const pileIndex = i % 8;
    const card = deck[cardIndex++];
    card.isFaceUp = true;
    tableau[pileIndex].push(card);
  }

  return {
    tableau,
    foundation: [[], [], [], []],
    stock: [],
    waste: [],
    cells: [[], [], [], []], // 4 free cells
    moves: 0,
    score: 0,
    mode: 'FREECELL',
    time: 0,
    isActive: false
  };
};

export const canMoveToTableau = (card: Card, targetPile: Card[], mode: GameMode): boolean => {
  if (targetPile.length === 0) {
    if (mode === 'KLONDIKE') return card.rank === Rank.KING;
    return true; // Spider and FreeCell allow any card on empty
  }
  const topCard = targetPile[targetPile.length - 1];
  
  if (mode === 'KLONDIKE' || mode === 'FREECELL') {
    const isRed = (s: Suit) => s === Suit.HEARTS || s === Suit.DIAMONDS;
    const isOppositeColor = isRed(card.suit) !== isRed(topCard.suit);
    return isOppositeColor && card.rank === topCard.rank - 1;
  } else {
    // Spider: Any rank - 1 is valid for placing a card, 
    // but only same suit sequences can move together (checked in canMoveSequence).
    return card.rank === topCard.rank - 1;
  }
};

export const canMoveSequence = (sequence: Card[], mode: GameMode): boolean => {
  if (mode === 'KLONDIKE') return true;
  if (mode === 'FREECELL') {
    // Strict FreeCell rule: sequences must be alternating color and rank-1
    const isRed = (s: Suit) => s === Suit.HEARTS || s === Suit.DIAMONDS;
    for (let i = 1; i < sequence.length; i++) {
      if (isRed(sequence[i].suit) === isRed(sequence[i-1].suit) || sequence[i].rank !== sequence[i-1].rank - 1) {
        return false;
      }
    }
    return true;
  }
  // Spider: Must be SAME SUIT and rank-1 sequence
  const firstSuit = sequence[0].suit;
  for (let i = 1; i < sequence.length; i++) {
    if (sequence[i].suit !== firstSuit || sequence[i].rank !== sequence[i-1].rank - 1) {
      return false;
    }
  }
  return true;
};

export const canMoveToFoundation = (card: Card, targetPile: Card[]): boolean => {
  if (targetPile.length === 0) {
    return card.rank === Rank.ACE;
  }
  const topCard = targetPile[targetPile.length - 1];
  return card.suit === topCard.suit && card.rank === topCard.rank + 1;
};

export const checkWin = (foundation: Card[][], mode: GameMode): boolean => {
  const target = mode === 'KLONDIKE' || mode === 'FREECELL' ? 4 : 8;
  return foundation.every(pile => pile.length === 13) && foundation.length === target;
};
