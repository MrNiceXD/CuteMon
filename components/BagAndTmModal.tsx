'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Backpack,
  ChevronRight,
  Disc3,
  Gem,
  HeartPulse,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import {
  ABILITY_ITEMS,
  getAbilityDef,
  getSpeciesAbilityPool,
  resolvePokemonAbility,
} from '@/lib/game/abilities';
import { MOVES, SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import { STATUS_META_PT } from '@/lib/game/mechanics';
import {
  BATTLE_ITEMS,
  canPokemonLearnTm,
  EVOLUTION_STONE_ORDER,
  EVOLUTION_STONES,
  TM_BY_ID,
} from '@/lib/game/tms';
import {
  AbilityItemId,
  BALL_LABELS,
  BallType,
  BattleItemId,
  EvolutionStoneId,
  PokemonInstance,
  TrainerPokemonSpec,
} from '@/lib/game/types';
import { BadgeCaseModal } from './BadgeCaseModal';
import { BallSprite, ItemSprite, PokeGoldIcon, PokemonSprite } from './SpriteIcon';

interface BagAndTmModalProps {
  pokegold: number;
  badges: string[];
  trainerPoints: number;
  gymClears: Record<string, number>;
  gymDynamicTeams: Record<string, TrainerPokemonSpec[]>;
  bagBalls: Record<BallType, number>;
  bagItems: Record<BattleItemId, number>;
  ownedTms: Record<string, number>;
  evolutionStones: Record<EvolutionStoneId, number>;
  abilityItems: Record<AbilityItemId, number>;
  party: PokemonInstance[];
  onUseItemOnPokemon: (
    itemId: BattleItemId,
    uid: string
  ) => { ok: boolean; message: string };
  onUseEvolutionStone: (
    stoneId: EvolutionStoneId,
    uid: string
  ) => { ok: boolean; message: string };
  onUseAbilityItem: (
    itemId: AbilityItemId,
    uid: string
  ) => { ok: boolean; message: string };
  onOpenPokeMart: () => void;
  onTeachTm: (
    uid: string,
    tmId: string,
    replaceSlotIndex?: number
  ) => { ok: boolean; reason?: string; moveName?: string };
  onClose: () => void;
}

const BALL_ORDER: BallType[] = ['pokeball', 'greatball', 'ultraball'];
const ITEM_ORDER: BattleItemId[] = [
  'potion',
  'super_potion',
  'hyper_potion',
  'max_potion',
  'full_heal',
  'revive',
];
const ABILITY_ITEM_ORDER: AbilityItemId[] = ['ability_capsule', 'ability_patch'];

export function BagAndTmModal({
  pokegold,
  badges,
  trainerPoints,
  gymClears,
  gymDynamicTeams,
  bagBalls,
  bagItems,
  ownedTms,
  evolutionStones,
  abilityItems,
  party,
  onUseItemOnPokemon,
  onUseEvolutionStone,
  onUseAbilityItem,
  onOpenPokeMart,
  onTeachTm,
  onClose,
}: BagAndTmModalProps) {
  const [tab, setTab] = useState<'items' | 'stones' | 'tms'>('items');
  const [showBadgeCase, setShowBadgeCase] = useState(false);
  const [selectedTmId, setSelectedTmId] = useState<string | null>(null);
  const [selectedPkUid, setSelectedPkUid] = useState<string>(party[0]?.uid ?? '');
  const [pendingUseItem, setPendingUseItem] = useState<BattleItemId | null>(null);
  const [pendingStone, setPendingStone] = useState<EvolutionStoneId | null>(null);
  const [pendingAbilityItem, setPendingAbilityItem] = useState<AbilityItemId | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const ownedTmEntries = Object.entries(ownedTms)
    .filter(([, qty]) => qty > 0)
    .map(([tmId, qty]) => ({ tm: TM_BY_ID[tmId], qty }))
    .filter((entry) => Boolean(entry.tm));

  const activeTmEntry =
    ownedTmEntries.find((e) => e.tm?.id === selectedTmId) ?? ownedTmEntries[0];
  const activeTm = activeTmEntry?.tm;
  const activePk = party.find((p) => p.uid === selectedPkUid) ?? party[0];
  const activePkSpecies = activePk ? SPECIES_BY_SLUG[activePk.speciesSlug] : undefined;
  const activePkCanLearn =
    activeTm && activePkSpecies ? canPokemonLearnTm(activePkSpecies, activeTm) : false;

  const totalStones = EVOLUTION_STONE_ORDER.reduce(
    (sum, id) => sum + (evolutionStones[id] ?? 0),
    0
  );
  const totalAbilityItems =
    (abilityItems.ability_capsule ?? 0) + (abilityItems.ability_patch ?? 0);

  const handleTeach = (replaceSlotIndex?: number) => {
    if (!activeTm || !activePk) return;
    const res = onTeachTm(activePk.uid, activeTm.id, replaceSlotIndex);
    if (res.ok) {
      setFeedback({
        ok: true,
        text: `${activePk.nickname} aprendeu ${res.moveName ?? activeTm.moveId} (${activeTm.code} consumida)!`,
      });
    } else {
      setFeedback({ ok: false, text: res.reason ?? 'Não foi possível ensinar a TM/HM.' });
    }
  };

  const handleUseItem = (itemId: BattleItemId, uid: string) => {
    const res = onUseItemOnPokemon(itemId, uid);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && (bagItems[itemId] ?? 0) <= 1) {
      setPendingUseItem(null);
    }
  };

  const handleUseStone = (stoneId: EvolutionStoneId, uid: string) => {
    const res = onUseEvolutionStone(stoneId, uid);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && (evolutionStones[stoneId] ?? 0) <= 1) {
      setPendingStone(null);
    }
  };

  const handleUseAbilityItem = (itemId: AbilityItemId, uid: string) => {
    const res = onUseAbilityItem(itemId, uid);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && (abilityItems[itemId] ?? 0) <= 1) {
      setPendingAbilityItem(null);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
        role="dialog"
        aria-modal="true"
        aria-label="Mochila, Pedras, Habilidades e TMs"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl max-h-[86vh] game-panel rounded-xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-[#dbc695]/20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Backpack className="w-5 h-5 text-[#facc15]" />
              <div>
                <h2 className="font-display text-xl font-bold text-[#f6f1e3] leading-tight">
                  Mochila do Treinador
                </h2>
                <div className="text-[11px] text-[#aebda8] flex items-center gap-2">
                  <span className="flex items-center gap-1 font-mono font-bold text-[#facc15] tabular-nums">
                    <PokeGoldIcon size={14} /> {pokegold}₽
                  </span>
                  <span>·</span>
                  <span>{badges.length} insígnia(s)</span>
                  <span>·</span>
                  <span>{ownedTmEntries.length} TM/HM(s)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPokeMart();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#2563eb]/25 hover:bg-[#2563eb]/40 border border-[#38bdf8]/40 text-[#bae6fd] text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                Poké Mart
              </button>
              <div className="flex items-center bg-black/35 rounded-lg p-0.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setTab('items');
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    tab === 'items'
                      ? 'bg-[#eab308] text-[#17201a]'
                      : 'text-[#cfd6c9] hover:text-[#f6f1e3]'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Itens
                </button>
                <button
                  type="button"
                  data-testid="bag-tab-stones"
                  onClick={() => {
                    setTab('stones');
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    tab === 'stones'
                      ? 'bg-[#eab308] text-[#17201a]'
                      : 'text-[#cfd6c9] hover:text-[#f6f1e3]'
                  }`}
                >
                  <Gem className="w-3.5 h-3.5" />
                  Pedras &amp; Hab. ({totalStones + totalAbilityItems})
                </button>
                <button
                  type="button"
                  data-testid="bag-tab-tms"
                  onClick={() => {
                    setTab('tms');
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    tab === 'tms'
                      ? 'bg-[#eab308] text-[#17201a]'
                      : 'text-[#cfd6c9] hover:text-[#f6f1e3]'
                  }`}
                >
                  <Disc3 className="w-3.5 h-3.5" />
                  TMs &amp; HMs ({ownedTmEntries.length})
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar mochila"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#cfd6c9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">
            {tab === 'items' && (
              <>
                {/* Badge Case Button (replaces inline badges grid) */}
                <button
                  type="button"
                  data-testid="open-badge-case-btn"
                  onClick={() => setShowBadgeCase(true)}
                  className="w-full p-3.5 rounded-xl border border-[#eab308]/45 bg-gradient-to-r from-[#1d3125] via-[#1b2c22] to-[#17241d] hover:border-[#fde047] flex items-center justify-between gap-3 text-left transition shadow"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#eab308]/40 bg-black/35">
                      <ItemSprite item="badge_case" alt="Estojo de Insígnias" size={38} />
                    </div>
                    <div>
                      <div className="font-display text-sm font-bold text-[#fef3c7]">
                        Estojo de Insígnias
                      </div>
                      <div className="text-xs text-[#aebda8]">
                        {badges.length} insígnia(s) conquistada(s) · {trainerPoints} ponto(s) de treinador · Organizadas por região
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#fde047] shrink-0">
                    <span>Abrir Estojo</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>

                {/* Poké Balls Stock */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#f6f1e3]">
                      Pokébolas na Mochila
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPokeMart();
                      }}
                      className="text-[11px] text-[#7dd3fc] hover:underline font-semibold"
                    >
                      Comprar mais no Poké Mart →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {BALL_ORDER.map((ball) => (
                      <div
                        key={ball}
                        className="p-3 rounded-xl bg-[#17231c] border border-white/12 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <BallSprite ball={ball} size={24} />
                          <span className="text-xs font-semibold text-[#f6f1e3] truncate">
                            {BALL_LABELS[ball]}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#facc15] tabular-nums">
                          ×{bagBalls[ball] ?? 0}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {feedback && (
                  <div
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                      feedback.ok
                        ? 'bg-[#1c3326] border-[#4ade80]/40 text-[#86efac]'
                        : 'bg-[#331c1c] border-[#f87171]/40 text-[#fca5a5]'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Usable Potions & Revive with Custom Icons */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#f6f1e3] flex items-center gap-1.5">
                      <HeartPulse className="w-4 h-4 text-[#4ade80]" />
                      Poções &amp; Revive (clique em Usar para aplicar na equipe)
                    </div>
                  </div>

                  {pendingUseItem ? (
                    <div className="p-4 rounded-xl bg-black/30 border border-[#eab308]/40 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-[#f6f1e3]">
                          <ItemSprite item={pendingUseItem} size={26} />
                          <span>
                            Usar <strong>{BATTLE_ITEMS[pendingUseItem].name}</strong> (×
                            {bagItems[pendingUseItem] ?? 0}) em qual Pokémon?
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingUseItem(null)}
                          className="text-xs text-[#7dd3fc] hover:underline font-semibold"
                        >
                          Voltar aos itens
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {party.map((pk) => {
                          const item = BATTLE_ITEMS[pendingUseItem];
                          const usable = item.reviveRatio
                            ? pk.currentHp <= 0
                            : pk.currentHp > 0 &&
                              ((item.healAmount || item.fullHealHp)
                                ? pk.currentHp < pk.maxHp
                                : pk.status !== 'none');
                          const hpPct = Math.round((pk.currentHp / Math.max(1, pk.maxHp)) * 100);
                          return (
                            <button
                              key={pk.uid}
                              type="button"
                              disabled={!usable || (bagItems[pendingUseItem] ?? 0) <= 0}
                              onClick={() => handleUseItem(pendingUseItem, pk.uid)}
                              className="p-3 rounded-lg bg-[#17231c] hover:border-[#eab308] disabled:opacity-45 border border-white/12 flex items-center gap-3 text-left transition-colors"
                            >
                              <PokemonSprite
                                slug={pk.speciesSlug}
                                isShiny={pk.isShiny}
                                alt={pk.nickname}
                                size={36}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-bold text-[#f6f1e3] truncate">
                                    {pk.nickname}
                                  </span>
                                  <span className="font-mono text-[11px] tabular-nums text-[#d8e0d2]">
                                    {pk.currentHp}/{pk.maxHp} HP
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 rounded-full bg-black/45 overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${hpPct}%`,
                                      backgroundColor:
                                        pk.currentHp <= 0
                                          ? '#ef4444'
                                          : hpPct > 45
                                            ? '#4ade80'
                                            : '#facc15',
                                    }}
                                  />
                                </div>
                                {pk.status !== 'none' && (
                                  <span
                                    className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-[#101814]"
                                    style={{ backgroundColor: STATUS_META_PT[pk.status].color }}
                                  >
                                    {STATUS_META_PT[pk.status].code}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ITEM_ORDER.map((itemId) => {
                        const item = BATTLE_ITEMS[itemId];
                        const qty = bagItems[itemId] ?? 0;
                        return (
                          <div
                            key={itemId}
                            className="p-3.5 rounded-xl bg-[#17231c] border border-white/12 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/30">
                                <ItemSprite item={itemId} alt={item.name} size={34} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-display font-bold text-sm text-[#f6f1e3]">
                                    {item.name}
                                  </span>
                                  <span className="font-mono text-xs text-[#7dd3fc] tabular-nums">
                                    ×{qty}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#aebda8] mt-0.5">
                                  {item.description}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={qty <= 0}
                              onClick={() => {
                                setPendingUseItem(itemId);
                                setFeedback(null);
                              }}
                              className="px-3.5 py-2 rounded-lg bg-[#243b2c] hover:bg-[#2f4d3a] disabled:opacity-35 border border-[#4ade80]/40 text-[#86efac] font-bold text-xs shrink-0 transition-colors"
                            >
                              Usar
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'stones' && (
              <div className="space-y-5">
                {feedback && (
                  <div
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                      feedback.ok
                        ? 'bg-[#1c3326] border-[#4ade80]/40 text-[#86efac]'
                        : 'bg-[#331c1c] border-[#f87171]/40 text-[#fca5a5]'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Ability Capsule & Ability Patch */}
                <section className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#f6f1e3]">
                    Itens de Habilidade (Ability Capsule &amp; Ability Patch)
                  </div>

                  {pendingAbilityItem ? (
                    <div className="p-4 rounded-xl bg-black/30 border border-purple-400/40 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-[#f6f1e3]">
                          <ItemSprite item={pendingAbilityItem} size={28} />
                          <span>
                            Aplicar <strong>{ABILITY_ITEMS[pendingAbilityItem].name}</strong> (×
                            {abilityItems[pendingAbilityItem] ?? 0}) em qual Pokémon?
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingAbilityItem(null)}
                          className="text-xs text-[#7dd3fc] hover:underline font-semibold"
                        >
                          Voltar
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {party.map((pk) => {
                          const resolved = resolvePokemonAbility(pk);
                          const ab = getAbilityDef(resolved.abilityId);
                          const pool = getSpeciesAbilityPool(pk.speciesSlug);
                          const eligible =
                            pendingAbilityItem === 'ability_capsule'
                              ? !resolved.isHiddenAbility && pool.normal.length >= 2
                              : Boolean(pool.hidden);
                          return (
                            <button
                              key={pk.uid}
                              type="button"
                              disabled={!eligible || (abilityItems[pendingAbilityItem] ?? 0) <= 0}
                              onClick={() => handleUseAbilityItem(pendingAbilityItem, pk.uid)}
                              className="p-3 rounded-lg bg-[#17231c] hover:border-purple-400 disabled:opacity-45 border border-white/12 flex items-center gap-3 text-left transition-colors"
                            >
                              <PokemonSprite
                                slug={pk.speciesSlug}
                                isShiny={pk.isShiny}
                                alt={pk.nickname}
                                size={36}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-[#f6f1e3] truncate">
                                  {pk.nickname}
                                </div>
                                <div className="text-[11px] text-[#aebda8] truncate">
                                  Atual: {ab.name}
                                  {resolved.isHiddenAbility ? ' (Hidden)' : ''}
                                </div>
                                <div className="text-[10px] text-purple-300 mt-0.5">
                                  {eligible
                                    ? pendingAbilityItem === 'ability_patch'
                                      ? resolved.isHiddenAbility
                                        ? 'Alterna para Habilidade Comum'
                                        : `Libera Hidden: ${getAbilityDef(pool.hidden).name}`
                                      : 'Alterna entre habilidades comuns'
                                    : 'Sem efeito nesta espécie'}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ABILITY_ITEM_ORDER.map((itemId) => {
                        const item = ABILITY_ITEMS[itemId];
                        const qty = abilityItems[itemId] ?? 0;
                        return (
                          <div
                            key={itemId}
                            className="p-3.5 rounded-xl bg-[#17231c] border border-purple-400/25 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/30">
                                <ItemSprite item={itemId} alt={item.name} size={34} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-display font-bold text-sm text-[#f6f1e3]">
                                    {item.name}
                                  </span>
                                  <span className="font-mono text-xs text-purple-300 tabular-nums">
                                    ×{qty}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#aebda8] mt-0.5 leading-snug">
                                  {item.description}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={qty <= 0}
                              onClick={() => {
                                setPendingAbilityItem(itemId);
                                setPendingStone(null);
                                setFeedback(null);
                              }}
                              className="px-3.5 py-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/35 disabled:opacity-35 border border-purple-400/40 text-purple-100 font-bold text-xs shrink-0 transition-colors"
                            >
                              Usar
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Evolution Stones & Link Stone */}
                <section className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#f6f1e3]">
                      Pedras de Evolução &amp; Pedra de Conexão
                    </div>
                    <span className="text-[11px] text-[#9fb09a]">
                      Drop raro de 0,01% ao derrotar Pokémon selvagens do tipo correspondente
                    </span>
                  </div>

                  {pendingStone ? (
                    <div className="p-4 rounded-xl bg-black/30 border border-[#eab308]/40 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-[#f6f1e3]">
                          <ItemSprite item={pendingStone} size={28} />
                          <span>
                            Usar <strong>{EVOLUTION_STONES[pendingStone].name}</strong> (×
                            {evolutionStones[pendingStone] ?? 0}) em qual Pokémon?
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingStone(null)}
                          className="text-xs text-[#7dd3fc] hover:underline font-semibold"
                        >
                          Voltar
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {party.map((pk) => {
                          const sp = SPECIES_BY_SLUG[pk.speciesSlug];
                          const canEvolve = sp?.evolution?.stone === pendingStone;
                          const targetSp = canEvolve
                            ? SPECIES_BY_SLUG[sp.evolution!.toSlug]
                            : null;
                          return (
                            <button
                              key={pk.uid}
                              type="button"
                              disabled={!canEvolve || (evolutionStones[pendingStone] ?? 0) <= 0}
                              onClick={() => handleUseStone(pendingStone, pk.uid)}
                              className="p-3 rounded-lg bg-[#17231c] hover:border-[#eab308] disabled:opacity-45 border border-white/12 flex items-center gap-3 text-left transition-colors"
                            >
                              <PokemonSprite
                                slug={pk.speciesSlug}
                                isShiny={pk.isShiny}
                                alt={pk.nickname}
                                size={36}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-[#f6f1e3] truncate">
                                  {pk.nickname} (Nv.{pk.level})
                                </div>
                                <div
                                  className={`text-[11px] font-semibold ${
                                    canEvolve ? 'text-[#facc15]' : 'text-[#8c9d87]'
                                  }`}
                                >
                                  {canEvolve && targetSp
                                    ? `Compatível! Evolui para ${targetSp.name}`
                                    : 'Incompatível'}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {EVOLUTION_STONE_ORDER.map((stoneId) => {
                        const stone = EVOLUTION_STONES[stoneId];
                        const qty = evolutionStones[stoneId] ?? 0;
                        return (
                          <div
                            key={stoneId}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                              qty > 0
                                ? 'bg-[#17231c] border-[#eab308]/35'
                                : 'bg-[#141d17] border-white/10 opacity-75'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/30">
                                <ItemSprite item={stoneId} alt={stone.name} size={34} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-display font-bold text-sm text-[#f6f1e3] truncate">
                                    {stone.name}
                                  </span>
                                  <span className="font-mono text-xs text-[#facc15] tabular-nums">
                                    ×{qty}
                                  </span>
                                </div>
                                <div className="text-[10px] text-[#aebda8] mt-0.5 leading-snug">
                                  {stone.description}
                                </div>
                                <div className="text-[10px] text-emerald-300/80 mt-0.5">
                                  Drop 0,01%: {stone.dropTypes.map((t) => TYPE_LABELS_PT[t]).join(', ')}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={qty <= 0}
                              onClick={() => {
                                setPendingStone(stoneId);
                                setPendingAbilityItem(null);
                                setFeedback(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#eab308]/20 hover:bg-[#eab308]/35 disabled:opacity-35 border border-[#eab308]/45 text-[#fde047] font-bold text-xs shrink-0 transition-colors"
                            >
                              Usar
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'tms' && (
              ownedTmEntries.length === 0 ? (
                <div className="p-8 rounded-xl bg-black/25 border border-white/10 text-center space-y-2">
                  <Disc3 className="w-8 h-8 text-[#7f907a] mx-auto" />
                  <div className="text-sm font-semibold text-[#f6f1e3]">
                    Nenhuma TM ou HM conquistada ainda
                  </div>
                  <p className="text-xs text-[#aebda8] max-w-md mx-auto">
                    Derrote os Líderes de Ginásio de Sinnoh (Roark em Oreburgh e Gardenia em Eterna)
                    para receber TMs ou HMs aleatórias da tipagem do ginásio! Cada disco é consumido
                    ao ser utilizado e respeita a compatibilidade oficial de cada espécie.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* TM/HM List */}
                  <div className="lg:col-span-5 space-y-2">
                    {ownedTmEntries.map(({ tm, qty }) => {
                      if (!tm) return null;
                      const move = MOVES[tm.moveId];
                      const selected = activeTm?.id === tm.id;
                      return (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => {
                            setSelectedTmId(tm.id);
                            setFeedback(null);
                          }}
                          className={`w-full p-3 rounded-xl border text-left transition-colors ${
                            selected
                              ? 'bg-[#2a3f30] border-[#eab308]'
                              : 'bg-[#17231c] border-white/12 hover:border-[#dbc695]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold text-sm text-[#f6f1e3]">
                              {tm.code} · {move?.name ?? tm.moveId}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-[#facc15] tabular-nums">
                                ×{qty}
                              </span>
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-bold text-[#0e1511]"
                                style={{ backgroundColor: TYPE_COLORS[tm.type] }}
                              >
                                {TYPE_LABELS_PT[tm.type]}
                              </span>
                            </div>
                          </div>
                          <div className="text-[11px] text-[#aebda8] mt-1 tabular-nums">
                            {tm.isHm ? 'HM · ' : ''}
                            {tm.genLabel} · Power {move?.power ?? 0} · Acc {move?.accuracy ?? 100}% ·
                            Consumida ao usar
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Teach to Party (with Official Compatibility Check!) */}
                  <div className="lg:col-span-7 p-4 rounded-xl bg-black/25 border border-white/10 space-y-4">
                    {activeTm && activePk && (
                      <>
                        <div>
                          <div className="text-xs font-semibold text-[#f6f1e3]">
                            Ensinar {activeTm.code} ({MOVES[activeTm.moveId]?.name}) · Estoque ×
                            {activeTmEntry?.qty ?? 0}
                          </div>
                          <div className="text-[11px] text-[#aebda8] mt-0.5">
                            {MOVES[activeTm.moveId]?.description} — Consumida ao ensinar.
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {party.map((pk) => {
                            const sp = SPECIES_BY_SLUG[pk.speciesSlug];
                            const isSel = pk.uid === activePk.uid;
                            const alreadyKnows = pk.moves.includes(activeTm.moveId);
                            const compatible = sp ? canPokemonLearnTm(sp, activeTm) : false;
                            return (
                              <button
                                key={pk.uid}
                                type="button"
                                onClick={() => {
                                  setSelectedPkUid(pk.uid);
                                  setFeedback(null);
                                }}
                                className={`p-2 rounded-lg border flex items-center gap-2 text-left transition-colors ${
                                  isSel
                                    ? 'bg-[#2a3f30] border-[#eab308]'
                                    : compatible
                                      ? 'bg-[#17231c] border-white/10 hover:border-white/25'
                                      : 'bg-[#141a16] border-white/5 opacity-55'
                                }`}
                              >
                                <PokemonSprite slug={pk.speciesSlug} alt={pk.nickname} size={32} />
                                <div className="min-w-0 text-[11px]">
                                  <div className="font-semibold text-[#f6f1e3] truncate">
                                    {pk.nickname}
                                  </div>
                                  <div
                                    className={`text-[10px] font-semibold ${
                                      alreadyKnows
                                        ? 'text-[#4ade80]'
                                        : compatible
                                          ? 'text-[#7dd3fc]'
                                          : 'text-[#f87171]'
                                    }`}
                                  >
                                    {alreadyKnows
                                      ? 'Já conhece'
                                      : compatible
                                        ? 'Compatível'
                                        : 'Incompatível'}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {activePk.moves.includes(activeTm.moveId) ? (
                          <div className="text-xs text-[#4ade80] font-semibold">
                            {activePk.nickname} já conhece {MOVES[activeTm.moveId]?.name}!
                          </div>
                        ) : !activePkCanLearn ? (
                          <div className="rounded-lg border border-rose-400/35 bg-rose-500/10 p-3 text-xs font-semibold text-rose-200">
                            {activePk.nickname} não é compatível com {activeTm.code} (
                            {MOVES[activeTm.moveId]?.name}) segundo as regras oficiais.
                          </div>
                        ) : activePk.moves.length < 4 ? (
                          <button
                            type="button"
                            onClick={() => handleTeach()}
                            className="w-full py-2.5 px-4 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-bold text-xs transition-colors"
                          >
                            Ensinar {MOVES[activeTm.moveId]?.name} a {activePk.nickname} (consome 1×{' '}
                            {activeTm.code})
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <div className="text-[11px] text-[#c8d1c2]">
                              {activePk.nickname} já possui 4 golpes. Clique no golpe que deseja
                              substituir (consome 1× {activeTm.code}):
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {activePk.moves.map((mId, slotIdx) => {
                                const m = MOVES[mId];
                                return (
                                  <button
                                    key={`${mId}_${slotIdx}`}
                                    type="button"
                                    onClick={() => handleTeach(slotIdx)}
                                    className="p-2.5 rounded-lg bg-[#1c2b22] hover:border-[#eab308] border border-white/12 text-left text-xs transition-colors"
                                  >
                                    <div className="font-semibold text-[#f6f1e3]">
                                      Substituir {m?.name ?? mId}
                                    </div>
                                    <div className="text-[10px] text-[#aebda8]">
                                      {m ? `${TYPE_LABELS_PT[m.type]} · Pow ${m.power}` : ''}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {feedback && (
                          <div
                            className={`text-xs font-semibold ${
                              feedback.ok ? 'text-[#4ade80]' : 'text-[#fca5a5]'
                            }`}
                          >
                            {feedback.text}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </motion.div>
      </div>

      {showBadgeCase && (
        <BadgeCaseModal
          badges={badges}
          trainerPoints={trainerPoints}
          gymClears={gymClears}
          gymDynamicTeams={gymDynamicTeams}
          onClose={() => setShowBadgeCase(false)}
        />
      )}
    </>
  );
}
