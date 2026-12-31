'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Award, Lock, Trophy, X } from 'lucide-react';
import { SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import {
  BadgeCatalogEntry,
  getBadgeGroupsForRegions,
  getEffectiveGymBattleDef,
  getGymById,
  getTotalGymPoints,
} from '@/lib/game/routes';
import { TrainerPokemonSpec } from '@/lib/game/types';
import { BadgeSprite, LeaderSprite, PokemonSprite } from './SpriteIcon';

interface BadgeCaseModalProps {
  badges: string[];
  trainerPoints: number;
  gymPoints: Record<string, number>;
  gymClears: Record<string, number>;
  gymDynamicTeams: Record<string, TrainerPokemonSpec[]>;
  unlockedRegionIds: string[];
  onClose: () => void;
}

export function BadgeCaseModal({
  badges,
  trainerPoints,
  gymPoints,
  gymClears,
  gymDynamicTeams,
  unlockedRegionIds,
  onClose,
}: BadgeCaseModalProps) {
  const [hoveredBadge, setHoveredBadge] = useState<{
    entry: BadgeCatalogEntry;
    regionName: string;
  } | null>(null);

  const earnedSet = new Set(badges);
  const activeRegionGroups = getBadgeGroupsForRegions(unlockedRegionIds);
  const totalGlobalPoints = Math.max(trainerPoints, getTotalGymPoints(gymPoints));

  const getBadgeTeam = (entry: BadgeCatalogEntry): TrainerPokemonSpec[] => {
    if (entry.gymId) {
      const gym = getGymById(entry.gymId);
      if (gym) {
        return getEffectiveGymBattleDef(gym, gymDynamicTeams, gymClears).team;
      }
    }
    return entry.team;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Estojo de Insígnias"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#eab308]/45 bg-[#121c16] text-[#f6f1e3] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#eab308]/25 bg-gradient-to-r from-[#17281e] to-[#1e2f24] px-5 py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#eab308]/45 bg-[#eab308]/15 text-[#fde047]">
              <Award className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#fef3c7]">
                Estojo de Insígnias
              </h2>
              <p className="truncate text-xs text-[#a7b8ad]">
                Insígnias por região iniciada · Passe o mouse sobre uma insígnia para ver o Líder, pontos e equipe
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div
              data-testid="badge-case-global-points"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 tabular-nums"
            >
              <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
              <span>{totalGlobalPoints} pts totais (Ranking Global)</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Estojo de Insígnias"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-[#cfd6c9] transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Unlocked Regions Only (Future regions are added dynamically when chosen!) */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 custom-scrollbar">
          {activeRegionGroups.map((group) => {
            const regionEarned = group.badges.filter((b) => earnedSet.has(b.badgeId)).length;
            const regionPoints = group.badges.reduce(
              (sum, b) => sum + (b.gymId ? gymPoints[b.gymId] ?? 0 : 0),
              0
            );
            return (
              <section
                key={group.regionId}
                data-region-section={group.regionId}
                className="rounded-xl border border-white/10 bg-[#17231c]/90 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#fef3c7]">
                      Região de {group.regionName}
                    </h3>
                    <span className="text-[11px] text-[#9fb09a]">
                      Novas linhas de regiões serão adicionadas conforme você concluir e escolher a próxima região
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-200 tabular-nums">
                      {regionPoints} {regionPoints === 1 ? 'pt' : 'pts'}
                    </span>
                    <span className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-xs font-bold text-emerald-200 tabular-nums">
                      {regionEarned} / {group.badges.length}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {group.badges.map((entry) => {
                    const earned = earnedSet.has(entry.badgeId);
                    const badgePts = entry.gymId ? gymPoints[entry.gymId] ?? 0 : 0;
                    const typeColor = TYPE_COLORS[entry.type] ?? '#eab308';
                    return (
                      <div
                        key={entry.badgeId}
                        onMouseEnter={() =>
                          setHoveredBadge({ entry, regionName: group.regionName })
                        }
                        onMouseLeave={() =>
                          setHoveredBadge((prev) =>
                            prev?.entry.badgeId === entry.badgeId ? null : prev
                          )
                        }
                        data-badge-card={entry.badgeId}
                        className={`relative flex flex-col items-center gap-2 rounded-xl border p-3.5 text-center transition ${
                          earned
                            ? 'border-[#eab308]/60 bg-gradient-to-b from-[#233829] to-[#17251c] shadow-lg hover:border-[#fde047]'
                            : 'border-white/10 bg-black/25 opacity-70 hover:border-white/25 hover:opacity-90'
                        }`}
                      >
                        <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-black/35">
                          <BadgeSprite
                            badgeId={entry.badgeId}
                            alt={entry.badgeName}
                            size={40}
                            className={earned ? '' : 'grayscale opacity-50'}
                          />
                          {!earned && (
                            <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-500 bg-slate-900 text-slate-300">
                              <Lock className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="truncate text-xs font-extrabold text-[#f6f1e3]">
                            {entry.badgeName}
                          </div>
                          <div className="truncate text-[11px] text-[#aebda8]">
                            {entry.leaderName} · {entry.city}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <span
                            style={{ backgroundColor: `${typeColor}28`, color: typeColor }}
                            className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                          >
                            {TYPE_LABELS_PT[entry.type]}
                          </span>
                          <span
                            data-badge-points={entry.badgeId}
                            className="rounded bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-200 tabular-nums"
                          >
                            {badgePts} {badgePts === 1 ? 'pt' : 'pts'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Custom Dark Hover Popup Bar (Leader Portrait + Badge Points + Pokémon Team) */}
        <div className="border-t border-[#eab308]/25 bg-[#0e1712] px-5 py-3.5 min-h-[120px] flex items-center">
          {hoveredBadge ? (
            (() => {
              const { entry, regionName } = hoveredBadge;
              const team = getBadgeTeam(entry);
              const earned = earnedSet.has(entry.badgeId);
              const clears = entry.gymId ? gymClears[entry.gymId] ?? 0 : 0;
              const badgePts = entry.gymId ? gymPoints[entry.gymId] ?? 0 : 0;
              return (
                <div
                  data-testid="badge-hover-popup"
                  className="flex w-full flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <LeaderSprite
                      leaderId={entry.leaderId}
                      alt={entry.leaderName}
                      size={56}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-[#fef3c7]">
                          {entry.badgeId === 'champion_trophy' ? 'Campeã' : 'Líder'} {entry.leaderName}
                        </span>
                        <span className="text-xs text-[#a7b8ad]">
                          · {entry.city} ({regionName})
                        </span>
                        <span
                          data-testid="badge-popup-points"
                          className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-mono font-bold text-amber-200 tabular-nums"
                        >
                          <Trophy className="h-3 w-3 text-amber-400" />
                          {badgePts} {badgePts === 1 ? 'ponto' : 'pontos'} nesta insígnia
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#cbd5ce]">
                        {entry.badgeName} · Tipo {TYPE_LABELS_PT[entry.type]} ·{' '}
                        <span className={earned ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                          {earned
                            ? `Conquistada (${clears} vitória${clears === 1 ? '' : 's'})`
                            : 'Ainda não conquistada'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {team.map((member, idx) => {
                      const sp = SPECIES_BY_SLUG[member.speciesSlug];
                      return (
                        <div
                          key={`${member.speciesSlug}-${idx}`}
                          className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5"
                        >
                          <PokemonSprite
                            slug={member.speciesSlug}
                            alt={sp?.name ?? member.speciesSlug}
                            size={28}
                          />
                          <div>
                            <div className="text-[11px] font-bold text-[#f6f1e3]">
                              {sp?.name ?? member.speciesSlug}
                            </div>
                            <div className="text-[10px] font-mono text-amber-200 tabular-nums">
                              Nv.{member.level}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="flex w-full items-center justify-between gap-3 text-xs text-[#8fa18a]">
              <span>
                Passe o mouse sobre qualquer insígnia acima para inspecionar o Líder, os pontos desta insígnia e a equipe dele.
              </span>
              <span className="font-mono text-[#facc15] tabular-nums shrink-0">
                Total: {badges.length} insígnia(s) · {totalGlobalPoints} pts
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
