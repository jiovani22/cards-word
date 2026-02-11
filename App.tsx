
import React, { useState, useCallback, useEffect } from 'react';
import { GameState, Card, PileType, GameView, GameMode } from './types';
import { initializeGame, canMoveToTableau, canMoveToFoundation, checkWin, canMoveSequence } from './services/solitaireEngine';
import { CardView } from './components/CardView';
import { StartMenu } from './components/StartMenu';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<GameView>('MENU');
  const [gameState, setGameState] = useState<GameState>(initializeGame());
  const [history, setHistory] = useState<GameState[]>([]);
  const [selectedCardInfo, setSelectedCardInfo] = useState<{ 
    pileType: PileType; 
    pileIndex?: number; 
    cardIndex: number 
  } | null>(null);
  const [isWon, setIsWon] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let interval: number;
    if (gameState.isActive && !isWon && !isPaused) {
      interval = window.setInterval(() => {
        setGameState(prev => ({ ...prev, time: prev.time + 1 }));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState.isActive, isWon, isPaused]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startNewGame = (mode: GameMode, spiderSuits: 1 | 2 | 4 = 4) => {
    const newState = initializeGame(mode, spiderSuits);
    setGameState(newState);
    setHistory([]);
    setSelectedCardInfo(null);
    setIsWon(false);
    setIsPaused(false);
    setCurrentView('GAME');
  };

  const saveHistory = useCallback(() => {
    const stateCopy = JSON.parse(JSON.stringify(gameState));
    setHistory(prev => [...prev.slice(-49), stateCopy]);
  }, [gameState]);

  const undoMove = () => {
    if (history.length === 0) return;
    const lastState = history[history.length - 1];
    const currentTime = gameState.time;
    setGameState({
      ...lastState,
      time: currentTime
    });
    setHistory(prev => prev.slice(0, -1));
    setSelectedCardInfo(null);
  };

  const handleMoveCards = (
    fromType: PileType, 
    fromIdx: number | undefined, 
    cardIdx: number, 
    toType: PileType, 
    toIdx: number | undefined
  ) => {
    saveHistory();
    const newState = { ...gameState, isActive: true };
    const sourcePile = getPileFromState(newState, fromType, fromIdx);
    const cards = sourcePile.splice(cardIdx);
    
    if (fromType === 'TABLEAU' && sourcePile.length > 0) {
      sourcePile[sourcePile.length - 1].isFaceUp = true;
    }
    
    const targetPile = getPileFromState(newState, toType, toIdx);
    targetPile.push(...cards);
    
    if (gameState.mode === 'SPIDER' && toType === 'TABLEAU') {
      const last13 = targetPile.slice(-13);
      if (last13.length === 13 && canMoveSequence(last13, 'SPIDER') && last13[0].rank === 13) {
         targetPile.splice(-13);
         const foundIndex = newState.foundation.findIndex(f => f.length === 0);
         if (foundIndex !== -1) newState.foundation[foundIndex] = last13;
         if (targetPile.length > 0) targetPile[targetPile.length - 1].isFaceUp = true;
         newState.score += 100;
      }
    }

    newState.moves++;
    newState.score += (toType === 'FOUNDATION' ? 10 : 5);
    if (checkWin(newState.foundation, gameState.mode)) setIsWon(true);
    setGameState(newState);
    setSelectedCardInfo(null);
  };

  const goToMenu = () => {
    setCurrentView('MENU');
    setIsPaused(false);
  };

  const handleStockClick = () => {
    if (isPaused || gameState.mode === 'FREECELL') return;
    saveHistory();
    const newState = { 
      ...gameState, 
      isActive: true,
      stock: [...gameState.stock],
      waste: [...gameState.waste],
      tableau: [...gameState.tableau]
    };
    
    if (gameState.mode === 'KLONDIKE') {
      if (newState.stock.length > 0) {
        const card = newState.stock.pop()!;
        card.isFaceUp = true;
        newState.waste.push(card);
      } else if (newState.waste.length > 0) {
        newState.stock = [...newState.waste].reverse().map(c => ({ ...c, isFaceUp: false }));
        newState.waste = [];
      }
    } else if (gameState.mode === 'SPIDER') {
      if (newState.stock.length >= 10) {
        for (let i = 0; i < 10; i++) {
          const card = newState.stock.pop()!;
          card.isFaceUp = true;
          newState.tableau[i] = [...newState.tableau[i], card];
        }
      }
    }
    
    newState.moves++;
    setGameState(newState);
    setSelectedCardInfo(null);
  };

  const handleAutoMove = (card: Card, sourcePileType: PileType, sourcePileIndex?: number, sourceCardIndex?: number) => {
    if (gameState.mode === 'SPIDER' || isPaused) return;

    const newState = { ...gameState, isActive: true };
    let moved = false;

    for (let i = 0; i < 4; i++) {
      if (canMoveToFoundation(card, newState.foundation[i])) {
        saveHistory();
        const sourcePile = getPileFromState(newState, sourcePileType, sourcePileIndex);
        sourcePile.splice(sourceCardIndex!);
        if (sourcePileType === 'TABLEAU' && sourcePile.length > 0) {
          sourcePile[sourcePile.length - 1].isFaceUp = true;
        }
        newState.foundation[i] = [...newState.foundation[i], card];
        newState.moves++;
        newState.score += 15;
        moved = true;
        break;
      }
    }

    if (moved) {
      if (checkWin(newState.foundation, gameState.mode)) setIsWon(true);
      setGameState(newState);
      setSelectedCardInfo(null);
    }
  };

  const handleCardClick = (pileType: PileType, pileIndex: number | undefined, cardIndex: number) => {
    if (isPaused) return;
    if (!selectedCardInfo) {
      const pile = getPile(pileType, pileIndex);
      if (pile[cardIndex] && pile[cardIndex].isFaceUp) {
        const sequence = pile.slice(cardIndex);
        if (!canMoveSequence(sequence, gameState.mode)) return;
        setSelectedCardInfo({ pileType, pileIndex, cardIndex });
      }
      return;
    }

    const sourcePile = getPile(selectedCardInfo.pileType, selectedCardInfo.pileIndex);
    const targetPile = getPile(pileType, pileIndex);
    const movingCards = sourcePile.slice(selectedCardInfo.cardIndex);
    const mainCard = movingCards[0];

    if (selectedCardInfo.pileType === pileType && selectedCardInfo.pileIndex === pileIndex && selectedCardInfo.cardIndex === cardIndex) {
      setSelectedCardInfo(null);
      return;
    }

    let isValid = false;
    if (pileType === 'TABLEAU') {
      isValid = canMoveToTableau(mainCard, targetPile, gameState.mode);
    } else if (pileType === 'FOUNDATION' && movingCards.length === 1 && (gameState.mode === 'KLONDIKE' || gameState.mode === 'FREECELL')) {
      isValid = canMoveToFoundation(mainCard, targetPile);
    } else if (pileType === 'CELL' && movingCards.length === 1 && targetPile.length === 0) {
      isValid = true;
    }

    if (isValid) {
      handleMoveCards(selectedCardInfo.pileType, selectedCardInfo.pileIndex, selectedCardInfo.cardIndex, pileType, pileIndex);
    } else {
      const clickedCard = targetPile[cardIndex];
      if (clickedCard && clickedCard.isFaceUp) {
        const sequence = targetPile.slice(cardIndex);
        if (canMoveSequence(sequence, gameState.mode)) {
          setSelectedCardInfo({ pileType, pileIndex, cardIndex });
        } else {
          setSelectedCardInfo(null);
        }
      } else {
        setSelectedCardInfo(null);
      }
    }
  };

  const getPile = (type: PileType, index?: number): Card[] => {
    switch (type) {
      case 'STOCK': return gameState.stock;
      case 'WASTE': return gameState.waste;
      case 'TABLEAU': return gameState.tableau[index!];
      case 'FOUNDATION': return gameState.foundation[index!];
      case 'CELL': return gameState.cells[index!];
      default: return [];
    }
  };

  const getPileFromState = (state: GameState, type: PileType, index?: number): Card[] => {
    switch (type) {
      case 'STOCK': return state.stock;
      case 'WASTE': return state.waste;
      case 'TABLEAU': return state.tableau[index!];
      case 'FOUNDATION': return state.foundation[index!];
      case 'CELL': return state.cells[index!];
      default: return [];
    }
  };

  const isSpider = gameState.mode === 'SPIDER';
  const isFreeCell = gameState.mode === 'FREECELL';
  
  const placeholderClasses = isSpider
    ? "w-[10.2vw] h-[14.28vw] md:w-19 md:h-[6.65rem] lg:w-27 lg:h-[9.45rem]"
    : isFreeCell
    ? "w-[12vw] h-[16.8vw] md:w-21 md:h-[7.35rem] lg:w-30 lg:h-[10.5rem]"
    : "w-[13vw] h-[18.2vw] md:w-20 md:h-[7rem] lg:w-28 lg:h-[9.8rem]";

  if (currentView === 'MENU') {
    return <StartMenu onStartGame={startNewGame} />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col text-white px-2 py-4 max-w-full overflow-x-hidden animate-in fade-in duration-700 bg-[#042f23] pb-32">
      <header className="w-full max-w-3xl mx-auto flex flex-col gap-4 mb-6 pt-2 md:pt-4">
        <div className="grid grid-cols-3 gap-1.5 md:gap-2">
          {[
            { label: 'SCORE', value: gameState.score },
            { label: 'MOVES', value: gameState.moves },
            { label: 'TIME', value: formatTime(gameState.time) }
          ].map((stat, i) => (
            <div key={i} className="bg-[#0b211a]/60 backdrop-blur-sm p-1.5 md:p-2.5 rounded-lg md:rounded-xl flex flex-col items-center border border-white/5 shadow-inner">
              <span className="text-[8px] md:text-xs font-bold text-white/30 tracking-widest mb-0.5">{stat.label}</span>
              <span className="text-base md:text-xl font-bold text-yellow-400">{stat.value}</span>
            </div>
          ))}
        </div>
      </header>

      <main className="flex-1 w-full flex flex-col gap-6 md:gap-8 max-w-[100vw] mx-auto relative">
        <div className="flex justify-between items-start w-full px-2 max-w-6xl mx-auto">
          <div className="flex gap-2 items-start">
            {isFreeCell ? (
               <div className="flex gap-1 md:gap-2">
                 {gameState.cells.map((pile, idx) => {
                   const topCard = pile.length > 0 ? pile[0] : null;
                   const isSelected = selectedCardInfo?.pileType === 'CELL' && selectedCardInfo.pileIndex === idx;
                   return (
                    <div 
                      key={idx} 
                      className={`${placeholderClasses} rounded-lg md:rounded-xl bg-transparent border-2 border-dashed border-white/10 flex items-center justify-center relative cursor-pointer`}
                      onClick={() => handleCardClick('CELL', idx, 0)}
                    >
                      {topCard && (
                        <div className="absolute inset-0">
                          <CardView card={topCard} isSelected={isSelected} isFreeCell={true} />
                        </div>
                      )}
                    </div>
                   );
                 })}
               </div>
            ) : (
              <div className="flex gap-2 items-start">
                <div className="relative">
                  <div 
                    onClick={handleStockClick}
                    className={`${placeholderClasses} rounded-lg md:rounded-xl bg-[#0b211a] border border-white/5 flex items-center justify-center cursor-pointer`}
                  >
                    {gameState.stock.length === 0 && gameState.waste.length > 0 && (
                      <span className="text-white/20 text-xl md:text-2xl">↺</span>
                    )}
                  </div>
                  <div className="absolute top-0 left-0">
                    {gameState.stock.length > 0 && (
                      <CardView 
                        card={gameState.stock[gameState.stock.length - 1]} 
                        isSpider={isSpider}
                        onClick={handleStockClick} 
                      />
                    )}
                  </div>
                </div>

                {!isSpider && gameState.waste.length > 0 && (
                  <div className="relative">
                    <CardView 
                      card={gameState.waste[gameState.waste.length - 1]} 
                      isSelected={selectedCardInfo?.pileType === 'WASTE' && selectedCardInfo.cardIndex === gameState.waste.length - 1}
                      isSpider={isSpider}
                      onClick={() => handleCardClick('WASTE', undefined, gameState.waste.length - 1)}
                      onDoubleClick={() => handleAutoMove(gameState.waste[gameState.waste.length - 1], 'WASTE', undefined, gameState.waste.length - 1)}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-1 md:gap-2">
            {gameState.foundation.map((pile, idx) => {
              const topCard = pile.length > 0 ? pile[pile.length - 1] : null;
              const isSelected = selectedCardInfo?.pileType === 'FOUNDATION' && selectedCardInfo.pileIndex === idx;
              
              return (
                <div 
                  key={idx} 
                  className={`${placeholderClasses} rounded-lg md:rounded-xl bg-transparent border-2 border-dashed border-white/10 flex items-center justify-center relative cursor-pointer transition-all`}
                  onClick={() => handleCardClick('FOUNDATION', idx, pile.length > 0 ? pile.length - 1 : 0)}
                >
                  <div className={`text-white opacity-5 font-black uppercase tracking-tighter ${isSpider || isFreeCell ? 'text-[8px] md:text-lg' : 'text-xs md:text-4xl'}`}>
                    {isSpider ? (idx + 1) : ['♥', '♦', '♣', '♠'][idx % 4]}
                  </div>
                  {topCard && (
                    <div className="absolute inset-0">
                      <CardView card={topCard} isSelected={isSelected} isSpider={isSpider} isFreeCell={isFreeCell} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className={`grid ${isSpider ? 'grid-cols-10 px-0' : isFreeCell ? 'grid-cols-8 px-0' : 'grid-cols-7 px-1'} gap-0.5 md:gap-2 flex-1 w-full max-w-6xl mx-auto`}>
          {gameState.tableau.map((pile, pIdx) => {
            return (
              <div 
                key={pIdx} 
                className={`relative min-h-[50vh] flex flex-col items-center transition-all`}
                onClick={() => {
                  if (pile.length === 0) handleCardClick('TABLEAU', pIdx, 0);
                }}
              >
                {pile.length === 0 && (
                  <div className={`${placeholderClasses} rounded-lg md:rounded-xl border-2 border-dashed border-white/10`}></div>
                )}
                {pile.map((card, cIdx) => {
                  const offsetMultiplier = isSpider
                    ? (isMobile ? 1.45 : 1.65) 
                    : isFreeCell
                    ? (isMobile ? 1.75 : 2.0)
                    : (isMobile ? 1.5 : 1.8);
                  const topOffset = cIdx * offsetMultiplier;
                  
                  const isSelected = selectedCardInfo?.pileType === 'TABLEAU' && 
                                    selectedCardInfo.pileIndex === pIdx && 
                                    cIdx >= selectedCardInfo.cardIndex;
                  
                  return (
                    <div 
                      key={card.id} 
                      className="absolute transition-all duration-200"
                      style={{ top: `${topOffset}rem`, zIndex: cIdx }}
                    >
                      <CardView 
                        card={card} 
                        isSelected={isSelected}
                        isSpider={isSpider}
                        isFreeCell={isFreeCell}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCardClick('TABLEAU', pIdx, cIdx);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (cIdx === pile.length - 1) {
                            handleAutoMove(card, 'TABLEAU', pIdx, cIdx);
                          }
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </main>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-[95%] max-w-[400px]">
        <div className="bg-[#0b211a]/95 backdrop-blur-xl border border-white/10 rounded-[28px] p-2 shadow-2xl flex items-center justify-around gap-1">
          {/* HOME BUTTON */}
          <button 
            onClick={goToMenu}
            className="flex flex-col items-center gap-1 group active:scale-90 transition-all flex-1"
          >
            <div className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-2xl group-hover:bg-amber-500/20 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className="text-amber-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 group-hover:text-amber-400 transition-colors">Home</span>
          </button>

          {/* RESTART BUTTON */}
          <button 
            onClick={() => startNewGame(gameState.mode, gameState.spiderSuits)}
            className="flex flex-col items-center gap-1 group active:scale-90 transition-all flex-1"
          >
            <div className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-2xl group-hover:bg-rose-500/20 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className="text-rose-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 group-hover:text-rose-400 transition-colors">Restart</span>
          </button>

          <div className="w-px h-8 bg-white/10 mx-1"></div>

          {/* PAUSE BUTTON (Swapped with Undo) */}
          <button 
            onClick={() => setIsPaused(true)}
            className="flex flex-col items-center gap-1 group active:scale-90 transition-all flex-1"
          >
            <div className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-2xl group-hover:bg-cyan-500/20 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className="text-cyan-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6" />
              </svg>
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 group-hover:text-cyan-400 transition-colors">Pause</span>
          </button>

          {/* UNDO BUTTON (Swapped with Pause) */}
          <button 
            onClick={undoMove}
            disabled={history.length === 0}
            className={`flex flex-col items-center gap-1 group transition-all flex-1 ${history.length === 0 ? 'opacity-20 grayscale cursor-not-allowed' : 'active:scale-90'}`}
          >
            <div className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-2xl group-hover:bg-emerald-500/20 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
              </svg>
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 group-hover:text-emerald-400 transition-colors">Undo</span>
          </button>
        </div>
      </div>

      {isPaused && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#0b211a] rounded-[32px] md:rounded-[48px] border border-white/10 shadow-3xl flex flex-col w-full max-w-sm mx-4 overflow-hidden">
            <div className="bg-gradient-to-r from-cyan-600 to-blue-700 p-5 md:p-6 flex items-center justify-between">
               <h2 className="text-xl md:text-2xl font-black text-white italic tracking-tighter">GAME PAUSED</h2>
               <button onClick={() => setIsPaused(false)} className="text-white/60 hover:text-white transition-colors">
                 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" md:width="28" md:height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                 </svg>
               </button>
            </div>
            <div className="p-6 md:p-8 bg-[#042f23] flex flex-col gap-4 md:gap-5">
              <button onClick={() => setIsPaused(false)} className="w-full py-4 md:py-5 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-white rounded-2xl md:rounded-3xl font-black text-lg md:text-xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>CONTINUE
              </button>
              <button onClick={() => startNewGame(gameState.mode, gameState.spiderSuits)} className="w-full py-3 md:py-4 bg-gradient-to-b from-cyan-400 to-cyan-600 hover:from-cyan-300 hover:to-cyan-500 text-white rounded-2xl md:rounded-3xl font-bold text-base md:text-lg shadow-lg transition-all active:scale-95 flex items-center justify-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" md:width="20" md:height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>RESTART GAME
              </button>
              <button onClick={goToMenu} className="w-full py-3 md:py-4 bg-white/5 border-2 border-white/10 text-white/60 hover:bg-white/10 rounded-2xl md:rounded-3xl font-bold text-base md:text-lg transition-all active:scale-95 flex items-center justify-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" md:width="20" md:height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>HOME PAGE
              </button>
            </div>
          </div>
        </div>
      )}

      {isWon && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-[#0b211a] border-2 border-yellow-400 p-10 rounded-3xl text-center shadow-2xl max-w-xs w-full animate-in fade-in zoom-in">
            <h2 className="text-5xl font-black mb-4 text-yellow-400 uppercase tracking-tighter italic">Victory</h2>
            <div className="flex flex-col gap-2 mb-8 text-white/70 font-mono">
              <p className="text-xl">Moves: {gameState.moves}</p>
              <p className="text-xl">Time: {formatTime(gameState.time)}</p>
            </div>
            <button onClick={goToMenu} className="w-full py-4 bg-yellow-400 text-[#042f23] rounded-2xl font-black text-xl hover:bg-yellow-300 transition-all shadow-xl active:scale-95">PLAY AGAIN</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
