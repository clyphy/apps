import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SLOT_SYMBOLS } from '../constants';
import type { SlotSymbol } from '../types';
import {
  playSpinStart,
  playCascadeHit,
  playDrumBeat,
  playBigWinSound,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../services/tricksterAudio';

interface EaglePeakSlotsProps {
  coins: number;
  updateCoins: (amount: number) => void;
  boostMultiplierActive?: boolean;
  onSpinComplete?: (betAmount: number, winAmount: number, triggeredFeature: boolean) => void;
}

const EAGLE_SYMBOLS: { symbol: SlotSymbol; mult: number; weight: number }[] = [
  { symbol: SLOT_SYMBOLS.TURTLE, mult: 100, weight: 8 },
  { symbol: SLOT_SYMBOLS.MEDICINE_WHEEL, mult: 50, weight: 12 },
  { symbol: SLOT_SYMBOLS.DREAMCATCHER, mult: 30, weight: 16 },
  { symbol: SLOT_SYMBOLS.EAGLE_FEATHER, mult: 20, weight: 20 },
  { symbol: SLOT_SYMBOLS.CEDAR, mult: 12, weight: 24 },
  { symbol: SLOT_SYMBOLS.STRAWBERRY, mult: 8, weight: 28 },
];

const PAYLINE_COORDS: { name: string; cells: [number, number][] }[] = [
  { name: 'Top Row', cells: [[0, 0], [1, 0], [2, 0]] },
  { name: 'Center Row', cells: [[0, 1], [1, 1], [2, 1]] },
  { name: 'Bottom Row', cells: [[0, 2], [1, 2], [2, 2]] },
  { name: 'Diagonal ↘', cells: [[0, 0], [1, 1], [2, 2]] },
  { name: 'Diagonal ↗', cells: [[0, 2], [1, 1], [2, 0]] },
];

function pickSymbol(): SlotSymbol {
  const total = EAGLE_SYMBOLS.reduce((s, item) => s + item.weight, 0);
  let r = Math.random() * total;
  for (const item of EAGLE_SYMBOLS) {
    if (r < item.weight) return item.symbol;
    r -= item.weight;
  }
  return EAGLE_SYMBOLS[EAGLE_SYMBOLS.length - 1].symbol;
}

function generateReelCol(): SlotSymbol[] {
  return [pickSymbol(), pickSymbol(), pickSymbol()];
}

const EaglePeakSlots: React.FC<EaglePeakSlotsProps> = ({
  coins,
  updateCoins,
  boostMultiplierActive = false,
  onSpinComplete,
}) => {
  const [reels, setReels] = useState<SlotSymbol[][]>(() => [
    generateReelCol(),
    generateReelCol(),
    generateReelCol(),
  ]);
  const [heldReels, setHeldReels] = useState<boolean[]>([false, false, false]);
  const [reelSpinning, setReelSpinning] = useState<boolean[]>([false, false, false]);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [bet, setBet] = useState<number>(10);
  const [lastWin, setLastWin] = useState<number>(0);
  const [winningCoords, setWinningCoords] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<string>(
    'Match 3 across 5 paylines. Hold 1 reel between spins to chase jackpots.'
  );
  const [muted, setMuted] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopBackgroundMusic();
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (musicEnabled && !muted) {
      startBackgroundMusic();
    } else {
      stopBackgroundMusic();
    }
  }, [musicEnabled, muted]);

  const toggleHold = (col: number) => {
    if (spinning) return;
    setHeldReels((prev) => {
      // Allow holding at most 1 reel at a time for balanced classic gameplay
      if (prev[col]) {
        const next = [...prev];
        next[col] = false;
        return next;
      }
      return [col === 0, col === 1, col === 2];
    });
  };

  const evaluateReels = useCallback(
    (grid: SlotSymbol[][], currentBet: number, boostMult: number) => {
      let totalWin = 0;
      const winSet = new Set<string>();
      const lineNames: string[] = [];

      PAYLINE_COORDS.forEach((line) => {
        const syms = line.cells.map(([c, r]) => grid[c][r]);
        const nonWild = syms.find((s) => s.name !== SLOT_SYMBOLS.TURTLE.name);
        const target = nonWild || SLOT_SYMBOLS.TURTLE;

        const isMatch = syms.every(
          (s) => s.name === target.name || s.name === SLOT_SYMBOLS.TURTLE.name
        );

        if (isMatch) {
          const def = EAGLE_SYMBOLS.find((e) => e.symbol.name === target.name);
          if (def) {
            totalWin += currentBet * def.mult * boostMult;
            lineNames.push(line.name);
            line.cells.forEach(([c, r]) => winSet.add(`${c},${r}`));
          }
        }
      });

      return { totalWin, winSet, lineNames };
    },
    []
  );

  const handleSpin = () => {
    if (spinning) return;
    if (coins < bet) {
      setMessage('Not enough coins. Claim your Daily Reward or Spirit Boost!');
      return;
    }

    updateCoins(-bet);
    setSpinning(true);
    setLastWin(0);
    setWinningCoords(new Set());
    setMessage(
      heldReels.some(Boolean)
        ? 'Spinning unheld reels...'
        : 'Spinning Eagle Peak 3×3 reels...'
    );
    playSpinStart(muted);

    const nextReels = reels.map((col, idx) => (heldReels[idx] ? col : generateReelCol()));
    setReelSpinning(heldReels.map((held) => !held));

    const stopDelays = [550, 750, 950];
    stopDelays.forEach((delay, col) => {
      const id = window.setTimeout(() => {
        if (!isMountedRef.current) return;
        setReels((prev) => {
          const updated = [...prev];
          updated[col] = nextReels[col];
          return updated;
        });
        setReelSpinning((prev) => {
          const updated = [...prev];
          updated[col] = false;
          return updated;
        });
        if (!heldReels[col]) {
          playDrumBeat(muted, 0.95 + col * 0.08);
        }
      }, delay);
      timersRef.current.push(id);
    });

    const finishId = window.setTimeout(() => {
      if (!isMountedRef.current) return;
      const boostMult = boostMultiplierActive ? 2 : 1;
      const { totalWin, winSet, lineNames } = evaluateReels(nextReels, bet, boostMult);
      const hadHold = heldReels.some(Boolean);

      setWinningCoords(winSet);
      setHeldReels([false, false, false]);
      setSpinning(false);

      if (totalWin > 0) {
        updateCoins(totalWin);
        setLastWin(totalWin);
        if (totalWin >= bet * 20) {
          playBigWinSound(muted);
        } else {
          playCascadeHit(muted, lineNames.length + (boostMultiplierActive ? 1 : 0));
        }
        setMessage(
          `${totalWin >= bet * 20 ? 'Big Win! ' : ''}Won ${totalWin.toLocaleString()} coins on ${lineNames.join(' & ')}${
            boostMultiplierActive ? ' (2× Boost!)' : ''
          }!`
        );
      } else {
        setMessage('No line hit — tap HOLD below any reel to lock it for the next spin.');
      }

      onSpinComplete?.(bet, totalWin, hadHold);
    }, 1080);
    timersRef.current.push(finishId);
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-8 bg-gradient-to-b from-[#2b1a10] via-[#1c110b] to-[#120b07] rounded-2xl p-4 sm:p-6 shadow-2xl border-2 border-[#d69e2e]/80 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-display font-bold text-brand-light">
              Eagle Peak Hold &amp; Spin
            </h2>
            <p className="text-xs sm:text-sm text-gray-300 mt-0.5">
              3×3 Classic Reels · 5 Paylines · Strategic Reel Hold
            </p>
          </div>
          <div className="flex items-center gap-2">
            {boostMultiplierActive && (
              <span className="text-xs font-extrabold text-brand-gold bg-[#1b2b27] border border-brand-gold/60 px-2.5 py-1 rounded-md">
                2× Boost Active
              </span>
            )}
            <button
              type="button"
              onClick={() => setMusicEnabled((m) => !m)}
              className={`px-3 py-2 rounded-lg text-sm font-semibold border whitespace-nowrap transition-colors ${
                musicEnabled && !muted
                  ? 'bg-[#172a25] text-brand-teal border-brand-teal/60'
                  : 'bg-[#0c1620] hover:bg-gray-800 text-gray-200 border-gray-700'
              }`}
            >
              {musicEnabled && !muted ? 'Music: On' : 'Music: Off'}
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="px-3 py-2 rounded-lg bg-[#0c1620] hover:bg-gray-800 text-sm font-semibold text-gray-200 border border-gray-700 whitespace-nowrap"
            >
              {muted ? 'SFX: Off' : 'SFX: On'}
            </button>
          </div>
        </div>

        {/* 3x3 Reel Grid */}
        <div className="bg-[#070f17] rounded-xl border-2 border-brand-gold/70 p-3 sm:p-5 grid grid-cols-3 gap-3 sm:gap-4 h-[350px] sm:h-[400px]">
          {reels.map((col, colIdx) => {
            const isColSpinning = reelSpinning[colIdx];
            const isHeld = heldReels[colIdx];

            return (
              <div key={colIdx} className="h-full flex flex-col gap-2">
                <div
                  className={`flex-1 overflow-hidden rounded-xl bg-[#0d1824] border p-2 ${
                    isHeld ? 'border-brand-gold ring-2 ring-brand-gold/40' : 'border-gray-800'
                  }`}
                >
                  <div
                    className={`grid grid-rows-3 gap-2 h-full ${
                      isColSpinning ? 'animate-reel-cycle opacity-80 blur-[0.5px]' : ''
                    }`}
                  >
                    {col.map((symbol, rowIdx) => {
                      const isWinning = !spinning && winningCoords.has(`${colIdx},${rowIdx}`);
                      const isWild = symbol.name === SLOT_SYMBOLS.TURTLE.name;
                      return (
                        <div
                          key={`${colIdx}-${rowIdx}`}
                          className={`rounded-lg p-1.5 flex items-center justify-center relative border transition-all ${
                            isWinning
                              ? 'bg-[#2a220b] border-2 border-brand-gold animate-win-flash'
                              : isWild
                                ? 'bg-[#102420] border-brand-gold/50'
                                : 'bg-[#111c28] border-gray-800'
                          }`}
                          aria-label={symbol.name}
                        >
                          <symbol.icon className="w-full h-full max-w-[76px] max-h-[76px]" />
                          {isWild && (
                            <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 rounded text-[9px] font-extrabold bg-brand-gold text-brand-dark">
                              WILD
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={spinning}
                  onClick={() => toggleHold(colIdx)}
                  className={`py-2 rounded-lg text-xs font-extrabold tracking-wide transition-colors border ${
                    isHeld
                      ? 'bg-brand-gold text-brand-dark border-brand-gold'
                      : 'bg-[#0d1824] text-gray-300 border-gray-700 hover:bg-gray-800 disabled:opacity-40'
                  }`}
                >
                  {isHeld ? 'HELD' : 'HOLD REEL'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="bg-[#0b141e] border border-gray-800 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className={`text-sm font-semibold ${lastWin > 0 ? 'text-brand-gold' : 'text-brand-light'}`}>
            {message}
          </p>
          <span className="text-sm font-bold text-brand-gold tabular-nums">
            Last Win: +{lastWin.toLocaleString()}
          </span>
        </div>

        <div className="bg-[#0b131c] border border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-gray-400">BET</span>
            <button
              type="button"
              disabled={spinning || bet <= 10}
              onClick={() => setBet((b) => Math.max(10, b - 10))}
              className="w-10 h-10 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-xl font-bold border border-gray-700"
              aria-label="Decrease Bet"
            >
              -
            </button>
            <span className="text-2xl font-display font-extrabold w-16 text-center text-brand-gold tabular-nums">
              {bet}
            </span>
            <button
              type="button"
              disabled={spinning || bet >= 100}
              onClick={() => setBet((b) => Math.min(100, b + 10))}
              className="w-10 h-10 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-xl font-bold border border-gray-700"
              aria-label="Increase Bet"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={spinning || coins < bet}
            onClick={handleSpin}
            className="w-full sm:w-auto bg-gradient-to-r from-brand-gold via-[#ecc94b] to-brand-teal text-brand-dark font-display font-extrabold text-xl px-10 py-3.5 rounded-lg shadow-lg hover:brightness-105 disabled:from-gray-600 disabled:to-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {spinning ? 'SPINNING...' : 'SPIN'}
          </button>
        </div>
      </section>

      <aside className="lg:col-span-4 bg-[#0c1620] rounded-2xl border border-[#d69e2e]/50 p-5 space-y-4">
        <h3 className="text-base font-display font-bold text-brand-gold">3-of-a-Kind Paytable</h3>
        <div className="divide-y divide-gray-800">
          {EAGLE_SYMBOLS.map((item) => (
            <div key={item.symbol.name} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <item.symbol.icon className="w-8 h-8 shrink-0" />
                <span className="text-sm font-semibold text-brand-light">{item.symbol.name}</span>
              </div>
              <span className="text-sm font-extrabold text-brand-gold tabular-nums">
                {(bet * item.mult * (boostMultiplierActive ? 2 : 1)).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-[#12222c] border border-gray-700/70 p-3 text-xs text-gray-300 leading-relaxed">
          Hold 1 reel after any spin to lock high-value symbols like Turtle Wilds or Medicine Wheels
          while spinning the remaining two reels.
        </div>
      </aside>
    </div>
  );
};

export default EaglePeakSlots;
