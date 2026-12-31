'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Sparkles, Star } from 'lucide-react';
import { soundEngine } from '@/lib/game/audio';
import { SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import { EvolutionEvent } from '@/lib/game/types';
import { PokemonSprite } from './SpriteIcon';

interface EvolutionModalProps {
  event: EvolutionEvent;
  onComplete: () => void;
}

type EvolutionStage = 'intro' | 'morph' | 'flash' | 'reveal';

const ORBIT_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const BURST_PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const radius = 92 + (i % 3) * 28;
  return {
    id: i,
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
    color: i % 2 === 0 ? '#fde047' : '#7dd3fc',
    size: i % 3 === 0 ? 10 : 7,
  };
});

export function EvolutionModal({ event, onComplete }: EvolutionModalProps) {
  const [stage, setStage] = useState<EvolutionStage>('intro');
  const [showNewSilhouette, setShowNewSilhouette] = useState(false);

  const newSpecies = SPECIES_BY_SLUG[event.newSlug];
  const primaryTypeColor = newSpecies ? TYPE_COLORS[newSpecies.types[0]] : '#facc15';

  // Choreograph official 4-stage mainline Pokémon evolution sequence
  useEffect(() => {
    const timers: number[] = [];

    // Stage 1 -> Stage 2: Begin accelerating silhouette morph after 1.15s
    timers.push(
      window.setTimeout(() => {
        setStage('morph');
      }, 1150)
    );

    // Accelerating silhouette swaps (old <-> new) matching official Gen IV–IX rhythm
    const swapOffsetsMs = [
      1200, 1520, 1800, 2040, 2240, 2410, 2560, 2690, 2800, 2900, 2990, 3070, 3140, 3210, 3270,
      3330, 3380,
    ];
    swapOffsetsMs.forEach((offset, idx) => {
      timers.push(
        window.setTimeout(() => {
          setShowNewSilhouette(idx % 2 === 0);
        }, offset)
      );
    });

    // Stage 3: Blinding white evolution flash
    timers.push(
      window.setTimeout(() => {
        setStage('flash');
        setShowNewSilhouette(true);
      }, 3460)
    );

    // Stage 4: Full-color evolved reveal + celebration fanfare
    timers.push(
      window.setTimeout(() => {
        setStage('reveal');
        soundEngine.playLevelUp();
      }, 3980)
    );

    return () => {
      for (const t of timers) {
        window.clearTimeout(t);
      }
    };
  }, [event]);

  const handleSkipToReveal = () => {
    if (stage === 'reveal') return;
    setShowNewSilhouette(true);
    setStage('reveal');
    soundEngine.playLevelUp();
  };

  const activeSlug =
    stage === 'intro'
      ? event.oldSlug
      : stage === 'morph'
        ? showNewSilhouette
          ? event.newSlug
          : event.oldSlug
        : event.newSlug;

  const isSilhouette = stage === 'morph' || stage === 'flash';

  return (
    <div
      data-testid="evolution-modal"
      data-stage={stage}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85"
      role="dialog"
      aria-modal="true"
      aria-label={`Evolução de ${event.oldName} para ${event.newName}`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-xl rounded-2xl overflow-hidden border border-[#dbc695]/35 shadow-2xl bg-[#0d1226]"
      >
        {/* Cosmic Evolution Stage */}
        <div
          className="relative h-[320px] flex flex-col items-center justify-center overflow-hidden select-none"
          style={{
            background:
              stage === 'reveal'
                ? `radial-gradient(circle at 50% 48%, ${primaryTypeColor}33 0%, #16203c 48%, #090e1f 100%)`
                : 'radial-gradient(circle at 50% 50%, #312e81 0%, #171d3d 52%, #070a18 100%)',
          }}
        >
          {/* Rotating Conic Energy Beams during Morph & Reveal */}
          <motion.div
            aria-hidden="true"
            animate={{
              rotate: 360,
              opacity: stage === 'morph' ? 0.65 : stage === 'reveal' ? 0.42 : 0.18,
              scale: stage === 'morph' ? [0.95, 1.15, 0.95] : 1,
            }}
            transition={{
              rotate: { duration: stage === 'morph' ? 3.5 : 14, repeat: Infinity, ease: 'linear' },
              scale: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="pointer-events-none absolute w-[480px] h-[480px] rounded-full"
            style={{
              background:
                'repeating-conic-gradient(from 0deg, rgba(255,255,255,0.22) 0deg 10deg, transparent 10deg 24deg)',
            }}
          />

          {/* Converging Light Orbs during Morph */}
          <AnimatePresence>
            {stage === 'morph' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {ORBIT_ANGLES.map((deg, idx) => {
                  const rad = (deg * Math.PI) / 180;
                  const sx = Math.cos(rad) * 155;
                  const sy = Math.sin(rad) * 115;
                  return (
                    <motion.span
                      key={deg}
                      initial={{ x: sx, y: sy, opacity: 0, scale: 0.4 }}
                      animate={{
                        x: [sx, sx * 0.35, 0],
                        y: [sy, sy * 0.35, 0],
                        opacity: [0, 1, 0.9, 0],
                        scale: [0.5, 1.25, 0.3],
                      }}
                      transition={{
                        duration: 1.05,
                        repeat: Infinity,
                        delay: idx * 0.12,
                        ease: 'easeIn',
                      }}
                      className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_16px_#ffffff]"
                    />
                  );
                })}
              </div>
            )}
          </AnimatePresence>

          {/* Glowing Evolution Halo Behind Sprite */}
          <motion.div
            aria-hidden="true"
            animate={
              stage === 'morph'
                ? { scale: [0.85, 1.45, 0.92, 1.5], opacity: [0.65, 1, 0.75, 1] }
                : stage === 'flash'
                  ? { scale: 4.5, opacity: 1 }
                  : stage === 'reveal'
                    ? { scale: [1.1, 1.25, 1.1], opacity: [0.45, 0.7, 0.45] }
                    : { scale: [0.85, 1.05, 0.85], opacity: [0.3, 0.55, 0.3] }
            }
            transition={{
              duration: stage === 'flash' ? 0.45 : stage === 'morph' ? 0.75 : 2.2,
              repeat: stage === 'flash' ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute w-40 h-40 rounded-full"
            style={{
              background:
                stage === 'morph' || stage === 'flash'
                  ? 'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(191,219,254,0.6) 45%, transparent 72%)'
                  : `radial-gradient(circle, ${primaryTypeColor}70 0%, rgba(250,204,21,0.22) 48%, transparent 74%)`,
            }}
          />

          {/* Celebratory Star Burst on Reveal */}
          <AnimatePresence>
            {stage === 'reveal' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {BURST_PARTICLES.map((p) => (
                  <motion.span
                    key={p.id}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                    animate={{ x: p.x, y: p.y, opacity: [1, 1, 0], scale: [0.5, 1.35, 0.4] }}
                    transition={{ duration: 0.95, ease: 'easeOut' }}
                    style={{
                      width: p.size,
                      height: p.size,
                      backgroundColor: p.color,
                      boxShadow: `0 0 10px ${p.color}`,
                    }}
                    className="absolute rounded-full"
                  />
                ))}
              </div>
            )}
          </AnimatePresence>

          {/* Pokémon Sprite (Normal -> Glowing White Silhouette Morph -> Full Color Reveal) */}
          <motion.div
            key={`${stage}_${showNewSilhouette ? 'new' : 'old'}`}
            initial={
              stage === 'reveal'
                ? { scale: 0.65, opacity: 0, y: 12 }
                : { scale: 1, opacity: 1, y: 0 }
            }
            animate={
              stage === 'intro'
                ? { scale: [1, 1.06, 1], y: [0, -5, 0] }
                : stage === 'morph'
                  ? { scale: showNewSilhouette ? 1.16 : 0.92, y: 0 }
                  : stage === 'flash'
                    ? { scale: 1.28, opacity: 1 }
                    : { scale: [0.85, 1.12, 1], opacity: 1, y: [8, -6, 0] }
            }
            transition={
              stage === 'intro'
                ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                : stage === 'morph'
                  ? { duration: 0.08, ease: 'easeOut' }
                  : { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
            }
            className="relative z-20 flex flex-col items-center"
          >
            <div
              className="transition-all duration-75"
              style={
                isSilhouette
                  ? {
                      filter:
                        'brightness(0) invert(1) drop-shadow(0 0 18px rgba(255,255,255,0.95))',
                    }
                  : {
                      filter:
                        stage === 'reveal'
                          ? `drop-shadow(0 8px 20px ${primaryTypeColor}77)`
                          : 'drop-shadow(0 6px 14px rgba(0,0,0,0.55))',
                    }
              }
            >
              <PokemonSprite
                slug={activeSlug}
                isShiny={event.isShiny}
                alt={stage === 'reveal' ? event.newName : event.oldName}
                size={156}
              />
            </div>

            {stage === 'reveal' && newSpecies && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.3 }}
                className="mt-2 flex items-center gap-2"
              >
                {event.isShiny && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px] font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    SHINY
                  </span>
                )}
                {newSpecies.types.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-0.5 rounded text-[11px] font-extrabold uppercase text-[#0e1511]"
                    style={{ backgroundColor: TYPE_COLORS[t] }}
                  >
                    {TYPE_LABELS_PT[t]}
                  </span>
                ))}
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/15 text-[11px] font-mono font-bold text-[#facc15] tabular-nums">
                  Nv.{event.level}
                </span>
              </motion.div>
            )}
          </motion.div>

          {/* Full-Stage White Evolution Flash Overlay */}
          <AnimatePresence>
            {stage === 'flash' && (
              <motion.div
                key="evo_flash_overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.92] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="pointer-events-none absolute inset-0 z-30 bg-white"
              />
            )}
          </AnimatePresence>

          {/* Subtle Skip Button during Intro/Morph */}
          {stage !== 'reveal' && (
            <button
              type="button"
              onClick={handleSkipToReveal}
              className="absolute top-3 right-3 z-40 px-2.5 py-1 rounded-md bg-black/45 hover:bg-black/65 border border-white/15 text-[11px] font-semibold text-[#d8e0d2] flex items-center gap-1 transition-colors"
            >
              Pular
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Classic Official Evolution Dialogue Box */}
        <div className="px-6 py-5 bg-[#121c16] border-t border-[#dbc695]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#facc15]">
              <Star className="w-3.5 h-3.5 fill-[#facc15]" />
              {stage === 'reveal' ? 'Evolução Concluída!' : 'Evolução em Andamento'}
            </div>
            <p
              data-testid="evolution-dialogue"
              className="font-display text-base sm:text-lg font-bold text-[#f6f1e3] leading-snug"
            >
              {stage === 'reveal'
                ? `Parabéns! Seu ${event.oldName} evoluiu para ${event.newName}!`
                : `O quê?! ${event.oldName} está evoluindo!`}
            </p>
          </div>

          {stage === 'reveal' && (
            <button
              type="button"
              data-testid="evolution-continue-btn"
              onClick={onComplete}
              className="px-5 py-2.5 rounded-xl bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-bold text-sm shrink-0 transition-colors"
            >
              Continuar
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
