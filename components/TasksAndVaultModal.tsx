import React, { useEffect, useState } from 'react';
import { VAULT_TIERS, type DailyTask, type TaskId } from '../hooks/useTasksAndBoosts';

interface TasksAndVaultModalProps {
  isVisible: boolean;
  onClose: () => void;
  coins: number;
  tasks: DailyTask[];
  claimedVaultIds: string[];
  onClaimTask: (taskId: TaskId) => number;
  onClaimVaultTier: (tierId: string) => number;
}

const TasksAndVaultModal: React.FC<TasksAndVaultModalProps> = ({
  isVisible,
  onClose,
  coins,
  tasks,
  claimedVaultIds,
  onClaimTask,
  onClaimVaultTier,
}) => {
  const [activeTab, setActiveTab] = useState<'tasks' | 'vault'>('tasks');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isVisible) {
      setBannerMsg(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const handleTaskClaim = (task: DailyTask) => {
    const awarded = onClaimTask(task.id);
    if (awarded > 0) {
      setBannerMsg(`Completed "${task.title}" — +${awarded.toLocaleString()} coins added!`);
    }
  };

  const handleVaultClaim = (tierId: string, name: string) => {
    const awarded = onClaimVaultTier(tierId);
    if (awarded > 0) {
      setBannerMsg(`Unlocked ${name} — +${awarded.toLocaleString()} bonus coins added!`);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tasks-vault-title"
    >
      <div
        className="bg-[#0d1722] rounded-xl shadow-2xl p-6 w-full max-w-2xl max-h-[85vh] flex flex-col border border-[#d69e2e]/60 text-brand-light"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-800">
          <div>
            <h2 id="tasks-vault-title" className="text-2xl font-display font-bold text-brand-light">
              Quests &amp; Prize Vault
            </h2>
            <p className="text-sm text-gray-300 mt-0.5">
              Complete daily tasks and grow your virtual balance to unlock milestone trophies.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quests and Prize Vault"
            className="text-gray-400 hover:text-brand-light p-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="mt-4 flex items-center gap-1 p-1 bg-[#081018] rounded-lg border border-gray-800">
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-bold transition-colors whitespace-nowrap ${
              activeTab === 'tasks'
                ? 'bg-brand-teal text-brand-dark'
                : 'text-gray-300 hover:text-brand-light'
            }`}
          >
            Daily Tasks ({tasks.filter((t) => t.progress >= t.target && !t.claimed).length} ready)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-bold transition-colors whitespace-nowrap ${
              activeTab === 'vault'
                ? 'bg-brand-gold text-brand-dark'
                : 'text-gray-300 hover:text-brand-light'
            }`}
          >
            Prize Vault Milestones
          </button>
        </div>

        {bannerMsg && (
          <div
            className="mt-3 p-3 rounded-lg bg-[#122a22] border border-brand-green/60 text-brand-green text-sm font-semibold"
            role="status"
          >
            {bannerMsg}
          </div>
        )}

        <div className="mt-4 overflow-y-auto pr-1 space-y-3 flex-1">
          {activeTab === 'tasks' ? (
            tasks.map((task) => {
              const pct = Math.min(100, Math.round((task.progress / task.target) * 100));
              const isReady = task.progress >= task.target && !task.claimed;

              return (
                <div
                  key={task.id}
                  className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isReady
                      ? 'bg-[#132620] border-brand-gold/70'
                      : 'bg-[#081018] border-gray-800'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-brand-light">{task.title}</h3>
                      <span className="text-xs font-bold text-brand-gold tabular-nums shrink-0">
                        +{task.reward} coins
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{task.description}</p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-teal to-brand-gold transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-gray-300 tabular-nums shrink-0">
                        {task.progress}/{task.target}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isReady}
                    onClick={() => handleTaskClaim(task)}
                    className={`px-5 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-all duration-150 ${
                      task.claimed
                        ? 'bg-gray-800 text-brand-green border border-brand-green/40 cursor-default'
                        : isReady
                          ? 'bg-brand-gold text-brand-dark hover:brightness-105 shadow'
                          : 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed'
                    }`}
                  >
                    {task.claimed ? 'Claimed' : isReady ? 'Claim' : 'In Progress'}
                  </button>
                </div>
              );
            })
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#081018] border border-gray-800 p-4 flex items-center justify-between">
                <span className="text-sm text-gray-300">Current Virtual Balance</span>
                <span className="text-xl font-display font-bold text-brand-gold tabular-nums">
                  {coins.toLocaleString()} coins
                </span>
              </div>
              {VAULT_TIERS.map((tier) => {
                const isClaimed = claimedVaultIds.includes(tier.id);
                const reached = coins >= tier.targetCoins;
                const pct = Math.min(100, Math.round((coins / tier.targetCoins) * 100));

                return (
                  <div
                    key={tier.id}
                    className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      reached && !isClaimed
                        ? 'bg-[#1d1a0d] border-brand-gold'
                        : 'bg-[#081018] border-gray-800'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-brand-light">{tier.name}</h3>
                        <span className="text-xs font-bold text-brand-teal tabular-nums">
                          Bonus: +{tier.bonusCoins} coins
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5 tabular-nums">
                        Goal: Reach {tier.targetCoins.toLocaleString()} virtual coins
                      </p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-gray-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-brand-teal to-brand-gold transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-gray-300 tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!reached || isClaimed}
                      onClick={() => handleVaultClaim(tier.id, tier.name)}
                      className={`px-5 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-all duration-150 ${
                        isClaimed
                          ? 'bg-gray-800 text-brand-green border border-brand-green/40 cursor-default'
                          : reached
                            ? 'bg-brand-gold text-brand-dark hover:brightness-105 shadow'
                            : 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed'
                      }`}
                    >
                      {isClaimed ? 'Unlocked' : reached ? 'Unlock Trophy' : 'Locked'}
                    </button>
                  </div>
                );
              })}
              <p className="text-xs text-gray-400 pt-1">
                Mountain Fortune uses virtual coins for entertainment only; Prize Vault trophies are
                collectible in-game milestones.
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-gray-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-gray-800 hover:bg-gray-700 text-brand-light font-semibold py-2 px-6 rounded-lg border border-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TasksAndVaultModal;
