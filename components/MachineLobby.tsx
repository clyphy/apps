import React from 'react';
import type { View } from '../types';
import { IllustratedArtBadge, SYMBOL_ART_URLS } from './GameArt';
import { CedarIcon } from './TricksterIcons';

interface MachineLobbyProps {
  onSelectView: (view: View) => void;
  onOpenTasks: () => void;
  onOpenBoost: () => void;
  claimableTasksCount: number;
  claimableVaultCount: number;
  multiplierSpinsLeft: number;
  pendingFreeSpins: number;
}

const MachineLobby: React.FC<MachineLobbyProps> = ({
  onSelectView,
  onOpenTasks,
  onOpenBoost,
  claimableTasksCount,
  claimableVaultCount,
  multiplierSpinsLeft,
  pendingFreeSpins,
}) => {
  const machines: {
    view: View;
    title: string;
    subtitle: string;
    description: string;
    highlight: string;
    art: React.ReactNode;
  }[] = [
    {
      view: 'slots',
      title: 'Turtle Mountain Classic',
      subtitle: '6×5 Reels · 1,215 Ways · Super Free Spins',
      description:
        'Unlock bet-scaled Treasure Pots, charge 10 Wild Rice orbs for 5 Super Free Spins at 2×, and chase the Grand Turtle Jackpot.',
      highlight: 'Up to 1,000× Bet',
      art: (
        <IllustratedArtBadge
          src={SYMBOL_ART_URLS.turtle}
          alt="Turtle Mountain Classic"
          fallback={<CedarIcon className="w-16 h-16" />}
          className="w-20 h-20 shrink-0 border border-brand-gold/60"
        />
      ),
    },
    {
      view: 'trickster',
      title: 'Trickster Wisdom Slots',
      subtitle: '5×3 Avalanche · Coyote Wild · Oral Tradition Codex',
      description:
        'Chain avalanche cascades with rising multipliers, trigger Coyote Second-Chance Shuffles and Nanabozho Transformations, and collect Lakota, Ojibwemowin & Cree stories.',
      highlight: 'Avalanche Cascades',
      art: (
        <IllustratedArtBadge
          src={SYMBOL_ART_URLS.coyote}
          alt="Trickster Wisdom Slots"
          fallback={<CedarIcon className="w-16 h-16" />}
          className="w-20 h-20 shrink-0 border border-brand-gold/60"
        />
      ),
    },
    {
      view: 'eagle',
      title: 'Eagle Peak Hold & Spin',
      subtitle: '3×3 Classic · 5 Paylines · Reel Hold',
      description:
        'Fast-paced 3-reel action where you can hold a high-value reel between spins to line up Dreamcatchers, Medicine Wheels, and Turtle Wilds.',
      highlight: 'Strategic Hold',
      art: (
        <IllustratedArtBadge
          src={SYMBOL_ART_URLS.dreamcatcher}
          alt="Eagle Peak Hold and Spin"
          fallback={<CedarIcon className="w-16 h-16" />}
          className="w-20 h-20 shrink-0 border border-brand-teal/60"
        />
      ),
    },
    {
      view: 'bingo',
      title: 'Northern Lights 75-Ball Bingo',
      subtitle: '1–4 Cards · Auto-Daub · 250 Coin Prize',
      description:
        'Pick 1 to 4 cards and watch numbers call automatically across classic B-I-N-G-O columns until you complete a row, column, or diagonal.',
      highlight: '250 Coin Payout',
      art: (
        <IllustratedArtBadge
          src={SYMBOL_ART_URLS.medicineWheel}
          alt="Northern Lights 75-Ball Bingo"
          fallback={<CedarIcon className="w-16 h-16" />}
          className="w-20 h-20 shrink-0 border border-brand-green/60"
        />
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Quick Progression & Reward Hub */}
      <div className="bg-gradient-to-r from-[#132524] via-[#0e1b26] to-[#1f180e] rounded-2xl border border-[#d69e2e]/60 p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-brand-light">
            Discover Mountain Fortune Machines
          </h2>
          <p className="text-sm text-gray-300 mt-0.5 tabular-nums">
            Active Boosts: {multiplierSpinsLeft} 2× Multiplier Spins · {pendingFreeSpins} Bonus Free
            Spins
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTasks}
            className="px-4 py-2.5 rounded-lg bg-[#09121a] hover:bg-gray-800 border border-brand-gold/60 text-sm font-bold text-brand-gold transition-colors whitespace-nowrap tabular-nums"
          >
            Quests &amp; Vault
            {claimableTasksCount + claimableVaultCount > 0
              ? ` (${claimableTasksCount + claimableVaultCount} ready)`
              : ''}
          </button>
          <button
            type="button"
            onClick={onOpenBoost}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-brand-teal to-brand-green text-brand-dark text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap"
          >
            Boost Rewards
          </button>
        </div>
      </div>

      {/* Machine Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {machines.map((m) => (
          <div
            key={m.view}
            className="bg-gradient-to-b from-[#17222d] to-[#0d151e] rounded-2xl border border-gray-700/80 hover:border-brand-gold/70 p-5 shadow-xl flex flex-col justify-between gap-4 transition-colors"
          >
            <div className="flex items-start gap-4">
              {m.art}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-brand-teal">{m.subtitle}</div>
                <h3 className="text-xl font-display font-bold text-brand-light mt-0.5">
                  {m.title}
                </h3>
                <p className="text-sm text-gray-300 mt-1.5 leading-relaxed">{m.description}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-800 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-brand-gold">{m.highlight}</span>
              <button
                type="button"
                onClick={() => onSelectView(m.view)}
                className="px-5 py-2.5 rounded-lg bg-brand-gold text-brand-dark font-bold text-sm hover:brightness-105 transition-all whitespace-nowrap"
              >
                Play Now
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MachineLobby;
