import { useState, useEffect, useCallback } from 'react';
import {
  DAILY_REWARD_AMOUNTS,
  DAILY_REWARD_COOLDOWN_MS,
  DAILY_REWARD_STORAGE_KEY,
  DAILY_REWARD_STREAK_RESET_MS,
} from '../constants';
import type { DailyRewardState } from '../types';

const DEFAULT_STATE: DailyRewardState = {
  lastClaimedAt: null,
  streak: 0,
};

function loadDailyRewardState(): DailyRewardState {
  try {
    const raw = localStorage.getItem(DAILY_REWARD_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<DailyRewardState>;
    const lastClaimedAt =
      typeof parsed.lastClaimedAt === 'number' && Number.isFinite(parsed.lastClaimedAt)
        ? parsed.lastClaimedAt
        : null;
    const streak =
      typeof parsed.streak === 'number' && Number.isInteger(parsed.streak) && parsed.streak >= 0
        ? parsed.streak
        : 0;
    return { lastClaimedAt, streak };
  } catch {
    return DEFAULT_STATE;
  }
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((unit) => unit.toString().padStart(2, '0'))
    .join(':');
}

function playRewardChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.3);
    });
  } catch {
    // Ignore audio context restrictions or unsupported environments
  }
}

export interface UseDailyRewardResult {
  isClaimable: boolean;
  msRemaining: number;
  formattedCountdown: string;
  currentRewardAmount: number;
  completedDaysInCycle: number;
  activeDayIndex: number;
  effectiveStreak: number;
  claimReward: () => number;
}

export function useDailyReward(onGrantCoins: (amount: number) => void): UseDailyRewardResult {
  const [rewardState, setRewardState] = useState<DailyRewardState>(loadDailyRewardState);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DAILY_REWARD_STORAGE_KEY, JSON.stringify(rewardState));
    } catch {
      // Ignore storage quota errors
    }
  }, [rewardState]);

  const elapsed =
    rewardState.lastClaimedAt !== null ? Math.max(0, now - rewardState.lastClaimedAt) : Infinity;

  const isClaimable = rewardState.lastClaimedAt === null || elapsed >= DAILY_REWARD_COOLDOWN_MS;
  const msRemaining =
    rewardState.lastClaimedAt === null ? 0 : Math.max(0, DAILY_REWARD_COOLDOWN_MS - elapsed);

  const isStreakBroken =
    rewardState.lastClaimedAt === null || elapsed >= DAILY_REWARD_STREAK_RESET_MS;

  const effectiveStreak = isStreakBroken ? 0 : rewardState.streak;
  const nextDayIndex = effectiveStreak % DAILY_REWARD_AMOUNTS.length;
  const currentRewardAmount = DAILY_REWARD_AMOUNTS[nextDayIndex];

  const completedDaysInCycle = isClaimable
    ? effectiveStreak % DAILY_REWARD_AMOUNTS.length
    : effectiveStreak === DAILY_REWARD_AMOUNTS.length
      ? DAILY_REWARD_AMOUNTS.length
      : effectiveStreak % DAILY_REWARD_AMOUNTS.length;

  const activeDayIndex =
    !isClaimable && effectiveStreak === DAILY_REWARD_AMOUNTS.length ? -1 : nextDayIndex;

  const claimReward = useCallback((): number => {
    const claimTime = Date.now();
    const currentElapsed =
      rewardState.lastClaimedAt !== null ? Math.max(0, claimTime - rewardState.lastClaimedAt) : Infinity;

    if (rewardState.lastClaimedAt !== null && currentElapsed < DAILY_REWARD_COOLDOWN_MS) {
      return 0;
    }

    const streakBroken =
      rewardState.lastClaimedAt === null || currentElapsed >= DAILY_REWARD_STREAK_RESET_MS;
    const baseStreak = streakBroken ? 0 : rewardState.streak;
    const rewardIndex = baseStreak % DAILY_REWARD_AMOUNTS.length;
    const amount = DAILY_REWARD_AMOUNTS[rewardIndex];
    const nextStreak = rewardIndex + 1;

    setRewardState({
      lastClaimedAt: claimTime,
      streak: nextStreak,
    });
    setNow(claimTime);
    onGrantCoins(amount);
    playRewardChime();
    return amount;
  }, [rewardState, onGrantCoins]);

  return {
    isClaimable,
    msRemaining,
    formattedCountdown: formatCountdown(msRemaining),
    currentRewardAmount,
    completedDaysInCycle,
    activeDayIndex,
    effectiveStreak,
    claimReward,
  };
}
