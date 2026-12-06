import React, { useEffect, useState } from 'react';
import { DAILY_REWARD_AMOUNTS } from '../constants';

interface DailyRewardModalProps {
  isVisible: boolean;
  onClose: () => void;
  isClaimable: boolean;
  formattedCountdown: string;
  currentRewardAmount: number;
  completedDaysInCycle: number;
  activeDayIndex: number;
  onClaim: () => number;
}

const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  isVisible,
  onClose,
  isClaimable,
  formattedCountdown,
  currentRewardAmount,
  completedDaysInCycle,
  activeDayIndex,
  onClaim,
}) => {
  const [claimedAmount, setClaimedAmount] = useState<number | null>(null);

  useEffect(() => {
    if (!isVisible) {
      setClaimedAmount(null);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const handleClaimClick = () => {
    const awarded = onClaim();
    if (awarded > 0) {
      setClaimedAmount(awarded);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-reward-title"
    >
      <div
        className="bg-brand-dark rounded-xl shadow-2xl p-6 w-full max-w-lg border border-brand-teal/60 text-brand-light"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="daily-reward-title" className="text-2xl font-bold text-brand-light">
              Daily Login Reward
            </h2>
            <p className="text-sm text-gray-300 mt-1">
              Return every 24 hours to replenish your virtual coin balance.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Login Reward"
            className="text-gray-400 hover:text-brand-light p-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal transition-colors duration-150"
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

        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-300 tabular-nums">
          <span>
            Cycle progress: {completedDaysInCycle} of {DAILY_REWARD_AMOUNTS.length} days
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isClaimable
              ? `Today's bonus: +${currentRewardAmount} coins`
              : `Next reward in ${formattedCountdown}`}
          </span>
        </div>

        {claimedAmount !== null && (
          <div
            className="mt-4 p-3 rounded-lg bg-brand-bg border border-brand-green/60 text-brand-green text-sm font-semibold flex items-center gap-2"
            role="status"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="tabular-nums">
              +{claimedAmount.toLocaleString()} coins added to your balance!
            </span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {DAILY_REWARD_AMOUNTS.map((amount, index) => {
            const isClaimedDay = index < completedDaysInCycle;
            const isCurrentReady = isClaimable && index === activeDayIndex;
            const isNextUpcoming = !isClaimable && index === activeDayIndex;
            const isFinalDay = index === DAILY_REWARD_AMOUNTS.length - 1;

            let containerClasses = 'bg-gray-800/80 border border-gray-700 text-gray-300';
            let statusLabel = 'Locked';

            if (isClaimedDay) {
              containerClasses = 'bg-gray-800/60 border border-brand-green/50 text-brand-green';
              statusLabel = 'Claimed';
            } else if (isCurrentReady) {
              containerClasses = 'bg-brand-bg border-2 border-brand-gold text-brand-light shadow-lg';
              statusLabel = 'Ready';
            } else if (isNextUpcoming) {
              containerClasses = 'bg-brand-bg/80 border border-brand-teal/60 text-brand-light';
              statusLabel = 'Next';
            }

            return (
              <div
                key={index}
                className={`rounded-lg p-3 flex flex-col justify-between gap-2 ${
                  isFinalDay ? 'col-span-2' : ''
                } ${containerClasses}`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Day {index + 1}</span>
                  <span className="flex items-center gap-1">
                    {isClaimedDay && (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    {statusLabel}
                  </span>
                </div>
                <div
                  className={`text-lg font-bold tabular-nums ${
                    isCurrentReady ? 'text-brand-gold' : isClaimedDay ? 'text-brand-green' : 'text-brand-light'
                  }`}
                >
                  +{amount} coins
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          {isClaimable ? (
            <button
              type="button"
              onClick={handleClaimClick}
              className="flex-1 bg-gradient-to-r from-brand-green to-brand-teal text-brand-dark font-bold py-3 px-6 rounded-lg hover:brightness-110 active:scale-[0.99] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              Claim +{currentRewardAmount} Coins
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="flex-1 bg-gray-800 text-gray-400 font-semibold py-3 px-6 rounded-lg border border-gray-700 cursor-not-allowed tabular-nums whitespace-nowrap"
            >
              Available in {formattedCountdown}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="sm:w-auto bg-gray-700 text-brand-light font-semibold py-3 px-6 rounded-lg hover:bg-gray-600 transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyRewardModal;
