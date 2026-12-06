import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  TricksterGameEngine,
  TRICKSTER_SYMBOLS,
  type GridCell,
  type ModifierEvent,
} from '../engine/TricksterGameEngine';
import {
  OralTraditionSystem,
  ORAL_TRADITION_CODEX,
  type CodexPersistenceState,
  type OralTraditionEntry,
} from '../engine/OralTraditionSystem';
import { TricksterSymbolArt } from './TricksterIcons';
import TricksterCodexModal from './TricksterCodexModal';
import {
  playSpinStart,
  playCascadeHit,
  playCoyoteShuffleSound,
  playNanabozhoShimmer,
  playBonusSound,
  playBigWinSound,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../services/tricksterAudio';

interface TricksterSlotsProps {
  coins: number;
  updateCoins: (amount: number) => void;
  boostMultiplierActive?: boolean;
  onSpinComplete?: (betAmount: number, winAmount: number, triggeredFeature: boolean) => void;
}

type SpinPhase = 'idle' | 'spinning' | 'evaluating' | 'modifier' | 'cascading';

const TricksterSlots: React.FC<TricksterSlotsProps> = ({
  coins,
  updateCoins,
  boostMultiplierActive = false,
  onSpinComplete,
}) => {
  const engineRef = useRef<TricksterGameEngine>(new TricksterGameEngine(3, 5));
  const oralSystemRef = useRef<OralTraditionSystem>(new OralTraditionSystem());
  const isMountedRef = useRef<boolean>(true);
  const timersRef = useRef<number[]>([]);

  const [grid, setGrid] = useState<GridCell[][]>(() => engineRef.current.generateGrid());
  const [bet, setBet] = useState<number>(10);
  const [phase, setPhase] = useState<SpinPhase>('idle');
  const [cascadeMultiplier, setCascadeMultiplier] = useState<number>(1);
  const [spinWin, setSpinWin] = useState<number>(0);
  const [matchedCoords, setMatchedCoords] = useState<Set<string>>(new Set());
  const [vanishingCoords, setVanishingCoords] = useState<Set<string>>(new Set());
  const [modifierBanner, setModifierBanner] = useState<ModifierEvent | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Match 3+ symbols across a row to trigger avalanche cascades.'
  );
  const [teachingMoment, setTeachingMoment] = useState<{
    entry: OralTraditionEntry;
    isNewlyUnlocked: boolean;
  } | null>(null);
  const [codexState, setCodexState] = useState<CodexPersistenceState>(() =>
    oralSystemRef.current.getState()
  );
  const [showCodex, setShowCodex] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);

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

  const sleep = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      const id = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== id);
        resolve();
      }, ms);
      timersRef.current.push(id);
    });
  }, []);

  const handleBetChange = (delta: number) => {
    if (phase !== 'idle') return;
    setBet((prev) => Math.max(10, Math.min(100, prev + delta)));
  };

  const handleSpin = async () => {
    if (phase !== 'idle') return;
    if (coins < bet) {
      setStatusMessage('Not enough coins. Claim your Daily Reward or lower your bet.');
      return;
    }

    const engine = engineRef.current;
    const oralSystem = oralSystemRef.current;

    updateCoins(-bet);
    engine.resetMultiplier();
    setCascadeMultiplier(1);
    setSpinWin(0);
    setMatchedCoords(new Set());
    setVanishingCoords(new Set());
    setModifierBanner(null);
    setStatusMessage('Spinning the 5×3 Trickster reels...');
    setPhase('spinning');
    playSpinStart(muted);

    let currentGrid = engine.generateGrid();
    setGrid(currentGrid);
    await sleep(420);
    if (!isMountedRef.current) return;

    // 1. Check Nanabozho Transformation modifier before evaluating cascades
    let activeModifier: ModifierEvent | null = null;
    const transformResult = engine.tryNanabozhoTransform(currentGrid);
    if (transformResult.event) {
      activeModifier = transformResult.event;
      currentGrid = transformResult.grid;
      setGrid(currentGrid);
      setModifierBanner(activeModifier);
      setStatusMessage(activeModifier.description);
      setPhase('modifier');
      playNanabozhoShimmer(muted);
      playBonusSound(muted);

      const triggered = oralSystem.recordEvent(activeModifier.type);
      if (triggered) {
        setTeachingMoment(triggered);
        setCodexState(oralSystem.getState());
      }
      await sleep(750);
      if (!isMountedRef.current) return;
    }

    // 2. Evaluate initial cascade matches
    let multiplier = 1;
    let totalAccumulatedWin = 0;
    let matches = engine.evaluateCascade(currentGrid, bet, multiplier);

    // 3. If no matches on initial spin, check Coyote Second-Chance Shuffle
    if (matches.length === 0) {
      const shuffleResult = engine.tryCoyoteShuffle(currentGrid);
      if (shuffleResult.event) {
        activeModifier = shuffleResult.event;
        currentGrid = shuffleResult.grid;
        setGrid(currentGrid);
        setModifierBanner(activeModifier);
        setStatusMessage(activeModifier.description);
        setPhase('modifier');
        playCoyoteShuffleSound(muted);
        playBonusSound(muted);

        const triggered = oralSystem.recordEvent(activeModifier.type);
        if (triggered) {
          setTeachingMoment(triggered);
          setCodexState(oralSystem.getState());
        }
        await sleep(750);
        if (!isMountedRef.current) return;

        matches = engine.evaluateCascade(currentGrid, bet, multiplier);
      }
    }

    // 4. Cascade avalanche loop
    const boostMult = boostMultiplierActive ? 2 : 1;
    let highestMultiplier = 1;
    while (matches.length > 0) {
      if (!isMountedRef.current) return;

      highestMultiplier = Math.max(highestMultiplier, multiplier);
      const coordsSet = new Set<string>();
      let stepPayout = 0;
      matches.forEach((m) => {
        stepPayout += m.payout * boostMult;
        m.coords.forEach(([r, c]) => coordsSet.add(`${r},${c}`));
      });

      setPhase('evaluating');
      setMatchedCoords(coordsSet);
      totalAccumulatedWin += stepPayout;
      setSpinWin(totalAccumulatedWin);
      updateCoins(stepPayout);
      playCascadeHit(muted, multiplier);

      const matchSummary = matches
        .map((m) => `${m.symbol.name} (+${m.payout * boostMult})`)
        .join(' · ');
      setStatusMessage(
        multiplier > 1
          ? `${multiplier}× Avalanche Cascade: ${matchSummary}`
          : `Matched: ${matchSummary}`
      );

      const triggered = oralSystem.resolveTriggerFromMatches(matches, multiplier, null);
      if (triggered) {
        setTeachingMoment(triggered);
        setCodexState(oralSystem.getState());
      }

      await sleep(460);
      if (!isMountedRef.current) return;

      // Vanish winning symbols before dropping replacements
      setVanishingCoords(coordsSet);
      await sleep(280);
      if (!isMountedRef.current) return;

      // Drop surviving symbols and refill from top
      setMatchedCoords(new Set());
      setVanishingCoords(new Set());
      setPhase('cascading');
      currentGrid = engine.applyAvalanche(currentGrid, matches);
      multiplier = engine.incrementMultiplier();
      setCascadeMultiplier(multiplier);
      setGrid(currentGrid);

      await sleep(460);
      if (!isMountedRef.current) return;

      matches = engine.evaluateCascade(currentGrid, bet, multiplier);
    }

    if (!isMountedRef.current) return;
    setPhase('idle');
    setCascadeMultiplier(1);
    onSpinComplete?.(bet, totalAccumulatedWin, Boolean(activeModifier || highestMultiplier >= 2));

    if (totalAccumulatedWin > 0) {
      if (totalAccumulatedWin >= bet * 15) {
        playBigWinSound(muted);
        setStatusMessage(
          `Big Win! Won ${totalAccumulatedWin.toLocaleString()} coins!`
        );
      } else {
        setStatusMessage(
          `Spin complete — won ${totalAccumulatedWin.toLocaleString()} coins!`
        );
      }
    } else {
      setStatusMessage('No match this round. Coyote watches for the next turn.');
    }
  };

  const progressPercent = Math.round(
    (codexState.unlockedIds.length / ORAL_TRADITION_CODEX.length) * 100
  );

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: 5x3 Avalanche Slot Board */}
      <section className="lg:col-span-8 bg-gradient-to-b from-[#2b1a10] via-[#1c110b] to-[#120b07] rounded-2xl p-4 sm:p-6 shadow-2xl border-2 border-[#d69e2e]/80 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-display font-bold text-brand-light">Trickster Wisdom Slots</h2>
            <p className="text-xs sm:text-sm text-gray-300 mt-0.5">
              5×3 Avalanche Grid · Coyote Wild · Nanabozho Scatter
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMusicEnabled((m) => !m)}
              aria-label={musicEnabled && !muted ? 'Turn off background music' : 'Turn on background music'}
              className={`px-3 py-2 rounded-lg text-sm font-semibold border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal ${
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
              aria-label={muted ? 'Unmute game sound effects' : 'Mute game sound effects'}
              className="px-3 py-2 rounded-lg bg-[#0c1620] hover:bg-gray-800 text-sm font-semibold text-gray-200 border border-gray-700 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            >
              {muted ? 'SFX: Off' : 'SFX: On'}
            </button>
            <button
              type="button"
              onClick={() => setShowCodex(true)}
              className="px-4 py-2 rounded-lg bg-[#0c1620] hover:bg-gray-800 text-sm font-semibold text-brand-teal border border-brand-teal/60 transition-colors duration-150 whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            >
              Codex ({codexState.unlockedIds.length}/{ORAL_TRADITION_CODEX.length})
            </button>
          </div>
        </div>

        {/* Modifier Banner when Coyote or Nanabozho alters the board */}
        {modifierBanner && (
          <div
            className="rounded-lg bg-[#162925] border border-brand-gold/80 px-4 py-3 flex items-center justify-between gap-3"
            role="status"
          >
            <div>
              <p className="text-sm font-bold text-brand-gold">{modifierBanner.title}</p>
              <p className="text-xs text-gray-200">{modifierBanner.description}</p>
            </div>
            <span className="text-xs font-semibold text-brand-gold shrink-0">Active</span>
          </div>
        )}

        {/* Win Multiplier Trail */}
        <div className="bg-[#0b141e] border border-gray-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
              Win Multiplier
            </span>
            {boostMultiplierActive && (
              <span className="text-xs font-extrabold text-brand-gold bg-[#1b2b27] border border-brand-gold/60 px-2 py-0.5 rounded">
                2× Spirit Boost
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 tabular-nums">
            {[1, 2, 3, 4, 5].map((step) => {
              const isCurrent = cascadeMultiplier === step || (step === 5 && cascadeMultiplier >= 5);
              const isPassed = cascadeMultiplier > step;
              const effectiveMult = step * (boostMultiplierActive ? 2 : 1);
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
                  {step === 5 && cascadeMultiplier > 5 ? `${cascadeMultiplier * (boostMultiplierActive ? 2 : 1)}×` : `${effectiveMult}×`}
                </div>
              );
            })}
          </div>
        </div>

        {/* 5x3 Reels Container */}
        <div
          id="reels-container"
          className="grid grid-cols-5 gap-2 sm:gap-3 bg-[#070f17] p-3 sm:p-4 rounded-xl border-2 border-brand-gold/70 shadow-inner overflow-hidden"
          role="region"
          aria-label="Trickster Wisdom 5 by 3 Slot Grid"
        >
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const coordKey = `${r},${c}`;
              const isMatched = matchedCoords.has(coordKey);
              const isVanishing = vanishingCoords.has(coordKey);
              const isWild = cell.id === 'coyote';
              const isScatter = cell.id === 'nanabozho';
              const shouldCascadeDrop = (cell.dropDistance || 0) > 0 && !isVanishing;

              return (
                <div
                  key={cell.instanceId}
                  style={
                    shouldCascadeDrop
                      ? ({
                          '--drop-rows': cell.dropDistance,
                          animationDelay: `${c * 35}ms`,
                        } as React.CSSProperties)
                      : undefined
                  }
                  className={`min-h-[96px] sm:min-h-[118px] rounded-xl p-2 flex flex-col items-center justify-center gap-1 relative overflow-hidden border transition-all duration-200 ${
                    isVanishing
                      ? 'animate-cascade-vanish'
                      : shouldCascadeDrop
                        ? 'animate-cascade-drop'
                        : ''
                  } ${
                    isMatched
                      ? 'bg-[#2a220b] border-2 border-brand-gold scale-[1.03] shadow-lg z-10'
                      : isWild
                        ? 'bg-[#102420] border-brand-gold/60'
                        : isScatter
                          ? 'bg-[#0e2226] border-brand-teal/60'
                          : 'bg-[#111c28] border-gray-800'
                  }`}
                >
                  <TricksterSymbolArt
                    id={cell.id}
                    className={`w-12 h-12 sm:w-14 sm:h-14 transition-transform duration-200 ${
                      isMatched ? 'scale-110' : ''
                    }`}
                  />
                  <span className="text-[11px] sm:text-xs font-semibold text-brand-light text-center leading-tight">
                    {cell.name}
                  </span>
                  {(isWild || isScatter || cell.transformedFrom) && (
                    <span
                      className={`px-1.5 rounded text-[9px] font-extrabold tracking-wide leading-tight ${
                        isWild ? 'bg-brand-gold text-brand-dark' : 'bg-brand-teal text-brand-dark'
                      }`}
                    >
                      {cell.transformedFrom ? 'TRANSFORMED' : isWild ? 'WILD' : 'SCATTER'}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Cascade Multiplier & Spin Status Bar */}
        <div className="bg-gray-800/90 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-gray-700">
          <p className="text-sm font-medium text-brand-light">{statusMessage}</p>
          <div className="flex items-center gap-4 text-sm font-bold tabular-nums shrink-0">
            <span className="text-brand-teal">
              Win Multiplier: {cascadeMultiplier * (boostMultiplierActive ? 2 : 1)}×
            </span>
            <span className="text-brand-gold">Win: +{spinWin.toLocaleString()}</span>
          </div>
        </div>

        {/* Bet & Spin Controls */}
        <div className="bg-gray-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-300">Bet</span>
            <button
              type="button"
              onClick={() => handleBetChange(-10)}
              disabled={phase !== 'idle' || bet <= 10}
              aria-label="Decrease Bet"
              className="w-10 h-10 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-xl font-bold text-brand-light transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            >
              -
            </button>
            <span className="text-2xl font-bold text-brand-light w-16 text-center tabular-nums">
              {bet}
            </span>
            <button
              type="button"
              onClick={() => handleBetChange(10)}
              disabled={phase !== 'idle' || bet >= 100}
              aria-label="Increase Bet"
              className="w-10 h-10 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-xl font-bold text-brand-light transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleSpin}
            disabled={phase !== 'idle' || coins < bet}
            className="w-full sm:w-auto px-10 py-3.5 rounded-lg bg-gradient-to-r from-brand-green to-brand-teal text-brand-dark font-bold text-lg hover:brightness-105 active:scale-[0.99] transition-all duration-150 disabled:from-gray-600 disabled:to-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            {phase === 'idle' ? 'Spin Reels' : 'Cascading...'}
          </button>
        </div>
      </section>

      {/* Right Column: Oral Tradition Teaching Moment & Payout Guide */}
      <aside className="lg:col-span-4 flex flex-col gap-5">
        {/* Narrative Progress & Teaching Moment */}
        <div className="bg-brand-dark rounded-2xl p-5 shadow-xl border border-gray-700">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-300 tabular-nums">
            <span>Oral Tradition Progress</span>
            <span>
              {codexState.unlockedIds.length}/{ORAL_TRADITION_CODEX.length} ({progressPercent}%)
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-gray-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-teal to-brand-gold transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="mt-5 pt-4 border-t border-gray-700">
            {teachingMoment ? (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-brand-teal">
                  {teachingMoment.entry.language} ·{' '}
                  {teachingMoment.isNewlyUnlocked ? 'New Codex Entry Unlocked' : 'Teaching Moment'}
                </div>
                <h3 className="text-xl font-bold text-brand-light">
                  {teachingMoment.entry.term}{' '}
                  <span className="text-sm font-normal text-gray-300">
                    ({teachingMoment.entry.meaning})
                  </span>
                </h3>
                <p className="text-xs text-brand-gold">
                  Pronunciation: <span className="font-semibold">{teachingMoment.entry.phonetic}</span>
                </p>
                <p className="text-sm text-gray-200 leading-relaxed">
                  {teachingMoment.entry.storyFragment}
                </p>
                <p className="text-xs text-gray-400 pt-2 border-t border-gray-800">
                  {teachingMoment.entry.culturalNote}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-brand-light">Story &amp; Language Layer</h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Winning combinations, cascade streaks, and Trickster modifiers unlock Lakota,
                  Ojibwemowin, and Cree language teachings with phonetic pronunciations in your
                  persistent Codex.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Symbol Paytable & Modifiers */}
        <div className="bg-brand-dark rounded-2xl p-5 shadow-xl border border-gray-700">
          <h3 className="text-base font-bold text-brand-light mb-3">
            Symbols &amp; Trickster Rules
          </h3>
          <div className="divide-y divide-gray-800">
            {TRICKSTER_SYMBOLS.map((sym) => (
              <div key={sym.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <TricksterSymbolArt id={sym.id} className="w-7 h-7 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-brand-light">{sym.name}</div>
                    <div className="text-xs text-gray-400">
                      {sym.wild
                        ? 'Substitutes in rows · Second-chance shuffle'
                        : sym.scatter
                          ? 'Pays anywhere (3+) · Transforms Stones'
                          : 'Horizontal 3–5 match'}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-bold text-brand-gold tabular-nums shrink-0">
                  {sym.payout}×
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <TricksterCodexModal
        isVisible={showCodex}
        onClose={() => setShowCodex(false)}
        codexState={codexState}
      />
    </div>
  );
};

export default TricksterSlots;
