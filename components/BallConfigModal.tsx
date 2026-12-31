'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Lock, Sparkles, Star, Store, X } from 'lucide-react';
import { SPECIES_BY_SLUG, TYPE_LABELS_PT } from '@/lib/game/data';
import { calculateCatchProbability } from '@/lib/game/mechanics';
import { getRouteDiscoveryEncounters } from '@/lib/game/simulation';
import {
  BALL_COSTS,
  BALL_LABELS,
  BallConfig,
  BallType,
  RouteEncounterDef,
  SpeciesBallRule,
} from '@/lib/game/types';
import { BallSprite, PokeGoldIcon, PokemonSprite } from './SpriteIcon';

interface BallConfigModalProps {
  config: BallConfig;
  routeName: string;
  routeEncounters: RouteEncounterDef[];
  seenSpecies: string[];
  caughtSpecies: string[];
  wildBySpecies: Record<string, number>;
  bagBalls: Record<BallType, number>;
  pokegold: number;
  piedadeActive: boolean;
  hasFalseSwipeInParty: boolean;
  onSave: (next: BallConfig) => void;
  onTogglePiedade: () => void;
  onOpenPokeMart: () => void;
  onClose: () => void;
}

const BALL_ORDER: BallType[] = ['pokeball', 'greatball', 'ultraball'];
const ALL_STARS = [0, 1, 2, 3, 4, 5];

function normalizeRule(existing?: SpeciesBallRule): SpeciesBallRule {
  return {
    autoCatch: existing?.autoCatch ?? false,
    ball: existing?.ball ?? 'pokeball',
    allowedStars: existing?.allowedStars ? [...existing.allowedStars] : [...ALL_STARS],
    alwaysCatchShiny: existing?.alwaysCatchShiny ?? true,
    onlyShiny: existing?.onlyShiny ?? false,
  };
}

