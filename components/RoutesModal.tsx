'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  HeartPulse,
  Lock,
  MapPin,
  ShoppingBag,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import {
  getEffectiveGymBattleDef,
  getGymById,
  getGymRematchStatus,
  getRouteById,
  getRouteProgress,
  isGymUnlocked,
  isRouteChallengeComplete,
  POKEMON_CENTER_ROUTE_ID,
  RegionMapNode,
  SINNOH_MAP_EDGES,
  SINNOH_MAP_NODES,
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
            ? isGymUnlocked(gym, routeProgress) ||
              defeatedGymIds.includes(gym.id) ||
              (gym.unlocksRouteId ? unlockedRouteIds.includes(gym.unlocksRouteId) : false)
            : false;
        }
      }
    }
    return map;
  }, [unlockedRouteIds, routeProgress, defeatedGymIds]);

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

  const hoveredRoute =
    hoveredNode &&
    hoveredNode.kind === 'route' &&
    hoveredNode.routeId &&
    visitedRouteIds.includes(hoveredNode.routeId)
      ? getRouteById(hoveredNode.routeId)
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
                Selecione rotas ou cidades liberadas · Passe o mouse sobre rotas visitadas para ver os Pokémon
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
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.45fr_1fr]">
          {/* Interactive Region Map Canvas */}
          <div className="relative flex flex-col overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0d1c24] shadow-inner">
            <div className="relative aspect-[5/3] w-full select-none overflow-hidden">
              {/* Illustrated Sinnoh Geography SVG */}
              <svg
                viewBox="0 0 1000 600"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="sinnohSea" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0f2940" />
                    <stop offset="50%" stopColor="#123a54" />
                    <stop offset="100%" stopColor="#0b2236" />
                  </linearGradient>
                  <linearGradient id="sinnohLand" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0%" stopColor="#2a5738" />
                    <stop offset="55%" stopColor="#356b43" />
                    <stop offset="100%" stopColor="#2b5a39" />
                  </linearGradient>
                  <linearGradient id="coronetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="45%" stopColor="#57534e" />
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

                {/* Subtle coastline glow */}
                <path
                  d="M 75 535 C 52 435, 70 315, 122 225 C 168 145, 275 76, 425 56 C 580 35, 735 66, 855 128 C 930 168, 956 275, 924 392 C 892 500, 785 548, 625 564 C 465 578, 195 585, 75 535 Z"
                  fill="#1e4d6b"
                  opacity="0.65"
                />

                {/* Sinnoh Main Landmass */}
                <path
                  d="M 96 518 C 76 425, 94 318, 142 235 C 186 160, 286 96, 430 76 C 570 56, 715 86, 832 146 C 902 184, 928 280, 900 384 C 870 486, 770 532, 620 546 C 468 560, 212 565, 96 518 Z"
                  fill="url(#sinnohLand)"
                  stroke="#a7f3d0"
                  strokeOpacity="0.28"
                  strokeWidth="4"
                />

                {/* Floaroma Flower Fields (around Floaroma Town 245, 192) */}
                <ellipse cx="245" cy="192" rx="86" ry="52" fill="#4d7c3f" opacity="0.7" />
                <circle cx="205" cy="176" r="6" fill="#f472b6" opacity="0.75" />
                <circle cx="228" cy="214" r="5" fill="#fde047" opacity="0.8" />
                <circle cx="275" cy="172" r="5.5" fill="#fb7185" opacity="0.75" />
                <circle cx="288" cy="208" r="4.5" fill="#c084fc" opacity="0.75" />

                {/* Eterna Forest Dark Canopy (around Eterna Forest 530, 146) */}
                <ellipse cx="530" cy="150" rx="105" ry="56" fill="#14532d" opacity="0.78" />
                <circle cx="485" cy="146" r="24" fill="#166534" opacity="0.85" />
                <circle cx="532" cy="130" r="28" fill="#15803d" opacity="0.8" />
                <circle cx="578" cy="154" r="24" fill="#166534" opacity="0.85" />

                {/* Lake Verity (North-West of Twinleaf / Route 201) */}
                <ellipse
                  cx="168"
                  cy="388"
                  rx="36"
                  ry="24"
                  fill="#0284c7"
                  stroke="#7dd3fc"
                  strokeWidth="2.5"
                  opacity="0.88"
                />
                <circle cx="168" cy="388" r="7" fill="#34d399" opacity="0.85" />

                {/* Valley Windworks River (passes near Windworks 392, 186) */}
                <path
                  d="M 412 120 C 425 185, 445 245, 495 290 C 540 330, 610 315, 660 285"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="12"
                  strokeLinecap="round"
                  opacity="0.48"
                />

                {/* Mt. Coronet Rocky Mountain Spine (East of Oreburgh & Eterna) */}
                <g opacity="0.9">
                  <polygon points="758,430 818,300 882,430" fill="url(#coronetGrad)" />
                  <polygon points="798,342 818,300 838,342 825,335 818,346 809,335" fill="#e2e8f0" />
                  <polygon points="742,272 792,168 846,272" fill="#475569" />
                  <polygon points="776,200 792,168 808,200" fill="#cbd5e1" opacity="0.85" />
                  <polygon points="560,478 608,392 658,478" fill="#52525b" />
                </g>

                {/* Region Watermark Label */}
                <text
                  x="760"
                  y="88"
                  fill="rgba(254, 243, 199, 0.28)"
                  fontSize="26"
                  fontWeight="800"
                  letterSpacing="8"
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
                        strokeWidth={unlockedEdge ? 7 : 5}
                        strokeDasharray={unlockedEdge ? 'none' : '10 8'}
                        strokeLinecap="round"
                        opacity={unlockedEdge ? 0.88 : 0.48}
                      />
                      {unlockedEdge && (
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke="#854d0e"
                          strokeWidth="2"
                          strokeDasharray="6 6"
                          opacity="0.55"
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
                const isCurrent =
                  (node.kind === 'route' && node.routeId === currentRouteId) ||
                  (node.id === 'city_twinleaf' && currentRouteId === POKEMON_CENTER_ROUTE_ID);
                const isCity = node.kind === 'city';
                const gymDef = node.gymId ? getGymById(node.gymId) : undefined;
                const badgeEarned = gymDef ? defeatedGymIds.includes(gymDef.id) : false;
                const leftPct = (node.x / 1000) * 100;
                const topPct = (node.y / 600) * 100;

                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => {
                      if (!isUnlocked) return;
                      setSelectedNodeId(node.id);
                    }}
                    onMouseEnter={() => {
                      if (isUnlocked) setHoveredNodeId(node.id);
                    }}
                    onMouseLeave={() => {
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                    }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                    }}
                    aria-label={`${node.label}${isUnlocked ? '' : ' (bloqueada)'}`}
                    data-map-node={node.id}
                    data-unlocked={isUnlocked ? 'true' : 'false'}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 focus:outline-none ${
                      isUnlocked
                        ? 'cursor-pointer hover:z-20 hover:scale-110'
                        : 'cursor-not-allowed opacity-55 grayscale'
                    } ${isSelected ? 'z-20 scale-110' : 'z-10'}`}
                  >
                    <div
                      className={`relative mx-auto flex items-center justify-center shadow-lg transition ${
                        isCity
                          ? 'h-11 w-11 rounded-xl border-2'
                          : 'h-8 w-8 rounded-full border-2'
                      } ${
                        !isUnlocked
                          ? 'border-slate-500 bg-slate-800/90 text-slate-400'
                          : isSelected
                            ? 'border-[#fef08a] bg-[#eab308] text-[#111827] ring-4 ring-[#eab308]/35'
                            : isCity
                              ? 'border-amber-300/90 bg-[#1a2e22] text-amber-200'
                              : 'border-emerald-300/90 bg-[#132a1d] text-emerald-200'
                      }`}
                    >
                      {!isUnlocked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : isCity && gymDef ? (
                        <BadgeSprite
                          badgeId={gymDef.badgeId}
                          size={26}
                          className={badgeEarned ? '' : 'opacity-70'}
                        />
                      ) : isCity ? (
                        <HeartPulse className="h-5 w-5 text-rose-400" />
                      ) : (
                        <MapPin className="h-4 w-4" />
                      )}

                      {isCurrent && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500 ring-2 ring-[#0d1c24]">
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        </span>
                      )}
                    </div>

                    {/* Clean Compact Map Label */}
                    <div
                      className={`mt-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10px] font-bold shadow ${
                        !isUnlocked
                          ? 'border-slate-600/60 bg-slate-900/90 text-slate-400'
                          : isSelected
                            ? 'border-[#eab308] bg-[#1a251e] text-[#fef08a]'
                            : 'border-white/15 bg-[#0e1712]/90 text-[#f6f1e3]'
                      }`}
                    >
                      {node.label}
                    </div>
                  </button>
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
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="text-xs font-bold text-[#fef3c7]">
                      {hoveredRoute.name}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-300 tabular-nums">
                      Nv. {hoveredRoute.minLevel}–{hoveredRoute.maxLevel}
                    </span>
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
            </div>

            {/* Map Legend Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#101a14] px-4 py-2.5 text-[11px] text-[#a7b8ad]">
              <div className="flex items-center gap-4">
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
              <span className="text-amber-200/80">
                {unlockedRouteIds.length}{' '}
                {unlockedRouteIds.length === 1 ? 'rota desbloqueada' : 'rotas desbloqueadas'}
              </span>
            </div>
          </div>

          {/* Right Location Detail & Actions Panel */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#17231c] p-4">
            {selectedRoute && (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Rota de Sinnoh · Nv. {selectedRoute.minLevel}–{selectedRoute.maxLevel}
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
                  const { defeatWildCount, catchWildCount, trainer } = selectedRoute.challenge;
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
                          <span>Capturar selvagens na rota</span>
                          <span
                            className={`font-bold tabular-nums ${
                              prog.caught >= catchWildCount
                                ? 'text-emerald-300'
                                : 'text-amber-200'
                            }`}
                          >
                            {Math.min(prog.caught, catchWildCount)}/{catchWildCount}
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
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Cidade de Sinnoh
                  </div>
                  <h3 className="text-lg font-extrabold text-[#fef3c7]">
                    {selectedNode.label}
                  </h3>
                  <p className="text-xs text-[#a7b8ad]">
                    Acesse o Centro Pokémon, o Poké Mart ou desafie o Ginásio local.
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
                              Líder {selectedGym.leader.name} · {selectedGym.badgeName}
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
