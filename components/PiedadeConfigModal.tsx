'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Lock, Shield, X } from 'lucide-react';
import { SPECIES_BY_SLUG, TYPE_LABELS_PT } from '@/lib/game/data';
import { getRouteDiscoveryEncounters } from '@/lib/game/simulation';
import {
  BALL_LABELS,
  BallConfig,
  PiedadeConfig,
  RouteEncounterDef,
} from '@/lib/game/types';
import { PokemonSprite } from './SpriteIcon';

interface PiedadeConfigModalProps {
  config: PiedadeConfig;
  ballConfig: BallConfig;
  routeName: string;
  routeEncounters: RouteEncounterDef[];
  seenSpecies: string[];
  caughtSpecies: string[];
  wildBySpecies: Record<string, number>;
  piedadeActive: boolean;
  hasFalseSwipeInParty: boolean;
  onSave: (next: PiedadeConfig) => void;
  onTogglePiedade: () => void;
  onClose: () => void;
}

export function PiedadeConfigModal({
  config,
  ballConfig,
  routeName,
  routeEncounters,
  seenSpecies,
  caughtSpecies,
  wildBySpecies,
  piedadeActive,
  hasFalseSwipeInParty,
  onSave,
  onTogglePiedade,
  onClose,
}: PiedadeConfigModalProps) {
  const encounters = getRouteDiscoveryEncounters(routeEncounters, seenSpecies, caughtSpecies);
  const discoveredSlugs = encounters.filter((e) => e.discovered).map((e) => e.slug);

  const [draft, setDraft] = useState<PiedadeConfig>(() => ({
    applyToAll: config.applyToAll,
    species: { ...config.species },
  }));

  const toggleSpecies = (slug: string) => {
    setDraft((prev) => {
      // If user clicks a specific Pokémon while in "applyToAll" mode, switch cleanly to selective mode with this Pokémon enabled
      if (prev.applyToAll) {
        return {
          applyToAll: false,
          species: {
            ...prev.species,
            [slug]: true,
          },
        };
      }
      return {
        ...prev,
        species: {
          ...prev.species,
          [slug]: !prev.species[slug],
        },
      };
    });
  };

  const selectAllDiscovered = () => {
    setDraft((prev) => {
      const nextSpecies = { ...prev.species };
      for (const slug of discoveredSlugs) {
        nextSpecies[slug] = true;
      }
      return {
        applyToAll: false,
        species: nextSpecies,
      };
    });
  };

  const clearRouteSelection = () => {
    setDraft((prev) => {
      const nextSpecies = { ...prev.species };
      for (const slug of discoveredSlugs) {
        nextSpecies[slug] = false;
      }
      return {
        applyToAll: false,
        species: nextSpecies,
      };
    });
  };

  const selectedOnRouteCount = discoveredSlugs.filter((slug) => Boolean(draft.species[slug])).length;

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Configuração de False Swipe"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl game-panel rounded-xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#dbc695]/20 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#eab308]/15 border border-[#eab308]/40 flex items-center justify-center shrink-0 mt-0.5">
              <Shield className="w-4 h-4 text-[#facc15]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f6f1e3]">
                Configurar False Swipe
              </h2>
              <p className="text-xs text-[#aebda8] mt-0.5">
                Escolha em quais Pokémon já vistos na {routeName} o False Swipe deve agir, deixando-os com 1 HP gratuitamente.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração de False Swipe"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#cfd6c9] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
          {/* Status + Master False Swipe Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-black/25 border border-[#dbc695]/15">
            <div className="text-xs text-[#c8d1c2]">
              {hasFalseSwipeInParty ? (
                <span className="text-[#4ade80] font-semibold">
                  Técnica disponível na equipe · Uso 100% gratuito
                </span>
              ) : (
                <span className="text-[#fca5a5] font-semibold">
                  Requer um Pokémon na equipe com o golpe False Swipe (TM54 · p$ 1000 no Poké Mart)
                </span>
              )}
            </div>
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
              False Swipe: {piedadeActive && hasFalseSwipeInParty ? 'ATIVO (Grátis)' : 'Desativado'}
            </button>
          </div>

          {/* Mode Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, applyToAll: true }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  draft.applyToAll
                    ? 'bg-[#eab308] border-[#fef08a] text-[#17201a]'
                    : 'bg-black/25 border-white/12 text-[#c8d1c2] hover:border-white/30'
                }`}
              >
                Todos os selvagens
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, applyToAll: false }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors tabular-nums ${
                  !draft.applyToAll
                    ? 'bg-[#eab308] border-[#fef08a] text-[#17201a]'
                    : 'bg-black/25 border-white/12 text-[#c8d1c2] hover:border-white/30'
                }`}
              >
                Apenas marcados ({selectedOnRouteCount}/{discoveredSlugs.length})
              </button>
            </div>

            {discoveredSlugs.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={selectAllDiscovered}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-medium text-[#d8e0d2] transition-colors"
                >
                  Marcar vistos
                </button>
                <button
                  type="button"
                  onClick={clearRouteSelection}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-medium text-[#aebda8] transition-colors"
                >
                  Limpar
                </button>
              </div>
            )}
          </div>

          {/* Route Species List (gated by seenSpecies/caughtSpecies) */}
          <div className="space-y-2.5">
            {encounters.map((enc) => {
              const species = SPECIES_BY_SLUG[enc.slug];
              if (!species) return null;

              if (!enc.discovered) {
                return (
                  <div
                    key={enc.slug}
                    className="p-3.5 rounded-xl border bg-[#131c16]/80 border-white/8 flex items-center justify-between gap-3 opacity-75"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-md border border-white/15 bg-black/30 flex items-center justify-center shrink-0 text-[#6e7e69]">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <div className="w-11 h-11 rounded-lg bg-black/35 border border-white/8 flex items-center justify-center shrink-0">
                        <span className="font-display font-bold text-lg text-[#6e7e69]">?</span>
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm text-[#8d9d88]">
                          ???
                        </div>
                        <div className="text-[11px] text-[#788873]">
                          Ainda não visto na {routeName} — encontre este Pokémon no mapa para liberar.
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[#6e7e69] shrink-0">
                      Nv. {enc.minLevel}–{enc.maxLevel}
                    </span>
                  </div>
                );
              }

              const isChecked = draft.applyToAll || Boolean(draft.species[enc.slug]);
              const isExplicitlyChecked = !draft.applyToAll && Boolean(draft.species[enc.slug]);
              const liveCount = wildBySpecies[enc.slug] ?? 0;
              const ballRule = ballConfig.rules[enc.slug];

              return (
                <div
                  key={enc.slug}
                  onClick={() => toggleSpecies(enc.slug)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSpecies(enc.slug);
                    }
                  }}
                  aria-pressed={isChecked}
                  className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isExplicitlyChecked
                      ? 'bg-[#24372a] border-[#eab308]/60'
                      : draft.applyToAll
                        ? 'bg-[#1e2e23] border-[#eab308]/25 hover:border-[#eab308]/50'
                        : 'bg-[#19261e] border-[#dbc695]/15 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isExplicitlyChecked
                          ? 'bg-[#eab308] border-[#eab308] text-[#17201a]'
                          : draft.applyToAll
                            ? 'bg-[#eab308]/35 border-[#eab308]/70 text-[#fef08a]'
                            : 'bg-black/30 border-white/25 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>

                    <div className="w-11 h-11 rounded-lg bg-black/25 flex items-center justify-center shrink-0">
                      <PokemonSprite slug={enc.slug} alt={species.name} size={42} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-base text-[#f6f1e3]">
                          {species.name}
                        </span>
                        <span className="text-[11px] text-[#9fb09a] tabular-nums">
                          {liveCount} no mapa · Nv. {enc.minLevel}–{enc.maxLevel}
                        </span>
                      </div>
                      <div className="text-xs text-[#aebda8] tabular-nums truncate">
                        {species.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')} · Taxa de captura{' '}
                        <span className="font-mono text-[#f6f1e3]">{species.catchRate}</span>
                        {ballRule?.autoCatch && (
                          <span className="text-[#4ade80]">
                            {' '}
                            · Auto: {BALL_LABELS[ballRule.ball]}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[11px] font-semibold ${
                        isChecked ? 'text-[#facc15]' : 'text-[#8c9d87]'
                      }`}
                    >
                      {draft.applyToAll
                        ? 'Todos ativos'
                        : isExplicitlyChecked
                          ? 'Proteger (1 HP)'
                          : 'Derrotar normal'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-[#9fb09a] leading-relaxed">
            Quando um Pokémon não estiver marcado, sua equipe poderá derrotá-lo normalmente para ganhar EXP — preservando com 1 HP apenas os alvos desejados para captura.
          </p>
        </div>

        {/* Footer */}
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
