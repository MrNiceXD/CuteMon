'use client';

import React from 'react';
import { WeatherType } from '@/lib/game/types';

interface GymArenaBackdropProps {
  gymId?: string;
  isChampion?: boolean;
  weather?: WeatherType;
}

interface ArenaPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accent: string;
  accentSoft: string;
  floorTop: string;
  floorBottom: string;
  motif:
    | 'rock'
    | 'grass'
    | 'fighting'
    | 'water'
    | 'ghost'
    | 'steel'
    | 'ice'
    | 'electric'
    | 'champion'
    | 'route';
}

const ARENA_PALETTES: Record<string, ArenaPalette> = {
  gym_oreburgh: {
    skyTop: '#1c1510',
    skyMid: '#3d2a1b',
    skyBottom: '#654328',
    accent: '#f59e0b',
    accentSoft: 'rgba(245, 158, 11, 0.25)',
    floorTop: '#4c3422',
    floorBottom: '#23170e',
    motif: 'rock',
  },
  gym_eterna: {
    skyTop: '#081f13',
    skyMid: '#134329',
    skyBottom: '#1e693e',
    accent: '#4ade80',
    accentSoft: 'rgba(74, 222, 128, 0.24)',
    floorTop: '#1d5232',
    floorBottom: '#0d2918',
    motif: 'grass',
  },
  gym_veilstone: {
    skyTop: '#240c0c',
    skyMid: '#591818',
    skyBottom: '#8c281c',
    accent: '#fb7185',
    accentSoft: 'rgba(251, 113, 133, 0.26)',
    floorTop: '#6b271c',
    floorBottom: '#2c110d',
    motif: 'fighting',
  },
  gym_pastoria: {
    skyTop: '#071a2d',
    skyMid: '#0d3b66',
    skyBottom: '#13679e',
    accent: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.26)',
    floorTop: '#0e4c75',
    floorBottom: '#062033',
    motif: 'water',
  },
  gym_hearthome: {
    skyTop: '#12081f',
    skyMid: '#2d144d',
    skyBottom: '#4c1d7a',
    accent: '#c084fc',
    accentSoft: 'rgba(192, 132, 252, 0.28)',
    floorTop: '#331554',
    floorBottom: '#140824',
    motif: 'ghost',
  },
  gym_canalave: {
    skyTop: '#0f1722',
    skyMid: '#243447',
    skyBottom: '#3c5169',
    accent: '#94a3b8',
    accentSoft: 'rgba(148, 163, 184, 0.28)',
    floorTop: '#334155',
    floorBottom: '#141c27',
    motif: 'steel',
  },
  gym_snowpoint: {
    skyTop: '#082032',
    skyMid: '#124e73',
    skyBottom: '#247ba0',
    accent: '#67e8f9',
    accentSoft: 'rgba(103, 232, 249, 0.28)',
    floorTop: '#2a6f97',
    floorBottom: '#0c2d48',
    motif: 'ice',
  },
  gym_sunyshore: {
    skyTop: '#141106',
    skyMid: '#3a300b',
    skyBottom: '#695712',
    accent: '#facc15',
    accentSoft: 'rgba(250, 204, 21, 0.28)',
    floorTop: '#3d3411',
    floorBottom: '#181407',
    motif: 'electric',
  },
  gym_champion_cynthia: {
    skyTop: '#0c091a',
    skyMid: '#271947',
    skyBottom: '#4e317a',
    accent: '#facc15',
    accentSoft: 'rgba(250, 204, 21, 0.3)',
    floorTop: '#2c1e4a',
    floorBottom: '#0e0a1d',
    motif: 'champion',
  },
};

const ROUTE_DEFAULT_PALETTE: ArenaPalette = {
  skyTop: '#0c1f17',
  skyMid: '#183f2b',
  skyBottom: '#296342',
  accent: '#86efac',
  accentSoft: 'rgba(134, 239, 172, 0.2)',
  floorTop: '#204d34',
  floorBottom: '#0d2217',
  motif: 'route',
};

