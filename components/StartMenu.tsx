
import React, { useState } from 'react';
import { GameMode } from '../types';

interface StartMenuProps {
  onStartGame: (mode: GameMode, spiderSuits?: 1 | 2 | 4) => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({ onStartGame }) => {
  const [showSpiderOptions, setShowSpiderOptions] = useState(false);

  const modes = [
    {
      id: 'KLONDIKE' as GameMode,
      name: 'Classic Klondike',
      desc: 'The timeless solo card game. Stack suits to win.',
      icon: '♠️',
      color: 'from-emerald-500 to-teal-600',
      available: true
    },
    {
      id: 'SPIDER' as GameMode,
      name: 'Spider Solitaire',
      desc: 'Form same-suit sequences across 10 columns.',
      icon: '🕷️',
      color: 'from-blue-500 to-indigo-600',
      available: true
    },
    {
      id: 'FREECELL' as GameMode,
      name: 'Freecell',
      desc: 'Every hand is solvable. Use cells wisely.',
      icon: '🃏',
      color: 'from-purple-500 to-pink-600',
      available: true
    }
  ];

  const spiderDifficulties = [
    { suits: 1 as const, name: 'Easiest', label: '1 Suit', desc: 'Perfect for beginners.', color: 'from-emerald-400 to-emerald-600' },
    { suits: 2 as const, name: 'Easier', label: '2 Suits', desc: 'A balanced challenge.', color: 'from-blue-400 to-blue-600' },
    { suits: 4 as const, name: 'Classic', label: '4 Suits', desc: 'The ultimate master test.', color: 'from-purple-500 to-indigo-600' }
  ];

  if (showSpiderOptions) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center p-4 overflow-y-auto bg-[#064e3b]">
        <div className="absolute top-[-10%] left-[-5%] w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="z-10 w-full max-w-4xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <button 
            onClick={() => setShowSpiderOptions(false)}
            className="mb-6 flex items-center gap-2 text-emerald-400 font-bold hover:text-emerald-300 transition-colors group text-sm"
          >
            <span className="group-hover:-translate-x-1 transition-transform">←</span> BACK TO MODES
          </button>
          
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-5xl font-black text-white mb-2 italic uppercase">SPIDER DIFFICULTY</h2>
            <p className="text-emerald-300/60 uppercase tracking-widest text-[10px] font-bold">Select your challenge level</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full px-4">
            {spiderDifficulties.map((diff, idx) => (
              <div
                key={diff.suits}
                onClick={() => onStartGame('SPIDER', diff.suits)}
                style={{ animationDelay: `${idx * 100}ms` }}
                className="bg-white/5 border border-white/10 p-6 rounded-[2rem] flex flex-col items-center text-center cursor-pointer hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] transition-all group animate-in zoom-in-95 duration-500"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${diff.color} flex items-center justify-center text-lg font-black text-white mb-4 shadow-xl group-hover:rotate-6 transition-transform`}>
                  {diff.label.split(' ')[0]}
                </div>
                <h3 className="text-xl font-black text-white mb-1">{diff.name}</h3>
                <p className="text-white/40 text-xs mb-4">{diff.desc}</p>
                <div className="mt-auto py-2 px-4 bg-white/10 rounded-full text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                  {diff.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center p-4 overflow-y-auto bg-[#064e3b]">
      <div className="absolute top-[-10%] left-[-5%] w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-5%] w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>
      
      <div className="z-10 w-full max-w-4xl flex flex-col items-center py-8">
        <div className="text-center mb-10 animate-in fade-in slide-in-from-top-4 duration-1000">
          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-2 leading-tight">
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent drop-shadow-sm uppercase">
              CARD
            </span>
            <br />
            <span className="text-white/90 uppercase">WORLD</span>
          </h1>
          <p className="text-emerald-300/60 font-medium tracking-[0.2em] uppercase text-[10px] md:text-xs">
            Master the Art of the Deck
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full px-4">
          {modes.map((mode, idx) => (
            <div
              key={mode.id}
              onClick={() => {
                if (mode.id === 'SPIDER') {
                  setShowSpiderOptions(true);
                } else if (mode.available) {
                  onStartGame(mode.id);
                }
              }}
              style={{ animationDelay: `${idx * 150}ms` }}
              className={`
                relative group cursor-pointer p-5 rounded-[2rem] border transition-all duration-300 animate-in fade-in slide-in-from-bottom-8 fill-mode-both
                ${mode.available 
                  ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] hover:shadow-2xl hover:shadow-emerald-500/10' 
                  : 'bg-black/20 border-white/5 opacity-60 cursor-not-allowed'}
              `}
            >
              {!mode.available && (
                <span className="absolute top-4 right-4 text-[8px] font-bold px-2 py-0.5 bg-white/10 rounded-full text-white/40 uppercase tracking-widest">
                  Soon
                </span>
              )}
              
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${mode.color} flex items-center justify-center text-2xl mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                {mode.icon}
              </div>
              
              <h3 className="text-lg font-bold text-white mb-1.5">{mode.name}</h3>
              <p className="text-white/40 text-xs leading-relaxed line-clamp-2">{mode.desc}</p>
              
              {mode.available && (
                <div className="mt-4 flex items-center text-emerald-400 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider">
                  {mode.id === 'SPIDER' ? 'CHOOSE DIFFICULTY' : 'PLAY NOW'} <span className="ml-1.5">→</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 text-emerald-500/30 text-[9px] font-bold uppercase tracking-widest animate-pulse">
          Select a mode to begin
        </div>
      </div>
    </div>
  );
};
