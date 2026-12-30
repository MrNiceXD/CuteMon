'use client';

import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  Compass,
  FastForward,
  HeartPulse,
  Pause,
  Play,
  Settings2,
  Shield,
  Store,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import { calculateCatchProbability, getExpForLevel, STATUS_META_PT } from '@/lib/game/mechanics';
import {
  getEffectiveGymBattleDef,
  getGymById,
  getRouteById,
  getRouteProgress,
  isGymUnlocked,
} from '@/lib/game/routes';
import {
  HudSnapshot,
  PIEDADE_COST,
  TrainerBattleDef,
} from '@/lib/game/types';
import { PokeGoldIcon, PokemonSprite } from './SpriteIcon';

interface HudOverlayProps {
  hud: HudSnapshot;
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
  onOpenMenu: () => void;
}

export function HudOverlay({
  hud,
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
  onOpenMenu,
}: HudOverlayProps) {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onAttachMinimap(minimapRef.current);
    return () => onAttachMinimap(null);
  }, [onAttachMinimap]);

  const lead = hud.party[0];
  const leadSpecies = lead ? SPECIES_BY_SLUG[lead.speciesSlug] : null;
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
  const routeGymUnlocked = routeGym ? isGymUnlocked(routeGym, hud.routeProgress) : false;
  const routeGymDefeated = routeGym ? hud.defeatedGymIds.includes(routeGym.id) : false;
  const ownedTmCount = Object.values(hud.ownedTms).filter((q) => q > 0).length;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Lead Pokémon + Party Strip + PokéGold */}
        <div className="flex flex-col gap-2 pointer-events-auto w-[244px] shrink-0">
          {lead && (
            <div className="game-panel rounded-xl px-3.5 py-2.5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenTeamPc('team')}
                aria-label={`Ver detalhes de ${lead.nickname}`}
                className="w-12 h-12 rounded-lg bg-black/30 border border-[#dbc695]/20 flex items-center justify-center shrink-0 hover:border-[#eab308] transition-colors"
              >
                <PokemonSprite
                  slug={lead.speciesSlug}
                  isShiny={lead.isShiny}
                  alt={lead.nickname}
                  size={44}
                />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display font-bold text-sm text-[#f6f1e3] truncate">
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

          {/* Currency & compact stats bar */}
          <div className="game-panel rounded-lg px-3 py-1.5 flex items-center gap-3 text-xs tabular-nums w-fit">
            <div className="flex items-center gap-1.5 font-mono font-bold text-[#facc15]">
              <PokeGoldIcon size={18} />
              <span data-testid="pokegold-balance">{hud.pokegold}</span>
            </div>
            <span className="text-[#dbc695]/30">|</span>
            <div className="text-[#c8d1c2]">
              Derrotados <span className="font-mono text-[#f6f1e3] font-semibold">{hud.stats.defeated}</span>
            </div>
            <span className="text-[#dbc695]/30">|</span>
            <div className="text-[#c8d1c2]">
              Capturados <span className="font-mono text-[#4ade80] font-semibold">{hud.party.length + hud.pcBox.length - 1}</span>
            </div>
          </div>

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
                    Cura gratuita · Praça dos Treinadores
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
                    {activeRoute.challenge.catchWildCount > 0
                      ? ` · Cap. ${Math.min(routeProg.caught, activeRoute.challenge.catchWildCount)}/${activeRoute.challenge.catchWildCount}`
                      : ''}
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
                  Ver Rotas
                </button>
              )}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Centro, Mart, Rotas, Mochila, Pokédex, Equipe & PC + Compact Minimap + Utility Controls */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap xl:flex-nowrap justify-end">
            <button
              type="button"
              onClick={activeRoute.isSafeZone ? onHealAtCenter : onTravelPokemonCenter}
              aria-label={
                activeRoute.isSafeZone
                  ? 'Curar toda a equipe gratuitamente no Centro Pokémon'
                  : 'Viajar ao Centro Pokémon'
              }
              className={`game-panel px-2 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeRoute.isSafeZone
                  ? 'border-[#f472b6]/70 text-[#fbcfe8]'
                  : 'hover:border-[#f472b6]/70 text-[#f6f1e3]'
              }`}
            >
              <HeartPulse className="w-4 h-4 text-[#f472b6]" />
              Centro
            </button>

            <button
              type="button"
              onClick={onOpenPokeMart}
              aria-label="Abrir Poké Mart"
              className="game-panel hover:border-[#38bdf8]/70 px-2 py-2 rounded-lg text-xs font-semibold text-[#f6f1e3] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Store className="w-4 h-4 text-[#38bdf8]" />
              Mart
            </button>

            <button
              type="button"
              onClick={onOpenRoutes}
              className="game-panel hover:border-[#eab308]/70 px-2 py-2 rounded-lg text-xs font-semibold text-[#f6f1e3] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Compass className="w-4 h-4 text-[#facc15]" />
              Rotas
              <span className="font-mono tabular-nums text-[#aebda8]">
                {hud.unlockedRouteIds.length}/8
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenBag}
              className="game-panel hover:border-[#eab308]/70 px-2 py-2 rounded-lg text-xs font-semibold text-[#f6f1e3] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Backpack className="w-4 h-4 text-[#4ade80]" />
              Mochila
              {(hud.badges.length > 0 || ownedTmCount > 0) && (
                <span className="font-mono tabular-nums text-[#facc15]">
                  {hud.badges.length}★
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenPokedex}
              className="game-panel hover:border-[#eab308]/70 px-2 py-2 rounded-lg text-xs font-semibold text-[#f6f1e3] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#7dd3fc]" />
              Pokédex
              <span className="font-mono tabular-nums text-[#aebda8]">
                {hud.caughtSpecies.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenTeamPc('team')}
              aria-label="Abrir Equipe e Box do PC"
              className="game-panel hover:border-[#eab308]/70 px-2 py-2 rounded-lg text-xs font-semibold text-[#f6f1e3] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Users className="w-4 h-4 text-[#facc15]" />
              Equipe
              <span className="font-mono tabular-nums text-[#aebda8]">
                {hud.party.length}/6
              </span>
            </button>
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
                      {target.currentHp === 1 ? '1 HP (Piedade)' : `${target.currentHp}/${target.maxHp} HP`}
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

            <div
              className={`rounded-xl flex items-stretch border whitespace-nowrap shadow-lg overflow-hidden transition-all ${
                hud.piedadeActive
                  ? 'bg-[#eab308] border-[#fef08a] text-[#17201a]'
                  : 'game-panel border-[#dbc695]/25 hover:border-[#eab308]/70 text-[#f6f1e3]'
              }`}
            >
              <button
                type="button"
                aria-pressed={hud.piedadeActive}
                onClick={(e) => {
                  onTogglePiedade();
                  e.currentTarget.blur();
                }}
                className="px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors hover:bg-white/5"
              >
                <Shield
                  className={`w-4 h-4 shrink-0 ${
                    hud.piedadeActive ? 'text-[#17201a] fill-[#17201a]/20' : 'text-[#facc15]'
                  }`}
                />
                <div className="leading-tight">
                  <div className="text-xs font-bold">
                    Piedade / False Swipe
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums ${
                      hud.piedadeActive ? 'text-[#28331c] font-semibold' : 'text-[#aebda8]'
                    }`}
                  >
                    {hud.piedadeActive ? 'ATIVO · ' : ''}{PIEDADE_COST}₽ · {piedadeScopeLabel}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  onOpenPiedadeConfig();
                  e.currentTarget.blur();
                }}
                aria-label="Configurar Pokémon da Piedade"
                className={`px-2.5 flex items-center justify-center border-l transition-colors ${
                  hud.piedadeActive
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
  );
}
