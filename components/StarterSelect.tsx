'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import {
  GENERATIONS,
  getEvolutionChain,
  GROWTH_GROUP_LABELS_PT,
  MOVES,
  STARTERS,
  STAT_LABELS_PT,
  TYPE_COLORS,
  TYPE_LABELS_PT,
} from '@/lib/game/data';
import { PersistentSaveState, PokemonSpecies, StatKey } from '@/lib/game/types';
import { PokemonSprite } from './SpriteIcon';

interface StarterSelectProps {
  existingSave: PersistentSaveState | null;
  onStartNew: (starterSlug: string) => void;
  onResume: () => void;
}

const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

export function StarterSelect({ existingSave, onStartNew, onResume }: StarterSelectProps) {
  const [selectedGen, setSelectedGen] = useState<number>(1);
  const [selectedSlug, setSelectedSlug] = useState<string>('bulbasaur');

  const genStarters = STARTERS.filter((s) => s.generation === selectedGen);
  const selectedStarter: PokemonSpecies =
    STARTERS.find((s) => s.slug === selectedSlug) ?? genStarters[0] ?? STARTERS[0];

  const handleSelectGen = (gen: number) => {
    setSelectedGen(gen);
    const first = STARTERS.find((s) => s.generation === gen);
    if (first) setSelectedSlug(first.slug);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onStartNew(selectedStarter.slug);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartNew, selectedStarter.slug]);

  const baseStatTotal = STAT_KEYS.reduce(
    (sum, k) => sum + selectedStarter.baseStats[k],
    0
  );

  const currentGenMeta = GENERATIONS.find((g) => g.gen === selectedGen) ?? GENERATIONS[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
      {/* Subtle scrim so title & starter sheet stay crisp over the live 50x50 meadow */}
      <div className="absolute inset-0 bg-[#111c15]/48 pointer-events-auto" />

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[1080px] max-h-[92vh] flex flex-col game-panel rounded-xl overflow-hidden pointer-events-auto"
      >
        {/* Top title zone */}
        <div className="px-6 pt-5 pb-4 border-b border-[#dbc695]/20 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#f6f1e3]">
              PokéRealm Isométrico
            </h1>
            <p className="text-sm text-[#c8d1c2] mt-0.5">
              Escolha seu Pokémon inicial entre as 9 gerações para iniciar sua jornada em Sinnoh (Rota 201 até o 2º Ginásio).
            </p>
          </div>
          {existingSave && existingSave.party.length > 0 && (
            <button
              type="button"
              onClick={onResume}
              className="px-4 py-2 rounded-lg bg-[#2b3f31] hover:bg-[#364f3d] border border-[#dbc695]/30 text-sm font-semibold text-[#f6f1e3] flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Play className="w-4 h-4 text-[#facc15]" />
              Continuar ({existingSave.party[0].nickname} Lv.{existingSave.party[0].level})
            </button>
          )}
        </div>

        {/* Generation tabs (Gen I – Gen IX) */}
        <div className="px-6 py-2.5 border-b border-[#dbc695]/15 flex items-center justify-between gap-1 overflow-x-auto custom-scrollbar">
          {GENERATIONS.map((g) => {
            const active = g.gen === selectedGen;
            return (
              <button
                key={g.gen}
                type="button"
                onClick={() => handleSelectGen(g.gen)}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#eab308] text-[#18211b]'
                    : 'bg-white/5 text-[#cfd6c9] hover:bg-white/10 hover:text-[#f6f1e3]'
                }`}
              >
                {g.label} · {g.region}
              </button>
            );
          })}
        </div>

        {/* Body: 3 starters of the generation + detailed preview */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Starter cards for active generation */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="text-xs font-medium text-[#b9c5b2]">
              {currentGenMeta.label} — Região de {currentGenMeta.region}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {genStarters.map((starter) => {
                const isSelected = starter.slug === selectedStarter.slug;
                const mainColor = TYPE_COLORS[starter.types[0]] ?? '#4ade80';
                return (
                  <button
                    key={starter.slug}
                    type="button"
                    onClick={() => setSelectedSlug(starter.slug)}
                    className={`group p-4 rounded-xl text-left flex flex-col items-center gap-2.5 transition-all border ${
                      isSelected
                        ? 'bg-[#2a3f30] border-[#eab308] shadow-[0_0_0_1px_rgba(234,179,8,0.45)]'
                        : 'bg-[#1a271f] border-[#dbc695]/15 hover:border-[#dbc695]/40 hover:bg-[#223328]'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-mono tabular-nums text-[#9fb09a]">
                      <span>#{String(starter.id).padStart(3, '0')}</span>
                      <span style={{ color: mainColor }}>
                        {starter.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')}
                      </span>
                    </div>
                    <div className="w-24 h-24 rounded-full bg-black/20 flex items-center justify-center">
                      <PokemonSprite
                        slug={starter.slug}
                        alt=""
                        size={82}
                        className="group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <div className="text-center">
                      <div className="font-display text-lg font-bold text-[#f6f1e3]">
                        {starter.name}
                      </div>
                      <div className="text-xs text-[#aebda8] tabular-nums">
                        Total Base: {STAT_KEYS.reduce((s, k) => s + starter.baseStats[k], 0)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Symmetrical 9×3 grid of all 27 starters */}
            <div className="pt-2 border-t border-[#dbc695]/10">
              <div className="text-xs text-[#9fb09a] mb-2">
                Acesso rápido aos 27 iniciais (Gen I a IX):
              </div>
              <div className="grid grid-cols-9 gap-1.5">
                {STARTERS.map((s) => {
                  const active = s.slug === selectedStarter.slug;
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => {
                        setSelectedGen(s.generation);
                        setSelectedSlug(s.slug);
                      }}
                      aria-label={`Selecionar ${s.name} (Gen ${s.generation})`}
                      className={`aspect-square rounded-lg flex items-center justify-center transition-colors border ${
                        active
                          ? 'bg-[#eab308]/25 border-[#eab308]'
                          : 'bg-black/25 border-white/10 hover:border-[#dbc695]/40'
                      }`}
                    >
                      <PokemonSprite slug={s.slug} alt="" size={34} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: Selected starter stats & moves */}
          <div className="lg:col-span-5 game-panel-soft rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl bg-black/25 border border-[#dbc695]/20 flex items-center justify-center shrink-0">
                  <PokemonSprite slug={selectedStarter.slug} alt={selectedStarter.name} size={68} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-[#9fb09a] font-mono tabular-nums">
                    #{String(selectedStarter.id).padStart(3, '0')} · {selectedStarter.region} (Gen {selectedStarter.generation})
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#f6f1e3] truncate">
                    {selectedStarter.name}
                  </h2>
                  <div className="text-xs font-medium mt-0.5 text-[#dbe4d6]">
                    {selectedStarter.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')} ·{' '}
                    <span className="text-[#9fb09a]">
                      {GROWTH_GROUP_LABELS_PT[selectedStarter.growthGroup]}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#facc15] mt-0.5 leading-snug tabular-nums">
                    Evolui:{' '}
                    {getEvolutionChain(selectedStarter.slug)
                      .slice(1)
                      .map((ev, i, arr) => {
                        const prev = i === 0 ? selectedStarter : arr[i - 1];
                        return prev.evolution ? `Nv.${prev.evolution.level} ${ev.name}` : ev.name;
                      })
                      .join(' → ')}
                  </div>
                </div>
              </div>

              {/* Base Stats Bars */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#aebda8]">
                  <span>Atributos Base (Nível inicial: 5)</span>
                  <span className="font-mono tabular-nums text-[#f6f1e3]">BST {baseStatTotal}</span>
                </div>
                {STAT_KEYS.map((key) => {
                  const val = selectedStarter.baseStats[key];
                  const pct = Math.min(100, Math.round((val / 100) * 100));
                  const barColor =
                    val >= 65 ? '#4ade80' : val >= 50 ? '#facc15' : '#fb923c';
                  return (
                    <div key={key} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-3 text-[#c8d1c2]">{STAT_LABELS_PT[key]}</span>
                      <span className="col-span-2 font-mono tabular-nums text-right text-[#f6f1e3]">
                        {val}
                      </span>
                      <div className="col-span-7 h-2 rounded-full bg-black/35 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Initial Moves */}
              <div>
                <div className="text-xs text-[#aebda8] mb-1.5">Golpes iniciais e evolução de golpes:</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {selectedStarter.learnset.slice(0, 4).map((entry) => {
                    const move = MOVES[entry.moveId];
                    if (!move) return null;
                    return (
                      <div
                        key={`${entry.level}_${entry.moveId}`}
                        className="px-2.5 py-1.5 rounded-md bg-black/25 border border-white/10 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#f6f1e3] truncate">{move.name}</span>
                          <span className="font-mono tabular-nums text-[10px] text-[#9fb09a]">
                            Nv.{entry.level}
                          </span>
                        </div>
                        <div
                          className="text-[10px] mt-0.5 tabular-nums"
                          style={{ color: TYPE_COLORS[move.type] }}
                        >
                          {TYPE_LABELS_PT[move.type]} · Poder {move.power}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={() => onStartNew(selectedStarter.slug)}
                className="w-full py-3 px-5 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-display font-bold text-base flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                Iniciar Jornada com {selectedStarter.name}
                <ArrowRight className="w-4 h-4" />
              </button>
              {existingSave && (
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#9fb09a]">
                  <RotateCcw className="w-3 h-3" />
                  Iniciar nova jornada substitui o progresso salvo atual.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Clean inline bottom hint */}
        <div className="px-6 py-2.5 border-t border-[#dbc695]/15 text-[11px] text-[#9fb09a] flex flex-wrap items-center justify-between gap-2">
          <span>
            WASD / Setas ou clique para mover · Combate automático · IVs 0–31 aleatórios · Piedade (False Swipe) 50₽
          </span>
          <span>Enter para iniciar</span>
        </div>
      </motion.div>
    </div>
  );
}
