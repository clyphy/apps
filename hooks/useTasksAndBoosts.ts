import { useState, useEffect, useCallback } from 'react';
import { DAILY_REWARD_COOLDOWN_MS } from '../constants';

export type TaskId =
  | 'spin_10'
  | 'win_3'
  | 'cascade_or_free'
  | 'play_bingo'
  | 'claim_daily';

export interface DailyTask {
  id: TaskId;
  title: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface VaultTier {
  id: string;
  name: string;
  targetCoins: number;
  bonusCoins: number;
}

export const VAULT_TIERS: VaultTier[] = [
  { id: 'silver_feather', name: 'Silver Feather Vault', targetCoins: 2500, bonusCoins: 150 },
  { id: 'turquoise_chest', name: 'Turquoise Chest', targetCoins: 5000, bonusCoins: 350 },
  { id: 'grand_turtle', name: 'Grand Turtle Trophy', targetCoins: 10000, bonusCoins: 750 },
];

const TASKS_STORAGE_KEY = 'mountain-fortune-daily-tasks';
const VAULT_STORAGE_KEY = 'mountain-fortune-vault-claims';
const BOOST_STORAGE_KEY = 'mountain-fortune-boosts';
const BOOST_COOLDOWN_MS = 90 * 1000; // 90 seconds between optional boost previews

function createFreshTasks(): DailyTask[] {
  return [
    {
      id: 'spin_10',
      title: 'Spin the Reels',
      description: 'Complete 10 spins on any slot machine',
      target: 10,
      progress: 0,
      reward: 150,
      claimed: false,
    },
    {
      id: 'win_3',
      title: 'Winning Streak',
      description: 'Land 3 winning combinations on slots',
      target: 3,
      progress: 0,
      reward: 200,
      claimed: false,
    },
    {
      id: 'cascade_or_free',
      title: 'Avalanche & Spirit Power',
      description: 'Trigger 2 cascades, modifiers, or free-spin bonuses',
      target: 2,
      progress: 0,
      reward: 250,
      claimed: false,
    },
    {
      id: 'play_bingo',
      title: 'Bingo Hall Explorer',
      description: 'Play 1 round of 75-Ball Bingo',
      target: 1,
      progress: 0,
      reward: 150,
      claimed: false,
    },
    {
      id: 'claim_daily',
      title: 'Daily Check-In',
      description: 'Claim your 24-hour Daily Login Reward',
      target: 1,
      progress: 0,
      reward: 100,
      claimed: false,
    },
  ];
}

interface StoredTasksData {
  lastResetAt: number;
  tasks: DailyTask[];
}

function loadTasksData(): StoredTasksData {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return { lastResetAt: Date.now(), tasks: createFreshTasks() };
    const parsed = JSON.parse(raw) as Partial<StoredTasksData>;
    if (
      typeof parsed.lastResetAt === 'number' &&
      Date.now() - parsed.lastResetAt < DAILY_REWARD_COOLDOWN_MS &&
      Array.isArray(parsed.tasks) &&
      parsed.tasks.length === 5
    ) {
      return { lastResetAt: parsed.lastResetAt, tasks: parsed.tasks };
    }
  } catch {
    // Fallback to fresh tasks
  }
  return { lastResetAt: Date.now(), tasks: createFreshTasks() };
}

