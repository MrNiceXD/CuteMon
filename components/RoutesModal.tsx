'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudRain,
  Compass,
  Crown,
  HeartPulse,
  Lock,
  MapPin,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Wind,
  X,
} from 'lucide-react';
import { WEATHER_META_PT } from '@/lib/game/abilities';
import { SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import {
  getEffectiveGymBattleDef,
  getGymById,
  getGymRematchStatus,
  getMapNodeUnlockHint,
  getNextRecommendedMapNodeId,
  getRouteById,
  getRouteProgress,
  isGymUnlocked,
  isRouteChallengeComplete,
  POKEMON_CENTER_ROUTE_ID,
  RegionMapNode,
  SINNOH_GYMS,
  SINNOH_MAP_EDGES,
  SINNOH_MAP_NODES,
  SINNOH_ROUTES,
  STARTER_SANCTUARY_ROUTE_ID,
} from '@/lib/game/routes';
import {
  RouteProgressState,
  TrainerBattleDef,
  TrainerPokemonSpec,
} from '@/lib/game/types';
import {
  BadgeSprite,
  LeaderSprite,
  PokeGoldIcon,
  PokemonSprite,
} from './SpriteIcon';

interface RoutesModalProps {
  currentRouteId: string;
  unlockedRouteIds: string[];
  visitedRouteIds: string[];
  routeProgress: Record<string, RouteProgressState>;
  defeatedGymIds: string[];
  gymClears: Record<string, number>;
  gymDynamicTeams: Record<string, TrainerPokemonSpec[]>;
  gymRematchDefeats: Record<string, number>;
  trainerPoints: number;
  pokegold: number;
  seenSpecies: string[];
  caughtSpecies: string[];
  onTravelRoute: (routeId: string) => void;
  onTravelPokemonCenter: () => void;
  onOpenMart: () => void;
  onStartBattle: (battle: TrainerBattleDef) => void;
  onClose: () => void;
}

export function RoutesModal({
  currentRouteId,
  unlockedRouteIds,
  visitedRouteIds,
  routeProgress,
  defeatedGymIds,
  gymClears,
  gymDynamicTeams,
  gymRematchDefeats,
  trainerPoints,
  pokegold,
  seenSpecies,
  caughtSpecies,
  onTravelRoute,
  onTravelPokemonCenter,
  onOpenMart,
  onStartBattle,
  onClose,
}: RoutesModalProps) {
  const initialSelectedId = useMemo(() => {
    const match = SINNOH_MAP_NODES.find((n) => n.routeId === currentRouteId);
    return match ? match.id : 'node_r201';
  }, [currentRouteId]);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(initialSelectedId);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const seenSet = useMemo(() => new Set(seenSpecies), [seenSpecies]);
  const caughtSet = useMemo(() => new Set(caughtSpecies), [caughtSpecies]);

  const nodeUnlockMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const node of SINNOH_MAP_NODES) {
      if (node.kind === 'route' && node.routeId) {
        map[node.id] = unlockedRouteIds.includes(node.routeId);
      } else if (node.kind === 'city') {
        if (!node.gymId) {
          // Twinleaf Town is always accessible
          map[node.id] = true;
        } else {
          const gym = getGymById(node.gymId);
          map[node.id] = gym
            ? isGymUnlocked(gym, routeProgress, defeatedGymIds) ||
              defeatedGymIds.includes(gym.id) ||
              (gym.unlocksRouteId ? unlockedRouteIds.includes(gym.unlocksRouteId) : false)
            : false;
        }
      }
    }
    return map;
  }, [unlockedRouteIds, routeProgress, defeatedGymIds]);

  const nextRecommendedNodeId = useMemo(
    () =>
      getNextRecommendedMapNodeId({
        unlockedRouteIds,
        routeProgress,
        defeatedGymIds,
      }),
    [unlockedRouteIds, routeProgress, defeatedGymIds]
  );

  const nodesById = useMemo(
    () => Object.fromEntries(SINNOH_MAP_NODES.map((n) => [n.id, n])),
    []
  );

  const selectedNode: RegionMapNode = nodesById[selectedNodeId] ?? SINNOH_MAP_NODES[1];
  const hoveredNode: RegionMapNode | null = hoveredNodeId ? nodesById[hoveredNodeId] ?? null : null;

  const selectedRoute =
    selectedNode.kind === 'route' && selectedNode.routeId
      ? getRouteById(selectedNode.routeId)
      : null;
  const selectedGym =
    selectedNode.kind === 'city' && selectedNode.gymId
      ? getGymById(selectedNode.gymId) ?? null
      : null;

  const hoveredNodeUnlocked = hoveredNode ? Boolean(nodeUnlockMap[hoveredNode.id]) : false;

  const hoveredRoute =
    hoveredNode &&
    hoveredNodeUnlocked &&
    hoveredNode.kind === 'route' &&
    hoveredNode.routeId &&
    visitedRouteIds.includes(hoveredNode.routeId)
      ? getRouteById(hoveredNode.routeId)
      : null;

  const hoveredLockedHint =
    hoveredNode && !hoveredNodeUnlocked
      ? getMapNodeUnlockHint({
          node: hoveredNode,
          routeProgress,
          defeatedGymIds,
        })
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label="Mapa da Região de Sinnoh"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#eab308]/35 bg-[#121c16] text-[#f6f1e3] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#17241c] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#eab308]/40 bg-[#eab308]/15 text-[#fde047]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#fef3c7]">
                Mapa da Região de Sinnoh
              </h2>
              <p className="text-xs text-[#a7b8ad]">
                Passe o mouse em rotas visitadas para ver os Pokémon ou em rotas bloqueadas para ver como desbloquear
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 tabular-nums">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <span>{trainerPoints} pts</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs font-semibold text-[#fde047] tabular-nums">
              <PokeGoldIcon size={15} />
              <span>{pokegold}₽</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Mapa de Sinnoh"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-[#cbd5ce] transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Split: Left Illustrated Sinnoh Map / Right Location Details */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.62fr_1fr]">
          {/* Interactive Region Map Canvas */}
          <div className="relative flex flex-col overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0d1c24] shadow-inner">
            <div className="relative aspect-[5/3] w-full select-none overflow-hidden">
              {/* Illustrated Full-Sinnoh Geography SVG (All 8 Gyms & 21 Routes) */}
              <svg
                viewBox="0 0 1000 600"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="sinnohSea" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0d263b" />
                    <stop offset="50%" stopColor="#123a54" />
                    <stop offset="100%" stopColor="#091e30" />
                  </linearGradient>
                  <linearGradient id="sinnohLand" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0%" stopColor="#2a5738" />
                    <stop offset="55%" stopColor="#356b43" />
                    <stop offset="100%" stopColor="#295637" />
                  </linearGradient>
                  <linearGradient id="sinnohSnow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#dbeafe" />
                    <stop offset="65%" stopColor="#bae6fd" />
                    <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.45" />
                  </linearGradient>
                  <linearGradient id="sinnohMarsh" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#1f5446" />
                    <stop offset="100%" stopColor="#16423a" />
                  </linearGradient>
                  <linearGradient id="coronetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="48%" stopColor="#57534e" />
                    <stop offset="100%" stopColor="#3f3f46" />
                  </linearGradient>
                  <pattern id="seaGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="rgba(125,211,252,0.06)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>

                {/* Sea Backdrop + Compass Grid */}
                <rect width="1000" height="600" fill="url(#sinnohSea)" />
                <rect width="1000" height="600" fill="url(#seaGrid)" />

                {/* Iron Island Islet (Far Northwest) */}
                <path
                  d="M 38 228 C 34 196, 56 172, 86 176 C 112 180, 118 214, 104 238 C 90 256, 46 254, 38 228 Z"
                  fill="#475569"
                  stroke="#94a3b8"
                  strokeOpacity="0.45"
                  strokeWidth="3"
                />

                {/* Subtle Coastline Halo */}
                <path
                  d="M 42 365 C 32 328, 72 308, 128 318 C 154 244, 178 158, 286 106 C 365 68, 438 88, 488 54 C 520 22, 650 14, 718 44 C 756 64, 754 128, 782 162 C 858 188, 932 288, 962 418 C 974 494, 956 558, 892 566 C 790 578, 636 576, 476 572 C 306 568, 162 582, 102 550 C 78 518, 112 436, 98 398 C 72 392, 48 386, 42 365 Z"
                  fill="#1e4d6b"
                  opacity="0.62"
                />

                {/* Sinnoh Main Landmass (Canalave West -> Snowpoint North -> Sunyshore East) */}
                <path
                  d="M 52 360 C 46 334, 82 320, 134 328 C 158 252, 186 170, 292 120 C 370 84, 444 102, 496 66 C 526 32, 646 24, 706 54 C 740 72, 738 136, 768 172 C 844 198, 916 296, 946 420 C 958 490, 940 546, 882 554 C 782 566, 632 564, 478 560 C 312 556, 174 568, 116 538 C 96 510, 126 436, 110 394 C 82 388, 56 382, 52 360 Z"
                  fill="url(#sinnohLand)"
                  stroke="#a7f3d0"
                  strokeOpacity="0.26"
                  strokeWidth="3.5"
                />

                {/* Northern Snowfields & Snowpoint Tundra (Route 216, Lake Acuity, Snowpoint) */}
                <path
                  d="M 480 128 C 482 72, 514 34, 598 30 C 674 26, 728 50, 724 102 C 720 144, 672 162, 600 162 C 528 162, 478 158, 480 128 Z"
                  fill="url(#sinnohSnow)"
                  opacity="0.72"
                />

                {/* Lake Acuity (Frozen Glacial Lake) */}
                <ellipse
                  cx="578"
                  cy="62"
                  rx="24"
                  ry="14"
                  fill="#0284c7"
                  stroke="#e0f2fe"
                  strokeWidth="2"
                  opacity="0.9"
                />

                {/* Floaroma Flower Fields */}
                <ellipse cx="204" cy="216" rx="54" ry="34" fill="#4d7c3f" opacity="0.74" />
                <circle cx="176" cy="204" r="4.5" fill="#f472b6" opacity="0.82" />
                <circle cx="196" cy="234" r="4" fill="#fde047" opacity="0.85" />
                <circle cx="228" cy="198" r="4.5" fill="#fb7185" opacity="0.8" />
                <circle cx="238" cy="226" r="3.8" fill="#c084fc" opacity="0.8" />

                {/* Eterna Forest Dark Canopy */}
                <ellipse cx="352" cy="134" rx="64" ry="36" fill="#14532d" opacity="0.82" />
                <circle cx="322" cy="132" r="18" fill="#166534" opacity="0.85" />
                <circle cx="356" cy="120" r="20" fill="#15803d" opacity="0.82" />
                <circle cx="384" cy="136" r="17" fill="#166534" opacity="0.85" />

                {/* Lake Verity (Near Twinleaf / Route 201) */}
                <ellipse
                  cx="154"
                  cy="452"
                  rx="26"
                  ry="16"
                  fill="#0284c7"
                  stroke="#7dd3fc"
                  strokeWidth="2"
                  opacity="0.88"
                />
                <circle cx="154" cy="452" r="5" fill="#34d399" opacity="0.85" />

                {/* Lake Valor (East of Route 214 / Veilstone) */}
                <ellipse
                  cx="860"
                  cy="322"
                  rx="24"
                  ry="16"
                  fill="#0284c7"
                  stroke="#7dd3fc"
                  strokeWidth="2"
                  opacity="0.88"
                />
                <circle cx="860" cy="322" r="5" fill="#34d399" opacity="0.85" />

                {/* Great Marsh Wetlands (Pastoria Southeast) */}
                <ellipse cx="754" cy="466" rx="84" ry="58" fill="url(#sinnohMarsh)" opacity="0.82" />
                <ellipse cx="742" cy="454" rx="22" ry="11" fill="#0e7490" opacity="0.52" />
                <ellipse cx="786" cy="480" rx="18" ry="10" fill="#0e7490" opacity="0.52" />

                {/* Sunyshore Sandy Solar Coastline (Far Southeast) */}
                <path
                  d="M 870 388 C 908 386, 944 426, 948 486 C 950 532, 922 552, 876 550 C 864 514, 862 436, 870 388 Z"
                  fill="#ca8a04"
                  opacity="0.28"
                />

                {/* Central Mt. Coronet Spine (Dividing West & East Sinnoh!) */}
                <g opacity="0.88">
                  <polygon points="578,248 616,162 656,248" fill="url(#coronetGrad)" />
                  <polygon points="602,192 616,162 630,192 621,186 616,195 610,186" fill="#e2e8f0" />
                  <polygon points="516,324 562,226 608,324" fill="url(#coronetGrad)" />
                  <polygon points="546,260 562,226 578,260 568,254 562,264 555,254" fill="#cbd5e1" opacity="0.85" />
                  <polygon points="468,368 506,294 544,368" fill="#52525b" />
                </g>

                {/* Pokémon League Island (Far East) */}
                <path
                  d="M 894 214 C 892 184, 916 168, 946 172 C 974 176, 984 206, 974 234 C 962 256, 902 250, 894 214 Z"
                  fill="#44403c"
                  stroke="#facc15"
                  strokeOpacity="0.45"
                  strokeWidth="3"
                />

                {/* Starter Sanctuary Isle (Far Northeast) */}
                <path
                  d="M 888 94 C 886 64, 912 46, 944 50 C 972 54, 980 86, 968 114 C 954 136, 896 130, 888 94 Z"
                  fill="#1f6340"
                  stroke="#4ade80"
                  strokeOpacity="0.55"
                  strokeWidth="3"
                />
                <circle cx="930" cy="92" r="22" fill="#4ade80" opacity="0.16" />

                {/* Region Watermark Label in Open North Sea */}
                <text
                  x="756"
                  y="78"
                  fill="rgba(254, 243, 199, 0.24)"
                  fontSize="22"
                  fontWeight="800"
                  letterSpacing="6"
                >
                  SINNOH
                </text>

                {/* Connecting Route Roads */}
                {SINNOH_MAP_EDGES.map(([fromId, toId]) => {
                  const a = nodesById[fromId];
                  const b = nodesById[toId];
                  if (!a || !b) return null;
                  const unlockedEdge = nodeUnlockMap[fromId] && nodeUnlockMap[toId];
                  return (
                    <g key={`${fromId}-${toId}`}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={unlockedEdge ? '#fef08a' : '#475569'}
                        strokeWidth={unlockedEdge ? 5.5 : 4}
                        strokeDasharray={unlockedEdge ? 'none' : '8 7'}
                        strokeLinecap="round"
                        opacity={unlockedEdge ? 0.85 : 0.45}
                      />
                      {unlockedEdge && (
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke="#854d0e"
                          strokeWidth="1.6"
                          strokeDasharray="5 5"
                          opacity="0.52"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Interactive Route & City Nodes Overlay */}
              {SINNOH_MAP_NODES.map((node) => {
                const isUnlocked = Boolean(nodeUnlockMap[node.id]);
                const isSelected = selectedNode.id === node.id;
                const isNextRecommended = node.id === nextRecommendedNodeId;
                const isCurrent =
                  (node.kind === 'route' && node.routeId === currentRouteId) ||
                  (node.id === 'city_twinleaf' && currentRouteId === POKEMON_CENTER_ROUTE_ID);
                const isCity = node.kind === 'city';
                const gymDef = node.gymId ? getGymById(node.gymId) : undefined;
                const isChampionNode = Boolean(gymDef?.isChampion);
                const isSanctuaryNode = node.routeId === STARTER_SANCTUARY_ROUTE_ID;
                const badgeEarned = gymDef ? defeatedGymIds.includes(gymDef.id) : false;
                const leftPct = (node.x / 1000) * 100;
                const topPct = (node.y / 600) * 100;

                return (
                  <div
                    key={node.id}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() =>
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev))
                    }
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                    }}
                    data-map-node-wrap={node.id}
                    data-next-recommended={isNextRecommended ? 'true' : 'false'}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ${
                      isUnlocked ? 'hover:z-30 hover:scale-110' : 'hover:z-20'
                    } ${isSelected || isNextRecommended ? 'z-20' : 'z-10'} ${
                      isSelected ? 'scale-110' : ''
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) return;
                        setSelectedNodeId(node.id);
                      }}
                      aria-label={`${node.label}${isNextRecommended ? ' (próxima rota recomendada)' : ''}${isUnlocked ? '' : ' (bloqueada)'}`}
                      data-map-node={node.id}
                      data-unlocked={isUnlocked ? 'true' : 'false'}
                      className={`group relative flex flex-col items-center focus:outline-none ${
                        isUnlocked
                          ? 'cursor-pointer'
                          : 'cursor-not-allowed opacity-60 grayscale'
                      }`}
                    >
                      {isNextRecommended && isUnlocked && (
                        <span
                          data-testid="map-next-route-indicator"
                          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#fef08a] bg-[#eab308] px-1.5 py-px text-[8px] font-black tracking-wider text-[#111827] shadow-lg animate-bounce"
                        >
                          PRÓXIMA
                        </span>
                      )}

                      <div
                        className={`relative mx-auto flex items-center justify-center shadow-lg transition ${
                          isCity
                            ? 'h-8 w-8 rounded-lg border-2'
                            : 'h-6 w-6 rounded-full border-2'
                        } ${
                          !isUnlocked
                            ? 'border-slate-500 bg-slate-800/90 text-slate-400'
                            : isSelected
                              ? 'border-[#fef08a] bg-[#eab308] text-[#111827] ring-3 ring-[#eab308]/35'
                              : isChampionNode
                                ? 'border-[#fde047] bg-[#2f230e] text-[#fde047]'
                                : isSanctuaryNode
                                  ? 'border-[#86efac] bg-[#143524] text-[#86efac]'
                                  : isCity
                                    ? 'border-amber-300/90 bg-[#1a2e22] text-amber-200'
                                    : 'border-emerald-300/90 bg-[#132a1d] text-emerald-200'
                        }`}
                      >
                        {isNextRecommended && isUnlocked && (
                          <span className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#facc15] animate-ping opacity-75" />
                        )}

                        {!isUnlocked ? (
                          <Lock className="h-3 w-3" />
                        ) : isChampionNode ? (
                          <Crown className="h-4 w-4 text-[#fde047]" />
                        ) : isCity && gymDef ? (
                          <BadgeSprite
                            badgeId={gymDef.badgeId}
                            size={20}
                            className={badgeEarned ? '' : 'opacity-70'}
                          />
                        ) : isCity ? (
                          <HeartPulse className="h-4 w-4 text-rose-400" />
                        ) : isSanctuaryNode ? (
                          <Sparkles className="h-3.5 w-3.5 text-[#86efac]" />
                        ) : (
                          <MapPin className="h-3 w-3" />
                        )}

                        {isCurrent && (
                          <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-rose-500 ring-2 ring-[#0d1c24]">
                            <span className="h-1 w-1 rounded-full bg-white" />
                          </span>
                        )}
                      </div>

                      {/* Clean Compact Map Label */}
                      <div
                        className={`mt-0.5 whitespace-nowrap rounded border px-1 py-px text-[9px] leading-tight font-bold shadow ${
                          !isUnlocked
                            ? 'border-slate-600/60 bg-slate-900/92 text-slate-400'
                            : isNextRecommended
                              ? 'border-[#facc15] bg-[#2a220c]/95 text-[#fef08a]'
                              : isSelected
                                ? 'border-[#eab308] bg-[#1a251e] text-[#fef08a]'
                                : 'border-white/15 bg-[#0e1712]/92 text-[#f6f1e3]'
                        }`}
                      >
                        {node.label}
                      </div>
                    </button>
                  </div>
                );
              })}

              {/* Custom Dark Hover Popup for Visited Routes (Wild Pokémon + Levels) */}
              {hoveredNode && hoveredRoute && (() => {
                const leftPct = (hoveredNode.x / 1000) * 100;
                const topPct = (hoveredNode.y / 600) * 100;
                const showAbove = topPct > 52;
                return (
                <div
                  style={{
                    left: `${Math.min(Math.max(leftPct, 20), 78)}%`,
                    top: `${showAbove ? Math.max(8, topPct - 30) : Math.min(68, topPct + 14)}%`,
                  }}
                  data-testid="route-hover-popup"
                  className="pointer-events-none absolute z-30 w-64 -translate-x-1/2 rounded-xl border border-[#eab308]/45 bg-[#0e1712]/95 p-3 shadow-2xl backdrop-blur-md"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5 gap-2">
                    <span className="text-xs font-bold text-[#fef3c7] truncate">
                      {hoveredRoute.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hoveredRoute.weather && hoveredRoute.weather !== 'none' && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                          style={{
                            backgroundColor: WEATHER_META_PT[hoveredRoute.weather].bgColor,
                            color: WEATHER_META_PT[hoveredRoute.weather].color,
                          }}
                        >
                          {WEATHER_META_PT[hoveredRoute.weather].shortLabel}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-emerald-300 tabular-nums">
                        Nv. {hoveredRoute.minLevel}–{hoveredRoute.maxLevel}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {hoveredRoute.encounters.map((enc) => {
                      const sp = SPECIES_BY_SLUG[enc.slug];
                      const isKnown = seenSet.has(enc.slug) || caughtSet.has(enc.slug);
                      return (
                        <div
                          key={enc.slug}
                          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-1.5 py-1"
                        >
                          {isKnown && sp ? (
                            <PokemonSprite slug={sp.slug} alt={sp.name} size={24} />
                          ) : (
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs font-extrabold text-slate-400">
                              ?
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-semibold text-[#f6f1e3]">
                              {isKnown && sp ? sp.name : '???'}
                            </div>
                            <div className="text-[10px] text-emerald-300/90 tabular-nums">
                              Nv. {enc.minLevel}–{enc.maxLevel}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })()}

              {/* Custom Dark Hover Popup for LOCKED Routes & Cities (Exact Unlock Requirements!) */}
              {hoveredNode && hoveredLockedHint && (() => {
                const leftPct = (hoveredNode.x / 1000) * 100;
                const topPct = (hoveredNode.y / 600) * 100;
                const showAbove = topPct > 55;
                return (
                  <div
                    style={{
                      left: `${Math.min(Math.max(leftPct, 23), 76)}%`,
                      top: `${showAbove ? Math.max(6, topPct - 34) : Math.min(62, topPct + 14)}%`,
                    }}
                    data-testid="route-locked-popup"
                    className="pointer-events-none absolute z-30 w-72 -translate-x-1/2 rounded-xl border border-amber-400/45 bg-[#0e1712]/96 p-3 shadow-2xl backdrop-blur-md"
                  >
                    <div className="mb-1.5 flex items-center gap-1.5 border-b border-white/10 pb-1.5">
                      <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span className="text-xs font-extrabold text-[#fef3c7]">
                        {hoveredLockedHint.title}
                      </span>
                    </div>
                    <p className="mb-2 text-[11px] text-[#cbd5ce] leading-snug">
                      {hoveredLockedHint.summary}
                    </p>
                    <div className="space-y-1">
                      {hoveredLockedHint.steps.map((step, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-1.5 text-[11px] leading-snug"
                        >
                          <span
                            className={`mt-0.5 font-bold shrink-0 ${
                              step.done ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {step.done ? '✓' : '•'}
                          </span>
                          <span
                            className={
                              step.done ? 'text-emerald-300 line-through opacity-80' : 'text-[#f6f1e3]'
                            }
                          >
                            {step.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Map Legend Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#101a14] px-4 py-2.5 text-[11px] text-[#a7b8ad]">
              <div className="flex flex-wrap items-center gap-3.5">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#facc15] ring-2 ring-[#facc15]/40" />
                  Próxima rota
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  Rota liberada
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                  Cidade / Ginásio
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                  Bloqueada
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  Sua posição
                </span>
              </div>
              <span className="text-amber-200/85 tabular-nums">
                {unlockedRouteIds.length}/{SINNOH_ROUTES.length} rotas · {defeatedGymIds.filter((id) => SINNOH_GYMS.some((g) => g.id === id)).length}/{SINNOH_GYMS.length} ginásios
              </span>
            </div>
          </div>

          {/* Right Location Detail & Actions Panel */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#17231c] p-4">
            {selectedRoute && (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <span>
                        {selectedRoute.id === STARTER_SANCTUARY_ROUTE_ID
                          ? 'Área Especial · Nv. 5'
                          : `Rota de Sinnoh · Nv. ${selectedRoute.minLevel}–${selectedRoute.maxLevel}`}
                      </span>
                      {selectedRoute.weather && selectedRoute.weather !== 'none' && (
                        <span
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold normal-case"
                          style={{
                            backgroundColor: WEATHER_META_PT[selectedRoute.weather].bgColor,
                            color: WEATHER_META_PT[selectedRoute.weather].color,
                          }}
                        >
                          {selectedRoute.weather === 'sun' && <Sun className="h-3 w-3" />}
                          {selectedRoute.weather === 'rain' && <CloudRain className="h-3 w-3" />}
                          {selectedRoute.weather === 'sandstorm' && <Wind className="h-3 w-3" />}
                          {selectedRoute.weather === 'hail' && <Snowflake className="h-3 w-3" />}
                          {WEATHER_META_PT[selectedRoute.weather].name}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-[#fef3c7]">
                      {selectedRoute.name}
                    </h3>
                    <p className="text-xs text-[#a7b8ad]">{selectedRoute.subtitle}</p>
                  </div>
                  {currentRouteId === selectedRoute.id ? (
                    <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                      Local Atual
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onTravelRoute(selectedRoute.id);
                        onClose();
                      }}
                      className="rounded-xl bg-[#eab308] px-3.5 py-2 text-xs font-extrabold text-[#111827] shadow transition hover:bg-[#facc15]"
                    >
                      Viajar para Rota
                    </button>
                  )}
                </div>

                {/* Wild Pokémon List */}
                <div>
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#a7b8ad]">
                    Pokémon Selvagens da Rota
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedRoute.encounters.map((enc) => {
                      const sp = SPECIES_BY_SLUG[enc.slug];
                      const isKnown = seenSet.has(enc.slug) || caughtSet.has(enc.slug);
                      return (
                        <div
                          key={enc.slug}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-2.5 py-1.5"
                        >
                          {isKnown && sp ? (
                            <PokemonSprite slug={sp.slug} alt={sp.name} size={32} />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-black text-slate-400">
                              ?
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#f6f1e3]">
                              {isKnown && sp ? sp.name : '???'}
                            </div>
                            <div className="text-[11px] text-emerald-300 tabular-nums">
                              Nv. {enc.minLevel}–{enc.maxLevel}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Route Progression Challenge */}
                {(() => {
                  const prog = getRouteProgress(routeProgress, selectedRoute.id);
                  const complete = isRouteChallengeComplete(selectedRoute, prog);
                  const { defeatWildCount, trainer } = selectedRoute.challenge;
                  return (
                    <div className="mt-auto rounded-xl border border-white/10 bg-black/25 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#fef3c7]">
                          Desafio de Progressão
                        </span>
                        {complete && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Concluído
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[#cbd5ce]">
                          <span>Derrotar selvagens na rota</span>
                          <span
                            className={`font-bold tabular-nums ${
                              prog.defeated >= defeatWildCount
                                ? 'text-emerald-300'
                                : 'text-amber-200'
                            }`}
                          >
                            {Math.min(prog.defeated, defeatWildCount)}/{defeatWildCount}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#cbd5ce]">
                          <span>
                            Vencer {trainer.title} {trainer.name}
                          </span>
                          <span
                            className={`font-bold ${
                              prog.trainerDefeated ? 'text-emerald-300' : 'text-amber-200'
                            }`}
                          >
                            {prog.trainerDefeated ? 'Derrotado' : 'Pendente'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onStartBattle(trainer);
                          onClose();
                        }}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/20 px-3 py-2 text-xs font-extrabold text-amber-100 transition hover:bg-amber-500/30"
                      >
                        <Swords className="h-4 w-4" />
                        {prog.trainerDefeated
                          ? `Revanche: ${trainer.title} ${trainer.name}`
                          : `Desafiar ${trainer.title} ${trainer.name}`}
                      </button>
                    </div>
                  );
                })()}
              </>
            )}

            {selectedNode.kind === 'city' && (
              <>
                <div className="border-b border-white/10 pb-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    {selectedGym?.isChampion && <Crown className="h-3.5 w-3.5 text-[#fde047]" />}
                    {selectedGym?.isChampion ? 'Liga Pokémon de Sinnoh' : 'Cidade de Sinnoh'}
                  </div>
                  <h3 className="text-lg font-extrabold text-[#fef3c7]">
                    {selectedNode.label}
                  </h3>
                  <p className="text-xs text-[#a7b8ad]">
                    {selectedGym?.isChampion
                      ? 'Enfrente a Campeã de Sinnoh para liberar o Santuário dos Iniciais (Nv. 5)!'
                      : 'Acesse o Centro Pokémon, o Poké Mart ou desafie o Ginásio local.'}
                  </p>
                </div>

                {/* City Services: Centro Pokémon & Poké Mart */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTravelPokemonCenter();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-100 transition hover:bg-rose-500/25"
                  >
                    <HeartPulse className="h-4 w-4 text-rose-300" />
                    Centro Pokémon
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMart();
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-2.5 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25"
                  >
                    <ShoppingBag className="h-4 w-4 text-sky-300" />
                    Poké Mart
                  </button>
                </div>

                {/* City Gym Card */}
                {selectedGym ? (
                  (() => {
                    const effectiveBattle = getEffectiveGymBattleDef(
                      selectedGym,
                      gymDynamicTeams,
                      gymClears
                    );
                    const rematchStatus = getGymRematchStatus({
                      gym: selectedGym,
                      routeProgress,
                      defeatedGymIds,
                      gymRematchDefeats,
                      pokegold,
                    });
                    const clearCount = gymClears[selectedGym.id] ?? 0;
                    const typeColor = TYPE_COLORS[selectedGym.type] ?? '#eab308';

                    return (
                      <div className="flex flex-1 flex-col gap-3 rounded-xl border border-amber-400/30 bg-black/30 p-3.5">
                        <div className="flex items-center gap-3">
                          <LeaderSprite
                            leaderId={selectedGym.leader.id}
                            alt={selectedGym.leader.name}
                            size={52}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-extrabold text-[#fef3c7]">
                                {selectedGym.name}
                              </span>
                              <span
                                style={{ backgroundColor: `${typeColor}33`, color: typeColor }}
                                className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                              >
                                {TYPE_LABELS_PT[selectedGym.type]}
                              </span>
                            </div>
                            <div className="text-xs text-[#cbd5ce]">
                              {selectedGym.isChampion ? 'Campeã' : 'Líder'} {selectedGym.leader.name} · {selectedGym.badgeName}
                            </div>
                            <div className="text-[11px] text-amber-300/90 tabular-nums">
                              Vitórias: {clearCount} · +1 pt vitória / -1 pt derrota
                            </div>
                          </div>
                          <BadgeSprite badgeId={selectedGym.badgeId} size={36} />
                        </div>

                        {/* Dynamic Gym Team Preview */}
                        <div>
                          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#a7b8ad]">
                            Equipe Atual do Líder ({effectiveBattle.team.length} Pokémon)
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {effectiveBattle.team.map((member, i) => {
                              const sp = SPECIES_BY_SLUG[member.speciesSlug];
                              return (
                                <div
                                  key={`${member.speciesSlug}-${i}`}
                                  className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1"
                                >
                                  <PokemonSprite
                                    slug={member.speciesSlug}
                                    alt={sp?.name ?? member.speciesSlug}
                                    size={24}
                                  />
                                  <div className="min-w-0">
                                    <div className="truncate text-[10px] font-bold text-[#f6f1e3]">
                                      {sp?.name ?? member.speciesSlug}
                                    </div>
                                    <div className="text-[10px] text-amber-200 tabular-nums">
                                      Nv.{member.level}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Rematch Requirements if already beaten */}
                        {rematchStatus.isRematch && (
                          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-[11px] text-[#cbd5ce]">
                            <div className="mb-1 flex items-center justify-between">
                              <span>
                                Derrotar tipo {TYPE_LABELS_PT[selectedGym.type]}:
                              </span>
                              <span className="font-bold text-amber-200 tabular-nums">
                                {Math.min(
                                  rematchStatus.defeatsCurrent,
                                  rematchStatus.defeatsRequired
                                )}
                                /{rematchStatus.defeatsRequired}
                              </span>
                            </div>
                            <div className="mb-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-amber-400 transition-all"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (rematchStatus.defeatsCurrent /
                                      Math.max(1, rematchStatus.defeatsRequired)) *
                                      100
                                  )}%`,
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Taxa de revanche:</span>
                              <span
                                className={`font-bold tabular-nums ${
                                  rematchStatus.hasEnoughGold
                                    ? 'text-emerald-300'
                                    : 'text-rose-300'
                                }`}
                              >
                                {rematchStatus.pokegoldCost}₽
                              </span>
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={!rematchStatus.canChallenge}
                          onClick={() => {
                            onStartBattle(effectiveBattle);
                            onClose();
                          }}
                          className={`mt-auto flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                            rematchStatus.canChallenge
                              ? 'bg-[#eab308] text-[#111827] shadow hover:bg-[#facc15]'
                              : 'cursor-not-allowed border border-white/10 bg-white/5 text-slate-400'
                          }`}
                        >
                          <Swords className="h-4 w-4" />
                          {rematchStatus.isRematch
                            ? `Desafiar Revanche (${rematchStatus.pokegoldCost}₽)`
                            : `Desafiar ${selectedGym.leader.name}`}
                        </button>
                      </div>
                    );
                  })()
                ) : (
                  <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-xs text-[#a7b8ad]">
                    Twinleaf Town é sua cidade natal em Sinnoh. Use os botões acima para curar
                    sua equipe no Centro Pokémon sem custo ou comprar Pokébolas e Poções no
                    Poké Mart.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
