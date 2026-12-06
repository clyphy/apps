// FIX: Add missing React import to resolve 'Cannot find namespace' error.
import type React from 'react';

export type View = 'lobby' | 'slots' | 'trickster' | 'eagle' | 'bingo';

export interface SlotSymbol {
  name: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  value: number; // For payout calculation
}

export type Reel = SlotSymbol[];
export type Reels = [Reel, Reel, Reel];

export type BingoNumber = number | 'FREE';
export type BingoRow = [BingoNumber, BingoNumber, BingoNumber, BingoNumber, BingoNumber];
export type BingoCard = [BingoRow, BingoRow, BingoRow, BingoRow, BingoRow];

export enum GameStatus {
    Idle = 'idle',
    Playing = 'playing',
    Paused = 'paused',
    Bingo = 'bingo'
}

export interface DailyRewardState {
  lastClaimedAt: number | null;
  streak: number;
}