import React, { useEffect } from 'react';
import {
  ORAL_TRADITION_CODEX,
  type CodexPersistenceState,
} from '../engine/OralTraditionSystem';
import { TricksterSymbolArt } from './TricksterIcons';

interface TricksterCodexModalProps {
  isVisible: boolean;
  onClose: () => void;
  codexState: CodexPersistenceState;
}

const TricksterCodexModal: React.FC<TricksterCodexModalProps> = ({
  isVisible,
  onClose,
  codexState,
}) => {
  useEffect(() => {
    if (!isVisible) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const unlockedCount = codexState.unlockedIds.length;
  const totalCount = ORAL_TRADITION_CODEX.length;

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-modal-title"
    >
      <div
        className="bg-brand-dark rounded-xl shadow-2xl p-6 w-full max-w-3xl max-h-[85vh] flex flex-col border border-brand-teal/60 text-brand-light"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-700">
          <div>
            <h2 id="codex-modal-title" className="text-2xl font-bold text-brand-light">
              Oral Tradition &amp; Language Codex
            </h2>
            <p className="text-sm text-gray-300 mt-1 tabular-nums">
              {unlockedCount} of {totalCount} teachings unlocked · {codexState.narrativeSteps} total encounters recorded
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Codex"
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

        <div className="mt-4 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-4">
          {ORAL_TRADITION_CODEX.map((entry) => {
            const isUnlocked = codexState.unlockedIds.includes(entry.id);
            const count = codexState.encounters[entry.id] || 0;

            return (
              <div
                key={entry.id}
                className={`rounded-lg p-4 border transition-colors ${
                  isUnlocked
                    ? 'bg-gray-800/90 border-brand-teal/50'
                    : 'bg-gray-900/60 border-gray-800 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {entry.symbolId && (
                      <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-md bg-gray-900/80 p-1">
                        <TricksterSymbolArt id={entry.symbolId} className="w-8 h-8" />
                      </div>
                    )}
                    <div>
                      <div className="text-xs text-brand-teal font-semibold">
                        {entry.language} · {isUnlocked ? 'Unlocked' : 'Undiscovered'}
                      </div>
                      <h3 className="text-base font-bold text-brand-light">
                        {isUnlocked ? `${entry.term} — ${entry.meaning}` : entry.title}
                      </h3>
                    </div>
                  </div>
                  {isUnlocked && (
                    <span className="text-xs text-gray-400 tabular-nums shrink-0">
                      Seen {count}×
                    </span>
                  )}
                </div>

                {isUnlocked ? (
                  <div className="mt-3 space-y-2 text-sm">
                    <p className="text-brand-gold text-xs">
                      Pronunciation: <span className="font-semibold">{entry.phonetic}</span>
                    </p>
                    <p className="text-gray-200 leading-relaxed">{entry.storyFragment}</p>
                    <p className="text-xs text-gray-400 pt-1 border-t border-gray-700/70">
                      {entry.culturalNote}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-gray-400">
                    Land matching symbols or trigger trickster cascades in Trickster Wisdom Slots to unlock this teaching.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-gray-700 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-brand-teal text-brand-dark font-bold py-2 px-6 rounded-lg hover:bg-brand-green transition-colors duration-150 whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TricksterCodexModal;
