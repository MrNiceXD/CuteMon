'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Crown,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getAbilityDef, resolvePokemonAbility } from '@/lib/game/abilities';
import {
  ALL_TYPES,
  GROWTH_GROUP_LABELS_PT,
  MOVES,
  NATURE_MAP,
  SPECIES_BY_SLUG,
  STAT_LABELS_PT,
  TYPE_COLORS,
  TYPE_LABELS_PT,
} from '@/lib/game/data';
import {
  getExpForLevel,
  getInstanceStats,
  getIvPercent,
  getIvStarRank,
  getIvTotal,
  getTotalEvs,
  getTypeEffectiveness,
} from '@/lib/game/mechanics';
import {
  getRelearnableMoveIds,
  MAX_PARTY_SIZE,
} from '@/lib/game/simulation';
import { EVOLUTION_STONES } from '@/lib/game/tms';
import {
  BALL_LABELS,
  PokemonInstance,
  StatKey,
} from '@/lib/game/types';
import { BallSprite, PokemonSprite } from './SpriteIcon';

interface TeamAndPcModalProps {
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  initialTab?: 'team' | 'pc';
  onSetLeader: (uid: string) => void;
  onSendToPc: (uid: string) => void;
  onBringFromPc: (uid: string) => void;
  onReleaseFromPc: (uid: string) => void;
  onUpdatePokemonMoves: (
    uid: string,
    nextMoves: string[]
  ) => { ok: boolean; reason?: string };
  onClose: () => void;
}

const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function IvStarRow({
  stars,
  size = 13,
}: {
  stars: number;
  size?: number;
}) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`Rank IV ${stars} de 5 estrelas`}
      data-iv-stars={stars}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={
            i <= stars
              ? 'fill-[#facc15] text-[#facc15]'
              : 'fill-transparent text-white/20'
          }
        />
      ))}
    </span>
  );
}

