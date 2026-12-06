import React from 'react';
import type { SlotSymbol } from './types';
import { IllustratedArtBadge, SYMBOL_ART_URLS } from './components/GameArt';

export const INITIAL_COINS = 1000;

export const REEL_VISUAL_SIZE = 5;
export const NUM_REELS = 6;

const TurtleFallbackSvg: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="24" fill="#134E4A" stroke="#F6E05E" strokeWidth="3" />
    <ellipse cx="32" cy="34" rx="14" ry="17" fill="#34D399" stroke="#F6E05E" strokeWidth="2.5" />
    <circle cx="32" cy="14" r="5" fill="#6EE7B7" stroke="#F6E05E" strokeWidth="2" />
  </svg>
);

const TurtleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <IllustratedArtBadge
    src={SYMBOL_ART_URLS.turtle}
    alt="Turtle Wild Jackpot"
    fallback={<TurtleFallbackSvg {...props} />}
    className={props.className}
  />
);

const MedicineWheelFallbackSvg: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="25" fill="#1F2937" stroke="#F6E05E" strokeWidth="3.5" />
    <path d="M32 7V57M7 32H57" stroke="#F6E05E" strokeWidth="3" />
    <circle cx="32" cy="32" r="8" fill="#EF4444" stroke="#F6E05E" strokeWidth="2.5" />
  </svg>
);

const MedicineWheelIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <IllustratedArtBadge
    src={SYMBOL_ART_URLS.medicineWheel}
    alt="Medicine Wheel"
    fallback={<MedicineWheelFallbackSvg {...props} />}
    className={props.className}
  />
);

const DreamcatcherFallbackSvg: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="26" r="16" stroke="#F6E05E" strokeWidth="3" fill="#0F172A" />
    <circle cx="32" cy="26" r="5" fill="#38BDF8" />
    <path d="M22 42L19 56M32 42V58M42 42L45 56" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const DreamcatcherIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <IllustratedArtBadge
    src={SYMBOL_ART_URLS.dreamcatcher}
    alt="Dreamcatcher"
    fallback={<DreamcatcherFallbackSvg {...props} />}
    className={props.className}
  />
);

const WildRiceIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <defs>
      <radialGradient id="riceBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#14532D" />
        <stop offset="100%" stopColor="#091512" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#riceBg)" stroke="#4FD1C5" strokeWidth="2.5" />
    <path d="M26 52C26 36 29 22 36 12" stroke="#F6E05E" strokeWidth="3" strokeLinecap="round" />
    <path d="M35 52C36 37 39 24 46 15" stroke="#68D391" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="35" cy="18" rx="3.2" ry="6" transform="rotate(20 35 18)" fill="#FDE68A" />
    <ellipse cx="31" cy="27" rx="3.2" ry="6" transform="rotate(-18 31 27)" fill="#F6E05E" />
    <ellipse cx="42" cy="23" rx="3" ry="5.5" transform="rotate(24 42 23)" fill="#A7F3D0" />
    <ellipse cx="38" cy="33" rx="3" ry="5.5" transform="rotate(-14 38 33)" fill="#FDE68A" />
  </svg>
);

const CedarIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <defs>
      <radialGradient id="cedarBg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#065F46" />
        <stop offset="100%" stopColor="#0B191E" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#cedarBg)" stroke="#68D391" strokeWidth="2.5" />
    <path d="M32 10L45 27H36L48 41H16L28 27H19L32 10Z" fill="#34D399" stroke="#064E3B" strokeWidth="2" strokeLinejoin="round" />
    <path d="M32 15L40 27H24L32 15Z" fill="#A7F3D0" opacity="0.45" />
    <rect x="29" y="41" width="6" height="12" rx="1.5" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
  </svg>
);

const StrawberryIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <defs>
      <radialGradient id="berryBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#4C0519" />
        <stop offset="100%" stopColor="#140912" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#berryBg)" stroke="#FB7185" strokeWidth="2.5" />
    <path
      d="M32 52C22 45 16 34 18 24C20 18 26 17 32 19C38 17 44 18 46 24C48 34 42 45 32 52Z"
      fill="#F43F5E"
      stroke="#FFE4E6"
      strokeWidth="1.8"
    />
    <path d="M23 19L32 13L41 19L32 22L23 19Z" fill="#34D399" stroke="#064E3B" strokeWidth="1.5" />
    <circle cx="27" cy="29" r="1.7" fill="#FDE68A" />
    <circle cx="36" cy="28" r="1.7" fill="#FDE68A" />
    <circle cx="31" cy="36" r="1.7" fill="#FDE68A" />
    <circle cx="26" cy="40" r="1.5" fill="#FDE68A" />
    <circle cx="37" cy="39" r="1.5" fill="#FDE68A" />
  </svg>
);

const BearPawIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <defs>
      <radialGradient id="pawBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#451A03" />
        <stop offset="100%" stopColor="#140D09" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#pawBg)" stroke="#F59E0B" strokeWidth="2.5" />
    <ellipse cx="32" cy="39" rx="12" ry="10" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.8" />
    <ellipse cx="18" cy="26" rx="4" ry="5.5" transform="rotate(-15 18 26)" fill="#FBBF24" />
    <ellipse cx="27" cy="20" rx="4" ry="6" fill="#FBBF24" />
    <ellipse cx="37" cy="20" rx="4" ry="6" fill="#FBBF24" />
    <ellipse cx="46" cy="26" rx="4" ry="5.5" transform="rotate(15 46 26)" fill="#FBBF24" />
  </svg>
);

const EagleFeatherIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} viewBox="0 0 64 64" fill="none">
    <defs>
      <radialGradient id="featherBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#1E3A5F" />
        <stop offset="100%" stopColor="#09131E" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#featherBg)" stroke="#38BDF8" strokeWidth="2.5" />
    <path
      d="M47 13C35 13 23 23 19 38L26 45C41 41 51 29 51 17L47 13Z"
      fill="#F8FAFC"
      stroke="#F6E05E"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M41 14L50 23L51 17L47 13L41 14Z" fill="#1E293B" />
    <path d="M13 51L46 18" stroke="#F6E05E" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const SLOT_SYMBOLS: { [key: string]: SlotSymbol } = {
  STRAWBERRY: { name: 'Strawberry', icon: StrawberryIcon, value: 2 },
  BEAR_PAW: { name: 'Bear Paw', icon: BearPawIcon, value: 5 },
  CEDAR: { name: 'Cedar', icon: CedarIcon, value: 10 },
  EAGLE_FEATHER: { name: 'Eagle Feather', icon: EagleFeatherIcon, value: 20 },
  DREAMCATCHER: { name: 'Dreamcatcher', icon: DreamcatcherIcon, value: 30 },
  MEDICINE_WHEEL: { name: 'Medicine Wheel', icon: MedicineWheelIcon, value: 50 },
  RICE: { name: 'Wild Rice', icon: WildRiceIcon, value: 0 }, // Scatter
  TURTLE: { name: 'Turtle', icon: TurtleIcon, value: 0 }, // Wild
};

export const REEL_SYMBOLS_KEYS = [
  'STRAWBERRY',
  'BEAR_PAW',
  'CEDAR',
  'EAGLE_FEATHER',
  'DREAMCATCHER',
  'MEDICINE_WHEEL',
  'RICE',
  'TURTLE',
];

const generateAdjacentWaysToPay = (numReels: number, numRows: number): [number, number][][] => {
  const allPaths: [number, number][][] = [];

  function findPaths(currentReel: number, currentRow: number, currentPath: [number, number][]) {
    if (currentReel === numReels - 1) {
      allPaths.push(currentPath);
      return;
    }

    for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
      const nextRow = currentRow + rowOffset;
      if (nextRow >= 0 && nextRow < numRows) {
        findPaths(currentReel + 1, nextRow, [...currentPath, [currentReel + 1, nextRow]]);
      }
    }
  }

  for (let startRow = 0; startRow < numRows; startRow++) {
    findPaths(0, startRow, [[0, startRow]]);
  }

  return allPaths;
};

export const PAYLINES: [number, number][][] = generateAdjacentWaysToPay(NUM_REELS, REEL_VISUAL_SIZE);

export const PAYOUTS: { [key: string]: { [count: number]: number } } = {
  STRAWBERRY: { 3: 5, 4: 10, 5: 25, 6: 60 },
  BEAR_PAW: { 3: 10, 4: 20, 5: 50, 6: 120 },
  CEDAR: { 3: 15, 4: 30, 5: 75, 6: 180 },
  EAGLE_FEATHER: { 3: 20, 4: 40, 5: 100, 6: 250 },
  DREAMCATCHER: { 3: 30, 4: 60, 5: 150, 6: 350 },
  MEDICINE_WHEEL: { 3: 50, 4: 100, 5: 250, 6: 500 },
  TURTLE_JACKPOT: { 5: 500, 6: 1000 },
};

export const BINGO_RANGES = {
  B: { min: 1, max: 15, count: 5 },
  I: { min: 16, max: 30, count: 5 },
  N: { min: 31, max: 45, count: 4 },
  G: { min: 46, max: 60, count: 5 },
  O: { min: 61, max: 75, count: 5 },
};

export const DAILY_REWARD_STORAGE_KEY = 'mountain-fortune-daily-reward';
export const DAILY_REWARD_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const DAILY_REWARD_STREAK_RESET_MS = 48 * 60 * 60 * 1000;
export const DAILY_REWARD_AMOUNTS = [100, 125, 150, 175, 200, 250, 350] as const;
