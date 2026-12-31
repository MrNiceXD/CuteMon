'use client';

import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Coins, Gift, ScrollText, Sparkles, X } from 'lucide-react';
import { MOVES } from '@/lib/game/data';
import {
  evaluateAllQuests,
  QUEST_TIER_META,
  QuestEvaluation,
  QuestProgressContext,
} from '@/lib/game/quests';
import { BATTLE_ITEMS, EVOLUTION_STONES, TM_BY_ID } from '@/lib/game/tms';
import { BALL_LABELS, BallType, BattleItemId, EvolutionStoneId } from '@/lib/game/types';

interface QuestsModalProps {
  context: QuestProgressContext;
  onClaimQuest: (questId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

function buildRewardChips(ev: QuestEvaluation): string[] {
  const r = ev.quest.reward;
  const chips: string[] = [];
  if (r.pokegold) chips.push(`p$ ${r.pokegold}`);
  if (r.balls) {
    for (const [b, qty] of Object.entries(r.balls) as Array<[BallType, number]>) {
      if (qty) chips.push(`${qty}× ${BALL_LABELS[b]}`);
    }
  }
  if (r.items) {
    for (const [id, qty] of Object.entries(r.items) as Array<[BattleItemId, number]>) {
      if (qty) chips.push(`${qty}× ${BATTLE_ITEMS[id]?.name ?? id}`);
    }
  }
  if (r.stones) {
    for (const [id, qty] of Object.entries(r.stones) as Array<[EvolutionStoneId, number]>) {
      if (qty) chips.push(`${qty}× ${EVOLUTION_STONES[id]?.name ?? id}`);
    }
  }
  if (r.abilityItems) {
    for (const [id, qty] of Object.entries(r.abilityItems)) {
      if (qty) {
        chips.push(`${qty}× ${id === 'ability_patch' ? 'Ability Patch' : 'Ability Capsule'}`);
      }
    }
  }
  if (r.tmId && TM_BY_ID[r.tmId]) {
    const tm = TM_BY_ID[r.tmId];
    const moveName = MOVES[tm.moveId]?.name ?? tm.moveId;
    chips.push(`${tm.code} ${moveName}`);
  }
  return chips;
}

export function QuestsModal({ context, onClaimQuest, onClose }: QuestsModalProps) {
  const [tab, setTab] = useState<'active' | 'claimed'>('active');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const evaluations = useMemo(() => evaluateAllQuests(context), [context]);
  const activeList = useMemo(
    () =>
      evaluations
        .filter((e) => !e.claimed)
        .sort((a, b) => Number(b.canClaim) - Number(a.canClaim)),
    [evaluations]
  );
  const claimedList = useMemo(() => evaluations.filter((e) => e.claimed), [evaluations]);
  const claimableCount = useMemo(
    () => evaluations.filter((e) => e.canClaim).length,
    [evaluations]
  );

  const visibleList = tab === 'active' ? activeList : claimedList;

  const handleClaim = (questId: string) => {
    const res = onClaimQuest(questId);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div
      data-testid="quests-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="flex h-[min(86vh,680px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-[#121c17] text-[#f4f1e6] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#1c2b22] to-[#15221b] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <ScrollText className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-amber-100">
                  Prof. Quests · Quadro de Missões
                </h2>
                {claimableCount > 0 && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-extrabold text-amber-950">
                    {claimableCount} pronta{claimableCount > 1 ? 's' : ''}!
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-100/70">
                Complete desafios de Sinnoh para ganhar PokéGold, Pedras, TMs raras e itens de habilidade.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar missões do Prof. Quests"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/80 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs & Summary Bar */}
        <div className="flex items-center justify-between border-b border-white/10 bg-black/20 px-5 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                tab === 'active'
                  ? 'bg-amber-400 text-amber-950 shadow'
                  : 'bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              Ativas ({activeList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('claimed')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                tab === 'claimed'
                  ? 'bg-emerald-400 text-emerald-950 shadow'
                  : 'bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              Concluídas ({claimedList.length})
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200/80">
            <Award className="h-4 w-4 text-amber-300" />
            <span>
              {claimedList.length}/{evaluations.length} missões resgatadas
            </span>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-5 mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.ok
                ? 'border-emerald-400/40 bg-emerald-950/60 text-emerald-200'
                : 'border-rose-400/40 bg-rose-950/60 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Quest Cards List */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {visibleList.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-center">
              <Sparkles className="mb-2 h-7 w-7 text-amber-300/70" />
              <p className="text-sm font-bold text-white/85">
                {tab === 'active'
                  ? 'Todas as missões do Prof. Quests foram concluídas!'
                  : 'Nenhuma missão resgatada ainda.'}
              </p>
              <p className="mt-1 text-xs text-white/55">
                {tab === 'active'
                  ? 'Você concluiu todos os desafios científicos de Sinnoh!'
                  : 'Avance pelas rotas e ginásios para resgatar suas primeiras recompensas.'}
              </p>
            </div>
          ) : (
            visibleList.map((ev) => {
              const tier = QUEST_TIER_META[ev.quest.tier];
              const pct = Math.min(100, Math.round((ev.current / Math.max(1, ev.target)) * 100));
              const chips = buildRewardChips(ev);
              return (
                <div
                  key={ev.quest.id}
                  data-testid={`quest-card-${ev.quest.id}`}
                  className={`rounded-2xl border p-4 transition ${
                    ev.canClaim
                      ? 'border-amber-400/60 bg-amber-950/25 shadow-lg shadow-amber-950/30'
                      : ev.claimed
                        ? 'border-emerald-400/25 bg-emerald-950/15'
                        : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                          style={{ color: tier.color, backgroundColor: tier.bg }}
                        >
                          {tier.label}
                        </span>
                        <h3 className="text-sm font-extrabold text-white">{ev.quest.title}</h3>
                      </div>
                      <p className="mt-1 text-xs text-white/70">{ev.quest.description}</p>
                    </div>

                    {ev.claimed ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Resgatada</span>
                      </div>
                    ) : ev.canClaim ? (
                      <button
                        type="button"
                        data-testid={`claim-quest-${ev.quest.id}`}
                        onClick={() => handleClaim(ev.quest.id)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-amber-950 shadow hover:bg-amber-300"
                      >
                        <Gift className="h-4 w-4" />
                        <span>Resgatar</span>
                      </button>
                    ) : (
                      <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 text-xs font-bold text-white/60">
                        {ev.current}/{ev.target}
                      </div>
                    )}
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-white/65">
                      <span>Progresso</span>
                      <span>
                        {ev.current} / {ev.target} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-black/45">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ev.claimed
                            ? 'bg-emerald-400'
                            : ev.canClaim
                              ? 'bg-amber-400'
                              : 'bg-sky-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Reward Chips */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-200/80">
                      <Coins className="h-3.5 w-3.5 text-amber-300" />
                      Recompensas:
                    </span>
                    {chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-lg border border-white/12 bg-black/35 px-2 py-0.5 text-[11px] font-semibold text-amber-100"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
