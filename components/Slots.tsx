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
import {
  playSpinStart,
  playCascadeHit,
  playDrumBeat,
  playBonusSound,
  playBigWinSound,
  playJackpotSound,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../services/tricksterAudio';

interface SlotsProps {
  coins: number;
  updateCoins: (amount: number) => void;
  boostMultiplierActive?: boolean;
  bonusFreeSpins?: number;
  onConsumeBonusFreeSpins?: () => number;
  onSpinComplete?: (betAmount: number, winAmount: number, triggeredFeature: boolean) => void;
}

interface ReelCell {
  instanceId: string;
  symbol: SlotSymbol;
  dropDistance: number;
}

let classicCellSeq = 0;
function nextClassicId(): string {
  classicCellSeq += 1;
  return `cl-${Date.now()}-${classicCellSeq}`;
}

const getRandomSymbol = (): SlotSymbol => {
  const key = REEL_SYMBOLS_KEYS[Math.floor(Math.random() * REEL_SYMBOLS_KEYS.length)];
  return SLOT_SYMBOLS[key];
};

const makeCell = (symbol: SlotSymbol, dropDistance = 0): ReelCell => ({
  instanceId: nextClassicId(),
  symbol,
  dropDistance,
});

const generateRandomReelColumn = (dropDistance = 0): ReelCell[] => {
  return Array.from({ length: REEL_VISUAL_SIZE }, () => makeCell(getRandomSymbol(), dropDistance));
};

function applyCascadeToColumns(
  currentReels: ReelCell[][],
  winningCoordSet: Set<string>
): ReelCell[][] {
  return currentReels.map((colCells, colIdx) => {
    const surviving: { cell: ReelCell; fromRow: number }[] = [];
    for (let r = REEL_VISUAL_SIZE - 1; r >= 0; r--) {
      if (!winningCoordSet.has(`${colIdx},${r}`)) {
        surviving.push({ cell: colCells[r], fromRow: r });
      }
    }

    const removedCount = REEL_VISUAL_SIZE - surviving.length;
    if (removedCount === 0) {
      return colCells.map((cell) => ({ ...cell, dropDistance: 0 }));
    }

    const nextCol: ReelCell[] = new Array(REEL_VISUAL_SIZE);
    let targetRow = REEL_VISUAL_SIZE - 1;
    for (const item of surviving) {
      const dropDistance = targetRow - item.fromRow;
      nextCol[targetRow] = {
        ...item.cell,
        instanceId: dropDistance > 0 ? nextClassicId() : item.cell.instanceId,
        dropDistance,
      };
      targetRow -= 1;
    }

    while (targetRow >= 0) {
      nextCol[targetRow] = makeCell(getRandomSymbol(), removedCount);
      targetRow -= 1;
    }

    return nextCol;
  });
}

const Slots: React.FC<SlotsProps> = ({
  coins,
  updateCoins,
  boostMultiplierActive = false,
  bonusFreeSpins = 0,
  onConsumeBonusFreeSpins,
  onSpinComplete,
}) => {
  const [reels, setReels] = useState<ReelCell[][]>(() =>
    Array.from({ length: NUM_REELS }, () => generateRandomReelColumn(0))
  );
  const [bet, setBet] = useState<number>(20);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [reelSpinning, setReelSpinning] = useState<boolean[]>(Array(NUM_REELS).fill(false));
  const [reelStopBounce, setReelStopBounce] = useState<boolean[]>(Array(NUM_REELS).fill(false));
  const [message, setMessage] = useState<string>('Place your bet and spin the Mountain Reels.');
  const [winningCoords, setWinningCoords] = useState<Set<string>>(new Set());
  const [vanishingCoords, setVanishingCoords] = useState<Set<string>>(new Set());

  const [multiplier, setMultiplier] = useState<number>(1);
  const [isBigWin, setIsBigWin] = useState<boolean>(false);
  const [isEpicWin, setIsEpicWin] = useState<boolean>(false);
  const [isJackpot, setIsJackpot] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [lastWinAmount, setLastWinAmount] = useState<number>(0);

  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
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

  const sleep = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      const id = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== id);
        resolve();
      }, ms);
      timersRef.current.push(id);
    });
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      if (isMountedRef.current) fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const activePotMultiplier = bet >= 50 ? 5 : bet >= 30 ? 3 : bet >= 10 ? 2 : 1;

  const evaluateCascade = useCallback(
    (currentReels: ReelCell[][], currentBet: number, winMultiplier: number) => {
      let totalWinnings = 0;
      const winSummaryMap = new Map<string, number>();
      const winningCoordSet = new Set<string>();
      let foundJackpot = false;
      let wildRiceCount = 0;

      for (let col = 0; col < NUM_REELS; col++) {
        for (let row = 0; row < REEL_VISUAL_SIZE; row++) {
          if (currentReels[col][row].symbol.name === SLOT_SYMBOLS.RICE.name) {
            wildRiceCount += 1;
          }
        }
      }

      PAYLINES.forEach((line) => {
        if (line.length < 3) return;
        const symbolsOnLine = line.map(([col, row]) => currentReels[col][row].symbol);

        if (
          symbolsOnLine.length === NUM_REELS &&
          symbolsOnLine.every((s) => s.name === SLOT_SYMBOLS.TURTLE.name)
        ) {
          const jackpotWin = currentBet * PAYOUTS.TURTLE_JACKPOT[6] * winMultiplier;
          totalWinnings += jackpotWin;
          winSummaryMap.set(
            'Turtle Grand Jackpot',
            (winSummaryMap.get('Turtle Grand Jackpot') || 0) + jackpotWin
          );
          line.forEach(([c, r]) => winningCoordSet.add(`${c},${r}`));
          foundJackpot = true;
          return;
        }

        const primarySymbol = symbolsOnLine[0];
        if (!primarySymbol) return;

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

        if (
          matchCount >= 5 &&
          matchedCoords.every(([c, r]) => currentReels[c][r].symbol.name === SLOT_SYMBOLS.TURTLE.name)
        ) {
          const jackpotKey = matchCount === 6 ? 6 : 5;
          const winAmount = currentBet * PAYOUTS.TURTLE_JACKPOT[jackpotKey] * winMultiplier;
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
            const winAmount = currentBet * multiplier * winMultiplier;
            totalWinnings += winAmount;
            winSummaryMap.set(
              resolvedSymbol.name,
              (winSummaryMap.get(resolvedSymbol.name) || 0) + winAmount
            );
            matchedCoords.forEach(([c, r]) => winningCoordSet.add(`${c},${r}`));
          }
        }
      });

      if (totalWinnings > 0 && !foundJackpot && winSummaryMap.size > 0) {
        totalWinnings = Math.min(totalWinnings, currentBet * 400 * winMultiplier);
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

  const handleSpin = useCallback(async () => {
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
    setVanishingCoords(new Set());
    setMultiplier(1);
    setIsBigWin(false);
    setIsEpicWin(false);
    setIsJackpot(false);
    setShowConfetti(false);
    setLastWinAmount(0);
    setMessage(isFreeSpin ? 'Super Free Spin active (2× Base)...' : 'Spinning Mountain Reels...');
    playSpinStart(muted);

    let currentReels: ReelCell[][] = Array.from({ length: NUM_REELS }, () =>
      generateRandomReelColumn(0)
    );

    const baseMult = (isFreeSpin ? 2 : 1) * (boostMultiplierActive ? 2 : 1);
    const preliminary = evaluateCascade(currentReels, bet, baseMult);
    if (preliminary.totalWinnings === 0 && Math.random() < 0.36) {
      const guaranteedSymbols = [
        SLOT_SYMBOLS.STRAWBERRY,
        SLOT_SYMBOLS.BEAR_PAW,
        SLOT_SYMBOLS.CEDAR,
        SLOT_SYMBOLS.EAGLE_FEATHER,
      ];
      const chosen = guaranteedSymbols[Math.floor(Math.random() * guaranteedSymbols.length)];
      currentReels[0][2] = makeCell(chosen, 0);
      currentReels[1][2] = makeCell(chosen, 0);
      currentReels[2][2] = makeCell(Math.random() < 0.45 ? SLOT_SYMBOLS.TURTLE : chosen, 0);
    }

    const baseDuration = 620;
    const stagger = 120;

    for (let col = 0; col < NUM_REELS; col++) {
      scheduleTimer(() => {
        setReels((prev) => {
          const next = [...prev];
          next[col] = currentReels[col];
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

    await sleep(baseDuration + (NUM_REELS - 1) * stagger + 170);
    if (!isMountedRef.current) return;
    setReelStopBounce(Array(NUM_REELS).fill(false));

    // Avalanche Cascade Loop with Progressive Win Multiplier
    let stepCascadeMult = 1;
    let totalSpinWin = 0;
    let triggeredFeature = isFreeSpin;
    let bonusTriggeredThisSpin = false;
    let anyJackpot = false;

    let result = evaluateCascade(currentReels, bet, baseMult * stepCascadeMult);
    if (result.wildRiceCount >= 3) {
      setFreeSpinsLeft((fs) => fs + 5);
      triggeredFeature = true;
      bonusTriggeredThisSpin = true;
    }
    if (result.wildRiceCount > 0) {
      setOrbCharge((prev) => {
        const updated = prev + result.wildRiceCount;
        if (updated >= 10) {
          setFreeSpinsLeft((fs) => fs + 5);
          triggeredFeature = true;
          bonusTriggeredThisSpin = true;
          return updated - 10;
        }
        return updated;
      });
    }

    if (bonusTriggeredThisSpin) {
      playBonusSound(muted);
    }

    while (result.totalWinnings > 0 && result.winningCoordSet.size > 0) {
      if (!isMountedRef.current) return;

      const totalMult = baseMult * stepCascadeMult;
      setWinningCoords(result.winningCoordSet);
      totalSpinWin += result.totalWinnings;
      setLastWinAmount(totalSpinWin);
      updateCoins(result.totalWinnings);
      playCascadeHit(
        muted,
        result.foundJackpot ? 5 : Math.min(5, stepCascadeMult + (result.totalWinnings >= bet * 20 ? 1 : 0))
      );

      if (result.foundJackpot) {
        anyJackpot = true;
        setIsJackpot(true);
        setShowConfetti(true);
        playJackpotSound(muted);
        setMessage(`GRAND JACKPOT! Won ${totalSpinWin.toLocaleString()} coins!`);
        scheduleTimer(() => setShowConfetti(false), 5000);
      } else {
        setMessage(
          stepCascadeMult > 1
            ? `${totalMult}× Avalanche Cascade! ${result.winMessages.join(' · ')}`
            : `${totalMult > 1 ? `${totalMult}× Win · ` : ''}${result.winMessages.join(' · ')}`
        );
      }

      if (stepCascadeMult >= 2) {
        triggeredFeature = true;
      }

      await sleep(450);
      if (!isMountedRef.current) return;

      // Vanish matched symbols
      setVanishingCoords(result.winningCoordSet);
      await sleep(290);
      if (!isMountedRef.current) return;

      // Cascade drop surviving + new symbols and increment multiplier by 1x
      setWinningCoords(new Set());
      setVanishingCoords(new Set());
      currentReels = applyCascadeToColumns(currentReels, result.winningCoordSet);
      stepCascadeMult += 1;
      setMultiplier((prev) => prev + 1);
      setReels(currentReels);

      await sleep(480);
      if (!isMountedRef.current) return;

      result = evaluateCascade(currentReels, bet, baseMult * stepCascadeMult);
    }

    if (!isMountedRef.current) return;

    if (totalSpinWin > 0) {
      if (!anyJackpot) {
        if (totalSpinWin >= bet * 50) {
          setIsEpicWin(true);
          playBigWinSound(muted);
          setMessage(`Epic Avalanche! Won ${totalSpinWin.toLocaleString()} coins!`);
        } else if (totalSpinWin >= bet * 15) {
          setIsBigWin(true);
          playBigWinSound(muted);
          setMessage(`Big Win! Won ${totalSpinWin.toLocaleString()} coins!`);
        } else {
          setMessage(`Spin complete — won ${totalSpinWin.toLocaleString()} coins!`);
        }
      }
    } else if (result.wildRiceCount >= 3) {
      setMessage('3+ Wild Rice Scatters! Awarded 5 Super Free Spins!');
    } else {
      setMessage('Spin complete — try again or raise your bet for higher pots.');
    }

    onSpinComplete?.(isFreeSpin ? 0 : bet, totalSpinWin, triggeredFeature);
    setMultiplier(1);
    setSpinning(false);
  }, [
    spinning,
    freeSpinsLeft,
    coins,
    bet,
    muted,
    boostMultiplierActive,
    evaluateCascade,
    scheduleTimer,
    sleep,
    updateCoins,
    onSpinComplete,
  ]);

  useEffect(() => {
    handleSpinRef.current = () => {
      void handleSpin();
    };
  }, [handleSpin]);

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

  const baseActiveMultiplier = (freeSpinsLeft > 0 ? 2 : 1) * (boostMultiplierActive ? 2 : 1);
  const totalLiveMultiplier = multiplier * baseActiveMultiplier;

  return (
    <div
      className={`max-w-7xl mx-auto rounded-2xl p-3 sm:p-5 shadow-2xl border-2 border-[#d69e2e]/80 bg-gradient-to-b from-[#2b1a10] via-[#1c110b] to-[#120b07] relative overflow-hidden ${
        isJackpot ? 'ring-4 ring-brand-gold' : ''
      }`}
    >
      {showConfetti && <Confetti />}
      {isJackpot && <JackpotCrown />}

      {/* Top Cabinet Header: Treasure Pots + Super Free Spins Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mb-3">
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

      {/* Win Multiplier Cascade Bar */}
      <div className="mb-3 bg-[#0b141e] border border-gray-800 rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
            Cascade Multiplier:
          </span>
          <span
            className={`text-base font-display font-extrabold tabular-nums ${
              multiplier > 1 ? 'text-brand-gold' : 'text-brand-teal'
            }`}
          >
            {multiplier}x
          </span>
          {boostMultiplierActive && (
            <span className="text-xs font-extrabold text-brand-gold bg-[#1b2b27] border border-brand-gold/60 px-2 py-0.5 rounded">
              2× Spirit Boost
            </span>
          )}
          {freeSpinsLeft > 0 && (
            <span className="text-xs font-extrabold text-brand-teal bg-[#0e2226] border border-brand-teal/60 px-2 py-0.5 rounded">
              2× Free Spin
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 tabular-nums">
          {[1, 2, 3, 4, 5].map((step) => {
            const isCurrent = multiplier === step || (step === 5 && multiplier >= 5);
            const isPassed = multiplier > step;
            const displayMult =
              step === 5 && multiplier > 5
                ? multiplier * baseActiveMultiplier
                : step * baseActiveMultiplier;
            return (
              <div
                key={step}
                className={`px-2.5 py-1 rounded-md text-xs font-extrabold border transition-transform duration-150 ${
                  isCurrent
                    ? 'bg-brand-gold text-brand-dark border-brand-gold scale-110 shadow'
                    : isPassed
                      ? 'bg-[#172a25] text-brand-teal border-brand-teal/50'
                      : 'bg-gray-900 text-gray-400 border-gray-800'
                }`}
              >
                {displayMult}x
              </div>
            );
          })}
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
                    {reel.map((cell, rowIndex) => {
                      const coordKey = `${reelIndex},${rowIndex}`;
                      const isWinning = !isColSpinning && winningCoords.has(coordKey);
                      const isVanishing = !isColSpinning && vanishingCoords.has(coordKey);
                      const shouldCascadeDrop =
                        !isColSpinning && cell.dropDistance > 0 && !isVanishing;
                      const isWild = cell.symbol.name === SLOT_SYMBOLS.TURTLE.name;
                      const isScatter = cell.symbol.name === SLOT_SYMBOLS.RICE.name;

                      return (
                        <div
                          key={cell.instanceId}
                          style={
                            shouldCascadeDrop
                              ? ({
                                  '--drop-rows': cell.dropDistance,
                                  animationDelay: `${reelIndex * 30}ms`,
                                } as React.CSSProperties)
                              : undefined
                          }
                          className={`w-full h-full rounded-lg p-1 flex items-center justify-center relative overflow-hidden border transition-all duration-200 ${
                            isVanishing
                              ? 'animate-cascade-vanish'
                              : shouldCascadeDrop
                                ? 'animate-cascade-drop'
                                : ''
                          } ${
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
                          aria-label={cell.symbol.name}
                        >
                          <cell.symbol.icon className="w-full h-full max-w-[68px] max-h-[68px]" />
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
              <span className="text-brand-teal">Multiplier: {totalLiveMultiplier}×</span>
              <span className="text-gray-400">·</span>
              <span className="text-brand-teal">Pot Tier: {activePotMultiplier}×</span>
              <span className="text-gray-400">·</span>
              <span className="text-brand-gold">Win: +{lastWinAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right Side Jackpot Ladder & Utility Controls */}
        <aside className="lg:col-span-3 bg-[#0c1620] rounded-xl border border-[#d69e2e]/50 p-4 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-gray-800 pb-2.5">
              <h3 className="text-sm font-display font-bold text-brand-gold tracking-wide">
                MOUNTAIN PAYOUTS
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMusicEnabled((m) => !m)}
                  className={`text-xs font-semibold px-2 py-1 rounded border whitespace-nowrap transition-colors ${
                    musicEnabled && !muted
                      ? 'bg-[#172a25] text-brand-teal border-brand-teal/60'
                      : 'bg-gray-800 text-gray-300 border-gray-700 hover:text-brand-light'
                  }`}
                >
                  {musicEnabled && !muted ? 'Music: On' : 'Music: Off'}
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="text-xs font-semibold text-gray-300 hover:text-brand-light px-2 py-1 rounded bg-gray-800 border border-gray-700 whitespace-nowrap"
                >
                  {muted ? 'SFX: Off' : 'SFX: On'}
                </button>
              </div>
            </div>

            <div className="mt-3 divide-y divide-gray-800/80">
              {ladderRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-gray-200">{row.label}</span>
                  <span className={`text-sm sm:text-base font-extrabold tabular-nums ${row.accent}`}>
                    {(bet * row.mult * totalLiveMultiplier).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#12222c] border border-gray-700/70 p-3 text-xs text-gray-300 space-y-1.5">
            <div className="font-bold text-brand-teal">Avalanche Cascades</div>
            <p className="leading-relaxed">
              Winning symbols vanish as new symbols drop from above, boosting your Win Multiplier on
              every consecutive cascade!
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
            onClick={() => void handleSpin()}
            disabled={spinning || (coins < bet && freeSpinsLeft === 0)}
            className="flex-1 sm:flex-initial bg-gradient-to-r from-brand-gold via-[#ecc94b] to-brand-teal text-brand-dark font-display font-extrabold text-xl px-10 py-3.5 rounded-lg shadow-lg hover:brightness-105 active:scale-[0.99] transition-all duration-150 disabled:from-gray-600 disabled:to-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            aria-label={spinning ? 'Spinning...' : 'Spin Reels'}
          >
            {spinning
              ? 'CASCADING...'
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