function loadVaultClaims(): string[] {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface BoostStorageState {
  multiplierSpinsLeft: number;
  pendingFreeSpins: number;
  cooldownUntil: number;
}

function loadBoostState(): BoostStorageState {
  try {
    const raw = localStorage.getItem(BOOST_STORAGE_KEY);
    if (!raw) return { multiplierSpinsLeft: 0, pendingFreeSpins: 0, cooldownUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<BoostStorageState>;
    return {
      multiplierSpinsLeft:
        typeof parsed.multiplierSpinsLeft === 'number' ? Math.max(0, parsed.multiplierSpinsLeft) : 0,
      pendingFreeSpins:
        typeof parsed.pendingFreeSpins === 'number' ? Math.max(0, parsed.pendingFreeSpins) : 0,
      cooldownUntil: typeof parsed.cooldownUntil === 'number' ? parsed.cooldownUntil : 0,
    };
  } catch {
    return { multiplierSpinsLeft: 0, pendingFreeSpins: 0, cooldownUntil: 0 };
  }
}

export type BoostChoice = 'coins' | 'multiplier' | 'free_spins';

export function useTasksAndBoosts(
  coins: number,
  onGrantCoins: (amount: number) => void
) {
  const [tasksData, setTasksData] = useState<StoredTasksData>(loadTasksData);
  const [claimedVaultIds, setClaimedVaultIds] = useState<string[]>(loadVaultClaims);
  const [boostState, setBoostState] = useState<BoostStorageState>(loadBoostState);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasksData));
    } catch {
      // Ignore storage errors
    }
  }, [tasksData]);

  useEffect(() => {
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(claimedVaultIds));
    } catch {
      // Ignore storage errors
    }
  }, [claimedVaultIds]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOST_STORAGE_KEY, JSON.stringify(boostState));
    } catch {
      // Ignore storage errors
    }
  }, [boostState]);

  const incrementTasks = useCallback((increments: Partial<Record<TaskId, number>>) => {
    setTasksData((prev) => {
      const needsReset = Date.now() - prev.lastResetAt >= DAILY_REWARD_COOLDOWN_MS;
      const baseTasks = needsReset ? createFreshTasks() : prev.tasks;
      const baseReset = needsReset ? Date.now() : prev.lastResetAt;

      return {
        lastResetAt: baseReset,
        tasks: baseTasks.map((task) => {
          const delta = increments[task.id] || 0;
          if (!delta) return task;
          return {
            ...task,
            progress: Math.min(task.target, task.progress + delta),
          };
        }),
      };
    });
  }, []);

  const recordSlotSpin = useCallback(
    (won: boolean, triggeredFeature: boolean) => {
      incrementTasks({
        spin_10: 1,
        win_3: won ? 1 : 0,
        cascade_or_free: triggeredFeature ? 1 : 0,
      });
    },
    [incrementTasks]
  );

  const recordBingoPlay = useCallback(() => {
    incrementTasks({ play_bingo: 1 });
  }, [incrementTasks]);

  const recordDailyClaim = useCallback(() => {
    incrementTasks({ claim_daily: 1 });
  }, [incrementTasks]);

  const claimTask = useCallback(
    (taskId: TaskId): number => {
      let awarded = 0;
      setTasksData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id === taskId && task.progress >= task.target && !task.claimed) {
            awarded = task.reward;
            return { ...task, claimed: true };
          }
          return task;
        }),
      }));
      if (awarded > 0) {
        onGrantCoins(awarded);
      }
      return awarded;
    },
    [onGrantCoins]
  );

  const claimVaultTier = useCallback(
    (tierId: string): number => {
      const tier = VAULT_TIERS.find((t) => t.id === tierId);
      if (!tier || claimedVaultIds.includes(tierId) || coins < tier.targetCoins) {
        return 0;
      }
      setClaimedVaultIds((prev) => [...prev, tierId]);
      onGrantCoins(tier.bonusCoins);
      return tier.bonusCoins;
    },
    [claimedVaultIds, coins, onGrantCoins]
  );

  const applySpiritBoost = useCallback(
    (choice: BoostChoice): string => {
      const nextCooldown = Date.now() + BOOST_COOLDOWN_MS;
      if (choice === 'coins') {
        onGrantCoins(125);
        setBoostState((prev) => ({ ...prev, cooldownUntil: nextCooldown }));
        return 'Granted +125 bonus coins!';
      }
      if (choice === 'multiplier') {
        setBoostState((prev) => ({
          ...prev,
          multiplierSpinsLeft: prev.multiplierSpinsLeft + 5,
          cooldownUntil: nextCooldown,
        }));
        return 'Activated 2× Win Multiplier for your next 5 spins!';
      }
      setBoostState((prev) => ({
        ...prev,
        pendingFreeSpins: prev.pendingFreeSpins + 3,
        cooldownUntil: nextCooldown,
      }));
      return 'Added +3 Bonus Free Spins to Classic Slots!';
    },
    [onGrantCoins]
  );

  const consumeMultiplierSpin = useCallback((): boolean => {
    let hadBoost = false;
    setBoostState((prev) => {
      if (prev.multiplierSpinsLeft > 0) {
        hadBoost = true;
        return { ...prev, multiplierSpinsLeft: prev.multiplierSpinsLeft - 1 };
      }
      return prev;
    });
    return hadBoost;
  }, []);

  const consumePendingFreeSpins = useCallback((): number => {
    let count = 0;
    setBoostState((prev) => {
      if (prev.pendingFreeSpins > 0) {
        count = prev.pendingFreeSpins;
        return { ...prev, pendingFreeSpins: 0 };
      }
      return prev;
    });
    return count;
  }, []);

  const claimableTasksCount = tasksData.tasks.filter(
    (t) => t.progress >= t.target && !t.claimed
  ).length;

  const claimableVaultCount = VAULT_TIERS.filter(
    (t) => coins >= t.targetCoins && !claimedVaultIds.includes(t.id)
  ).length;

  const boostCooldownSeconds = Math.max(0, Math.ceil((boostState.cooldownUntil - now) / 1000));

  return {
    tasks: tasksData.tasks,
    claimableTasksCount,
    claimedVaultIds,
    claimableVaultCount,
    multiplierSpinsLeft: boostState.multiplierSpinsLeft,
    pendingFreeSpins: boostState.pendingFreeSpins,
    boostCooldownSeconds,
    recordSlotSpin,
    recordBingoPlay,
    recordDailyClaim,
    claimTask,
    claimVaultTier,
    applySpiritBoost,
    consumeMultiplierSpin,
    consumePendingFreeSpins,
  };
}
