import React, { useEffect, useState } from 'react';
import type { BoostChoice } from '../hooks/useTasksAndBoosts';
import { playNanabozhoShimmer, playBonusSound } from '../services/tricksterAudio';

interface RewardBoostModalProps {
  isVisible: boolean;
  onClose: () => void;
  cooldownSeconds: number;
  multiplierSpinsLeft: number;
  pendingFreeSpins: number;
  onSelectBoost: (choice: BoostChoice) => string;
}

type BoostStage = 'ready' | 'watching' | 'choose' | 'done';

const RewardBoostModal: React.FC<RewardBoostModalProps> = ({
  isVisible,
  onClose,
  cooldownSeconds,
  multiplierSpinsLeft,
  pendingFreeSpins,
  onSelectBoost,
}) => {
  const [stage, setStage] = useState<BoostStage>('ready');
  const [secondsLeft, setSecondsLeft] = useState<number>(5);
  const [resultMsg, setResultMsg] = useState<string>('');

  useEffect(() => {
    if (!isVisible) {
      setStage('ready');
      setSecondsLeft(5);
      setResultMsg('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage !== 'watching') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isVisible, stage, onClose]);

  useEffect(() => {
    if (!isVisible || stage !== 'watching') return;
    if (secondsLeft <= 0) {
      setStage('choose');
      playNanabozhoShimmer(false);
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [isVisible, stage, secondsLeft]);

  if (!isVisible) return null;

  const handleStartPreview = () => {
    if (cooldownSeconds > 0) return;
    setSecondsLeft(5);
    setStage('watching');
  };

  const handleChoose = (choice: BoostChoice) => {
    const msg = onSelectBoost(choice);
    playBonusSound(false);
    setResultMsg(msg);
    setStage('done');
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
      onClick={() => {
        if (stage !== 'watching') onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="spirit-boost-title"
    >
      <div
        className="bg-[#0d1722] rounded-xl shadow-2xl p-6 w-full max-w-lg border border-brand-teal/60 text-brand-light"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-800">
          <div>
            <h2 id="spirit-boost-title" className="text-2xl font-display font-bold text-brand-light">
              Boost Your Rewards
            </h2>
            <p className="text-sm text-gray-300 mt-0.5">
              Optional 5-second Spirit Blessing showcase for bonus spins, multipliers, or coins.
            </p>
          </div>
          <button
            type="button"
            disabled={stage === 'watching'}
            onClick={onClose}
            aria-label="Close Boost Rewards"
            className="text-gray-400 hover:text-brand-light disabled:opacity-40 p-2 rounded-lg"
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

        {/* Active Boost Status */}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-300 tabular-nums">
          <span>Active 2× Multiplier Spins: {multiplierSpinsLeft}</span>
          <span aria-hidden="true">·</span>
          <span>Bonus Free Spins Queued: {pendingFreeSpins}</span>
        </div>

        <div className="mt-5">
          {stage === 'ready' && (
            <div className="rounded-xl bg-[#081018] border border-gray-800 p-5 text-center space-y-4">
              <p className="text-sm text-gray-200 leading-relaxed">
                Watch a short Spirit Blessing preview to choose between{' '}
                <strong className="text-brand-gold">+125 Coins</strong>,{' '}
                <strong className="text-brand-teal">5 Spins at 2× Multiplier</strong>, or{' '}
                <strong className="text-brand-green">+3 Classic Free Spins</strong>.
              </p>
              <button
                type="button"
                disabled={cooldownSeconds > 0}
                onClick={handleStartPreview}
                className="w-full py-3 px-6 rounded-lg font-bold bg-gradient-to-r from-brand-teal to-brand-green text-brand-dark hover:brightness-105 disabled:from-gray-700 disabled:to-gray-800 disabled:text-gray-400 disabled:cursor-not-allowed tabular-nums transition-all"
              >
                {cooldownSeconds > 0
                  ? `Next Boost Available in ${cooldownSeconds}s`
                  : 'Start 5s Spirit Blessing Preview'}
              </button>
            </div>
          )}

          {stage === 'watching' && (
            <div className="rounded-xl bg-gradient-to-br from-[#0e2629] via-[#10202e] to-[#1a1a0d] border border-brand-gold/60 p-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full border-4 border-brand-gold border-t-transparent animate-spin" />
              <div>
                <h3 className="text-lg font-bold text-brand-gold">Northern Lights Blessing</h3>
                <p className="text-sm text-gray-200 mt-1 tabular-nums">
                  Preparing your reward selection in {secondsLeft}s...
                </p>
              </div>
              <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-teal to-brand-gold transition-all duration-1000"
                  style={{ width: `${((5 - secondsLeft) / 5) * 100}%` }}
                />
              </div>
            </div>
          )}

          {stage === 'choose' && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-brand-teal">
                Blessing complete — pick your reward boost:
              </p>
              <button
                type="button"
                onClick={() => handleChoose('coins')}
                className="w-full text-left p-4 rounded-xl bg-[#081018] hover:bg-[#13222e] border border-brand-gold/60 flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="font-bold text-brand-gold">+125 Bonus Coins</div>
                  <div className="text-xs text-gray-400">Added immediately to your balance</div>
                </div>
                <span className="text-xs font-bold text-brand-dark bg-brand-gold px-3 py-1.5 rounded-md">
                  Select
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleChoose('multiplier')}
                className="w-full text-left p-4 rounded-xl bg-[#081018] hover:bg-[#13222e] border border-brand-teal/60 flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="font-bold text-brand-teal">2× Win Multiplier (5 Spins)</div>
                  <div className="text-xs text-gray-400">Doubles wins on Classic, Trickster &amp; Eagle Peak</div>
                </div>
                <span className="text-xs font-bold text-brand-dark bg-brand-teal px-3 py-1.5 rounded-md">
                  Select
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleChoose('free_spins')}
                className="w-full text-left p-4 rounded-xl bg-[#081018] hover:bg-[#13222e] border border-brand-green/60 flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="font-bold text-brand-green">+3 Bonus Free Spins</div>
                  <div className="text-xs text-gray-400">Play 3 spins free on Classic Slots with 2× wins</div>
                </div>
                <span className="text-xs font-bold text-brand-dark bg-brand-green px-3 py-1.5 rounded-md">
                  Select
                </span>
              </button>
            </div>
          )}

          {stage === 'done' && (
            <div className="rounded-xl bg-[#122a22] border border-brand-green/60 p-5 text-center space-y-3">
              <p className="text-base font-bold text-brand-green">{resultMsg}</p>
              <button
                type="button"
                onClick={onClose}
                className="bg-brand-teal text-brand-dark font-bold py-2.5 px-6 rounded-lg hover:bg-brand-green transition-colors"
              >
                Back to Game
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RewardBoostModal;
