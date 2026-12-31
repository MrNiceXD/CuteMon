'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  CloudRain,
  Compass,
  FastForward,
  HeartPulse,
  Lock,
  Menu,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Settings2,
  Shield,
  Snowflake,
  Sparkles,
  Store,
  Sun,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { getOverworldAbilityEffects, WEATHER_META_PT } from '@/lib/game/abilities';
import { SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import { calculateCatchProbability, getExpForLevel, STATUS_META_PT } from '@/lib/game/mechanics';
import {
  getEffectiveGymBattleDef,
  getGymById,
  getRouteById,
  getRouteProgress,
  isGymUnlocked,
  SINNOH_ROUTES,
} from '@/lib/game/routes';
import { partyHasFalseSwipe } from '@/lib/game/simulation';
import {
  HudSnapshot,
  TrainerBattleDef,
  WeatherType,
} from '@/lib/game/types';
import { PokeGoldIcon, PokemonSprite } from './SpriteIcon';

interface HudOverlayProps {
  hud: HudSnapshot;
  claimableQuestsCount?: number;
  onAttachMinimap: (canvas: HTMLCanvasElement | null) => void;
  onTogglePiedade: () => void;
  onOpenPiedadeConfig: () => void;
  onOpenBallConfig: () => void;
  onOpenTeamPc: (tab?: 'team' | 'pc') => void;
  onOpenPokedex: () => void;
  onOpenRoutes: () => void;
  onOpenBag: () => void;
  onOpenPokeMart: () => void;
  onTravelPokemonCenter: () => void;
  onReturnFromCenter: () => void;
  onHealAtCenter: () => void;
  onStartBattle: (battleDef: TrainerBattleDef) => void;
  onSetLeader: (uid: string) => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onToggleAutoBattle: () => void;
  onToggleAutoReturn: () => void;
  onOpenQuests: () => void;
  onOpenMenu: () => void;
}

function WeatherIcon({ weather }: { weather: Exclude<WeatherType, 'none'> }) {
  if (weather === 'sun') return <Sun className="w-3.5 h-3.5 shrink-0" />;
  if (weather === 'rain') return <CloudRain className="w-3.5 h-3.5 shrink-0" />;
  if (weather === 'sandstorm') return <Wind className="w-3.5 h-3.5 shrink-0" />;
  return <Snowflake className="w-3.5 h-3.5 shrink-0" />;
}

export function HudOverlay({
  hud,
  claimableQuestsCount = 0,
  onAttachMinimap,
  onTogglePiedade,
  onOpenPiedadeConfig,
  onOpenBallConfig,
  onOpenTeamPc,
  onOpenPokedex,
  onOpenRoutes,
  onOpenBag,
  onOpenPokeMart,
  onTravelPokemonCenter,
  onReturnFromCenter,
  onHealAtCenter,
  onStartBattle,
  onSetLeader,
  onToggleSpeed,
  onToggleMute,
  onToggleAutoBattle,
  onToggleAutoReturn,
  onOpenQuests,
  onOpenMenu,
}: HudOverlayProps) {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    onAttachMinimap(minimapRef.current);
    return () => onAttachMinimap(null);
  }, [onAttachMinimap]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(ev.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const lead = hud.party[0];
  const leadSpecies = lead ? SPECIES_BY_SLUG[lead.speciesSlug] : null;
  const overworldAbility = getOverworldAbilityEffects(lead);
  const leadHpPct = lead
    ? Math.max(0, Math.min(100, Math.round((lead.currentHp / Math.max(1, lead.maxHp)) * 100)))
    : 0;

  let leadExpPct = 0;
  if (lead && leadSpecies) {
    const start = getExpForLevel(leadSpecies.growthGroup, lead.level);
    const end = getExpForLevel(leadSpecies.growthGroup, Math.min(100, lead.level + 1));
    leadExpPct =
      lead.level >= 100
        ? 100
        : Math.max(0, Math.min(100, Math.round(((lead.exp - start) / Math.max(1, end - start)) * 100)));
  }

  const target = hud.activeTarget;
  const targetHpPct = target
    ? Math.max(0, Math.min(100, Math.round((target.currentHp / Math.max(1, target.maxHp)) * 100)))
    : 0;

  const targetRule = target ? hud.ballConfig.rules[target.speciesSlug] : null;
  const activeCatchChance = target
    ? Math.round(
        calculateCatchProbability({
          maxHp: target.maxHp,
          currentHp: target.currentHp,
          speciesCatchRate: target.catchRate,
          ball: targetRule?.ball ?? 'pokeball',
          status: target.status,
        }) * 100
      )
    : 0;

  const autoCatchCount = Object.values(hud.ballConfig.rules).filter((r) => r.autoCatch).length;
  const totalBalls =
    (hud.bagBalls.pokeball ?? 0) +
    (hud.bagBalls.greatball ?? 0) +
    (hud.bagBalls.ultraball ?? 0);
  const activeRoute = getRouteById(hud.currentRouteId);
  const lastAdventureRoute = getRouteById(hud.lastAdventureRouteId);
  const configRoute = activeRoute.isSafeZone ? lastAdventureRoute : activeRoute;
  const piedadeRouteSelectedCount = configRoute.encounters.filter(
    (enc) => Boolean(hud.piedadeConfig.species[enc.slug])
  ).length;
  const piedadeScopeLabel = hud.piedadeConfig.applyToAll
    ? 'Todos'
    : `${piedadeRouteSelectedCount} ${piedadeRouteSelectedCount === 1 ? 'alvo' : 'alvos'}`;
  const routeProg = getRouteProgress(hud.routeProgress, activeRoute.id);
  const routeGym = activeRoute.unlocksGymId ? getGymById(activeRoute.unlocksGymId) : undefined;
  const routeGymUnlocked = routeGym
    ? isGymUnlocked(routeGym, hud.routeProgress, hud.defeatedGymIds)
    : false;
  const routeGymDefeated = routeGym ? hud.defeatedGymIds.includes(routeGym.id) : false;
  const ownedTmCount = Object.values(hud.ownedTms).filter((q) => q > 0).length;
  const hasFalseSwipeInParty = partyHasFalseSwipe(hud.party);
  const activeWeather = hud.currentWeather ?? 'none';
  const weatherMeta = activeWeather !== 'none' ? WEATHER_META_PT[activeWeather] : null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Lead Pokémon + Clean PokéGold/Weather Bar + Party Strip */}
        <div className="flex flex-col gap-2 pointer-events-auto w-[252px] shrink-0">
          {lead && (
            <div className="game-panel rounded-xl px-3.5 py-2.5 flex items-center gap-3">
              <button
                type="button"
                data-testid="hud-lead-team-btn"
                onClick={() => onOpenTeamPc('team')}
                aria-label={`Abrir Equipe (${hud.party.length}/6) e detalhes de ${lead.nickname}`}
                className="relative w-12 h-12 rounded-lg bg-black/30 border border-[#dbc695]/25 flex items-center justify-center shrink-0 hover:border-[#eab308] hover:bg-black/45 transition-colors cursor-pointer"
              >
                <PokemonSprite
                  slug={lead.speciesSlug}
                  isShiny={lead.isShiny}
                  alt={lead.nickname}
                  size={44}
                />
                <span className="absolute -bottom-1.5 -right-1.5 rounded bg-[#142019] border border-[#eab308]/55 px-1 text-[9px] font-mono font-bold text-[#fde047] tabular-nums leading-tight">
                  {hud.party.length}/6
                </span>
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display font-bold text-sm text-[#f6f1e3] truncate">
                      {lead.isShiny ? '✨ ' : ''}
                      {lead.nickname}
                    </span>
                    {lead.status !== 'none' && (
                      <span
                        className="px-1 py-0.5 rounded text-[9px] font-mono font-bold text-[#101814] shrink-0"
                        style={{ backgroundColor: STATUS_META_PT[lead.status].color }}
                      >
                        {STATUS_META_PT[lead.status].code}
                      </span>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#facc15] shrink-0">
                    Nv.{lead.level}
                  </span>
                </div>
                {/* HP bar */}
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[#9fb09a] w-5">HP</span>
                  <div className="flex-1 h-2 rounded-full bg-black/45 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${leadHpPct}%`,
                        backgroundColor:
                          leadHpPct > 45 ? '#4ade80' : leadHpPct > 20 ? '#facc15' : '#ef4444',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-[#d8e0d2] w-12 text-right">
                    {lead.currentHp}/{lead.maxHp}
                  </span>
                </div>
                {/* EXP bar */}
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[#9fb09a] w-5">XP</span>
                  <div className="flex-1 h-1.5 rounded-full bg-black/45 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#38bdf8] transition-all duration-200"
                      style={{ width: `${leadExpPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-[#7dd3fc] w-12 text-right">
                    {leadExpPct}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Clean PokéGold & Weather / Overworld Ability Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="game-panel rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-xs tabular-nums w-fit">
              <PokeGoldIcon size={18} />
              <span data-testid="pokegold-balance" className="font-mono font-bold text-[#facc15]">
                {hud.pokegold}₽
              </span>
            </div>

            {activeWeather !== 'none' && weatherMeta && (
              <div className="relative group">
                <div
                  data-testid="hud-weather-pill"
                  className="game-panel rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap"
                  style={{
                    borderColor: `${weatherMeta.color}66`,
                    color: weatherMeta.color,
                  }}
                >
                  <WeatherIcon weather={activeWeather} />
                  <span>{weatherMeta.shortLabel}</span>
                </div>
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-0 top-full mt-1.5 w-64 rounded-xl bg-[#0e1612]/98 border border-[#dbc695]/30 p-2.5 shadow-2xl z-50 text-left">
                  <div className="text-[11px] font-bold" style={{ color: weatherMeta.color }}>
                    Clima da Rota · {weatherMeta.name}
                  </div>
                  <p className="text-[10px] text-[#cfd6c9] mt-0.5 leading-snug">
                    {weatherMeta.overworldSummary}
                  </p>
                </div>
              </div>
            )}
          </div>

          {overworldAbility.summary && (
            <div
              data-testid="hud-overworld-ability"
              className="game-panel rounded-lg px-2.5 py-1 text-[10px] text-[#bae6fd] flex items-center gap-1.5 w-fit max-w-full"
            >
              <Sparkles className="w-3 h-3 text-[#38bdf8] shrink-0" />
              <span className="truncate">{overworldAbility.summary}</span>
            </div>
          )}

          {/* Mini Party strip (if > 1 Pokémon) */}
          {hud.party.length > 1 && (
            <div className="flex items-center gap-1.5">
              {hud.party.map((pk, idx) => {
                const fainted = pk.currentHp <= 0;
                return (
                  <button
                    key={pk.uid}
                    type="button"
                    onClick={() => (idx === 0 ? onOpenTeamPc('team') : onSetLeader(pk.uid))}
                    aria-label={idx === 0 ? `${pk.nickname} líder` : `Colocar ${pk.nickname} como líder`}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
                      fainted
                        ? 'bg-black/50 border-[#ef4444]/40 opacity-50 grayscale'
                        : idx === 0
                          ? 'bg-[#2a3f30]/95 border-[#eab308]'
                          : 'bg-[#151f19]/90 border-[#dbc695]/20 hover:border-[#eab308]/60'
                    }`}
                  >
                    <PokemonSprite
                      slug={pk.speciesSlug}
                      isShiny={pk.isShiny}
                      alt={pk.nickname}
                      size={30}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Active Sinnoh Route & Challenge Bar OR Centro Pokémon Hub Bar */}
        <div className="hidden lg:flex flex-col items-center gap-1.5 pointer-events-auto min-w-0">
          {activeRoute.isSafeZone ? (
            <div className="game-panel rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs">
              <div className="flex items-center gap-2 text-left">
                <HeartPulse className="w-4 h-4 text-[#f472b6] shrink-0" />
                <div className="leading-tight">
                  <div className="font-display font-bold text-[#f6f1e3] whitespace-nowrap">
                    Centro Pokémon · Zona Segura
                  </div>
                  <div className="text-[10px] text-[#aebda8] whitespace-nowrap">
                    {hud.autoBattle && hud.autoReturnFromCenter
                      ? `Retorno automático · Voltando para ${lastAdventureRoute.name}...`
                      : 'Cura gratuita · Praça dos Treinadores'}
                  </div>
                </div>
              </div>

              <span className="text-[#dbc695]/25">|</span>

              <button
                type="button"
                onClick={onHealAtCenter}
                className="px-2.5 py-1.5 rounded-lg bg-[#ec4899] hover:bg-[#f472b6] text-white font-bold text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                Curar Equipe (Grátis)
              </button>

              <button
                type="button"
                data-testid="hud-pokecenter-quests-btn"
                onClick={onOpenQuests}
                className="px-2.5 py-1.5 rounded-lg bg-[#eab308]/20 hover:bg-[#eab308]/30 border border-[#eab308]/55 text-[#fde047] font-bold text-[11px] flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span>Prof. Quests</span>
                {claimableQuestsCount > 0 && (
                  <span className="px-1.5 py-px rounded-full bg-[#4ade80] text-[#0e1712] font-mono text-[10px] font-extrabold tabular-nums">
                    {claimableQuestsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onReturnFromCenter}
                className="px-2.5 py-1.5 rounded-lg bg-[#243b2c] hover:bg-[#2d4a37] border border-[#4ade80]/35 text-[#4ade80] font-semibold text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {lastAdventureRoute.name}
              </button>
            </div>
          ) : (
            <div className="game-panel rounded-xl px-3 py-1.5 flex items-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={onOpenRoutes}
                className="flex items-center gap-2 text-left hover:text-[#facc15] transition-colors"
              >
                <Compass className="w-4 h-4 text-[#facc15] shrink-0" />
                <div className="leading-tight">
                  <div className="font-display font-bold text-[#f6f1e3] whitespace-nowrap">
                    {activeRoute.name} · {activeRoute.regionName}
                  </div>
                  <div className="text-[10px] text-[#aebda8] font-mono tabular-nums whitespace-nowrap">
                    Selvagens {Math.min(routeProg.defeated, activeRoute.challenge.defeatWildCount)}/
                    {activeRoute.challenge.defeatWildCount}
                    {' · '}
                    {routeProg.trainerDefeated ? 'Treinador ✓' : 'Treinador pendente'}
                  </div>
                </div>
              </button>

              <span className="text-[#dbc695]/25">|</span>

              {routeGym && routeGymUnlocked && !routeGymDefeated ? (
                <button
                  type="button"
                  onClick={() =>
                    onStartBattle(
                      getEffectiveGymBattleDef(routeGym, hud.gymDynamicTeams, hud.gymClears)
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-bold text-[11px] flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Desafiar {routeGym.leader.name}
                </button>
              ) : !routeProg.trainerDefeated ? (
                <button
                  type="button"
                  onClick={() => onStartBattle(activeRoute.challenge.trainer)}
                  className="px-3 py-1.5 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-bold text-[11px] flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Treinador da Rota
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenRoutes}
                  className="px-3 py-1.5 rounded-lg bg-[#243b2c] hover:bg-[#2d4a37] border border-[#4ade80]/35 text-[#4ade80] font-semibold text-[11px] whitespace-nowrap transition-colors"
                >
                  Ver Mapa
                </button>
              )}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Clean Centro Button + Unified Menu Button + Compact Utility Controls & Minimap */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto shrink-0">
          <div className="relative z-50 flex items-center gap-2 justify-end">
            <button
              type="button"
              data-testid="hud-center-btn"
              onClick={activeRoute.isSafeZone ? onHealAtCenter : onTravelPokemonCenter}
              aria-label={
                activeRoute.isSafeZone
                  ? 'Curar toda a equipe gratuitamente no Centro Pokémon'
                  : 'Voltar ao Centro Pokémon'
              }
              className={`game-panel px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeRoute.isSafeZone
                  ? 'border-[#f472b6]/70 text-[#fbcfe8]'
                  : 'hover:border-[#f472b6]/70 text-[#f6f1e3]'
              }`}
            >
              <HeartPulse className="w-4 h-4 text-[#f472b6]" />
              <span>Centro</span>
            </button>

            <div className="relative z-50" ref={menuContainerRef}>
              <button
                type="button"
                data-testid="hud-main-menu-btn"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`game-panel px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  menuOpen
                    ? 'border-[#eab308] text-[#fde047] bg-[#223428]'
                    : 'hover:border-[#eab308]/75 text-[#f6f1e3]'
                }`}
              >
                <Menu className="w-4 h-4 text-[#facc15]" />
                <span>Menu</span>
                {claimableQuestsCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-px rounded-full bg-[#4ade80] text-[#0e1712] font-mono text-[10px] font-extrabold tabular-nums">
                    {claimableQuestsCount}
                  </span>
                )}
              </button>

              {menuOpen && (
                <div
                  data-testid="hud-main-menu-popover"
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-[#dbc695]/30 bg-[#111b15]/98 p-1.5 shadow-2xl backdrop-blur-md z-50 space-y-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-item-pokedex"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPokedex();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-[#f6f1e3] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <BookOpen className="w-4 h-4 text-[#7dd3fc]" />
                      <span>Pokédex</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#aebda8]">
                      {hud.caughtSpecies.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-item-bag"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenBag();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-[#f6f1e3] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Backpack className="w-4 h-4 text-[#4ade80]" />
                      <span>Mochila</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#facc15]">
                      {hud.badges.length > 0 || ownedTmCount > 0 ? `${hud.badges.length} insíg.` : 'Itens'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-item-map"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenRoutes();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-[#f6f1e3] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Compass className="w-4 h-4 text-[#facc15]" />
                      <span>Mapa de Sinnoh</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#aebda8]">
                      {hud.unlockedRouteIds.length}/{SINNOH_ROUTES.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-item-pokemart"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPokeMart();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-[#f6f1e3] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Store className="w-4 h-4 text-[#38bdf8]" />
                      <span>Poké Mart</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#7dd3fc]">
                      Loja
                    </span>
                  </button>

                  <div className="my-1 border-t border-white/10" />

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-item-quests"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenQuests();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-[#f6f1e3] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <ScrollText className="w-4 h-4 text-[#fde047]" />
                      <span>Prof. Quests</span>
                    </span>
                    {claimableQuestsCount > 0 ? (
                      <span className="px-1.5 py-px rounded-full bg-[#4ade80] text-[#0e1712] font-mono text-[10px] font-extrabold tabular-nums">
                        {claimableQuestsCount} nova{claimableQuestsCount > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#aebda8]">Missões</span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-item-team"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenTeamPc('team');
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-[#f6f1e3] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-[#a7f3d0]" />
                      <span>Equipe & PC</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#aebda8]">
                      {hud.party.length}/6
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2">
            {/* Compact Utility Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onToggleAutoBattle();
                  e.currentTarget.blur();
                }}
                tabIndex={-1}
                aria-label={hud.autoBattle ? 'Pausar combate automático' : 'Retomar combate automático'}
                className={`w-8 h-8 rounded-lg game-panel flex items-center justify-center transition-colors ${
                  hud.autoBattle ? 'text-[#4ade80]' : 'text-[#9fb09a]'
                }`}
              >
                {hud.autoBattle ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>

              {/* Auto-Return from Pokémon Center Toggle Button + Custom Dark Hover Popup */}
              <div className="relative group">
                <button
                  type="button"
                  data-testid="hud-autoreturn-toggle"
                  aria-pressed={hud.autoReturnFromCenter}
                  onClick={(e) => {
                    onToggleAutoReturn();
                    e.currentTarget.blur();
                  }}
                  tabIndex={-1}
                  aria-label={
                    hud.autoReturnFromCenter
                      ? 'Desativar retorno automático do Centro Pokémon'
                      : 'Ativar retorno automático do Centro Pokémon'
                  }
                  className={`px-2 h-8 rounded-lg game-panel text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                    hud.autoReturnFromCenter
                      ? 'text-[#4ade80] border-[#4ade80]/55'
                      : 'text-[#9fb09a] border-[#dbc695]/20'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">Auto-Retorno</span>
                  <span className="font-mono text-[10px] font-bold">
                    {hud.autoReturnFromCenter ? 'ON' : 'OFF'}
                  </span>
                </button>
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 w-64 rounded-xl bg-[#0e1612]/98 border border-[#dbc695]/30 p-2.5 shadow-2xl z-50 text-left">
                  <div className="text-[11px] font-bold text-[#f6f1e3]">
                    Retorno Automático · {hud.autoReturnFromCenter ? 'ATIVADO' : 'DESATIVADO'}
                  </div>
                  <p className="text-[10px] text-[#aebda8] mt-0.5 leading-snug">
                    Quando ativado, ao visitar ou curar no Centro Pokémon durante o farm automático, o treinador volta sozinho para a última rota explorada.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  onToggleSpeed();
                  e.currentTarget.blur();
                }}
                tabIndex={-1}
                aria-label={`Velocidade ${hud.speedMultiplier}x`}
                className={`px-2 h-8 rounded-lg game-panel text-xs font-mono font-bold tabular-nums flex items-center gap-1 transition-colors ${
                  hud.speedMultiplier === 2 ? 'text-[#facc15] border-[#eab308]/60' : 'text-[#c8d1c2]'
                }`}
              >
                <FastForward className="w-3.5 h-3.5" />
                {hud.speedMultiplier}×
              </button>

              <button
                type="button"
                onClick={(e) => {
                  onToggleMute();
                  e.currentTarget.blur();
                }}
                tabIndex={-1}
                aria-label={hud.muted ? 'Ativar som' : 'Silenciar som'}
                className="w-8 h-8 rounded-lg game-panel flex items-center justify-center text-[#c8d1c2] hover:text-[#f6f1e3] transition-colors"
              >
                {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  onOpenMenu();
                  e.currentTarget.blur();
                }}
                tabIndex={-1}
                aria-label="Abrir menu de pausa"
                className="w-8 h-8 rounded-lg game-panel flex items-center justify-center text-[#c8d1c2] hover:text-[#f6f1e3] transition-colors"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 50x50 Route Minimap (hidden on very small screens) */}
            <div className="hidden sm:flex flex-col items-end game-panel rounded-lg p-1.5 gap-1">
              <canvas
                ref={minimapRef}
                width={96}
                height={96}
                className="rounded border border-[#dbc695]/20 block"
              />
              <div className="w-full flex items-center justify-between text-[10px] text-[#aebda8] font-mono tabular-nums px-0.5 gap-1">
                <span className="truncate max-w-[62px]">{activeRoute.name}</span>
                <span>
                  {hud.trainerPos.x},{hud.trainerPos.y}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-end justify-between gap-3">
        {/* BOTTOM-LEFT: Active Wild Target Plate + Compact Event Log */}
        <div className="flex flex-col gap-2 pointer-events-auto max-w-[330px]">
          {hud.logs.length > 0 && (
            <div className="hidden md:flex flex-col gap-0.5 px-2.5 py-1.5 rounded-lg bg-[#111914]/78 border border-[#dbc695]/15 text-[11px] leading-snug">
              {hud.logs.slice(0, 3).map((entry) => {
                const color =
                  entry.tone === 'gold'
                    ? 'text-[#facc15]'
                    : entry.tone === 'catch'
                      ? 'text-[#4ade80]'
                      : entry.tone === 'piedade'
                        ? 'text-[#fde047]'
                        : entry.tone === 'levelup'
                          ? 'text-[#7dd3fc]'
                          : entry.tone === 'warn'
                            ? 'text-[#fca5a5]'
                            : 'text-[#d8e0d2]';
                return (
                  <div key={entry.id} className={`${color} truncate`}>
                    {entry.text}
                  </div>
                );
              })}
            </div>
          )}

          {target && (
            <div className="game-panel rounded-xl px-3 py-2 flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-black/30 border border-white/10 flex items-center justify-center shrink-0">
                <PokemonSprite
                  slug={target.speciesSlug}
                  isShiny={target.isShiny}
                  alt={target.name}
                  size={38}
                />
              </div>
              <div className="flex-1 min-w-[175px]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display font-bold text-[#f6f1e3] truncate">
                      {target.isShiny ? '★ ' : ''}
                      {target.name}
                    </span>
                    {target.status !== 'none' && (
                      <span
                        className="px-1 py-0.5 rounded text-[9px] font-mono font-bold text-[#101814] shrink-0"
                        style={{ backgroundColor: STATUS_META_PT[target.status].color }}
                      >
                        {STATUS_META_PT[target.status].code}
                      </span>
                    )}
                    <span className="text-[10px] font-mono font-bold text-[#facc15] shrink-0">
                      {target.ivStars}★
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[#d8e0d2] shrink-0">Nv.{target.level}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-black/45 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${targetHpPct}%`,
                      backgroundColor:
                        target.currentHp === 1
                          ? '#facc15'
                          : targetHpPct > 45
                            ? '#4ade80'
                            : '#ef4444',
                    }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] tabular-nums text-[#aebda8]">
                  <span>
                    {target.types.map((t) => TYPE_LABELS_PT[t]).join('/')} ·{' '}
                    <span
                      style={{
                        color:
                          target.currentHp === 1
                            ? '#fde047'
                            : TYPE_COLORS[target.types[0]],
                      }}
                    >
                      {target.currentHp === 1 ? '1 HP (False Swipe)' : `${target.currentHp}/${target.maxHp} HP`}
                    </span>
                  </span>
                  <span className="font-mono text-[#7dd3fc]">{activeCatchChance}% cap.</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM-RIGHT: Configurar Pokébolas + Piedade (False Swipe) */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                onOpenBallConfig();
                e.currentTarget.blur();
              }}
              aria-label="Configurar Pokébolas"
              className="game-panel hover:border-[#eab308]/75 px-3.5 py-2.5 rounded-xl flex items-center gap-2 text-xs font-semibold text-[#f6f1e3] transition-colors whitespace-nowrap"
            >
              <Settings2 className="w-4 h-4 text-[#7dd3fc]" />
              <div className="text-left leading-tight">
                <div>Pokébolas</div>
                <div className="text-[10px] font-normal text-[#aebda8] tabular-nums">
                  {totalBalls} {totalBalls === 1 ? 'bola' : 'bolas'}
                  {autoCatchCount > 0 ? ` · ${autoCatchCount} auto` : ''}
                </div>
              </div>
            </button>

            {/* False Swipe Button (disabled until a party Pokémon knows False Swipe) + Custom Hover Popup */}
            <div className="relative group">
              <div
                data-testid="hud-false-swipe-popup"
                className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-0 bottom-full mb-2 w-72 rounded-xl bg-[#0e1612]/98 border border-[#dbc695]/35 p-3 shadow-2xl z-50 text-left"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#facc15]">
                  {hasFalseSwipeInParty ? (
                    <Shield className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#fca5a5]" />
                  )}
                  <span>
                    {hasFalseSwipeInParty
                      ? 'False Swipe Liberado (Grátis)'
                      : 'False Swipe Desabilitado'}
                  </span>
                </div>
                <p className="text-[11px] text-[#cfd6c9] mt-1 leading-snug">
                  {hasFalseSwipeInParty
                    ? 'Um Pokémon da sua equipe conhece False Swipe! Ative para sempre deixar os Pokémon selvagens marcados com 1 HP sem nenhum custo de PokéGold.'
                    : 'Para habilitar o False Swipe, tenha ao menos um Pokémon na sua equipe que conheça a técnica False Swipe. Você pode comprar a TM54 · False Swipe no Poké Mart por p$ 1000!'}
                </p>
              </div>

              <div
                className={`rounded-xl flex items-stretch border whitespace-nowrap shadow-lg overflow-hidden transition-all ${
                  !hasFalseSwipeInParty
                    ? 'bg-[#151e19]/85 border-white/10 text-[#8a9986] opacity-75'
                    : hud.piedadeActive
                      ? 'bg-[#eab308] border-[#fef08a] text-[#17201a]'
                      : 'game-panel border-[#dbc695]/25 hover:border-[#eab308]/70 text-[#f6f1e3]'
                }`}
              >
                <button
                  type="button"
                  data-testid="hud-false-swipe-btn"
                  disabled={!hasFalseSwipeInParty}
                  aria-pressed={hud.piedadeActive && hasFalseSwipeInParty}
                  onClick={(e) => {
                    onTogglePiedade();
                    e.currentTarget.blur();
                  }}
                  className="px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                >
                  {hasFalseSwipeInParty ? (
                    <Shield
                      className={`w-4 h-4 shrink-0 ${
                        hud.piedadeActive ? 'text-[#17201a] fill-[#17201a]/20' : 'text-[#facc15]'
                      }`}
                    />
                  ) : (
                    <Lock className="w-4 h-4 shrink-0 text-[#9fb09a]" />
                  )}
                  <div className="leading-tight">
                    <div className="text-xs font-bold">False Swipe</div>
                    <div
                      className={`text-[10px] font-mono tabular-nums ${
                        !hasFalseSwipeInParty
                          ? 'text-[#7f8f7b]'
                          : hud.piedadeActive
                            ? 'text-[#28331c] font-semibold'
                            : 'text-[#aebda8]'
                      }`}
                    >
                      {!hasFalseSwipeInParty
                        ? 'Requer golpe na equipe'
                        : `${hud.piedadeActive ? 'ATIVO · ' : ''}Grátis · ${piedadeScopeLabel}`}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    onOpenPiedadeConfig();
                    e.currentTarget.blur();
                  }}
                  aria-label="Configurar Pokémon do False Swipe"
                  className={`px-2.5 flex items-center justify-center border-l transition-colors ${
                    !hasFalseSwipeInParty
                      ? 'border-white/10 hover:bg-white/10 text-[#9fb09a]'
                      : hud.piedadeActive
                        ? 'border-[#17201a]/20 hover:bg-black/10 text-[#17201a]'
                        : 'border-[#dbc695]/20 hover:bg-white/10 text-[#facc15]'
                  }`}
                >
                  <Settings2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
