import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  SLOT_SYMBOLS,
  REEL_SYMBOLS_KEYS,
  PAYLINES,
  PAYOUTS,
  REEL_VISUAL_SIZE,
  NUM_REELS,
} from '../constants';
import type { SlotSymbol } from '../types';
import JackpotCrown from './JackpotCrown';
import Confetti from './Confetti';
import { playSpinStart, playCascadeHit, playDrumBeat } from '../services/tricksterAudio';

interface SlotsProps {
  coins: number;
  updateCoins: (amount: number) => void;
  boostMultiplierActive?: boolean;
  bonusFreeSpins?: number;
  onConsumeBonusFreeSpins?: () => number;
  onSpinComplete?: (betAmount: number, winAmount: number, triggeredFeature: boolean) => void;
}

const getRandomSymbol = (): SlotSymbol => {
  const key = REEL_SYMBOLS_KEYS[Math.floor(Math.random() * REEL_SYMBOLS_KEYS.length)];
  return SLOT_SYMBOLS[key];
};

const generateRandomSymbolsForReel = (): SlotSymbol[] => {
  return Array.from({ length: REEL_VISUAL_SIZE }, getRandomSymbol);
};

const Slots: React.FC<SlotsProps> = ({
  coins,
  updateCoins,
  boostMultiplierActive = false,
  bonusFreeSpins = 0,
  onConsumeBonusFreeSpins,
  onSpinComplete,
}) => {
  const [reels, setReels] = useState<SlotSymbol[][]>(() =>
    Array.from({ length: NUM_REELS }, () => generateRandomSymbolsForReel())
  );
  const [bet, setBet] = useState<number>(20);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [reelSpinning, setReelSpinning] = useState<boolean[]>(Array(NUM_REELS).fill(false));
  const [reelStopBounce, setReelStopBounce] = useState<boolean[]>(Array(NUM_REELS).fill(false));
  const [message, setMessage] = useState<string>('Place your bet and spin the Mountain Reels.');
  const [winningCoords, setWinningCoords] = useState<Set<string>>(new Set());

  const [isBigWin, setIsBigWin] = useState<boolean>(false);
  const [isEpicWin, setIsEpicWin] = useState<boolean>(false);
  const [isJackpot, setIsJackpot] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [lastWinAmount, setLastWinAmount] = useState<number>(0);

  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [orbCharge, setOrbCharge] = useState<number>(() => {
    const saved = localStorage.getItem('mountain-fortune-orbs');
    return saved ? Math.min(10, Math.max(0, parseInt(saved, 10) || 0)) : 3;
  });
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);

  const timersRef = useRef<number[]>([]);
  const isMountedRef = useRef<boolean>(true);
  const handleSpinRef = useRef<() => void>(() => {});

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('mountain-fortune-orbs', orbCharge.toString());
  }, [orbCharge]);

  useEffect(() => {
    if (bonusFreeSpins > 0 && onConsumeBonusFreeSpins) {
      const added = onConsumeBonusFreeSpins();
      if (added > 0) {
        setFreeSpinsLeft((prev) => prev + added);
        setMessage(`Spirit Boost granted +${added} Bonus Free Spins!`);
      }
    }
  }, [bonusFreeSpins, onConsumeBonusFreeSpins]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      if (isMountedRef.current) fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const activePotMultiplier = bet >= 50 ? 5 : bet >= 30 ? 3 : bet >= 10 ? 2 : 1;

  const calculateWinnings = useCallback(
    (currentReels: SlotSymbol[][], currentBet: number, freeSpinBonus: number) => {
      let totalWinnings = 0;
      const winSummaryMap = new Map<string, number>();
      const winningCoordSet = new Set<string>();
      let foundJackpot = false;
      let wildRiceCount = 0;

      for (let col = 0; col < NUM_REELS; col++) {
        for (let row = 0; row < REEL_VISUAL_SIZE; row++) {
          if (currentReels[col][row].name === SLOT_SYMBOLS.RICE.name) {
            wildRiceCount += 1;
          }
        }
      }

      PAYLINES.forEach((line) => {
        if (line.length < 3) return;
        const symbolsOnLine = line.map(([col, row]) => currentReels[col][row]);

        if (
          symbolsOnLine.length === NUM_REELS &&
          symbolsOnLine.every((s) => s.name === SLOT_SYMBOLS.TURTLE.name)
        ) {
          const jackpotWin = currentBet * PAYOUTS.TURTLE_JACKPOT[6];
          totalWinnings += jackpotWin;
          winSummaryMap.set('Turtle Grand Jackpot', (winSummaryMap.get('Turtle Grand Jackpot') || 0) + jackpotWin);
          line.forEach(([c, r]) => winningCoordSet.add(`${c},${r}`));
          foundJackpot = true;
          return;
        }

        const primarySymbol = symbolsOnLine[0];
        if (!primarySymbol) return;

        // Find first non-wild symbol along the line to determine payout symbol
        let resolvedSymbol = primarySymbol;
        if (primarySymbol.name === SLOT_SYMBOLS.TURTLE.name) {
          const nonWild = symbolsOnLine.find((s) => s.name !== SLOT_SYMBOLS.TURTLE.name);
          if (nonWild) {
            resolvedSymbol = nonWild;
          }
        }

        if (resolvedSymbol.name === SLOT_SYMBOLS.RICE.name) return;

        let matchCount = 0;
        const matchedCoords: [number, number][] = [];
        for (let i = 0; i < symbolsOnLine.length; i++) {
          const sym = symbolsOnLine[i];
          if (sym.name === resolvedSymbol.name || sym.name === SLOT_SYMBOLS.TURTLE.name) {
            matchCount += 1;
            matchedCoords.push(line[i]);
          } else {
            break;
          }
        }

        if (matchCount >= 5 && matchedCoords.every(([c, r]) => currentReels[c][r].name === SLOT_SYMBOLS.TURTLE.name)) {
          const jackpotKey = matchCount === 6 ? 6 : 5;
          const winAmount = currentBet * PAYOUTS.TURTLE_JACKPOT[jackpotKey];
          totalWinnings += winAmount;
          winSummaryMap.set('Turtle Jackpot', (winSummaryMap.get('Turtle Jackpot') || 0) + winAmount);
          matchedCoords.forEach(([c, r]) => winningCoordSet.add(`${c},${r}`));
          foundJackpot = true;
          return;
        }

        if (matchCount >= 3) {
          const payoutKey = resolvedSymbol.name.toUpperCase().replace(/\s+/g, '_');
          const payoutTable = PAYOUTS[payoutKey];
          const multiplier = payoutTable?.[matchCount];
          if (multiplier) {
            const winAmount = currentBet * multiplier * freeSpinBonus;
            totalWinnings += winAmount;
            winSummaryMap.set(resolvedSymbol.name, (winSummaryMap.get(resolvedSymbol.name) || 0) + winAmount);
            matchedCoords.forEach(([c, r]) => winningCoordSet.add(`${c},${r}`));
          }
        }
      });

      // Cap overlapping 1215-ways wins to keep payouts balanced and thrilling
      if (totalWinnings > 0 && !foundJackpot && winSummaryMap.size > 0) {
        // Keep raw sum when reasonable, cap extreme multi-way overlap at 4x top way per symbol group
        totalWinnings = Math.min(totalWinnings, currentBet * 400);
      }

      const winMessages = Array.from(winSummaryMap.entries())
        .slice(0, 2)
        .map(([name, amount]) => `${name} (+${amount.toLocaleString()})`);

      return {
        totalWinnings,
        winMessages,
        winningCoordSet,
        foundJackpot,
        wildRiceCount,
      };
    },
    []
  );

  const handleSpin = useCallback(() => {
    if (spinning) return;

    const isFreeSpin = freeSpinsLeft > 0;
    if (!isFreeSpin && coins < bet) {
      setMessage('Not enough coins. Claim your Daily Reward or lower your bet.');
      setAutoSpin(false);
      return;
    }

    if (isFreeSpin) {
      setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
    } else {
      updateCoins(-bet);
    }

    setSpinning(true);
    setReelSpinning(Array(NUM_REELS).fill(true));
    setReelStopBounce(Array(NUM_REELS).fill(false));
    setWinningCoords(new Set());
    setIsBigWin(false);
    setIsEpicWin(false);
    setIsJackpot(false);
    setShowConfetti(false);
    setLastWinAmount(0);
    setMessage(isFreeSpin ? 'Super Free Spin active (2× Multiplier)...' : 'Spinning Mountain Reels...');
    playSpinStart(muted);

    const newReels: SlotSymbol[][] = Array.from({ length: NUM_REELS }, () =>
      generateRandomSymbolsForReel()
    );

    // Ensure lively hit rate for an engaging casual simulator
    const preliminary = calculateWinnings(newReels, bet, isFreeSpin ? 2 : 1);
    if (preliminary.totalWinnings === 0 && Math.random() < 0.36) {
      const guaranteedSymbols = [
        SLOT_SYMBOLS.STRAWBERRY,
        SLOT_SYMBOLS.BEAR_PAW,
        SLOT_SYMBOLS.CEDAR,
        SLOT_SYMBOLS.EAGLE_FEATHER,
      ];
      const chosen = guaranteedSymbols[Math.floor(Math.random() * guaranteedSymbols.length)];
      newReels[0][2] = chosen;
      newReels[1][2] = chosen;
      newReels[2][2] = Math.random() < 0.45 ? SLOT_SYMBOLS.TURTLE : chosen;
    }

    // Staggered column stops
    const baseDuration = 700;
    const stagger = 150;

    for (let col = 0; col < NUM_REELS; col++) {
      scheduleTimer(() => {
        setReels((prev) => {
          const next = [...prev];
          next[col] = newReels[col];
          return next;
        });
        setReelSpinning((prev) => {
          const next = [...prev];
          next[col] = false;
          return next;
        });
        setReelStopBounce((prev) => {
          const next = [...prev];
          next[col] = true;
          return next;
        });
        playDrumBeat(muted, 0.9 + col * 0.04);
      }, baseDuration + col * stagger);
    }

    const settleDelay = baseDuration + (NUM_REELS - 1) * stagger + 160;
    scheduleTimer(() => {
      setReelStopBounce(Array(NUM_REELS).fill(false));

      const freeSpinMult = (isFreeSpin ? 2 : 1) * (boostMultiplierActive ? 2 : 1);
      const { totalWinnings, winMessages, winningCoordSet, foundJackpot, wildRiceCount } =
        calculateWinnings(newReels, bet, freeSpinMult);

      setWinningCoords(winningCoordSet);

      let triggeredFreeSpins = isFreeSpin || wildRiceCount >= 3;
      if (wildRiceCount > 0) {
        setOrbCharge((prev) => {
          const updated = prev + wildRiceCount;
          if (updated >= 10) {
            setFreeSpinsLeft((fs) => fs + 5);
            triggeredFreeSpins = true;
            return updated - 10;
          }
          return updated;
        });
      }

      if (totalWinnings > 0) {
        updateCoins(totalWinnings);
        setLastWinAmount(totalWinnings);
        playCascadeHit(muted, foundJackpot ? 5 : totalWinnings >= bet * 20 ? 3 : 1);

        if (foundJackpot) {
          setIsJackpot(true);
          setShowConfetti(true);
          setMessage(`GRAND JACKPOT! Won ${totalWinnings.toLocaleString()} coins!`);
          scheduleTimer(() => setShowConfetti(false), 5000);
        } else if (totalWinnings >= bet * 50) {
          setIsEpicWin(true);
          setMessage(`Epic Win! ${winMessages.join(' · ')}`);
        } else if (totalWinnings >= bet * 15) {
          setIsBigWin(true);
          setMessage(`Big Win! ${winMessages.join(' · ')}`);
        } else {
          setMessage(`Won ${totalWinnings.toLocaleString()} coins · ${winMessages.join(' · ')}`);
        }
      } else if (wildRiceCount >= 3) {
        setFreeSpinsLeft((fs) => fs + 5);
        setMessage('3+ Wild Rice Scatters! Awarded 5 Super Free Spins!');
      } else {
        setMessage('Spin complete — try again or raise your bet for higher pots.');
      }

      onSpinComplete?.(isFreeSpin ? 0 : bet, totalWinnings, triggeredFreeSpins);
      setSpinning(false);
    }, settleDelay);
  }, [spinning, freeSpinsLeft, coins, bet, muted, boostMultiplierActive, calculateWinnings, scheduleTimer, updateCoins, onSpinComplete]);

  useEffect(() => {
    handleSpinRef.current = handleSpin;
  }, [handleSpin]);

  // Auto-spin loop
  useEffect(() => {
    if (!autoSpin || spinning) return;
    if (freeSpinsLeft === 0 && coins < bet) {
      setAutoSpin(false);
      return;
    }
    const id = window.setTimeout(() => {
      handleSpinRef.current();
    }, 900);
    return () => window.clearTimeout(id);
  }, [autoSpin, spinning, coins, bet, freeSpinsLeft]);

  const handleBetChange = (delta: number) => {
    if (spinning) return;
    setBet((prev) => Math.max(10, Math.min(200, prev + delta)));
  };

  const ladderRows = [
    { label: '6× Turtle', mult: PAYOUTS.TURTLE_JACKPOT[6], accent: 'text-brand-gold' },
    { label: '5× Wheel', mult: PAYOUTS.MEDICINE_WHEEL[5], accent: 'text-brand-teal' },
    { label: '5× Dreamcatcher', mult: PAYOUTS.DREAMCATCHER[5], accent: 'text-brand-green' },
    { label: '5× Feather', mult: PAYOUTS.EAGLE_FEATHER[5], accent: 'text-sky-300' },
    { label: '5× Cedar', mult: PAYOUTS.CEDAR[5], accent: 'text-emerald-300' },
  ];

  const treasurePots = [
    { label: '2× Pot', threshold: 10, prize: bet * 25 },
    { label: '3× Pot', threshold: 30, prize: bet * 50 },
    { label: '5× Pot', threshold: 50, prize: bet * 100 },
    { label: 'Grand', threshold: 10, prize: bet * PAYOUTS.TURTLE_JACKPOT[5] },
  ];

  return (
    <div
      className={`max-w-7xl mx-auto rounded-2xl p-3 sm:p-5 shadow-2xl border-2 border-[#d69e2e]/80 bg-gradient-to-b from-[#2b1a10] via-[#1c110b] to-[#120b07] relative overflow-hidden ${
        isJackpot ? 'ring-4 ring-brand-gold' : ''
      }`}
    >
      {showConfetti && <Confetti />}
      {isJackpot && <JackpotCrown />}

      {/* Top Cabinet Header: Treasure Pots + Super Free Spins Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mb-4">
        <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {treasurePots.map((pot) => {
            const unlocked = bet >= pot.threshold;
            return (
              <div
                key={pot.label}
                className={`rounded-xl px-3 py-2.5 border transition-colors ${
                  unlocked
                    ? 'bg-gradient-to-b from-[#13322b] to-[#0a1c19] border-brand-gold/70 shadow-md'
                    : 'bg-black/40 border-gray-700/70 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className={unlocked ? 'text-brand-gold' : 'text-gray-400'}>{pot.label}</span>
                  <span className="text-[11px] text-gray-300">
                    {unlocked ? 'Active' : `Bet ${pot.threshold}+`}
                  </span>
                </div>
                <div className="text-base sm:text-lg font-extrabold text-brand-light tabular-nums mt-0.5">
                  {pot.prize.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>

        {/* Super Free Spins Orb Tracker */}
        <div className="lg:col-span-3 rounded-xl px-3.5 py-2.5 bg-gradient-to-b from-[#182924] to-[#0b1614] border border-brand-teal/60 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-brand-teal">
              {freeSpinsLeft > 0 ? `FREE SPINS: ${freeSpinsLeft}` : 'SUPER FREE SPINS'}
            </span>
            <span className="text-brand-gold tabular-nums">{orbCharge}/10 Orbs</span>
          </div>
          <div className="grid grid-cols-10 gap-1 mt-2" aria-label={`Free spin charge ${orbCharge} of 10`}>
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-2.5 rounded-sm transition-colors ${
                  idx < orbCharge ? 'bg-brand-gold shadow-sm' : 'bg-gray-800 border border-gray-700'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Cabinet Body: 6x5 Reels + Right Jackpot Ladder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-9 flex flex-col gap-3">
          {/* 6x5 Explicit-Height Reel Viewport */}
          <div
            className="w-full h-[360px] sm:h-[430px] grid grid-cols-6 gap-1.5 sm:gap-2.5 p-2.5 sm:p-3.5 bg-[#070f17] rounded-xl border-2 border-brand-gold/70 shadow-inner relative overflow-hidden"
            role="region"
            aria-label="Mountain Fortune 6 by 5 Slot Machine Reels"
          >
            {reels.map((reel, reelIndex) => {
              const isColSpinning = reelSpinning[reelIndex];
              const isColBouncing = reelStopBounce[reelIndex];

              return (
                <div
                  key={reelIndex}
                  className="h-full overflow-hidden rounded-lg bg-[#0d1824] border border-gray-800/90 p-1 sm:p-1.5"
                >
                  <div
                    className={`grid grid-rows-5 gap-1 sm:gap-1.5 h-full ${
                      isColSpinning
                        ? 'animate-reel-cycle opacity-80 blur-[0.5px]'
                        : isColBouncing
                          ? 'animate-reel-stop-bounce'
                          : ''
                    }`}
                  >
                    {reel.map((symbol, rowIndex) => {
                      const isWinning = !spinning && winningCoords.has(`${reelIndex},${rowIndex}`);
                      const isWild = symbol.name === SLOT_SYMBOLS.TURTLE.name;
                      const isScatter = symbol.name === SLOT_SYMBOLS.RICE.name;

                      return (
                        <div
                          key={`${reelIndex}-${rowIndex}`}
                          className={`w-full h-full rounded-lg p-1 flex items-center justify-center relative overflow-hidden border transition-all duration-200 ${
                            isWinning
                              ? isJackpot
                                ? 'bg-[#2a220b] border-2 border-brand-gold animate-zoom-burst z-10'
                                : 'bg-[#1b2b27] border-2 border-brand-gold animate-win-flash z-10'
                              : isWild
                                ? 'bg-[#102420] border-brand-gold/60'
                                : isScatter
                                  ? 'bg-[#0e2226] border-brand-teal/60'
                                  : 'bg-[#111c28] border-gray-800'
                          }`}
                          aria-label={symbol.name}
                        >
                          <symbol.icon className="w-full h-full max-w-[68px] max-h-[68px]" />
                          {(isWild || isScatter) && (
                            <span
                              className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 rounded text-[9px] font-extrabold tracking-wide leading-tight ${
                                isWild
                                  ? 'bg-brand-gold text-brand-dark'
                                  : 'bg-brand-teal text-brand-dark'
                              }`}
                            >
                              {isWild ? 'WILD' : 'SCATTER'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {(isBigWin || isEpicWin || isJackpot) && !spinning && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none z-20">
                <div className="bg-black/80 border border-brand-gold px-5 py-1.5 rounded-lg text-brand-gold font-display font-extrabold text-xl sm:text-2xl shadow-xl tabular-nums">
                  {isJackpot ? 'GRAND JACKPOT' : isEpicWin ? 'EPIC WIN' : 'BIG WIN'} · +
                  {lastWinAmount.toLocaleString()}
                </div>
              </div>
            )}
          </div>

          {/* Status Message Strip */}
          <div className="bg-[#0b141e] border border-gray-800 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <p
              className={`text-sm sm:text-base font-semibold ${
                lastWinAmount > 0 ? 'text-brand-gold' : 'text-brand-light'
              }`}
            >
              {message}
            </p>
            <div className="flex items-center gap-3 text-xs sm:text-sm font-bold tabular-nums">
              {boostMultiplierActive && (
                <span className="text-brand-gold bg-[#1b2b27] border border-brand-gold/60 px-2 py-0.5 rounded">
                  2× Boost Active
                </span>
              )}
              <span className="text-brand-teal">Pot Tier: {activePotMultiplier}×</span>
              <span className="text-brand-gold">Last Win: +{lastWinAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right Side Jackpot Ladder & Utility Controls */}
        <aside className="lg:col-span-3 bg-[#0c1620] rounded-xl border border-[#d69e2e]/50 p-4 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
              <h3 className="text-sm font-display font-bold text-brand-gold tracking-wide">
                MOUNTAIN PAYOUTS
              </h3>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="text-xs font-semibold text-gray-300 hover:text-brand-light px-2 py-1 rounded bg-gray-800 border border-gray-700 whitespace-nowrap"
              >
                {muted ? 'Sound: Off' : 'Sound: On'}
              </button>
            </div>

            <div className="mt-3 divide-y divide-gray-800/80">
              {ladderRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-gray-200">{row.label}</span>
                  <span className={`text-sm sm:text-base font-extrabold tabular-nums ${row.accent}`}>
                    {(bet * row.mult).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#12222c] border border-gray-700/70 p-3 text-xs text-gray-300 space-y-1.5">
            <div className="font-bold text-brand-teal">How Ways Pay</div>
            <p className="leading-relaxed">
              Match 3–6 adjacent symbols left-to-right across 1,215 ways. Turtles act as Wilds; 10
              Wild Rice orbs trigger 5 Super Free Spins at 2×.
            </p>
          </div>
        </aside>
      </div>

      {/* Bottom Casino Control Deck */}
      <div className="mt-4 bg-[#0b131c] border border-gray-800 rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-gray-400">BET</span>
          <button
            type="button"
            onClick={() => handleBetChange(-10)}
            disabled={spinning || bet <= 10}
            className="w-10 h-10 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-xl font-bold text-brand-light border border-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            aria-label="Decrease Bet"
          >
            -
          </button>
          <span className="text-2xl font-display font-extrabold w-16 text-center text-brand-gold tabular-nums">
            {bet}
          </span>
          <button
            type="button"
            onClick={() => handleBetChange(10)}
            disabled={spinning || bet >= 200}
            className="w-10 h-10 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-xl font-bold text-brand-light border border-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            aria-label="Increase Bet"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setAutoSpin((a) => !a)}
            disabled={!autoSpin && coins < bet && freeSpinsLeft === 0}
            className={`px-5 py-3.5 rounded-lg font-bold text-sm transition-all duration-150 whitespace-nowrap shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal ${
              autoSpin
                ? 'bg-brand-gold text-brand-dark border-brand-gold shadow-md'
                : 'bg-gray-800 text-gray-200 border-gray-700 hover:bg-gray-700 disabled:opacity-40'
            }`}
          >
            {autoSpin ? 'STOP AUTO' : 'AUTO SPIN'}
          </button>

          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || (coins < bet && freeSpinsLeft === 0)}
            className="flex-1 sm:flex-initial bg-gradient-to-r from-brand-gold via-[#ecc94b] to-brand-teal text-brand-dark font-display font-extrabold text-xl px-10 py-3.5 rounded-lg shadow-lg hover:brightness-105 active:scale-[0.99] transition-all duration-150 disabled:from-gray-600 disabled:to-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            aria-label={spinning ? 'Spinning...' : 'Spin Reels'}
          >
            {spinning
              ? 'SPINNING...'
              : freeSpinsLeft > 0
                ? `FREE SPIN (${freeSpinsLeft})`
                : 'SPIN'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Slots;