export function BallConfigModal({
  config,
  routeName,
  routeEncounters,
  seenSpecies,
  caughtSpecies,
  wildBySpecies,
  bagBalls,
  pokegold,
  piedadeActive,
  hasFalseSwipeInParty,
  onSave,
  onTogglePiedade,
  onOpenPokeMart,
  onClose,
}: BallConfigModalProps) {
  const encounters = getRouteDiscoveryEncounters(routeEncounters, seenSpecies, caughtSpecies);
  const routeSlugs = encounters.map((e) => e.slug);

  const [draft, setDraft] = useState<BallConfig>(() => {
    const normalizedRules: Record<string, SpeciesBallRule> = {};
    for (const [slug, rule] of Object.entries(config.rules)) {
      normalizedRules[slug] = normalizeRule(rule);
    }
    for (const slug of routeSlugs) {
      normalizedRules[slug] = normalizeRule(config.rules[slug]);
    }
    return {
      fallbackBall: config.fallbackBall,
      rules: normalizedRules,
    };
  });

  const updateRule = (
    slug: string,
    patch: Partial<{
      autoCatch: boolean;
      ball: BallType;
      allowedStars: number[];
      alwaysCatchShiny: boolean;
      onlyShiny: boolean;
    }>
  ) => {
    setDraft((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        [slug]: {
          ...normalizeRule(prev.rules[slug]),
          ...patch,
        },
      },
    }));
  };

  const toggleStar = (slug: string, star: number) => {
    setDraft((prev) => {
      const current = normalizeRule(prev.rules[slug]);
      const curStars = current.allowedStars ?? ALL_STARS;
      const nextStars = curStars.includes(star)
        ? curStars.filter((s) => s !== star)
        : [...curStars, star].sort((a, b) => a - b);
      return {
        ...prev,
        rules: {
          ...prev.rules,
          [slug]: {
            ...current,
            allowedStars: nextStars,
          },
        },
      };
    });
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Configuração de Pokébolas"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl game-panel rounded-xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-4 border-b border-[#dbc695]/20 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f6f1e3]">
              Configurar Pokébolas
            </h2>
            <p className="text-xs text-[#aebda8] mt-0.5">
              Escolha quais Pokémon da {routeName} capturar automaticamente e qual Pokébola arremessar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração de Pokébolas"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#cfd6c9] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
          {/* Current balance + Ball stock + Poké Mart shortcut */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-black/25 border border-[#dbc695]/15">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <PokeGoldIcon size={18} />
                <span className="font-mono font-bold tabular-nums text-[#facc15]">
                  {pokegold}₽
                </span>
              </div>
              <span className="text-white/20">|</span>
              {BALL_ORDER.map((b) => (
                <span key={b} className="flex items-center gap-1 font-mono tabular-nums text-[#d8e0d2]">
                  <BallSprite ball={b} size={16} />
                  ×{bagBalls[b] ?? 0}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPokeMart();
                }}
                className="px-3 py-1.5 rounded-md text-xs font-bold bg-[#38bdf8]/20 hover:bg-[#38bdf8]/30 border border-[#38bdf8]/50 text-[#bae6fd] flex items-center gap-1.5 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                Comprar no Poké Mart
              </button>
              <button
                type="button"
                disabled={!hasFalseSwipeInParty}
                onClick={onTogglePiedade}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors border disabled:opacity-45 disabled:cursor-not-allowed ${
                  piedadeActive && hasFalseSwipeInParty
                    ? 'bg-[#eab308]/25 border-[#eab308] text-[#fef08a]'
                    : 'bg-white/5 border-white/15 text-[#c8d1c2] hover:bg-white/10'
                }`}
              >
                {hasFalseSwipeInParty
                  ? `False Swipe: ${piedadeActive ? 'ATIVO' : 'OFF'} · Grátis`
                  : 'False Swipe: Bloqueado'}
              </button>
            </div>
          </div>

          {/* Species rows */}
          <div className="space-y-3">
            {encounters.map((enc) => {
              const slug = enc.slug;
              const species = SPECIES_BY_SLUG[slug];
              const rule = draft.rules[slug];
              if (!species || !rule) return null;

              if (!enc.discovered) {
                return (
                  <div
                    key={slug}
                    className="p-4 rounded-xl border bg-[#131c16]/80 border-white/8 flex items-center justify-between gap-3 opacity-75"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-md border border-white/15 bg-black/30 flex items-center justify-center shrink-0 text-[#6e7e69]">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-black/35 border border-white/8 flex items-center justify-center shrink-0">
                        <span className="font-display font-bold text-lg text-[#6e7e69]">?</span>
                      </div>
                      <div>
                        <div className="font-display font-bold text-base text-[#8d9d88]">
                          ???
                        </div>
                        <div className="text-xs text-[#788873]">
                          Ainda não visto na {routeName} — encontre este Pokémon no mapa para configurar.
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[#6e7e69] shrink-0">
                      Nv. {enc.minLevel}–{enc.maxLevel}
                    </span>
                  </div>
                );
              }

              const liveCount = wildBySpecies[slug] ?? 0;

              // Official catch probability at 1 HP vs Full HP (Lv. 5 example)
              const estMaxHp = 22;
              const chanceFull = Math.round(
                calculateCatchProbability({
                  maxHp: estMaxHp,
                  currentHp: estMaxHp,
                  speciesCatchRate: species.catchRate,
                  ball: rule.ball,
                  status: 'none',
                }) * 100
              );
              const chance1Hp = Math.round(
                calculateCatchProbability({
                  maxHp: estMaxHp,
                  currentHp: 1,
                  speciesCatchRate: species.catchRate,
                  ball: rule.ball,
                  status: 'none',
                }) * 100
              );

              return (
                <div
                  key={slug}
                  className={`p-4 rounded-xl border transition-colors ${
                    rule.autoCatch
                      ? 'bg-[#24372a] border-[#eab308]/55'
                      : 'bg-[#19261e] border-[#dbc695]/15'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateRule(slug, { autoCatch: !rule.autoCatch })}
                        aria-label={`Ativar captura automática para ${species.name}`}
                        aria-pressed={rule.autoCatch}
                        className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          rule.autoCatch
                            ? 'bg-[#eab308] border-[#eab308] text-[#17201a]'
                            : 'bg-black/30 border-white/25 text-transparent hover:border-white/50'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </button>

                      <div className="w-12 h-12 rounded-lg bg-black/25 flex items-center justify-center shrink-0">
                        <PokemonSprite slug={slug} alt={species.name} size={44} />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-base text-[#f6f1e3]">
                            {species.name}
                          </span>
                          <span className="text-[11px] text-[#9fb09a] tabular-nums">
                            {liveCount} no mapa · Taxa {species.catchRate}
                          </span>
                        </div>
                        <div className="text-xs text-[#aebda8] tabular-nums">
                          {species.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')} · Chance estimada:{' '}
                          <span className="text-[#f6f1e3] font-medium">
                            {chanceFull}% (HP cheio)
                          </span>{' '}
                          /{' '}
                          <span className="text-[#4ade80] font-semibold">
                            {chance1Hp}% (1 HP)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Ball selector */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {BALL_ORDER.map((ball) => {
                        const selected = rule.ball === ball;
                        const cost = BALL_COSTS[ball];
                        const stock = bagBalls[ball] ?? 0;
                        return (
                          <button
                            key={ball}
                            type="button"
                            onClick={() => updateRule(slug, { ball })}
                            className={`px-2.5 py-2 rounded-lg border flex flex-col items-center gap-0.5 min-w-[76px] transition-colors ${
                              selected
                                ? 'bg-[#eab308]/20 border-[#eab308] text-[#f6f1e3]'
                                : 'bg-black/25 border-white/10 text-[#b7c4b1] hover:border-white/30'
                            }`}
                          >
                            <BallSprite ball={ball} size={22} />
                            <span className="text-[10px] font-semibold whitespace-nowrap">
                              {BALL_LABELS[ball].replace(' Ball', '')}
                            </span>
                            <span
                              className={`text-[10px] font-mono tabular-nums ${
                                stock > 0 ? 'text-[#4ade80]' : 'text-[#fca5a5]'
                              }`}
                            >
                              ×{stock} · {cost}₽
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Star Rank (0★-5★) & Shiny filters when autoCatch enabled */}
                  {rule.autoCatch && (() => {
                    const allowedStars = rule.allowedStars ?? ALL_STARS;
                    const alwaysShiny = rule.alwaysCatchShiny !== false;
                    const onlyShiny = Boolean(rule.onlyShiny);
                    return (
                      <div className="mt-3 pt-3 border-t border-white/10 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-[#b9c5b2] flex items-center gap-1.5">
                            <Star className="w-3.5 h-3.5 text-[#facc15]" />
                            Capturar por Estrelas de IV:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_STARS.map((star) => {
                              const active = allowedStars.includes(star);
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  data-testid={`ball-star-${slug}-${star}`}
                                  disabled={onlyShiny}
                                  aria-pressed={active && !onlyShiny}
                                  onClick={() => toggleStar(slug, star)}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold whitespace-nowrap transition-colors border disabled:opacity-35 disabled:cursor-not-allowed ${
                                    active && !onlyShiny
                                      ? 'bg-[#eab308]/25 border-[#eab308] text-[#fef08a]'
                                      : 'bg-black/30 border-white/10 text-[#9fb09a] hover:bg-white/10'
                                  }`}
                                >
                                  {star}★
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-[#9fb09a]">
                            {onlyShiny
                              ? 'Capturando exclusivamente Pokémon Shiny desta espécie.'
                              : 'Filtros Shiny:'}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`ball-always-shiny-${slug}`}
                              disabled={onlyShiny}
                              aria-pressed={alwaysShiny || onlyShiny}
                              onClick={() =>
                                updateRule(slug, { alwaysCatchShiny: !alwaysShiny })
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 border transition-colors disabled:opacity-75 ${
                                alwaysShiny || onlyShiny
                                  ? 'bg-[#4ade80]/20 border-[#4ade80]/60 text-[#86efac]'
                                  : 'bg-black/30 border-white/10 text-[#c8d1c2] hover:bg-white/10'
                              }`}
                            >
                              <Sparkles className="w-3 h-3" />
                              Sempre capturar Shiny
                            </button>

                            <button
                              type="button"
                              data-testid={`ball-only-shiny-${slug}`}
                              aria-pressed={onlyShiny}
                              onClick={() =>
                                updateRule(slug, {
                                  onlyShiny: !onlyShiny,
                                  alwaysCatchShiny: !onlyShiny ? true : alwaysShiny,
                                })
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 border transition-colors ${
                                onlyShiny
                                  ? 'bg-[#f59e0b]/25 border-[#facc15] text-[#fef08a]'
                                  : 'bg-black/30 border-white/10 text-[#c8d1c2] hover:bg-white/10'
                              }`}
                            >
                              <Sparkles className="w-3 h-3" />
                              Somente Shiny
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-[#9fb09a] leading-relaxed">
            Fórmula oficial da Game Freak: <span className="font-mono">a = ⌊((3·HPmáx − 2·HPatual) × Taxa × BônusBola) / (3·HPmáx)⌋ × BônusStatus</span>. Bônus das bolas: Poké Ball ×1,0 · Great Ball ×1,5 · Ultra Ball ×2,0.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-[#dbc695]/20 flex items-center justify-end gap-2.5 bg-black/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium text-[#cfd6c9] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-sm font-bold text-[#17201a] transition-colors"
          >
            Salvar Configuração
          </button>
        </div>
      </motion.div>
    </div>
  );
}
