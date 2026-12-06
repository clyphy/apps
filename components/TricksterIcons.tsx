import React from 'react';
import type { TricksterSymbolId } from '../engine/TricksterGameEngine';
import { IllustratedArtBadge, SYMBOL_ART_URLS } from './GameArt';

interface IconProps {
  className?: string;
}

const CoyoteFallbackSvg: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="56" height="56" rx="12" fill="#1C1917" stroke="#F6E05E" strokeWidth="2.5" />
    <path
      d="M18 15L26 24H38L46 15L44 31L50 38L36 51H28L14 38L20 31L18 15Z"
      fill="#F6E05E"
      stroke="#1A202C"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M25 32L29 34L26 36L25 32Z" fill="#1A202C" />
    <path d="M39 32L35 34L38 36L39 32Z" fill="#1A202C" />
  </svg>
);

export const CoyoteIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <IllustratedArtBadge
    src={SYMBOL_ART_URLS.coyote}
    alt="Coyote Wild"
    fallback={<CoyoteFallbackSvg className={className} />}
    className={className}
  />
);

const NanabozhoFallbackSvg: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="56" height="56" rx="12" fill="#0B1D26" stroke="#4FD1C5" strokeWidth="2.5" />
    <path
      d="M23 12C19 12 18 19 22 28C18 32 17 40 22 46C26 51 38 51 42 46C47 40 46 32 42 28C46 19 45 12 41 12C38 12 35 18 34 25H30C29 18 26 12 23 12Z"
      fill="#4FD1C5"
      stroke="#1A202C"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="19" r="3" fill="#F6E05E" />
  </svg>
);

export const NanabozhoIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <IllustratedArtBadge
    src={SYMBOL_ART_URLS.nanabozho}
    alt="Nanabozho Scatter"
    fallback={<NanabozhoFallbackSvg className={className} />}
    className={className}
  />
);

export const RugarooIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="rugarooBg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#7F1D1D" />
        <stop offset="100%" stopColor="#140B0D" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#rugarooBg)" stroke="#F87171" strokeWidth="2.5" />
    <path
      d="M17 19L23 11L28 20H36L41 11L47 19L51 34L42 50H22L13 34L17 19Z"
      fill="#DC2626"
      stroke="#FCA5A5"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M22 29L28 32L23 34L22 29Z" fill="#F6E05E" />
    <path d="M42 29L36 32L41 34L42 29Z" fill="#F6E05E" />
    <path d="M25 43L28 39L32 44L36 39L39 43" stroke="#F7FAFC" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const FeatherIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="tricksterFeatherBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#1E3A5F" />
        <stop offset="100%" stopColor="#09131E" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#tricksterFeatherBg)" stroke="#38BDF8" strokeWidth="2.5" />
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

export const CedarIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="tricksterCedarBg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#065F46" />
        <stop offset="100%" stopColor="#0B191E" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#tricksterCedarBg)" stroke="#68D391" strokeWidth="2.5" />
    <path d="M32 10L45 27H36L48 41H16L28 27H19L32 10Z" fill="#34D399" stroke="#064E3B" strokeWidth="2" strokeLinejoin="round" />
    <rect x="29" y="41" width="6" height="12" rx="1.5" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
  </svg>
);

export const StoneIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="stoneBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0F172A" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#stoneBg)" stroke="#94A3B8" strokeWidth="2.5" />
    <path
      d="M16 40C14 29 21 19 33 18C45 17 51 26 49 38C47 46 40 49 31 49C22 49 17 45 16 40Z"
      fill="#94A3B8"
      stroke="#E2E8F0"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M23 30C27 26 35 25 41 28" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M23 39H38" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const TricksterSymbolArt: React.FC<{ id: TricksterSymbolId; className?: string }> = ({
  id,
  className,
}) => {
  switch (id) {
    case 'coyote':
      return <CoyoteIcon className={className} />;
    case 'nanabozho':
      return <NanabozhoIcon className={className} />;
    case 'rugaroo':
      return <RugarooIcon className={className} />;
    case 'feather':
      return <FeatherIcon className={className} />;
    case 'cedar':
      return <CedarIcon className={className} />;
    case 'stone':
      return <StoneIcon className={className} />;
  }
};
