'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CircleDot,
  Disc3,
  HeartPulse,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import { MOVES, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import { BATTLE_ITEMS, getTmMoveDetails, TM_BY_ID, TmMoveDetails } from '@/lib/game/tms';
import {
  BALL_BONUS,
  BALL_COSTS,
  BALL_LABELS,
  BallType,
  BattleItemId,
  PokemonType,
  TM_SHOP_PRICE,
} from '@/lib/game/types';
import { BallSprite, ItemSprite, PokeGoldIcon, TmDiscSprite } from './SpriteIcon';

interface PokeMartModalProps {
  pokegold: number;
  bagBalls: Record<BallType, number>;
  bagItems: Record<BattleItemId, number>;
  ownedTms: Record<string, number>;
  unlockedShopTms: string[];
  onBuyBall: (ball: BallType, qty: number) => boolean;
  onBuyItem: (itemId: BattleItemId, qty: number) => boolean;
  onBuyTm: (tmId: string, qty: number) => boolean;
  onClose: () => void;
}

type MartTab = 'consumables' | 'balls' | 'tms';

interface MartEntry {
  key: string;
  tab: MartTab;
  name: string;
  description: string;
  price: number;
  stock: number;
  kind: 'item' | 'ball' | 'tm';
  itemId?: BattleItemId;
  ballType?: BallType;
  tmId?: string;
  tmType?: PokemonType;
  tmIsHm?: boolean;
  tmDetails?: TmMoveDetails;
}

const CONSUMABLE_ORDER: BattleItemId[] = [
  'potion',
  'super_potion',
  'hyper_potion',
  'max_potion',
  'full_heal',
  'revive',
];

const BALL_CATALOG: Array<{ type: BallType; description: string }> = [
  {
    type: 'pokeball',
    description: `Pokébola clássica para capturar Pokémon selvagens (Bônus ×${BALL_BONUS.pokeball.toFixed(1).replace('.', ',')}).`,
  },
  {
    type: 'greatball',
    description: `Taxa de captura superior à Poké Ball comum (Bônus ×${BALL_BONUS.greatball.toFixed(1).replace('.', ',')}).`,
  },
  {
    type: 'ultraball',
    description: `Alto desempenho para Pokémon raros e resistentes (Bônus ×${BALL_BONUS.ultraball.toFixed(1).replace('.', ',')}).`,
  },
];

export function PokeMartModal({
  pokegold,
  bagBalls,
  bagItems,
  ownedTms,
  unlockedShopTms,
  onBuyBall,
  onBuyItem,
  onBuyTm,
  onClose,
}: PokeMartModalProps) {
  const [activeTab, setActiveTab] = useState<MartTab>('consumables');
  const [selectedKey, setSelectedKey] = useState<string>('item:potion');
  const [qtyText, setQtyText] = useState<string>('1');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const entriesByTab = useMemo<Record<MartTab, MartEntry[]>>(() => {
    const consumables: MartEntry[] = CONSUMABLE_ORDER.map((itemId) => {
      const item = BATTLE_ITEMS[itemId];
      return {
        key: `item:${itemId}`,
        tab: 'consumables',
        name: item.name,
        description: item.description,
        price: item.cost,
        stock: bagItems[itemId] ?? 0,
        kind: 'item',
        itemId,
      };
    });

    const balls: MartEntry[] = BALL_CATALOG.map(({ type, description }) => ({
      key: `ball:${type}`,
      tab: 'balls',
      name: BALL_LABELS[type],
      description,
      price: BALL_COSTS[type],
      stock: bagBalls[type] ?? 0,
      kind: 'ball',
      ballType: type,
    }));

    const tms: MartEntry[] = unlockedShopTms
      .map((tmId) => TM_BY_ID[tmId])
      .filter((tm): tm is NonNullable<typeof tm> => Boolean(tm))
      .map((tm) => {
        const move = MOVES[tm.moveId];
        const details = getTmMoveDetails(tm.id) ?? undefined;
        return {
          key: `tm:${tm.id}`,
          tab: 'tms',
          name: `${tm.code} · ${move?.name ?? tm.moveId}`,
          description:
            move?.description ??
            (tm.isHm
              ? `Ensina ${tm.moveId} para Pokémon compatíveis. HM reutilizável (não consumida).`
              : `Ensina ${tm.moveId} para Pokémon compatíveis. Consumida ao usar.`),
          price: TM_SHOP_PRICE,
          stock: ownedTms[tm.id] ?? 0,
          kind: 'tm',
          tmId: tm.id,
          tmType: tm.type,
          tmIsHm: Boolean(tm.isHm),
          tmDetails: details,
        };
      });

    return { consumables, balls, tms };
  }, [bagItems, bagBalls, ownedTms, unlockedShopTms]);

  const currentList = entriesByTab[activeTab];
  const selectedEntry =
    currentList.find((e) => e.key === selectedKey) ?? currentList[0] ?? null;

  const parsedQty = (() => {
    const cleaned = qtyText.replace(/[^0-9]/g, '');
    if (!cleaned) return 0;
    const n = parseInt(cleaned, 10);
    if (!Number.isFinite(n)) return 0;
    return Math.min(999, Math.max(0, n));
  })();

  const subtotal = selectedEntry ? selectedEntry.price * parsedQty : 0;
  const canPurchase = Boolean(selectedEntry && parsedQty >= 1 && pokegold >= subtotal);

  const handleSwitchTab = (tab: MartTab) => {
    setActiveTab(tab);
    const first = entriesByTab[tab][0];
    setSelectedKey(first ? first.key : '');
    setQtyText('1');
    setNotice(null);
  };

  const handleSelectEntry = (entry: MartEntry) => {
    setSelectedKey(entry.key);
    setQtyText('1');
    setNotice(null);
  };

  const adjustQty = (delta: number) => {
    const base = parsedQty > 0 ? parsedQty : 1;
    const next = Math.min(999, Math.max(1, base + delta));
    setQtyText(String(next));
  };

  const handleQtyInputChange = (val: string) => {
    const digitsOnly = val.replace(/[^0-9]/g, '').slice(0, 3);
    setQtyText(digitsOnly);
  };

  const handleBuy = () => {
    if (!selectedEntry || parsedQty < 1) return;
    let ok = false;
    if (selectedEntry.kind === 'item' && selectedEntry.itemId) {
      ok = onBuyItem(selectedEntry.itemId, parsedQty);
    } else if (selectedEntry.kind === 'ball' && selectedEntry.ballType) {
      ok = onBuyBall(selectedEntry.ballType, parsedQty);
    } else if (selectedEntry.kind === 'tm' && selectedEntry.tmId) {
      ok = onBuyTm(selectedEntry.tmId, parsedQty);
    }

    setNotice(
      ok
        ? {
            ok: true,
            text: `Compra concluída: ${parsedQty}× ${selectedEntry.name} por p$ ${subtotal}!`,
          }
        : {
            ok: false,
            text: `PokéGold insuficiente para ${parsedQty}× ${selectedEntry.name} (p$ ${subtotal}).`,
          }
    );
  };

  const renderEntryIcon = (entry: MartEntry, size: number) => {
    if (entry.kind === 'item' && entry.itemId) {
      return <ItemSprite item={entry.itemId} alt={entry.name} size={size} />;
    }
    if (entry.kind === 'ball' && entry.ballType) {
      return <BallSprite ball={entry.ballType} size={size} />;
    }
    if (entry.kind === 'tm' && entry.tmType) {
      return (
        <TmDiscSprite
          type={entry.tmType}
          isHm={entry.tmIsHm}
          alt={entry.name}
          size={size}
        />
      );
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Poké Mart"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[min(660px,88vh)] game-panel rounded-2xl overflow-hidden flex flex-col border border-[#38bdf8]/35"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#dbc695]/20 flex flex-wrap items-center justify-between gap-3 bg-[#15242d]/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563eb]/25 border border-[#38bdf8]/45 flex items-center justify-center">
              <Store className="w-5 h-5 text-[#7dd3fc]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f6f1e3] leading-tight">
                Poké Mart
              </h2>
              <p data-testid="mart-header-subtitle" className="text-xs text-[#aebda8]">
                {activeTab === 'tms'
                  ? "Derrote Líderes de Ginásio ou complete quests para desbloquear TM's na loja!"
                  : 'Selecione uma categoria, clique no item desejado e defina a quantidade.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-black/40 border border-[#eab308]/40 flex items-center gap-1.5 font-mono font-bold text-sm text-[#facc15] tabular-nums">
              <PokeGoldIcon size={18} />
              <span data-testid="mart-pokegold-balance">p$ {pokegold}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Poké Mart"
              className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#cfd6c9] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Category Tabs: Consumíveis | Pokébolas | TMs */}
        <div className="px-5 py-2.5 border-b border-white/10 bg-[#101c18] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="mart-tab-consumables"
              onClick={() => handleSwitchTab('consumables')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'consumables'
                  ? 'bg-[#eab308] text-[#141e17] shadow'
                  : 'bg-white/5 text-[#cfd6c9] hover:bg-white/10 hover:text-white border border-white/10'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              Consumíveis
              <span className="font-mono text-[11px] opacity-80">
                ({entriesByTab.consumables.length})
              </span>
            </button>

            <button
              type="button"
              data-testid="mart-tab-balls"
              onClick={() => handleSwitchTab('balls')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'balls'
                  ? 'bg-[#eab308] text-[#141e17] shadow'
                  : 'bg-white/5 text-[#cfd6c9] hover:bg-white/10 hover:text-white border border-white/10'
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              Pokébolas
              <span className="font-mono text-[11px] opacity-80">
                ({entriesByTab.balls.length})
              </span>
            </button>

            <button
              type="button"
              data-testid="mart-tab-tms"
              onClick={() => handleSwitchTab('tms')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'tms'
                  ? 'bg-[#eab308] text-[#141e17] shadow'
                  : 'bg-white/5 text-[#cfd6c9] hover:bg-white/10 hover:text-white border border-white/10'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              TMs
              <span className="font-mono text-[11px] opacity-80">
                ({entriesByTab.tms.length})
              </span>
            </button>
          </div>

          {notice && (
            <div
              data-testid="mart-notice"
              className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                notice.ok
                  ? 'bg-[#1c3326] border-[#4ade80]/40 text-[#86efac]'
                  : 'bg-[#331c1c] border-[#f87171]/40 text-[#fca5a5]'
              }`}
            >
              {notice.text}
            </div>
          )}
        </div>

        {/* Two-Column Split Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT COLUMN: Item List (name, description, abbreviated price p$ X, bag stock) */}
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto custom-scrollbar p-4 space-y-2 bg-[#121d17]">
            {currentList.length === 0 ? (
              <div
                data-testid="mart-tms-empty"
                className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6 rounded-xl border border-white/10 bg-black/25 space-y-2.5"
              >
                <Disc3 className="w-10 h-10 text-[#6e8170]" />
                <div className="font-display font-bold text-sm text-[#f6f1e3]">
                  Nenhuma TM liberada no Poké Mart ainda
                </div>
                <p className="text-xs text-[#a7b8ad] max-w-sm leading-relaxed">
                  Derrote Líderes de Ginásio ou complete quests para desbloquear TM&apos;s na loja!
                </p>
              </div>
            ) : (
              currentList.map((entry) => {
                const isSelected = selectedEntry?.key === entry.key;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    data-mart-item={entry.key}
                    onClick={() => handleSelectEntry(entry)}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#213629] border-[#eab308] shadow-md'
                        : 'bg-[#17231c] border-white/10 hover:border-[#dbc695]/40 hover:bg-[#1b2b22]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-lg bg-black/35 border border-white/10 flex items-center justify-center shrink-0">
                        {renderEntryIcon(entry, 34)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-sm text-[#f6f1e3] truncate">
                            {entry.name}
                          </span>
                          {entry.tmType && (
                            <span
                              style={{ backgroundColor: TYPE_COLORS[entry.tmType] }}
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase text-[#0f1712]"
                            >
                              {TYPE_LABELS_PT[entry.tmType]}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#aebda8] mt-0.5 line-clamp-2 leading-snug">
                          {entry.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 gap-0.5 pl-2">
                      <span className="font-mono font-extrabold text-sm text-[#facc15] tabular-nums whitespace-nowrap">
                        p$ {entry.price}
                      </span>
                      <span className="text-[11px] font-mono text-[#7dd3fc] tabular-nums whitespace-nowrap">
                        Mochila: ×{entry.stock}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* RIGHT COLUMN: Large Centered Icon + Quantity Input (-10 -1 [input] +1 +10) + Subtotal + Buy */}
          <div className="lg:col-span-5 overflow-y-auto custom-scrollbar p-5 bg-[#0f1914] flex flex-col justify-between gap-4">
            {selectedEntry ? (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  {/* Large Centered Item Icon */}
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-b from-[#1d3126] to-[#111c16] border-2 border-[#eab308]/40 flex items-center justify-center shadow-inner shrink-0">
                    {renderEntryIcon(selectedEntry, 68)}
                  </div>

                  <div className="space-y-1 w-full">
                    <h3
                      data-testid="mart-selected-name"
                      className="font-display text-lg font-extrabold text-[#fef3c7]"
                    >
                      {selectedEntry.name}
                    </h3>
                    {selectedEntry.tmDetails ? (
                      <div
                        data-testid="mart-tm-details"
                        className="mt-2 rounded-xl border border-white/12 bg-black/35 p-3 text-left space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              style={{ backgroundColor: selectedEntry.tmDetails.typeColor }}
                              className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase text-[#0f1712]"
                            >
                              {selectedEntry.tmDetails.typeLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-semibold text-[#e2e8f0]">
                              {selectedEntry.tmDetails.categoryLabel}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-[#9fb09a]">
                            {selectedEntry.tmDetails.tm.genLabel} · PP {selectedEntry.tmDetails.pp}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-white/[0.04] border border-white/8 px-2.5 py-1.5">
                            <div className="text-[10px] uppercase tracking-wider text-[#9fb09a]">
                              Dano (Poder)
                            </div>
                            <div className="font-mono text-sm font-extrabold text-[#fef3c7] tabular-nums">
                              {selectedEntry.tmDetails.powerLabel}
                            </div>
                          </div>
                          <div className="rounded-lg bg-white/[0.04] border border-white/8 px-2.5 py-1.5">
                            <div className="text-[10px] uppercase tracking-wider text-[#9fb09a]">
                              Precisão
                            </div>
                            <div className="font-mono text-sm font-extrabold text-[#7dd3fc] tabular-nums">
                              {selectedEntry.tmDetails.accuracyLabel}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-lg bg-white/[0.04] border border-white/8 px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-[#9fb09a]">
                            Efeitos causados
                          </div>
                          <div className="text-[11px] font-semibold text-emerald-300 leading-snug mt-0.5">
                            {selectedEntry.tmDetails.effectsSummary}
                          </div>
                        </div>

                        <p className="text-[11px] text-[#cbd5ce] leading-relaxed">
                          {selectedEntry.tmDetails.description}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-[#a7b8ad] leading-relaxed max-w-xs mx-auto">
                        {selectedEntry.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs font-mono tabular-nums pt-0.5">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-[#fde047] font-bold">
                      Unitário: p$ {selectedEntry.price}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/25 text-[#7dd3fc] font-semibold">
                      Na mochila: ×{selectedEntry.stock}
                    </span>
                  </div>
                </div>

                {/* Quantity Controls: -10, -1, [Text Field], +1, +10 */}
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div className="text-center text-[11px] font-bold uppercase tracking-wider text-[#9fb09a]">
                    Quantidade
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      data-testid="mart-qty-minus-10"
                      onClick={() => adjustQty(-10)}
                      className="h-10 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-mono font-bold text-[#f6f1e3] transition-colors"
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      data-testid="mart-qty-minus-1"
                      onClick={() => adjustQty(-1)}
                      className="h-10 px-3 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-mono font-bold text-[#f6f1e3] transition-colors"
                    >
                      -1
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Quantidade para comprar"
                      data-testid="mart-qty-input"
                      value={qtyText}
                      onChange={(e) => handleQtyInputChange(e.target.value)}
                      onBlur={() => {
                        if (parsedQty < 1) setQtyText('1');
                      }}
                      className="h-10 w-20 rounded-lg bg-black/50 border border-[#eab308]/45 focus:border-[#fde047] focus:outline-none text-center font-mono text-base font-extrabold text-[#fef3c7] tabular-nums"
                    />
                    <button
                      type="button"
                      data-testid="mart-qty-plus-1"
                      onClick={() => adjustQty(1)}
                      className="h-10 px-3 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-mono font-bold text-[#f6f1e3] transition-colors"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      data-testid="mart-qty-plus-10"
                      onClick={() => adjustQty(10)}
                      className="h-10 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-mono font-bold text-[#f6f1e3] transition-colors"
                    >
                      +10
                    </button>
                  </div>

                  {/* Subtotal Summary Box */}
                  <div className="rounded-xl border border-white/12 bg-black/35 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#aebda8]">
                      <span>Subtotal ({parsedQty} × p$ {selectedEntry.price})</span>
                      <span
                        data-testid="mart-subtotal"
                        className={`font-mono text-base font-extrabold tabular-nums ${
                          pokegold >= subtotal ? 'text-[#facc15]' : 'text-[#f87171]'
                        }`}
                      >
                        p$ {subtotal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#8fa18a] font-mono tabular-nums">
                      <span>Seu saldo atual</span>
                      <span>p$ {pokegold}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="mart-buy-btn"
                    disabled={!canPurchase}
                    onClick={handleBuy}
                    className="w-full py-3 px-4 rounded-xl bg-[#eab308] hover:bg-[#facc15] disabled:bg-white/10 disabled:text-[#6e7e69] disabled:cursor-not-allowed text-[#141e17] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {parsedQty < 1
                      ? 'Informe a quantidade'
                      : pokegold < subtotal
                        ? 'PokéGold insuficiente'
                        : `Comprar por p$ ${subtotal}`}
                  </button>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#8fa18a] p-4">
                Selecione um item na lista à esquerda para visualizar detalhes e comprar.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 border-t border-[#dbc695]/20 flex items-center justify-between gap-2 bg-black/25 text-[11px] text-[#9fb09a]">
          <span>Dica: no Centro Pokémon você cura toda a sua equipe sem custo!</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#f6f1e3] transition-colors"
          >
            Fechar
          </button>
        </div>
      </motion.div>
    </div>
  );
}
