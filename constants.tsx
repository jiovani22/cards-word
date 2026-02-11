
import React from 'react';
import { Suit, Rank } from './types';

export const SUITS = [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES];
export const RANKS = [
  Rank.ACE, Rank.TWO, Rank.THREE, Rank.FOUR, Rank.FIVE, 
  Rank.SIX, Rank.SEVEN, Rank.EIGHT, Rank.NINE, Rank.TEN, 
  Rank.JACK, Rank.QUEEN, Rank.KING
];

export const getSuitSymbol = (suit: Suit) => {
  switch (suit) {
    case Suit.HEARTS: return '♥';
    case Suit.DIAMONDS: return '♦';
    case Suit.CLUBS: return '♣';
    case Suit.SPADES: return '♠';
  }
};

export const getSuitColor = (suit: Suit) => {
  return (suit === Suit.HEARTS || suit === Suit.DIAMONDS) ? 'text-red-600' : 'text-gray-900';
};

export const getRankLabel = (rank: Rank) => {
  switch (rank) {
    case Rank.ACE: return 'A';
    case Rank.JACK: return 'J';
    case Rank.QUEEN: return 'Q';
    case Rank.KING: return 'K';
    default: return rank.toString();
  }
};
