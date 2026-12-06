import React, { useState, useEffect } from 'react';
import type { View } from '../types';

interface HeaderProps {
  view: View;
  setView: (view: View) => void;
  coins: number;
  level: number;
  xpPercent: number;
  onOpenDailyReward: () => void;
  isDailyRewardClaimable: boolean;
  dailyRewardCountdown: string;
  onOpenTasks: () => void;
  readyRewardsCount: number;
  onOpenBoost: () => void;
  multiplierSpinsLeft: number;
}

const Header: React.FC<HeaderProps> = ({
  view,
  setView,
  coins,
  level,
  xpPercent,
  onOpenDailyReward,
  isDailyRewardClaimable,
  dailyRewardCountdown,
  onOpenTasks,
  readyRewardsCount,
  onOpenBoost,
  multiplierSpinsLeft,
}) => {
  const navItemClasses =
    'px-3 py-1.5 text-sm font-semibold rounded-md transition-colors duration-200 whitespace-nowrap shrink-0';
  const activeNavItemClasses =
    'bg-gradient-to-r from-brand-teal to-brand-green text-brand-dark font-bold shadow';
  const inactiveNavItemClasses = 'bg-transparent text-gray-200 hover:bg-gray-700/70';

  const [coinAnimate, setCoinAnimate] = useState(false);
  const [prevCoins, setPrevCoins] = useState(coins);

  useEffect(() => {
    if (coins > prevCoins) {
      setCoinAnimate(true);
      setPrevCoins(coins);
      const timer = setTimeout(() => setCoinAnimate(false), 600);
      return () => clearTimeout(timer);
    }
    if (coins !== prevCoins) {
      setPrevCoins(coins);
    }
  }, [coins, prevCoins]);

  const navItems: { id: View; label: string; aria: string }[] = [
    { id: 'lobby', label: 'Lobby', aria: 'Discover All Machines' },
    { id: 'slots', label: 'Classic', aria: 'Play Turtle Mountain Classic Slots' },
    { id: 'trickster', label: 'Trickster', aria: 'Play Trickster Wisdom Slots' },
    { id: 'eagle', label: 'Eagle Peak', aria: 'Play Eagle Peak Hold and Spin' },
    { id: 'bingo', label: 'Bingo', aria: 'Play 75-Ball Bingo' },
  ];

  return (
    <header className="w-full bg-[#0d1722]/90 backdrop-blur-md border border-[#d69e2e]/40 p-3.5 sm:px-5 rounded-xl shadow-xl flex flex-col xl:flex-row justify-between items-center gap-3.5">
      <div className="flex items-center gap-3 shrink-0">
        <svg className="w-7 h-7 text-brand-gold" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2L2 22h20L12 2zm-1.04 18l-3.72-6.45 1.76-.99 2.94 5.12 4.24-7.33 1.76 1-5.98 8.65z" />
        </svg>
        <h1 className="text-xl sm:text-2xl font-display font-bold text-brand-light whitespace-nowrap">
          Mountain Fortune
        </h1>
      </div>

      <nav className="flex flex-wrap items-center justify-center bg-[#081018] border border-gray-800 rounded-lg p-1 gap-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setView(item.id)}
            className={`${navItemClasses} ${
              view === item.id ? activeNavItemClasses : inactiveNavItemClasses
            }`}
            aria-label={item.aria}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
        <div className="hidden sm:flex flex-col justify-center bg-[#081018] border border-gray-800 px-3 py-1.5 rounded-lg min-w-[88px]">
          <div className="flex items-center justify-between text-[11px] font-bold text-gray-300 tabular-nums">
            <span className="text-brand-teal">LVL {level}</span>
            <span>{xpPercent}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-gray-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-teal to-brand-gold transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenTasks}
          className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums border ${
            readyRewardsCount > 0
              ? 'bg-[#172821] text-brand-green border-brand-green/60 hover:bg-[#1e352b]'
              : 'bg-[#081018] text-gray-200 border-gray-700 hover:bg-gray-800'
          }`}
        >
          Quests{readyRewardsCount > 0 ? ` (${readyRewardsCount})` : ''}
        </button>

        <button
          type="button"
          onClick={onOpenBoost}
          className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums border ${
            multiplierSpinsLeft > 0
              ? 'bg-[#13262d] text-brand-teal border-brand-teal/60 hover:bg-[#19333d]'
              : 'bg-[#081018] text-gray-200 border-gray-700 hover:bg-gray-800'
          }`}
        >
          {multiplierSpinsLeft > 0 ? `Boost (${multiplierSpinsLeft}×2)` : 'Boost'}
        </button>

        <button
          type="button"
          onClick={onOpenDailyReward}
          aria-label={
            isDailyRewardClaimable
              ? 'Open Daily Login Reward (Ready to claim)'
              : `Open Daily Login Reward (Next in ${dailyRewardCountdown})`
          }
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal ${
            isDailyRewardClaimable
              ? 'bg-brand-gold text-brand-dark hover:brightness-105 shadow-md font-bold'
              : 'bg-[#081018] text-gray-300 border border-gray-700 hover:bg-gray-800 tabular-nums'
          }`}
        >
          <span>{isDailyRewardClaimable ? 'Daily Reward' : `Daily · ${dailyRewardCountdown}`}</span>
        </button>

        <div className="flex items-center gap-1.5 bg-[#081018] border border-brand-gold/40 px-3.5 py-1.5 rounded-lg shrink-0">
          <span
            className={`text-brand-gold font-display font-bold text-lg sm:text-xl tabular-nums ${
              coinAnimate ? 'animate-coin-pulse' : ''
            }`}
          >
            {coins.toLocaleString()}
          </span>
          <svg className="w-5 h-5 text-brand-gold shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" />
          </svg>
        </div>
      </div>
    </header>
  );
};

export default Header;