export function GymArenaBackdrop({
  gymId,
  isChampion,
  weather = 'none',
}: GymArenaBackdropProps) {
  const key = isChampion ? 'gym_champion_cynthia' : gymId ?? '';
  const palette = ARENA_PALETTES[key] ?? ROUTE_DEFAULT_PALETTE;

  return (
    <div
      data-testid="gym-arena-backdrop"
      data-arena-motif={palette.motif}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Rich full-viewport thematic arena gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, ${palette.skyTop} 0%, ${palette.skyMid} 48%, ${palette.skyBottom} 74%, ${palette.floorTop} 75%, ${palette.floorBottom} 100%)`,
        }}
      />

      {/* Architectural SVG Arena Scenery tailored to each Sinnoh Gym / Champion */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-90"
      >
        <defs>
          <radialGradient id="arenaSpotlight" cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.34" />
            <stop offset="65%" stopColor={palette.accent} stopOpacity="0.06" />
            <stop offset="100%" stopColor={palette.accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stadium Spotlight */}
        <rect x="0" y="0" width="1440" height="900" fill="url(#arenaSpotlight)" />

        {/* Perspective Arena Floor Lines */}
        <g opacity="0.22" stroke={palette.accent} strokeWidth="2">
          <line x1="0" y1="675" x2="1440" y2="675" />
          <line x1="720" y1="675" x2="120" y2="900" />
          <line x1="720" y1="675" x2="420" y2="900" />
          <line x1="720" y1="675" x2="720" y2="900" />
          <line x1="720" y1="675" x2="1020" y2="900" />
          <line x1="720" y1="675" x2="1320" y2="900" />
          <ellipse cx="720" cy="760" rx="460" ry="74" fill="none" strokeWidth="3" />
          <ellipse cx="720" cy="760" rx="180" ry="28" fill="none" strokeWidth="2.5" />
        </g>

        {/* Motif-specific Gym Architecture */}
        {palette.motif === 'rock' && (
          <g opacity="0.5">
            <polygon points="0,675 180,310 340,675" fill="#2d1f14" />
            <polygon points="210,675 370,390 520,675" fill="#3b2819" />
            <polygon points="940,675 1110,360 1280,675" fill="#3b2819" />
            <polygon points="1140,675 1320,270 1440,675" fill="#26190f" />
            {/* Mine support lanterns */}
            <circle cx="240" cy="480" r="14" fill="#fbbf24" opacity="0.8" />
            <circle cx="1200" cy="460" r="14" fill="#fbbf24" opacity="0.8" />
          </g>
        )}

        {palette.motif === 'grass' && (
          <g opacity="0.48">
            {/* Botanical greenhouse arches & leafy canopy */}
            <path d="M 100 675 Q 240 260 380 675" fill="none" stroke="#4ade80" strokeWidth="5" />
            <path d="M 1060 675 Q 1200 260 1340 675" fill="none" stroke="#4ade80" strokeWidth="5" />
            <circle cx="170" cy="250" r="130" fill="#14532d" />
            <circle cx="310" cy="190" r="105" fill="#166534" />
            <circle cx="1260" cy="240" r="135" fill="#14532d" />
            <circle cx="1110" cy="185" r="100" fill="#166534" />
          </g>
        )}

        {palette.motif === 'fighting' && (
          <g opacity="0.48">
            {/* Dojo pillars & sliding shoji screens */}
            <rect x="90" y="160" width="76" height="515" fill="#381111" stroke="#fb7185" strokeWidth="2" />
            <rect x="1274" y="160" width="76" height="515" fill="#381111" stroke="#fb7185" strokeWidth="2" />
            <rect x="200" y="230" width="220" height="445" fill="rgba(255,228,230,0.08)" stroke="#fda4af" strokeWidth="2" />
            <rect x="1020" y="230" width="220" height="445" fill="rgba(255,228,230,0.08)" stroke="#fda4af" strokeWidth="2" />
            <circle cx="720" cy="260" r="110" fill="none" stroke="#fb7185" strokeWidth="4" opacity="0.35" />
          </g>
        )}

        {palette.motif === 'water' && (
          <g opacity="0.5">
            {/* Pastoria Aquatic Arena pools & cascades */}
            <rect x="110" y="180" width="140" height="495" fill="rgba(56,189,248,0.16)" />
            <rect x="1190" y="180" width="140" height="495" fill="rgba(56,189,248,0.16)" />
            <path d="M 0 610 Q 360 560 720 610 T 1440 610 L 1440 675 L 0 675 Z" fill="rgba(14,165,233,0.28)" />
            <circle cx="280" cy="340" r="34" fill="none" stroke="#7dd3fc" strokeWidth="2" />
            <circle cx="1150" cy="300" r="46" fill="none" stroke="#7dd3fc" strokeWidth="2" />
          </g>
        )}

        {palette.motif === 'ghost' && (
          <g opacity="0.55">
            {/* Hearthome Gothic Cathedral stained-glass arches & spectral candles */}
            <path d="M 160 675 L 160 280 Q 250 140 340 280 L 340 675 Z" fill="rgba(168,85,247,0.14)" stroke="#c084fc" strokeWidth="2.5" />
            <path d="M 1100 675 L 1100 280 Q 1190 140 1280 280 L 1280 675 Z" fill="rgba(168,85,247,0.14)" stroke="#c084fc" strokeWidth="2.5" />
            <circle cx="250" cy="330" r="10" fill="#e879f9" />
            <circle cx="1190" cy="330" r="10" fill="#e879f9" />
            <circle cx="720" cy="190" r="65" fill="none" stroke="#d8b4fe" strokeWidth="2" strokeDasharray="8 6" />
          </g>
        )}

        {palette.motif === 'steel' && (
          <g opacity="0.5">
            {/* Canalave Industrial Steel Girders & Riveted Platforms */}
            <rect x="80" y="120" width="90" height="555" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
            <rect x="1270" y="120" width="90" height="555" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
            <line x1="80" y1="220" x2="170" y2="340" stroke="#64748b" strokeWidth="4" />
            <line x1="170" y1="220" x2="80" y2="340" stroke="#64748b" strokeWidth="4" />
            <line x1="1270" y1="220" x2="1360" y2="340" stroke="#64748b" strokeWidth="4" />
            <line x1="1360" y1="220" x2="1270" y2="340" stroke="#64748b" strokeWidth="4" />
            <polygon points="480,675 720,460 960,675" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
          </g>
        )}

        {palette.motif === 'ice' && (
          <g opacity="0.56">
            {/* Snowpoint Glacial Ice Crystals */}
            <polygon points="90,675 180,220 290,675" fill="rgba(165,243,252,0.22)" stroke="#67e8f9" strokeWidth="2" />
            <polygon points="220,675 310,360 400,675" fill="rgba(224,242,254,0.18)" stroke="#bae6fd" strokeWidth="2" />
            <polygon points="1050,675 1150,340 1250,675" fill="rgba(224,242,254,0.18)" stroke="#bae6fd" strokeWidth="2" />
            <polygon points="1160,675 1280,210 1390,675" fill="rgba(165,243,252,0.22)" stroke="#67e8f9" strokeWidth="2" />
          </g>
        )}

        {palette.motif === 'electric' && (
          <g opacity="0.52">
            {/* Sunyshore Rotating Gear Silhouette & Lightning Coils */}
            <circle cx="240" cy="360" r="110" fill="none" stroke="#facc15" strokeWidth="8" strokeDasharray="24 14" />
            <circle cx="1200" cy="360" r="110" fill="none" stroke="#facc15" strokeWidth="8" strokeDasharray="24 14" />
            <polyline points="210,130 250,230 220,245 270,345" fill="none" stroke="#fef08a" strokeWidth="4" />
            <polyline points="1230,130 1190,230 1220,245 1170,345" fill="none" stroke="#fef08a" strokeWidth="4" />
          </g>
        )}

        {palette.motif === 'champion' && (
          <g opacity="0.62">
            {/* Sinnoh Champion Hall of Fame Columns & Golden Crest */}
            <rect x="110" y="100" width="72" height="575" fill="#1e1538" stroke="#facc15" strokeWidth="2.5" />
            <rect x="260" y="150" width="56" height="525" fill="#231942" stroke="#c084fc" strokeWidth="2" />
            <rect x="1258" y="100" width="72" height="575" fill="#1e1538" stroke="#facc15" strokeWidth="2.5" />
            <rect x="1124" y="150" width="56" height="525" fill="#231942" stroke="#c084fc" strokeWidth="2" />
            <circle cx="720" cy="240" r="125" fill="none" stroke="#facc15" strokeWidth="3.5" opacity="0.55" />
            <polygon points="720,130 755,215 845,215 772,268 798,350 720,298 642,350 668,268 595,215 685,215" fill="rgba(250,204,21,0.16)" stroke="#fde047" strokeWidth="2" />
          </g>
        )}

        {palette.motif === 'route' && (
          <g opacity="0.45">
            <path d="M 0 675 Q 240 480 480 610 T 960 590 T 1440 675 Z" fill="#143a26" />
            <circle cx="190" cy="220" r="85" fill="rgba(254, 240, 138, 0.14)" />
          </g>
        )}
      </svg>

      {/* Subtle atmospheric weather tint inside battle backdrop */}
      {weather === 'sun' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 84% 12%, rgba(254, 240, 138, 0.28), rgba(245, 158, 11, 0.08) 45%, transparent 72%)',
          }}
        />
      )}
      {weather === 'rain' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'repeating-linear-gradient(108deg, rgba(186, 230, 253, 0.12) 0px, rgba(186, 230, 253, 0.12) 2px, transparent 2px, transparent 26px)',
          }}
        />
      )}
      {weather === 'sandstorm' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(12deg, rgba(180, 83, 9, 0.22), rgba(251, 191, 36, 0.12) 55%, rgba(120, 53, 15, 0.2))',
          }}
        />
      )}
      {weather === 'hail' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 20%, rgba(186, 230, 253, 0.22), rgba(14, 116, 144, 0.14) 70%, transparent 100%)',
          }}
        />
      )}

      {/* Soft vignette framing the battle panel */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 42%, rgba(6, 10, 14, 0.62) 100%)',
        }}
      />
    </div>
  );
}