function PokemonDetailsPane({
  pokemon,
  isPartyMember,
  isLeader,
  canMoveToPc,
  canMoveToParty,
  onSetLeader,
  onSendToPc,
  onBringFromPc,
  onReleaseFromPc,
  onUpdatePokemonMoves,
}: {
  pokemon: PokemonInstance;
  isPartyMember: boolean;
  isLeader: boolean;
  canMoveToPc: boolean;
  canMoveToParty: boolean;
  onSetLeader: (uid: string) => void;
  onSendToPc: (uid: string) => void;
  onBringFromPc: (uid: string) => void;
  onReleaseFromPc: (uid: string) => void;
  onUpdatePokemonMoves: (
    uid: string,
    nextMoves: string[]
  ) => { ok: boolean; reason?: string };
}) {
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [editingMovesForUid, setEditingMovesForUid] = useState<string | null>(null);
  const [draftMoves, setDraftMoves] = useState<string[]>([]);
  const [moveFeedback, setMoveFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const species = SPECIES_BY_SLUG[pokemon.speciesSlug];
  if (!species) return null;

  const isEditingMoves = editingMovesForUid === pokemon.uid;
  const relearnableIds = getRelearnableMoveIds(pokemon);

  const stats = getInstanceStats(pokemon, species);
  const nature = NATURE_MAP[pokemon.natureId];
  const ivTotal = getIvTotal(pokemon.ivs);
  const ivPercent = getIvPercent(pokemon.ivs);
  const ivStars = getIvStarRank(pokemon.ivs);
  const evTotal = getTotalEvs(pokemon.evs);
  const resolvedAbility = resolvePokemonAbility(pokemon);
  const abilityDef = getAbilityDef(resolvedAbility.abilityId);

  const curLvlExp = getExpForLevel(species.growthGroup, pokemon.level);
  const nextLvlExp = getExpForLevel(species.growthGroup, Math.min(100, pokemon.level + 1));
  const expSpan = Math.max(1, nextLvlExp - curLvlExp);
  const expPct =
    pokemon.level >= 100
      ? 100
      : Math.max(0, Math.min(100, Math.round(((pokemon.exp - curLvlExp) / expSpan) * 100)));

  const weaknesses = ALL_TYPES.filter(
    (atk) => getTypeEffectiveness(atk, species.types) >= 2
  );
  const resistances = ALL_TYPES.filter((atk) => {
    const m = getTypeEffectiveness(atk, species.types);
    return m > 0 && m <= 0.5;
  });
  const immunities = ALL_TYPES.filter(
    (atk) => getTypeEffectiveness(atk, species.types) === 0
  );

  const openMoveEditor = () => {
    setDraftMoves([...pokemon.moves]);
    setEditingMovesForUid(pokemon.uid);
    setMoveFeedback(null);
  };

  const toggleDraftMove = (moveId: string) => {
    setMoveFeedback(null);
    setDraftMoves((prev) => {
      if (prev.includes(moveId)) {
        if (prev.length <= 1) {
          setMoveFeedback({ ok: false, text: 'O Pokémon precisa ter ao menos 1 golpe equipado.' });
          return prev;
        }
        return prev.filter((m) => m !== moveId);
      }
      if (prev.length >= 4) {
        setMoveFeedback({
          ok: false,
          text: 'Máximo de 4 golpes equipados. Desmarque um golpe antes de adicionar outro.',
        });
        return prev;
      }
      return [...prev, moveId];
    });
  };

  const saveDraftMoves = () => {
    const res = onUpdatePokemonMoves(pokemon.uid, draftMoves);
    if (res.ok) {
      setEditingMovesForUid(null);
      setMoveFeedback({ ok: true, text: 'Golpes atualizados com sucesso!' });
    } else {
      setMoveFeedback({ ok: false, text: res.reason ?? 'Não foi possível salvar os golpes.' });
    }
  };

  const evoTarget = species.evolution ? SPECIES_BY_SLUG[species.evolution.toSlug] : null;
  const evoLabel =
    species.evolution && evoTarget
      ? species.evolution.stone
        ? `Evolui com ${EVOLUTION_STONES[species.evolution.stone]?.name ?? species.evolution.stone} → ${evoTarget.name}`
        : `Evolui no Nv.${species.evolution.level} → ${evoTarget.name}`
      : null;

  return (
    <div className="h-full flex flex-col justify-between gap-4">
      <div className="space-y-4 overflow-y-auto custom-scrollbar pr-1">
        {/* Header card */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#dbc695]/15">
          <div className="flex items-center gap-3.5">
            <div className="w-20 h-20 rounded-xl bg-black/30 border border-[#dbc695]/20 flex items-center justify-center shrink-0">
              <PokemonSprite
                slug={pokemon.speciesSlug}
                isShiny={pokemon.isShiny}
                alt={pokemon.nickname}
                size={68}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-2xl font-bold text-[#f6f1e3]">
                  {pokemon.nickname}
                </h3>
                {pokemon.isShiny && (
                  <span className="text-xs font-semibold text-[#facc15] flex items-center gap-0.5">
                    <Sparkles className="w-3.5 h-3.5" /> Shiny
                  </span>
                )}
                <span className="text-xs text-[#aebda8] font-mono">
                  {pokemon.gender === 'M' ? '♂' : pokemon.gender === 'F' ? '♀' : ''}
                </span>
                <div className="flex items-center gap-1 rounded-md border border-amber-400/25 bg-amber-500/10 px-2 py-0.5">
                  <IvStarRow stars={ivStars} size={12} />
                  <span className="text-[10px] font-bold text-amber-200 tabular-nums">
                    {ivStars}/5
                  </span>
                </div>
              </div>
              <div className="text-xs text-[#c8d1c2] mt-0.5 tabular-nums">
                #{String(species.id).padStart(3, '0')} ·{' '}
                {species.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')} · Nível {pokemon.level}
              </div>
              <div className="text-xs text-[#9fb09a] mt-0.5 flex items-center gap-1.5">
                <BallSprite ball={pokemon.caughtBall} size={14} />
                <span>
                  {BALL_LABELS[pokemon.caughtBall]} · Região de {species.region}
                </span>
              </div>
              {evoLabel && (
                <div className="text-[11px] font-medium text-[#facc15] mt-0.5 tabular-nums">
                  {evoLabel}
                </div>
              )}
            </div>
          </div>

          <div className="text-right text-xs tabular-nums">
            <div className="text-[#aebda8]">Natureza</div>
            <div className="font-semibold text-[#f6f1e3]">{nature?.name ?? pokemon.natureId}</div>
            {nature?.increased && nature?.decreased ? (
              <div className="text-[11px] mt-0.5">
                <span className="text-[#4ade80]">+10% {STAT_LABELS_PT[nature.increased]}</span>
                {' · '}
                <span className="text-[#f87171]">−10% {STAT_LABELS_PT[nature.decreased]}</span>
              </div>
            ) : (
              <div className="text-[11px] text-[#9fb09a] mt-0.5">Neutra</div>
            )}
          </div>
        </div>

        {/* Ability Card (Normal or Hidden Ability) */}
        <div className="p-3 rounded-xl bg-black/25 border border-white/10 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                resolvedAbility.isHiddenAbility
                  ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                  : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#f6f1e3]">
                  Habilidade: {abilityDef.name}
                </span>
                {resolvedAbility.isHiddenAbility ? (
                  <span className="rounded border border-purple-400/45 bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                    Hidden Ability
                  </span>
                ) : (
                  <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-[#aebda8]">
                    Comum
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#aebda8] mt-0.5 leading-snug">
                {abilityDef.description}
              </p>
            </div>
          </div>
        </div>

        {/* HP & EXP bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-black/25 border border-white/10">
            <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
              <span className="text-[#aebda8]">HP Atual</span>
              <span className="font-mono font-semibold text-[#f6f1e3]">
                {pokemon.currentHp} / {pokemon.maxHp}
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full bg-[#4ade80] rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((pokemon.currentHp / Math.max(1, pokemon.maxHp)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/25 border border-white/10">
            <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
              <span className="text-[#aebda8]">
                EXP · {GROWTH_GROUP_LABELS_PT[species.growthGroup].replace(/\s*\(.*\)/, '')}
              </span>
              <span className="font-mono font-semibold text-[#7dd3fc]">
                {pokemon.level >= 100 ? 'MAX' : `${pokemon.exp - curLvlExp} / ${expSpan}`}
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full bg-[#38bdf8] rounded-full"
                style={{ width: `${expPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Stats / IVs / EVs Table */}
        <div className="p-3.5 rounded-xl bg-black/25 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
            <span className="font-semibold text-[#f6f1e3]">Atributos, IVs e EVs</span>
            <span className="font-mono tabular-nums text-[#aebda8] flex items-center gap-2">
              <span>
                IVs:{' '}
                <strong
                  className={
                    ivStars >= 4
                      ? 'text-[#4ade80]'
                      : ivStars >= 2
                        ? 'text-[#facc15]'
                        : 'text-[#f6f1e3]'
                  }
                >
                  {ivTotal}/186 ({ivPercent}%)
                </strong>
              </span>
              <span>·</span>
              <span>EVs: {evTotal}/510</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-12 text-[10px] font-medium text-[#9fb09a] pb-1 border-b border-white/10">
              <span className="col-span-3">Atributo</span>
              <span className="col-span-2 text-right">Base</span>
              <span className="col-span-2 text-right">Valor</span>
              <span className="col-span-2 text-right">IV (0–31)</span>
              <span className="col-span-3 text-right">EV (0–252)</span>
            </div>
            {STAT_KEYS.map((key) => {
              const iv = pokemon.ivs[key];
              const ev = pokemon.evs[key];
              const isInc = key !== 'hp' && nature?.increased === key;
              const isDec = key !== 'hp' && nature?.decreased === key;
              return (
                <div key={key} className="grid grid-cols-12 items-center text-xs tabular-nums">
                  <span
                    className={`col-span-3 font-medium ${
                      isInc ? 'text-[#4ade80]' : isDec ? 'text-[#f87171]' : 'text-[#d8e0d2]'
                    }`}
                  >
                    {STAT_LABELS_PT[key]}
                    {isInc ? ' ↑' : isDec ? ' ↓' : ''}
                  </span>
                  <span className="col-span-2 text-right font-mono text-[#9fb09a]">
                    {species.baseStats[key]}
                  </span>
                  <span className="col-span-2 text-right font-mono font-bold text-[#f6f1e3]">
                    {stats[key]}
                  </span>
                  <div className="col-span-2 flex items-center justify-end gap-1">
                    <span
                      className={`font-mono font-semibold ${
                        iv === 31
                          ? 'text-[#facc15]'
                          : iv >= 25
                            ? 'text-[#4ade80]'
                            : iv <= 10
                              ? 'text-[#f87171]'
                              : 'text-[#e5ece0]'
                      }`}
                    >
                      {iv}
                    </span>
                  </div>
                  <div className="col-span-3 flex items-center justify-end gap-2">
                    <div className="w-12 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#38bdf8] rounded-full"
                        style={{ width: `${Math.min(100, Math.round((ev / 252) * 100))}%` }}
                      />
                    </div>
                    <span className="font-mono text-[#9fb09a] w-7 text-right">{ev}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Moves + Scarlet/Violet Move Relearner Button RIGHT ABOVE Golpes Equipados */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#f6f1e3]">Golpes Equipados</div>
            {!isEditingMoves ? (
              <button
                type="button"
                data-testid="edit-moves-btn"
                onClick={openMoveEditor}
                className="flex items-center gap-1.5 rounded-lg border border-[#eab308]/45 bg-[#eab308]/15 px-3 py-1.5 text-[11px] font-bold text-[#fde047] transition hover:bg-[#eab308]/25"
              >
                <Repeat2 className="h-3.5 w-3.5" />
                Alterar Golpes
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMovesForUid(null);
                    setMoveFeedback(null);
                  }}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#cbd5ce] hover:bg-white/10"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  data-testid="save-moves-btn"
                  onClick={saveDraftMoves}
                  className="flex items-center gap-1 rounded-lg bg-[#4ade80] px-3 py-1 text-[11px] font-extrabold text-[#0e1f14] hover:bg-[#6ee799]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Salvar Golpes ({draftMoves.length}/4)
                </button>
              </div>
            )}
          </div>

          {moveFeedback && (
            <div
              className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${
                moveFeedback.ok
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {moveFeedback.text}
            </div>
          )}

          {isEditingMoves ? (
            <div
              data-testid="move-relearner-panel"
              className="rounded-xl border border-[#eab308]/35 bg-black/35 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11px] text-[#cbd5ce]">
                <span>
                  Selecione de 1 a 4 golpes já aprendidos (nível + TMs/HMs):
                </span>
                <span className="font-mono font-bold text-[#fde047] tabular-nums">
                  {draftMoves.length}/4 ativos
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {relearnableIds.map((moveId) => {
                  const m = MOVES[moveId];
                  if (!m) return null;
                  const active = draftMoves.includes(moveId);
                  return (
                    <button
                      key={moveId}
                      type="button"
                      onClick={() => toggleDraftMove(moveId)}
                      className={`p-2.5 rounded-lg border text-left text-xs transition ${
                        active
                          ? 'border-[#eab308] bg-[#293d2d] text-[#f6f1e3]'
                          : 'border-white/10 bg-[#141e18] text-[#aebda8] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold flex items-center gap-1.5">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                              active
                                ? 'border-[#eab308] bg-[#eab308] text-[#111827]'
                                : 'border-white/25 bg-black/30'
                            }`}
                          >
                            {active ? '✓' : ''}
                          </span>
                          {m.name}
                        </span>
                        <span
                          className="text-[10px] font-bold"
                          style={{ color: TYPE_COLORS[m.type] }}
                        >
                          {TYPE_LABELS_PT[m.type]}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#9fb09a] mt-1 tabular-nums">
                        {m.category === 'physical'
                          ? 'Físico'
                          : m.category === 'special'
                            ? 'Especial'
                            : 'Status'}{' '}
                        · Poder {m.power} · Prec. {m.accuracy}%
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {pokemon.moves.map((moveId) => {
                const m = MOVES[moveId];
                if (!m) return null;
                return (
                  <div
                    key={moveId}
                    className="p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#f6f1e3]">{m.name}</span>
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: TYPE_COLORS[m.type] }}
                      >
                        {TYPE_LABELS_PT[m.type]}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#aebda8] mt-0.5 tabular-nums">
                      {m.category === 'physical'
                        ? 'Físico'
                        : m.category === 'special'
                          ? 'Especial'
                          : 'Status'}{' '}
                      · Poder {m.power} · Prec. {m.accuracy}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Type matchups */}
        <div className="text-[11px] space-y-1.5 pt-1">
          {weaknesses.length > 0 && (
            <div className="text-[#c8d1c2]">
              <span className="text-[#f87171] font-semibold">Fraquezas (×2/×4):</span>{' '}
              {weaknesses.map((t) => TYPE_LABELS_PT[t]).join(', ')}
            </div>
          )}
          {resistances.length > 0 && (
            <div className="text-[#c8d1c2]">
              <span className="text-[#4ade80] font-semibold">Resistências (×0,5/×0,25):</span>{' '}
              {resistances.map((t) => TYPE_LABELS_PT[t]).join(', ')}
            </div>
          )}
          {immunities.length > 0 && (
            <div className="text-[#c8d1c2]">
              <span className="text-[#93c5fd] font-semibold">Imunidades (×0):</span>{' '}
              {immunities.map((t) => TYPE_LABELS_PT[t]).join(', ')}
            </div>
          )}
          <div className="text-[#9fb09a] tabular-nums">
            Taxa de captura da espécie: {species.catchRate} · EXP Base: {species.baseExp} ·{' '}
            {species.heightM}m · {species.weightKg}kg
          </div>
        </div>
      </div>

      {/* Actions footer */}
      <div className="pt-3 border-t border-[#dbc695]/15 flex flex-wrap items-center justify-end gap-2">
        {isPartyMember ? (
          <>
            {!isLeader && (
              <button
                type="button"
                onClick={() => onSetLeader(pokemon.uid)}
                className="px-3.5 py-2 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Crown className="w-3.5 h-3.5" />
                Colocar como Líder (Slot 1)
              </button>
            )}
            <button
              type="button"
              disabled={!canMoveToPc}
              onClick={() => onSendToPc(pokemon.uid)}
              className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-[#f6f1e3] text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Enviar ao Box do PC
            </button>
          </>
        ) : (
          <>
            {confirmRelease ? (
              <div className="flex items-center gap-2 mr-auto">
                <span className="text-xs text-[#fca5a5]">Soltar {pokemon.nickname}?</span>
                <button
                  type="button"
                  onClick={() => {
                    onReleaseFromPc(pokemon.uid);
                    setConfirmRelease(false);
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-[#dc2626] hover:bg-[#ef4444] text-white text-xs font-semibold"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRelease(false)}
                  className="px-2.5 py-1.5 rounded-md bg-white/10 text-[#f6f1e3] text-xs"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRelease(true)}
                className="px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-[#fca5a5] text-xs font-semibold flex items-center gap-1.5 mr-auto transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Soltar
              </button>
            )}
            <button
              type="button"
              disabled={!canMoveToParty}
              onClick={() => onBringFromPc(pokemon.uid)}
              className="px-3.5 py-2 rounded-lg bg-[#4ade80] hover:bg-[#6ee799] disabled:opacity-40 text-[#0f1f14] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Trazer para Equipe ({canMoveToParty ? 'disponível' : 'cheia'})
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function TeamAndPcModal({
  party,
  pcBox,
  initialTab = 'team',
  onSetLeader,
  onSendToPc,
  onBringFromPc,
  onReleaseFromPc,
  onUpdatePokemonMoves,
  onClose,
}: TeamAndPcModalProps) {
  const [tab, setTab] = useState<'team' | 'pc'>(initialTab);
  const [selectedUid, setSelectedUid] = useState<string>(party[0]?.uid ?? '');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'level' | 'iv'>('recent');

  const filteredBox = useMemo(() => {
    let list = [...pcBox];
    if (speciesFilter !== 'all') {
      list = list.filter((p) => p.speciesSlug === speciesFilter);
    }
    if (sortBy === 'level') {
      list.sort((a, b) => b.level - a.level);
    } else if (sortBy === 'iv') {
      list.sort((a, b) => getIvTotal(b.ivs) - getIvTotal(a.ivs));
    } else {
      list.sort((a, b) => b.caughtAt - a.caughtAt);
    }
    return list;
  }, [pcBox, speciesFilter, sortBy]);

  const activePartyMember = party.find((p) => p.uid === selectedUid);
  const activePcMember = pcBox.find((p) => p.uid === selectedUid);
  const inspected =
    tab === 'team'
      ? activePartyMember ?? party[0]
      : activePcMember ?? filteredBox[0] ?? null;
  const inspectedIsParty = inspected ? party.some((p) => p.uid === inspected.uid) : false;

  const uniqueBoxSpecies = useMemo(
    () => Array.from(new Set(pcBox.map((p) => p.speciesSlug))),
    [pcBox]
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Equipe e Box do PC"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[86vh] game-panel rounded-xl overflow-hidden flex flex-col"
      >
        {/* Header & tabs */}
        <div className="px-5 py-3.5 border-b border-[#dbc695]/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-xl font-bold text-[#f6f1e3]">
              Equipe &amp; Box do PC
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-black/30">
              <button
                type="button"
                onClick={() => {
                  setTab('team');
                  if (party[0]) setSelectedUid(party[0].uid);
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold tabular-nums whitespace-nowrap transition-colors ${
                  tab === 'team'
                    ? 'bg-[#eab308] text-[#17201a]'
                    : 'text-[#c8d1c2] hover:text-[#f6f1e3]'
                }`}
              >
                Equipe ({party.length}/{MAX_PARTY_SIZE})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('pc');
                  if (pcBox[0]) setSelectedUid(pcBox[0].uid);
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold tabular-nums whitespace-nowrap transition-colors ${
                  tab === 'pc'
                    ? 'bg-[#eab308] text-[#17201a]'
                    : 'text-[#c8d1c2] hover:text-[#f6f1e3]'
                }`}
              >
                Box do PC ({pcBox.length})
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Equipe e Box do PC"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#cfd6c9] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left list */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#dbc695]/15 p-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            {tab === 'team' ? (
              <div className="space-y-2 overflow-y-auto custom-scrollbar pr-1">
                {party.map((pk, idx) => {
                  const selected = inspected?.uid === pk.uid;
                  const stars = getIvStarRank(pk.ivs);
                  const hpPct = Math.round((pk.currentHp / Math.max(1, pk.maxHp)) * 100);
                  return (
                    <button
                      key={pk.uid}
                      type="button"
                      onClick={() => setSelectedUid(pk.uid)}
                      className={`w-full p-2.5 rounded-xl border flex items-center gap-3 text-left transition-colors ${
                        selected
                          ? 'bg-[#2a3f30] border-[#eab308]'
                          : 'bg-[#19261e] border-white/10 hover:border-[#dbc695]/35'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-lg bg-black/25 flex items-center justify-center shrink-0">
                        <PokemonSprite
                          slug={pk.speciesSlug}
                          isShiny={pk.isShiny}
                          alt={pk.nickname}
                          size={44}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-[#f6f1e3] truncate flex items-center gap-1">
                            {idx === 0 && <Crown className="w-3.5 h-3.5 text-[#facc15] shrink-0" />}
                            {pk.nickname}
                          </span>
                          <span className="font-mono tabular-nums text-xs text-[#c8d1c2]">
                            Nv.{pk.level}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-black/40 overflow-hidden">
                          <div
                            className="h-full bg-[#4ade80] rounded-full"
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#9fb09a] mt-1 tabular-nums">
                          <span>
                            {idx === 0 ? 'Líder (acompanha você)' : `Slot ${idx + 1}`}
                          </span>
                          <IvStarRow stars={stars} size={11} />
                        </div>
                      </div>
                    </button>
                  );
                })}
                {party.length < MAX_PARTY_SIZE && (
                  <div className="p-3 rounded-xl border border-dashed border-white/15 text-center text-xs text-[#9fb09a]">
                    {MAX_PARTY_SIZE - party.length} espaço(s) livre(s) na equipe. Capture mais Pokémon ou traga do Box do PC.
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filtrar espécie no Box do PC"
                    value={speciesFilter}
                    onChange={(e) => setSpeciesFilter(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-md bg-black/35 border border-white/15 text-xs text-[#f6f1e3]"
                  >
                    <option value="all">Todas as espécies ({pcBox.length})</option>
                    {uniqueBoxSpecies.map((slug) => (
                      <option key={slug} value={slug}>
                        {SPECIES_BY_SLUG[slug]?.name ?? slug}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Ordenar Box do PC"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'recent' | 'level' | 'iv')}
                    className="px-2.5 py-1.5 rounded-md bg-black/35 border border-white/15 text-xs text-[#f6f1e3]"
                  >
                    <option value="recent">Recentes</option>
                    <option value="level">Maior Nível</option>
                    <option value="iv">Maior IV★</option>
                  </select>
                </div>

                {filteredBox.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-[#9fb09a]">
                    Seu Box do PC ainda está vazio. Quando sua equipe atingir 6 Pokémon, novas capturas vêm automaticamente para cá.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 overflow-y-auto custom-scrollbar pr-1">
                    {filteredBox.map((pk) => {
                      const selected = inspected?.uid === pk.uid;
                      const stars = getIvStarRank(pk.ivs);
                      return (
                        <button
                          key={pk.uid}
                          type="button"
                          onClick={() => setSelectedUid(pk.uid)}
                          className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                            selected
                              ? 'bg-[#2a3f30] border-[#eab308]'
                              : 'bg-[#19261e] border-white/10 hover:border-[#dbc695]/35'
                          }`}
                        >
                          <PokemonSprite
                            slug={pk.speciesSlug}
                            isShiny={pk.isShiny}
                            alt={pk.nickname}
                            size={44}
                          />
                          <div className="text-[11px] font-semibold text-[#f6f1e3] truncate w-full text-center">
                            {pk.nickname}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-[#9fb09a]">
                            Nv.{pk.level} · <span className="text-[#facc15]">{stars}★</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right detail pane */}
          <div className="lg:col-span-7 p-5 min-h-0 overflow-hidden bg-[#131d17]/50">
            {inspected ? (
              <PokemonDetailsPane
                pokemon={inspected}
                isPartyMember={inspectedIsParty}
                isLeader={party[0]?.uid === inspected.uid}
                canMoveToPc={party.length > 1}
                canMoveToParty={party.length < MAX_PARTY_SIZE}
                onSetLeader={onSetLeader}
                onSendToPc={onSendToPc}
                onBringFromPc={onBringFromPc}
                onReleaseFromPc={onReleaseFromPc}
                onUpdatePokemonMoves={onUpdatePokemonMoves}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-[#9fb09a]">
                Selecione um Pokémon para visualizar seus atributos, IVs, habilidade e golpes.
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
