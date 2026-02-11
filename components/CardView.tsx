
import React from 'react';
import { Card } from '../types';
import { getSuitSymbol, getSuitColor, getRankLabel } from '../constants';

interface CardViewProps {
  card: Card;
  isSelected?: boolean;
  isSpider?: boolean;
  isFreeCell?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  onDoubleClick?: (e: React.MouseEvent) => void;
  className?: string;
}

export const CardView: React.FC<CardViewProps> = ({ 
  card, 
  isSelected, 
  isSpider, 
  isFreeCell,
  onClick, 
  onDoubleClick, 
  className = '' 
}) => {
  // Height/Width ratio adjusted to ~1:1.4.
  const cardBaseClasses = "relative rounded-lg md:rounded-xl card-shadow flex flex-col cursor-pointer transition-all shrink-0 overflow-hidden select-none border border-black/10";
  
  // Standard Klondike sizes (7 columns)
  const klondikeMobile = "w-[13vw] h-[18.2vw]";
  const klondikeDesktop = "md:w-20 md:h-[7rem] lg:w-28 lg:h-[9.8rem]";
  
  // FreeCell sizes (8 columns)
  const freecellMobile = "w-[12vw] h-[16.8vw]";
  const freecellDesktop = "md:w-21 md:h-[7.35rem] lg:w-30 lg:h-[10.5rem]";
  
  // Spider sizes (10 columns) - Increased from 9.6vw
  const spiderMobile = "w-[10.2vw] h-[14.28vw]";
  const spiderDesktop = "md:w-19 md:h-[6.65rem] lg:w-27 lg:h-[9.45rem]";

  let mobileSize = klondikeMobile;
  let desktopSize = klondikeDesktop;

  if (isSpider) {
    mobileSize = spiderMobile;
    desktopSize = spiderDesktop;
  } else if (isFreeCell) {
    mobileSize = freecellMobile;
    desktopSize = freecellDesktop;
  }

  if (!card.isFaceUp) {
    return (
      <div 
        onClick={onClick}
        className={`${cardBaseClasses} ${mobileSize} ${desktopSize} bg-[#1a1a1a] p-0.5 md:p-1 ${className}`}
      >
        <div className="w-full h-full rounded-md md:rounded-lg bg-[#222] border border-white/5 opacity-50"></div>
      </div>
    );
  }

  const color = getSuitColor(card.suit);
  const symbol = getSuitSymbol(card.suit);
  const rank = getRankLabel(card.rank);

  const selectedClasses = isSelected 
    ? "ring-2 md:ring-4 ring-yellow-400/90 -translate-y-1 z-50 shadow-lg shadow-yellow-400/20" 
    : "hover:-translate-y-0.5";

  // Adjusted sizes based on mode
  const rankTextSize = (isSpider || isFreeCell)
    ? "text-[16px] md:text-3xl lg:text-5xl" 
    : "text-[18px] md:text-3xl lg:text-5xl";
    
  const symbolTextSize = (isSpider || isFreeCell)
    ? "text-[12px] md:text-2xl lg:text-3xl" 
    : "text-[14px] md:text-2xl lg:text-3xl";
    
  // Middle symbol size - Increased for Spider too
  const centerSymbolSize = isSpider 
    ? "text-[4vw] md:text-xl lg:text-3xl" 
    : isFreeCell
    ? "text-[4.5vw] md:text-2xl lg:text-4xl"
    : "text-[6vw] md:text-4xl lg:text-6xl";

  const verticalShift = (isSpider || isFreeCell) ? "translate-y-[35%]" : "translate-y-[10%]";

  return (
    <div 
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`${cardBaseClasses} ${mobileSize} ${desktopSize} bg-white flex flex-col p-0.5 md:p-1 ${selectedClasses} ${className}`}
    >
      {/* Corner layout: Rank on left, Suit on right for FreeCell and Spider; Side-by-side for Klondike */}
      <div className={`flex flex-row items-baseline ${(isFreeCell || isSpider) ? 'justify-between w-full px-1.5' : 'gap-[1px] px-[3px]'} ${color} pointer-events-none py-[2px] z-10`}>
        <span className={`${rankTextSize} font-black font-sans tracking-tight leading-none`}>{rank}</span>
        <span className={`${symbolTextSize} leading-none font-bold`}>{symbol}</span>
      </div>

      {/* Middle layout: Centered suit symbol */}
      <div className={`absolute inset-0 flex items-center justify-center pointer-events-none z-0 ${color} opacity-[0.12]`}>
        <span className={`${centerSymbolSize} leading-none transform ${verticalShift}`}>
          {symbol}
        </span>
      </div>
    </div>
  );
};
