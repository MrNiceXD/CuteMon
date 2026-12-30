'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { HeartPulse, ShoppingBag, Store, X } from 'lucide-react';
import { BATTLE_ITEMS } from '@/lib/game/tms';
import {
  BALL_BONUS,
  BALL_COSTS,
  BALL_LABELS,
  BallType,
  BattleItemId,
} from '@/lib/game/types';
import { BallSprite, ItemSprite, PokeGoldIcon } from './SpriteIcon';

interface PokeMartModalProps {
  pokegold: number;
  bagBalls: Record<BallType, number>;
  bagItems: Record<BattleItemId, number>;
  onBuyBall: (ball: BallType, qty: number) => boolean;
  onBuyItem: (itemId: BattleItemId, qty: number) => boolean;
  onClose: () => void;
}

const BALL_CATALOG: Array<{ type: BallType; description: string }> = [
  {
    type: 'pokeball',
    description: 'Pokébola clássica para capturar Pokémon selvagens.',
  },
  {
    type: 'greatball',
    description: 'Taxa de captura superior à Poké Ball comum.',
  },
  {
    type: 'ultraball',
    description: 'Alto desempenho para Pokémon raros e resistentes.',
  },
];

const POTION_CATALOG: BattleItemId[] = [
  'potion',
  'super_potion',
  'hyper_potion',
  'max_potion',
  'full_heal',
  'revive',
];

export function PokeMartModal({
  pokegold,
  bagBalls,
  bagItems,
  onBuyBall,
  onBuyItem,
  onClose,
}: PokeMartModalProps) {
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const handleBuyBall = (ball: BallType, qty: number) => {
    const ok = onBuyBall(ball, qty);
    const total = BALL_COSTS[ball] * qty;
    setNotice(
      ok
        ? { ok: true, text: `Comprou ${qty}× ${BALL_LABELS[ball]} por ${total}₽!` }
        : { ok: false, text: `PokéGold insuficiente para ${qty}× ${BALL_LABELS[ball]} (${total}₽).` }
    );
  };

  const handleBuyItem = (itemId: BattleItemId, qty: number) => {
    const item = BATTLE_ITEMS[itemId];
    const ok = onBuyItem(itemId, qty);
    const total = item.cost * qty;
    setNotice(
      ok
        ? { ok: true, text: `Comprou ${qty}× ${item.name} por ${total}₽!` }
        : { ok: false, text: `PokéGold insuficiente para ${qty}× ${item.name} (${total}₽).` }
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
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
        className="w-full max-w-4xl max-h-[88vh] game-panel rounded-xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#dbc695]/20 flex flex-wrap items-center justify-between gap-3 bg-[#15242d]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#2563eb]/25 border border-[#38bdf8]/40 flex items-center justify-center">
              <Store className="w-5 h-5 text-[#7dd3fc]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f6f1e3] leading-tight">
                Poké Mart
              </h2>
              <p className="text-xs text-[#aebda8]">
                Compre Pokébolas e Poções para sua jornada em Sinnoh.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-black/35 border border-[#eab308]/35 flex items-center gap-1.5 font-mono font-bold text-sm text-[#facc15] tabular-nums">
              <PokeGoldIcon size={18} />
              <span data-testid="mart-pokegold-balance">{pokegold}₽</span>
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

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-6">
          {notice && (
            <div
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                notice.ok
                  ? 'bg-[#1c3326] border-[#4ade80]/40 text-[#86efac]'
                  : 'bg-[#331c1c] border-[#f87171]/40 text-[#fca5a5]'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Poké Balls Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#f6f1e3] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#facc15]" />
                Pokébolas
              </h3>
              <span className="text-[11px] text-[#9fb09a]">
                Consumidas da mochila ao capturar Pokémon selvagens
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {BALL_CATALOG.map(({ type, description }) => {
                const cost = BALL_COSTS[type];
                const stock = bagBalls[type] ?? 0;
                const bonus = BALL_BONUS[type];
                return (
                  <div
                    key={type}
                    className="p-4 rounded-xl bg-[#17231c] border border-white/12 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-lg bg-black/30 border border-white/10 flex items-center justify-center shrink-0">
                            <BallSprite ball={type} size={28} />
                          </div>
                          <div>
                            <div className="font-display font-bold text-sm text-[#f6f1e3]">
                              {BALL_LABELS[type]}
                            </div>
                            <div className="text-[11px] font-mono text-[#facc15] font-bold tabular-nums">
                              {cost} PokéGold
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-[#7dd3fc] tabular-nums">
                          ×{stock}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#aebda8] leading-snug">
                        {description} (Bônus ×{bonus.toFixed(1).replace('.', ',')})
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {[1, 5, 10].map((qty) => {
                        const total = cost * qty;
                        const canAfford = pokegold >= total;
                        return (
                          <button
                            key={qty}
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyBall(type, qty)}
                            aria-label={`Comprar ${qty} ${BALL_LABELS[type]} por ${total} PokéGold`}
                            className="py-1.5 px-1.5 rounded-lg bg-[#eab308] hover:bg-[#facc15] disabled:bg-black/35 disabled:text-[#6e7e69] disabled:border disabled:border-white/10 text-[#17201a] font-bold text-[10px] font-mono tabular-nums whitespace-nowrap flex flex-col items-center leading-tight transition-colors"
                          >
                            <span>+{qty}</span>
                            <span className="opacity-85">({total}₽)</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Potions & Healing Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#f6f1e3] flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-[#4ade80]" />
                Poções &amp; Revive
              </h3>
              <span className="text-[11px] text-[#9fb09a]">
                Usáveis na Mochila ou em batalhas de Ginásio e Treinadores
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {POTION_CATALOG.map((itemId) => {
                const item = BATTLE_ITEMS[itemId];
                const stock = bagItems[itemId] ?? 0;
                return (
                  <div
                    key={itemId}
                    className="p-3.5 rounded-xl bg-[#17231c] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-black/35 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                        <ItemSprite item={itemId} alt={item.name} size={34} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[#f6f1e3] leading-tight">
                          {item.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] font-mono tabular-nums">
                          <span className="font-bold text-[#facc15]">{item.cost} PokéGold</span>
                          <span className="text-white/25">·</span>
                          <span className="text-[#7dd3fc]">Mochila: ×{stock}</span>
                        </div>
                        <p className="text-[11px] text-[#aebda8] mt-1 leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {[1, 5].map((qty) => {
                        const total = item.cost * qty;
                        const canAfford = pokegold >= total;
                        return (
                          <button
                            key={qty}
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyItem(itemId, qty)}
                            aria-label={`Comprar ${qty} ${item.name} por ${total} PokéGold`}
                            className="px-2.5 py-2 rounded-lg bg-[#eab308] hover:bg-[#facc15] disabled:bg-black/35 disabled:text-[#6e7e69] disabled:border disabled:border-white/10 text-[#17201a] font-bold text-[11px] font-mono tabular-nums whitespace-nowrap transition-colors"
                          >
                            +{qty} ({total}₽)
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#dbc695]/20 flex items-center justify-between gap-2 bg-black/20 text-[11px] text-[#9fb09a]">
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
