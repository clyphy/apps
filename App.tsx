import React, { useState, useEffect, useCallback } from 'react';
import Slots from './components/Slots';
import TricksterSlots from './components/TricksterSlots';
import EaglePeakSlots from './components/EaglePeakSlots';
import Bingo from './components/Bingo';
import MachineLobby from './components/MachineLobby';
import Header from './components/Header';
import SplashScreen from './components/SplashScreen';
import Modal from './components/Modal';
import DailyRewardModal from './components/DailyRewardModal';
import TasksAndVaultModal from './components/TasksAndVaultModal';
import RewardBoostModal from './components/RewardBoostModal';
import { GAME_BACKDROP_URL } from './components/GameArt';
import { INITIAL_COINS } from './constants';
import { getWisdomTip } from './services/geminiService';
import { useDailyReward } from './hooks/useDailyReward';
import { useTasksAndBoosts } from './hooks/useTasksAndBoosts';
import type { View } from './types';

const XP_PER_LEVEL = 250;

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<View>('slots');
  const [coins, setCoins] = useState<number>(() => {
    const savedCoins = localStorage.getItem('mountain-fortune-coins');
    return savedCoins ? parseInt(savedCoins, 10) : INITIAL_COINS;
  });
  const [xp, setXp] = useState<number>(() => {
    const savedXp = localStorage.getItem('mountain-fortune-xp');
    return savedXp ? Math.max(0, parseInt(savedXp, 10) || 0) : 0;
  });
  const [backdropFailed, setBackdropFailed] = useState<boolean>(false);
  const [showWisdomModal, setShowWisdomModal] = useState<boolean>(false);
  const [showDailyRewardModal, setShowDailyRewardModal] = useState<boolean>(false);
  const [showTasksModal, setShowTasksModal] = useState<boolean>(false);
  const [showBoostModal, setShowBoostModal] = useState<boolean>(false);
  const [wisdomTip, setWisdomTip] = useState<string>('');
  const [isFetchingWisdom, setIsFetchingWisdom] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('mountain-fortune-coins', coins.toString());
  }, [coins]);

  useEffect(() => {
    localStorage.setItem('mountain-fortune-xp', xp.toString());
  }, [xp]);

  const handleUpdateCoins = useCallback((amount: number) => {
    setCoins((prevCoins) => Math.max(0, prevCoins + amount));
  }, []);

  const dailyReward = useDailyReward(handleUpdateCoins);
  const tasksAndBoosts = useTasksAndBoosts(coins, handleUpdateCoins);

  const handleSpinComplete = useCallback(
    (betAmount: number, winAmount: number, triggeredFeature: boolean) => {
      const earnedXp = 15 + Math.floor(betAmount / 5) + (winAmount > 0 ? 20 : 0);
      setXp((prev) => prev + earnedXp);
      tasksAndBoosts.consumeMultiplierSpin();
      tasksAndBoosts.recordSlotSpin(winAmount > 0, triggeredFeature);
    },
    [tasksAndBoosts]
  );

  const handleClaimDailyReward = useCallback(() => {
    const amount = dailyReward.claimReward();
    if (amount > 0) {
      tasksAndBoosts.recordDailyClaim();
    }
    return amount;
  }, [dailyReward, tasksAndBoosts]);

  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const xpPercent = Math.round(((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);
  const readyRewardsCount =
    tasksAndBoosts.claimableTasksCount + tasksAndBoosts.claimableVaultCount;

  const handleRequestWisdom = async () => {
    setIsFetchingWisdom(true);
    setWisdomTip('');
    setShowWisdomModal(true);
    try {
      const tip = await getWisdomTip();
      setWisdomTip(tip);
    } catch (error) {
      console.error('Failed to fetch wisdom tip:', error);
      setWisdomTip(
        'Remember that resilience is built through every experience, good or bad. The journey is the reward.'
      );
    } finally {
      setIsFetchingWisdom(false);
    }
  };

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <div className="min-h-screen relative bg-[#071019] text-brand-light flex flex-col items-center p-3 sm:p-5 selection:bg-brand-teal selection:text-brand-dark overflow-x-hidden">
      {!backdropFailed && (
        <img
          src={GAME_BACKDROP_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBackdropFailed(true)}
          className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none opacity-45"
        />
      )}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-b from-[#07111a]/75 via-[#091622]/70 to-[#060c12]/90 pointer-events-none"
      />

      <div className="w-full max-w-7xl mx-auto relative z-10 flex-1 flex flex-col">
        <Header
          view={view}
          setView={setView}
          coins={coins}
          level={level}
          xpPercent={xpPercent}
          onOpenDailyReward={() => setShowDailyRewardModal(true)}
          isDailyRewardClaimable={dailyReward.isClaimable}
          dailyRewardCountdown={dailyReward.formattedCountdown}
          onOpenTasks={() => setShowTasksModal(true)}
          readyRewardsCount={readyRewardsCount}
          onOpenBoost={() => setShowBoostModal(true)}
          multiplierSpinsLeft={tasksAndBoosts.multiplierSpinsLeft}
        />

        <main className="mt-5 flex-1">
          {view === 'lobby' && (
            <MachineLobby
              onSelectView={setView}
              onOpenTasks={() => setShowTasksModal(true)}
              onOpenBoost={() => setShowBoostModal(true)}
              claimableTasksCount={tasksAndBoosts.claimableTasksCount}
              claimableVaultCount={tasksAndBoosts.claimableVaultCount}
              multiplierSpinsLeft={tasksAndBoosts.multiplierSpinsLeft}
              pendingFreeSpins={tasksAndBoosts.pendingFreeSpins}
            />
          )}
          {view === 'slots' && (
            <Slots
              coins={coins}
              updateCoins={handleUpdateCoins}
              boostMultiplierActive={tasksAndBoosts.multiplierSpinsLeft > 0}
              bonusFreeSpins={tasksAndBoosts.pendingFreeSpins}
              onConsumeBonusFreeSpins={tasksAndBoosts.consumePendingFreeSpins}
              onSpinComplete={handleSpinComplete}
            />
          )}
          {view === 'trickster' && (
            <TricksterSlots
              coins={coins}
              updateCoins={handleUpdateCoins}
              boostMultiplierActive={tasksAndBoosts.multiplierSpinsLeft > 0}
              onSpinComplete={handleSpinComplete}
            />
          )}
          {view === 'eagle' && (
            <EaglePeakSlots
              coins={coins}
              updateCoins={handleUpdateCoins}
              boostMultiplierActive={tasksAndBoosts.multiplierSpinsLeft > 0}
              onSpinComplete={handleSpinComplete}
            />
          )}
          {view === 'bingo' && (
            <Bingo
              coins={coins}
              updateCoins={handleUpdateCoins}
              onGameStart={tasksAndBoosts.recordBingoPlay}
            />
          )}
        </main>

        <footer className="text-center text-gray-300/90 mt-6 py-4 border-t border-gray-700/70">
          <p className="text-sm">"For Fun Only" — Graceful losses build resilience.</p>
          {coins < 100 && (
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <button
                onClick={handleRequestWisdom}
                className="bg-brand-teal text-brand-dark font-bold py-2 px-4 rounded-lg hover:bg-brand-green transition-colors duration-200 disabled:opacity-50"
                disabled={isFetchingWisdom}
                aria-label="Ask Spirit Guide for Advice"
              >
                {isFetchingWisdom ? 'Seeking wisdom...' : 'Ask Spirit Guide for Advice'}
              </button>
              {dailyReward.isClaimable && (
                <button
                  type="button"
                  onClick={() => setShowDailyRewardModal(true)}
                  className="bg-brand-gold text-brand-dark font-bold py-2 px-4 rounded-lg hover:brightness-105 transition-all duration-150"
                >
                  Claim Daily Reward (+{dailyReward.currentRewardAmount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowBoostModal(true)}
                className="bg-gray-800 text-brand-teal border border-brand-teal/60 font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors duration-150"
              >
                Boost Rewards
              </button>
            </div>
          )}
        </footer>
      </div>

      <Modal isVisible={showWisdomModal} onClose={() => setShowWisdomModal(false)}>
        <h3 className="text-xl font-bold text-brand-teal mb-4">A Whisper from the Mountain</h3>
        {isFetchingWisdom ? (
          <div className="flex justify-center items-center h-24">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-teal"></div>
          </div>
        ) : (
          <p className="text-brand-light">{wisdomTip}</p>
        )}
      </Modal>

      <DailyRewardModal
        isVisible={showDailyRewardModal}
        onClose={() => setShowDailyRewardModal(false)}
        isClaimable={dailyReward.isClaimable}
        formattedCountdown={dailyReward.formattedCountdown}
        currentRewardAmount={dailyReward.currentRewardAmount}
        completedDaysInCycle={dailyReward.completedDaysInCycle}
        activeDayIndex={dailyReward.activeDayIndex}
        onClaim={handleClaimDailyReward}
      />

      <TasksAndVaultModal
        isVisible={showTasksModal}
        onClose={() => setShowTasksModal(false)}
        coins={coins}
        tasks={tasksAndBoosts.tasks}
        claimedVaultIds={tasksAndBoosts.claimedVaultIds}
        onClaimTask={tasksAndBoosts.claimTask}
        onClaimVaultTier={tasksAndBoosts.claimVaultTier}
      />

      <RewardBoostModal
        isVisible={showBoostModal}
        onClose={() => setShowBoostModal(false)}
        cooldownSeconds={tasksAndBoosts.boostCooldownSeconds}
        multiplierSpinsLeft={tasksAndBoosts.multiplierSpinsLeft}
        pendingFreeSpins={tasksAndBoosts.pendingFreeSpins}
        onSelectBoost={tasksAndBoosts.applySpiritBoost}
      />
    </div>
  );
};

export default App;
