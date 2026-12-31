'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Backpack,
  ChevronRight,
  CloudRain,
  Disc3,
  Flame,
  LogOut,
  Repeat,
  ScrollText,
  Snowflake,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import { WEATHER_META_PT } from '@/lib/game/abilities';
import { soundEngine } from '@/lib/game/audio';
import {
  BattleAnimStep,
  BattleStageSnapshot,
  createTrainerBattle,
  executePlayerItemTurn,
  executePlayerMoveTurn,
  executePlayerSwitchTurn,
  forfeitTrainerBattle,
  TurnBattleState,
} from '@/lib/game/battle';
import { MOVES, SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from '@/lib/game/data';
import { getExpForLevel, getTypeEffectiveness, STATUS_META_PT } from '@/lib/game/mechanics';
import { BATTLE_ITEMS } from '@/lib/game/tms';
import {
  BattleItemId,
  EvolutionEvent,
  PokemonInstance,
  BattleStatStages,
  StatusCondition,
  TrainerBattleDef,
  WeatherType,
} from '@/lib/game/types';
import { GymArenaBackdrop } from './GymArenaBackdrop';
import { ItemSprite, PokeGoldIcon, PokemonSprite } from './SpriteIcon';

interface TurnBattleModalProps {
  battleDef: TrainerBattleDef;
  playerParty: PokemonInstance[];
  bagItems: Record<BattleItemId, number>;
  initialWeather?: WeatherType;
  onFinish: (payload: {
    outcome: 'victory' | 'defeat' | 'forfeit';
    battleDef: TrainerBattleDef;
    updatedParty: PokemonInstance[];
    updatedBagItems: Record<BattleItemId, number>;
    seenEnemySlugs: string[];
    defeatedEnemySlugs: string[];
    evolvedSlugs: string[];
    evolutionEvents: EvolutionEvent[];
    rewardTmId?: string;
  }) => void;
}

const ITEM_ORDER: BattleItemId[] = [
  'potion',
  'super_potion',
  'hyper_potion',
  'max_potion',
  'full_heal',
  'revive',
];

function AmbientStatusOverlay({ status }: { status: StatusCondition }) {
  if (status === 'none') return null;

  if (status === 'burn') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-visible">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 8, scale: 0.7 }}
            animate={{
              opacity: [0, 0.95, 0],
              y: [10, -20],
              x: [(i - 1) * 14, (i - 1) * 18 + (i % 2 === 0 ? 5 : -5)],
              scale: [0.7, 1.15, 0.5],
            }}
            transition={{
              duration: 1.05,
              repeat: Infinity,
              delay: i * 0.34,
              ease: 'easeOut',
            }}
            className="absolute bottom-3 left-1/2 -ml-1.5 text-[#fb923c]"
          >
            <Flame className="w-3.5 h-3.5 fill-[#f97316]" />
          </motion.span>
        ))}
      </div>
    );
  }

  if (status === 'paralysis') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-visible">
        {[0, 1].map((i) => (
          <motion.span
            key={i}
            animate={{
              opacity: [0, 1, 0, 0.9, 0],
              scale: [0.8, 1.2, 0.9],
              rotate: i === 0 ? [-12, 8, -6] : [14, -10, 6],
            }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: i * 0.55,
            }}
            className={`absolute ${i === 0 ? 'top-1 left-2' : 'bottom-4 right-1'} text-[#facc15]`}
          >
            <Zap className="w-4 h-4 fill-[#fde047]" />
          </motion.span>
        ))}
      </div>
    );
  }

  if (status === 'poison') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-visible">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{
              opacity: [0, 0.9, 0],
              y: [12, -18],
              scale: [0.6, 1.15, 0.7],
            }}
            transition={{
              duration: 1.3,
              repeat: Infinity,
              delay: i * 0.42,
              ease: 'easeOut',
            }}
            style={{ left: `${28 + i * 22}%` }}
            className="absolute bottom-4 w-2.5 h-2.5 rounded-full bg-[#c084fc] border border-[#f3e8ff]/70"
          />
        ))}
      </div>
    );
  }

  if (status === 'sleep') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-visible">
        {[0, 1].map((i) => (
          <motion.span
            key={i}
            animate={{
              opacity: [0, 0.95, 0],
              y: [2, -26],
              x: [6, 18],
              scale: [0.8, 1.15],
            }}
            transition={{
              duration: 1.7,
              repeat: Infinity,
              delay: i * 0.85,
              ease: 'easeOut',
            }}
            className="absolute top-1 right-2 font-display font-bold text-xs text-[#cbd5e1]"
          >
            Z
          </motion.span>
        ))}
      </div>
    );
  }

  if (status === 'freeze') {
    return (
      <motion.div
        animate={{ opacity: [0.55, 0.82, 0.55] }}
        transition={{ duration: 1.6, repeat: Infinity }}
        className="pointer-events-none absolute inset-1 rounded-xl border-2 border-[#7dd3fc]/70 bg-[#38bdf8]/20 flex items-start justify-end p-1"
      >
        <Snowflake className="w-3.5 h-3.5 text-[#bae6fd]" />
      </motion.div>
    );
  }

  return null;
}

function StatusTag({ status }: { status: StatusCondition }) {
  if (status === 'none') return null;
  const meta = STATUS_META_PT[status];
  if (!meta) return null;
  return (
    <span
      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-[#0e1511] shrink-0"
      style={{ backgroundColor: meta.color }}
    >
      {meta.code}
    </span>
  );
}

const STAGE_BADGE_LABELS: Array<{ key: keyof BattleStatStages; label: string }> = [
  { key: 'atk', label: 'ATQ' },
  { key: 'def', label: 'DEF' },
  { key: 'spa', label: 'ATQ.E' },
  { key: 'spd', label: 'DEF.E' },
  { key: 'spe', label: 'VEL' },
];

function StatStagePills({ stages }: { stages?: BattleStatStages }) {
  if (!stages) return null;
  const active = STAGE_BADGE_LABELS.filter((item) => stages[item.key] !== 0);
  if (active.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {active.map(({ key, label }) => {
        const val = stages[key];
        const positive = val > 0;
        return (
          <span
            key={key}
            className={`px-1.5 py-px rounded text-[9px] font-mono font-bold tabular-nums border ${
              positive
                ? 'bg-[#22c55e]/20 border-[#4ade80]/50 text-[#86efac]'
                : 'bg-[#ef4444]/20 border-[#f87171]/50 text-[#fca5a5]'
            }`}
          >
            {label} {positive ? `+${val}` : val}
          </span>
        );
      })}
    </div>
  );
}

function getInitialSnapshot(battle: TurnBattleState): BattleStageSnapshot {
  const firstStep = battle.lastTurnSteps[0];
  if (firstStep) return firstStep.snapshot;
  const p = battle.playerParty[battle.activePlayerIndex];
  const e = battle.enemyTeam[battle.activeEnemyIndex];
  return {
    activePlayerIndex: battle.activePlayerIndex,
    activeEnemyIndex: battle.activeEnemyIndex,
    playerSpeciesSlug: p.speciesSlug,
    playerNickname: p.nickname,
    playerLevel: p.level,
    playerHp: p.currentHp,
    playerMaxHp: p.maxHp,
    playerExp: p.exp,
    playerStatus: p.status,
    playerIsShiny: p.isShiny,
    enemySpeciesSlug: e.speciesSlug,
    enemyNickname: e.nickname,
    enemyLevel: e.level,
    enemyHp: e.currentHp,
    enemyMaxHp: e.maxHp,
    enemyStatus: e.status,
    enemyIsShiny: e.isShiny,
    enemyAliveFlags: battle.enemyTeam.map((ep) => ep.currentHp > 0),
    weather: battle.weather,
    playerStages: { ...battle.playerStages },
    enemyStages: { ...battle.enemyStages },
  };
}

export function TurnBattleModal({
  battleDef,
  playerParty,
  bagItems,
  initialWeather = 'none',
  onFinish,
}: TurnBattleModalProps) {
  const [battle, setBattle] = useState<TurnBattleState>(() =>
    createTrainerBattle({
      def: battleDef,
      playerParty,
      bagItems,
      initialWeather,
    })
  );
  const [menuTab, setMenuTab] = useState<'fight' | 'bag' | 'switch'>('fight');
  const [pendingItemId, setPendingItemId] = useState<BattleItemId | null>(null);

  // Step-by-step choreography playback state
  const [queue, setQueue] = useState<BattleAnimStep[]>(() => battle.lastTurnSteps);
  const [stepCursor, setStepCursor] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(() => battle.lastTurnSteps.length > 0);
  const [turnSeq, setTurnSeq] = useState<number>(1);
  const timerRef = useRef<number | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const currentStep: BattleAnimStep | null =
    isAnimating && stepCursor < queue.length ? queue[stepCursor] : null;

  const displaySnap: BattleStageSnapshot = useMemo(() => {
    if (currentStep) return currentStep.snapshot;
    if (queue.length > 0) return queue[queue.length - 1].snapshot;
    return getInitialSnapshot(battle);
  }, [currentStep, queue, battle]);

  const dialogueText: string = currentStep
    ? currentStep.text
    : queue.length > 0
      ? queue[queue.length - 1].text
      : `${battleDef.title} ${battleDef.name} desafiou você!`;

  // Sync the right-hand Battle Log smoothly to the current choreography beat
  const visibleBattleLog = useMemo(() => {
    const hiddenSteps = isAnimating ? Math.max(0, queue.length - 1 - stepCursor) : 0;
    if (hiddenSteps <= 0) return battle.log;
    return battle.log.slice(0, Math.max(1, battle.log.length - hiddenSteps));
  }, [battle.log, isAnimating, queue.length, stepCursor]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [visibleBattleLog.length]);

  // Trigger audio cues and advance playback timer whenever the active step changes
  useEffect(() => {
    if (!isAnimating || !currentStep) return;
    const step = currentStep;

    // Sync authentic SFX to each beat
    if (step.kind === 'send_out') {
      soundEngine.playSendOut();
    } else if (step.kind === 'attack' && step.moveCategory) {
      soundEngine.playAttack(step.moveCategory);
    } else if (step.kind === 'hit') {
      soundEngine.playHit(step.effectiveness ?? 1, Boolean(step.isCritical));
    } else if (step.kind === 'miss' || step.kind === 'no_effect') {
      soundEngine.playMiss();
    } else if (
      (step.kind === 'status_inflict' ||
        step.kind === 'status_blocked' ||
        step.kind === 'status_tick') &&
      step.status
    ) {
      soundEngine.playStatus(step.status);
    } else if (step.kind === 'heal' || step.kind === 'drain' || step.kind === 'status_cure') {
      soundEngine.playHeal();
    } else if (step.kind === 'faint') {
      soundEngine.playFaint();
    } else if (step.kind === 'level_up' || step.kind === 'evolve') {
      soundEngine.playLevelUp();
    }

    const duration = Math.max(320, step.durationMs);
    timerRef.current = window.setTimeout(() => {
      if (stepCursor + 1 < queue.length) {
        setStepCursor((c) => c + 1);
      } else {
        setIsAnimating(false);
      }
    }, duration);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isAnimating, currentStep, stepCursor, queue.length, turnSeq]);

  const advanceStepNow = useCallback(() => {
    if (!isAnimating) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (stepCursor + 1 < queue.length) {
      setStepCursor((c) => c + 1);
    } else {
      setIsAnimating(false);
    }
  }, [isAnimating, stepCursor, queue.length]);

  // Allow pressing Space/Enter to fast-advance dialogue beats like official handheld Pokémon
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isAnimating) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advanceStepNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAnimating, advanceStepNow]);

  const startTurnPlayback = useCallback((nextState: TurnBattleState) => {
    setBattle(nextState);
    if (nextState.phase === 'force_switch') {
      setMenuTab('switch');
    }
    if (nextState.lastTurnSteps.length > 0) {
      setQueue(nextState.lastTurnSteps);
      setStepCursor(0);
      setIsAnimating(true);
      setTurnSeq((n) => n + 1);
    } else {
      setQueue([]);
      setIsAnimating(false);
    }
  }, []);

  const activePlayer = battle.playerParty[battle.activePlayerIndex];
  const playerSpecies = SPECIES_BY_SLUG[displaySnap.playerSpeciesSlug];
  const enemySpecies = SPECIES_BY_SLUG[displaySnap.enemySpeciesSlug];

  const playerHpPct = Math.max(
    0,
    Math.min(100, Math.round((displaySnap.playerHp / Math.max(1, displaySnap.playerMaxHp)) * 100))
  );
  const enemyHpPct = Math.max(
    0,
    Math.min(100, Math.round((displaySnap.enemyHp / Math.max(1, displaySnap.enemyMaxHp)) * 100))
  );

  const playerExpPct = useMemo(() => {
    if (!playerSpecies) return 0;
    if (displaySnap.playerLevel >= 100) return 100;
    const start = getExpForLevel(playerSpecies.growthGroup, displaySnap.playerLevel);
    const end = getExpForLevel(playerSpecies.growthGroup, displaySnap.playerLevel + 1);
    return Math.max(
      0,
      Math.min(100, Math.round(((displaySnap.playerExp - start) / Math.max(1, end - start)) * 100))
    );
  }, [displaySnap.playerExp, displaySnap.playerLevel, playerSpecies]);

  const isEnded =
    !isAnimating &&
    (battle.phase === 'victory' || battle.phase === 'defeat' || battle.phase === 'forfeit');
  const effectiveTab = battle.phase === 'force_switch' ? 'switch' : menuTab;

  const handleUseMove = (moveId: string) => {
    if (isAnimating || battle.phase !== 'choose_action') return;
    startTurnPlayback(executePlayerMoveTurn(battle, moveId));
  };

  const handleSwitch = (idx: number) => {
    if (isAnimating) return;
    setPendingItemId(null);
    setMenuTab('fight');
    startTurnPlayback(executePlayerSwitchTurn(battle, idx));
  };

  const handleUseItemOnTarget = (itemId: BattleItemId, targetIdx: number) => {
    if (isAnimating) return;
    setPendingItemId(null);
    setMenuTab('fight');
    startTurnPlayback(executePlayerItemTurn(battle, itemId, targetIdx));
  };

  const handleForfeit = () => {
    if (isAnimating) return;
    const next = forfeitTrainerBattle(battle);
    setBattle(next);
    setQueue(next.lastTurnSteps);
    setIsAnimating(false);
  };

  const handleCloseAfterEnd = () => {
    const outcome =
      battle.phase === 'victory'
        ? 'victory'
        : battle.phase === 'defeat'
          ? 'defeat'
          : 'forfeit';
    onFinish({
      outcome,
      battleDef: battle.def,
      updatedParty: battle.playerParty,
      updatedBagItems: battle.bagItems,
      seenEnemySlugs: battle.seenEnemySlugs,
      defeatedEnemySlugs: battle.defeatedEnemySlugs,
      evolvedSlugs: battle.evolvedSlugs,
      evolutionEvents: battle.evolutionEvents,
      rewardTmId: battle.rewardSummary?.tm?.id,
    });
  };

  // Compute live stage choreography transforms from currentStep
  const playerAttackLunge =
    currentStep?.kind === 'attack' &&
    currentStep.actor === 'player' &&
    currentStep.moveCategory === 'physical';
  const enemyAttackLunge =
    currentStep?.kind === 'attack' &&
    currentStep.actor === 'enemy' &&
    currentStep.moveCategory === 'physical';

  const playerHit =
    currentStep &&
    ((currentStep.kind === 'hit' && currentStep.target === 'player') ||
      (currentStep.kind === 'status_tick' && currentStep.target === 'player') ||
      (currentStep.kind === 'status_blocked' && currentStep.target === 'player'));
  const enemyHit =
    currentStep &&
    ((currentStep.kind === 'hit' && currentStep.target === 'enemy') ||
      (currentStep.kind === 'status_tick' && currentStep.target === 'enemy') ||
      (currentStep.kind === 'status_blocked' && currentStep.target === 'enemy'));

  const playerFainting =
    (currentStep?.kind === 'faint' && currentStep.target === 'player') ||
    displaySnap.playerHp <= 0;
  const enemyFainting =
    (currentStep?.kind === 'faint' && currentStep.target === 'enemy') ||
    displaySnap.enemyHp <= 0;

  const playerSendOut = currentStep?.kind === 'send_out' && currentStep.target === 'player';
  const enemySendOut = currentStep?.kind === 'send_out' && currentStep.target === 'enemy';
  const playerRecall = currentStep?.kind === 'recall' && currentStep.target === 'player';

  const showSpecialBeam =
    currentStep?.kind === 'attack' && currentStep.moveCategory === 'special';
  const showStatusAura =
    (currentStep?.kind === 'attack' && currentStep.moveCategory === 'status') ||
    currentStep?.kind === 'status_inflict';
  const heavyImpactShake =
    currentStep?.kind === 'hit' &&
    (Boolean(currentStep.isCritical) || (currentStep.effectiveness ?? 1) >= 2);

  const fxColor =
    (currentStep?.moveType && TYPE_COLORS[currentStep.moveType]) ||
    (currentStep?.status &&
      currentStep.status !== 'none' &&
      STATUS_META_PT[currentStep.status]?.color) ||
    '#facc15';

  const gymAccent = battle.def.gymType ? TYPE_COLORS[battle.def.gymType] : '#eab308';
  const stageBg =
    battle.def.gymType === 'rock'
      ? 'radial-gradient(ellipse at 72% 24%, rgba(217,119,6,0.22), transparent 52%), linear-gradient(180deg, #211f1d 0%, #1b1d1b 56%, #131814 100%)'
      : battle.def.gymType === 'grass'
        ? 'radial-gradient(ellipse at 72% 24%, rgba(74,222,128,0.22), transparent 52%), linear-gradient(180deg, #172b20 0%, #16241c 56%, #111b15 100%)'
        : 'radial-gradient(ellipse at 72% 24%, rgba(125,211,252,0.16), transparent 50%), linear-gradient(180deg, #182b24 0%, #16251d 56%, #111b15 100%)';

  const animStepKey = `${turnSeq}_${currentStep?.id ?? 'idle'}`;

  const activeWeather = displaySnap.weather ?? 'none';
  const activeWeatherMeta = activeWeather !== 'none' ? WEATHER_META_PT[activeWeather] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 overflow-hidden bg-[#0a120e]"
      role="dialog"
      aria-modal="true"
      aria-label={`Batalha contra ${battle.def.name}`}
    >
      {/* Full-viewport thematic Gym / Champion / Route Trainer arena backdrop */}
      <GymArenaBackdrop
        gymId={battle.def.gymId}
        isChampion={battle.def.isChampion}
        weather={activeWeather}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-6xl max-h-[95vh] game-panel rounded-xl overflow-hidden flex flex-col border-[#dbc695]/35 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
      >
        {/* Top Battle Header */}
        <div className="px-5 py-2.5 border-b border-[#dbc695]/20 flex items-center justify-between gap-3 bg-[#121c16]/95 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {battle.def.kind === 'gym_leader' ? (
              <Trophy className="w-5 h-5 shrink-0" style={{ color: gymAccent }} />
            ) : (
              <Swords className="w-5 h-5 text-[#facc15] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-[#f6f1e3] truncate">
                {battle.def.title} {battle.def.name}
              </div>
              <div className="text-[11px] text-[#aebda8] truncate tabular-nums">
                Batalha Oficial em Turnos · Turno {battle.turnNumber}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeWeather !== 'none' && activeWeatherMeta && (
              <div
                data-testid="battle-weather-badge"
                className="px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5"
                style={{
                  backgroundColor: activeWeatherMeta.bgColor,
                  borderColor: `${activeWeatherMeta.color}66`,
                  color: activeWeatherMeta.color,
                }}
              >
                {activeWeather === 'sun' && <Sun className="w-3.5 h-3.5" />}
                {activeWeather === 'rain' && <CloudRain className="w-3.5 h-3.5" />}
                {activeWeather === 'sandstorm' && <Wind className="w-3.5 h-3.5" />}
                {activeWeather === 'hail' && <Snowflake className="w-3.5 h-3.5" />}
                <span>{activeWeatherMeta.name}</span>
              </div>
            )}

            {/* Opponent Poké Balls Remaining */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#9fb09a] hidden sm:inline">Equipe rival</span>
              <div className="flex items-center gap-1.5">
                {battle.enemyTeam.map((ep, idx) => {
                  const alive = displaySnap.enemyAliveFlags[idx] ?? ep.currentHp > 0;
                  return (
                    <span
                      key={ep.uid}
                      aria-label={`${ep.nickname} (Nv.${ep.level})`}
                      className={`w-3.5 h-3.5 rounded-full border transition-colors duration-300 ${
                        alive
                          ? 'bg-[#ef4444] border-[#fca5a5]'
                          : 'bg-[#2a332d] border-white/15 opacity-55'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Battle Body: Left = Arena + Controls | Right = Chronological Battle Log */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Classic Official Pokémon Diagonal Battle Arena */}
        <motion.div
          key={heavyImpactShake ? `shake_${animStepKey}` : 'arena_steady'}
          animate={
            heavyImpactShake
              ? { x: [0, -7, 7, -5, 4, 0], y: [0, 3, -3, 2, 0] }
              : { x: 0, y: 0 }
          }
          transition={{ duration: 0.34, ease: 'easeOut' }}
          className="relative px-4 sm:px-7 py-4 sm:py-5 border-b border-[#dbc695]/20 overflow-hidden select-none"
          style={{ background: stageBg, minHeight: 278 }}
        >
          {/* Subtle Horizon Line */}
          <div
            className="pointer-events-none absolute inset-x-0 top-[54%] h-px bg-gradient-to-r from-transparent via-[#dbc695]/20 to-transparent"
            aria-hidden="true"
          />

          {/* Special Move Projectile Streak (Diagonal Player <-> Enemy) */}
          <AnimatePresence>
            {showSpecialBeam && currentStep && (
              <motion.div
                key={`beam_${animStepKey}`}
                initial={{
                  left: currentStep.actor === 'player' ? '24%' : '74%',
                  top: currentStep.actor === 'player' ? '68%' : '28%',
                  scale: 0.45,
                  opacity: 0.95,
                }}
                animate={{
                  left: currentStep.actor === 'player' ? '74%' : '24%',
                  top: currentStep.actor === 'player' ? '28%' : '68%',
                  scale: [0.6, 1.35, 0.9],
                  opacity: [0.95, 1, 0],
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute z-30 -ml-5 -mt-5 w-10 h-10 rounded-full"
                style={{
                  background: `radial-gradient(circle, #ffffff 15%, ${fxColor} 60%, transparent 100%)`,
                  boxShadow: `0 0 26px 8px ${fxColor}99`,
                }}
              />
            )}
          </AnimatePresence>

          {/* Two-row Diagonal Composition: Top = Enemy Info (L) + Enemy Sprite (R); Bottom = Player Sprite (L) + Player Info (R) */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            {/* TOP-LEFT: Opponent Official Nameplate */}
            <div className="bg-[#121c16]/90 border border-[#f87171]/30 rounded-xl px-4 py-3 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-display font-bold text-base text-[#f6f1e3] truncate">
                    {displaySnap.enemyNickname}
                  </span>
                  <StatusTag status={displaySnap.enemyStatus} />
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-[#fca5a5] shrink-0">
                  Nv.{displaySnap.enemyLevel}
                </span>
              </div>

              {enemySpecies && (
                <div className="text-[11px] text-[#aebda8] mt-0.5">
                  {enemySpecies.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')}
                </div>
              )}

              <div className="mt-2">
                <div className="h-2.5 rounded-full bg-black/55 border border-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${enemyHpPct}%`,
                      backgroundColor:
                        enemyHpPct > 50 ? '#4ade80' : enemyHpPct > 20 ? '#facc15' : '#ef4444',
                    }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#d8e0d2]">
                  <span>HP</span>
                  <span>
                    {displaySnap.enemyHp} / {displaySnap.enemyMaxHp}
                  </span>
                </div>
              </div>
              <StatStagePills stages={displaySnap.enemyStages} />
            </div>

            {/* TOP-RIGHT: Opponent Platform + Animated Sprite */}
            <div className="relative flex flex-col items-center justify-center min-h-[126px]">
              {/* Raised Arena Platform */}
              <div
                className="absolute bottom-2 w-44 h-11 rounded-[100%] border border-[#dbc695]/25"
                style={{
                  background:
                    battle.def.gymType === 'rock'
                      ? 'radial-gradient(ellipse, rgba(168,162,158,0.42) 0%, rgba(41,37,36,0.65) 75%)'
                      : 'radial-gradient(ellipse, rgba(74,222,128,0.32) 0%, rgba(20,40,28,0.72) 75%)',
                }}
              />
              {/* Ground Shadow */}
              <div className="absolute bottom-5 w-20 h-4 rounded-full bg-black/45 blur-[2px]" />

              {/* Poké Ball Send-Out Flash (Enemy) */}
              <AnimatePresence>
                {enemySendOut && (
                  <motion.div
                    key={`e_send_${animStepKey}`}
                    initial={{ scale: 0.2, opacity: 1 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="pointer-events-none absolute w-16 h-16 rounded-full bg-white/85"
                    style={{ boxShadow: '0 0 28px 10px rgba(248,113,113,0.7)' }}
                  />
                )}
              </AnimatePresence>

              {/* Status Aura Ring (Enemy target) */}
              <AnimatePresence>
                {showStatusAura && currentStep?.target === 'enemy' && (
                  <motion.div
                    key={`e_aura_${animStepKey}`}
                    initial={{ scale: 0.45, opacity: 0.95 }}
                    animate={{ scale: 1.55, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="pointer-events-none absolute w-24 h-24 rounded-full border-4"
                    style={{ borderColor: fxColor, boxShadow: `0 0 20px ${fxColor}` }}
                  />
                )}
              </AnimatePresence>

              {/* Hit Burst & Floating Damage Callout (Enemy) */}
              <AnimatePresence>
                {enemyHit && currentStep && (
                  <motion.div
                    key={`e_hit_${animStepKey}`}
                    initial={{ opacity: 0, y: 12, scale: 0.75 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -28, scale: [0.8, 1.15, 1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className="pointer-events-none absolute -top-2 z-30 flex flex-col items-center"
                  >
                    {currentStep.damage !== undefined && (
                      <span
                        className="font-mono font-extrabold text-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                        style={{
                          color: currentStep.isCritical
                            ? '#fde047'
                            : (currentStep.effectiveness ?? 1) >= 2
                              ? '#fb923c'
                              : '#ffffff',
                        }}
                      >
                        -{currentStep.damage}
                      </span>
                    )}
                    {currentStep.isCritical && (
                      <span className="text-[10px] font-bold tracking-wide text-[#fde047] drop-shadow">
                        CRÍTICO!
                      </span>
                    )}
                    {(currentStep.effectiveness ?? 1) >= 2 && (
                      <span className="text-[10px] font-bold tracking-wide text-[#fdba74] drop-shadow">
                        SUPER EFETIVO!
                      </span>
                    )}
                    {currentStep.effectiveness !== undefined &&
                      currentStep.effectiveness > 0 &&
                      currentStep.effectiveness < 1 && (
                        <span className="text-[10px] font-semibold text-[#cbd5e1] drop-shadow">
                          POUCO EFETIVO
                        </span>
                      )}
                  </motion.div>
                )}
                {(currentStep?.kind === 'miss' || currentStep?.kind === 'no_effect') &&
                  currentStep.target === 'enemy' && (
                    <motion.span
                      key={`e_miss_${animStepKey}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: [0, 1, 0], y: -22 }}
                      transition={{ duration: 0.6 }}
                      className="pointer-events-none absolute -top-1 z-30 font-display font-bold text-xs text-[#cbd5e1] drop-shadow"
                    >
                      {currentStep.kind === 'miss' ? 'ERROU!' : 'SEM EFEITO'}
                    </motion.span>
                  )}
              </AnimatePresence>

              {/* Opponent Animated Sprite */}
              <motion.div
                key={`e_sprite_${displaySnap.activeEnemyIndex}_${displaySnap.enemySpeciesSlug}_${
                  enemyHit ? animStepKey : enemyAttackLunge ? animStepKey : enemySendOut ? animStepKey : 'idle'
                }`}
                initial={
                  enemySendOut
                    ? { scale: 0.15, opacity: 0, y: -16 }
                    : { scale: 1, opacity: enemyFainting ? 0 : 1, x: 0, y: 0 }
                }
                animate={
                  enemyFainting
                    ? { y: 42, opacity: 0, scale: 0.8 }
                    : enemyAttackLunge
                      ? { x: [0, -54, 6, 0], y: [0, 26, -4, 0], scale: [1, 1.1, 1] }
                      : enemyHit
                        ? {
                            x: [0, 12, -12, 8, -6, 0],
                            opacity: [1, 0.18, 1, 0.22, 1],
                            filter: ['brightness(1)', 'brightness(2.2)', 'brightness(1)'],
                          }
                        : enemySendOut
                          ? { scale: [0.15, 1.14, 1], opacity: 1, y: [ -16, 2, 0 ] }
                          : { y: [0, -4, 0], opacity: 1, scale: 1 }
                }
                transition={
                  enemyFainting
                    ? { duration: 0.55, ease: 'easeIn' }
                    : enemyAttackLunge || enemyHit || enemySendOut
                      ? { duration: 0.44, ease: [0.16, 1, 0.3, 1] }
                      : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                }
                className="relative z-10 mb-3"
              >
                <div className="relative -scale-x-100">
                  <PokemonSprite
                    slug={displaySnap.enemySpeciesSlug}
                    isShiny={displaySnap.enemyIsShiny}
                    alt={displaySnap.enemyNickname}
                    size={96}
                  />
                </div>
                <AmbientStatusOverlay status={displaySnap.enemyStatus} />
              </motion.div>
            </div>

            {/* BOTTOM-LEFT: Player Platform + Foreground Animated Sprite */}
            <div className="order-2 sm:order-1 relative flex flex-col items-center justify-center min-h-[132px]">
              {/* Foreground Arena Platform */}
              <div
                className="absolute bottom-1 w-52 h-12 rounded-[100%] border border-[#dbc695]/30"
                style={{
                  background:
                    battle.def.gymType === 'rock'
                      ? 'radial-gradient(ellipse, rgba(168,162,158,0.46) 0%, rgba(41,37,36,0.72) 75%)'
                      : 'radial-gradient(ellipse, rgba(74,222,128,0.38) 0%, rgba(20,40,28,0.78) 75%)',
                }}
              />
              <div className="absolute bottom-4 w-24 h-4 rounded-full bg-black/50 blur-[2px]" />

              {/* Poké Ball Send-Out / Level-Up Glow (Player) */}
              <AnimatePresence>
                {(playerSendOut ||
                  currentStep?.kind === 'level_up' ||
                  currentStep?.kind === 'evolve') && (
                  <motion.div
                    key={`p_glow_${animStepKey}`}
                    initial={{ scale: 0.25, opacity: 1 }}
                    animate={{ scale: 2.0, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.52, ease: 'easeOut' }}
                    className="pointer-events-none absolute w-20 h-20 rounded-full"
                    style={{
                      background:
                        currentStep?.kind === 'level_up' || currentStep?.kind === 'evolve'
                          ? 'radial-gradient(circle, rgba(254,240,138,0.95), rgba(234,179,8,0.35), transparent)'
                          : 'radial-gradient(circle, rgba(255,255,255,0.95), rgba(125,211,252,0.4), transparent)',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Status Aura Ring (Player target) */}
              <AnimatePresence>
                {showStatusAura && currentStep?.target === 'player' && (
                  <motion.div
                    key={`p_aura_${animStepKey}`}
                    initial={{ scale: 0.45, opacity: 0.95 }}
                    animate={{ scale: 1.55, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="pointer-events-none absolute w-28 h-28 rounded-full border-4"
                    style={{ borderColor: fxColor, boxShadow: `0 0 20px ${fxColor}` }}
                  />
                )}
              </AnimatePresence>

              {/* Heal / Drain Sparkles (Player) */}
              <AnimatePresence>
                {(currentStep?.kind === 'heal' || currentStep?.kind === 'drain') &&
                  currentStep.target === 'player' && (
                    <motion.div
                      key={`p_heal_${animStepKey}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: [0, 1, 0], y: -30 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65 }}
                      className="pointer-events-none absolute top-0 z-30 flex items-center gap-1 font-mono font-bold text-sm text-[#4ade80] drop-shadow"
                    >
                      <Sparkles className="w-4 h-4" />+{currentStep.healAmount ?? 0} HP
                    </motion.div>
                  )}
              </AnimatePresence>

              {/* Hit Callout (Player) */}
              <AnimatePresence>
                {playerHit && currentStep && (
                  <motion.div
                    key={`p_hit_${animStepKey}`}
                    initial={{ opacity: 0, y: 10, scale: 0.75 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -28, scale: [0.8, 1.15, 1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className="pointer-events-none absolute -top-2 z-30 flex flex-col items-center"
                  >
                    {currentStep.damage !== undefined && (
                      <span
                        className="font-mono font-extrabold text-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                        style={{
                          color: currentStep.isCritical
                            ? '#fde047'
                            : (currentStep.effectiveness ?? 1) >= 2
                              ? '#fb923c'
                              : '#fca5a5',
                        }}
                      >
                        -{currentStep.damage}
                      </span>
                    )}
                    {currentStep.isCritical && (
                      <span className="text-[10px] font-bold text-[#fde047] drop-shadow">
                        CRÍTICO!
                      </span>
                    )}
                    {(currentStep.effectiveness ?? 1) >= 2 && (
                      <span className="text-[10px] font-bold text-[#fdba74] drop-shadow">
                        SUPER EFETIVO!
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Player Animated Sprite */}
              <motion.div
                key={`p_sprite_${displaySnap.activePlayerIndex}_${displaySnap.playerSpeciesSlug}_${
                  playerHit
                    ? animStepKey
                    : playerAttackLunge
                      ? animStepKey
                      : playerSendOut || playerRecall
                        ? animStepKey
                        : 'idle'
                }`}
                initial={
                  playerSendOut
                    ? { scale: 0.15, opacity: 0, y: -14 }
                    : { scale: 1, opacity: playerFainting ? 0 : 1, x: 0, y: 0 }
                }
                animate={
                  playerFainting
                    ? { y: 46, opacity: 0, scale: 0.8 }
                    : playerRecall
                      ? { scale: 0.15, opacity: 0, y: -10 }
                      : playerAttackLunge
                        ? { x: [0, 58, -6, 0], y: [0, -26, 4, 0], scale: [1, 1.1, 1] }
                        : playerHit
                          ? {
                              x: [0, -12, 12, -8, 6, 0],
                              opacity: [1, 0.18, 1, 0.22, 1],
                              filter: ['brightness(1)', 'brightness(2.2)', 'brightness(1)'],
                            }
                          : playerSendOut
                            ? { scale: [0.15, 1.14, 1], opacity: 1, y: [-14, 2, 0] }
                            : { y: [0, -4, 0], opacity: 1, scale: 1 }
                }
                transition={
                  playerFainting || playerRecall
                    ? { duration: 0.45, ease: 'easeIn' }
                    : playerAttackLunge || playerHit || playerSendOut
                      ? { duration: 0.44, ease: [0.16, 1, 0.3, 1] }
                      : { duration: 2.0, repeat: Infinity, ease: 'easeInOut' }
                }
                className="relative z-10 mb-2"
              >
                <PokemonSprite
                  slug={displaySnap.playerSpeciesSlug}
                  isShiny={displaySnap.playerIsShiny}
                  alt={displaySnap.playerNickname}
                  size={112}
                />
                <AmbientStatusOverlay status={displaySnap.playerStatus} />
              </motion.div>
            </div>

            {/* BOTTOM-RIGHT: Player Official Nameplate */}
            <div className="order-1 sm:order-2 bg-[#121c16]/90 border border-[#dbc695]/30 rounded-xl px-4 py-3 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-display font-bold text-base text-[#f6f1e3] truncate">
                    {displaySnap.playerNickname}
                  </span>
                  <StatusTag status={displaySnap.playerStatus} />
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-[#facc15] shrink-0">
                  Nv.{displaySnap.playerLevel}
                </span>
              </div>

              {playerSpecies && (
                <div className="text-[11px] text-[#aebda8] mt-0.5">
                  {playerSpecies.types.map((t) => TYPE_LABELS_PT[t]).join(' / ')}
                </div>
              )}

              <div className="mt-2">
                <div className="h-2.5 rounded-full bg-black/55 border border-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${playerHpPct}%`,
                      backgroundColor:
                        playerHpPct > 50 ? '#4ade80' : playerHpPct > 20 ? '#facc15' : '#ef4444',
                    }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#d8e0d2]">
                  <span>HP</span>
                  <span>
                    {displaySnap.playerHp} / {displaySnap.playerMaxHp}
                  </span>
                </div>
              </div>

              {/* EXP Bar */}
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[10px] font-mono text-[#7dd3fc]">EXP</span>
                <div className="flex-1 h-1.5 rounded-full bg-black/55 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#38bdf8] transition-all duration-500 ease-out"
                    style={{ width: `${playerExpPct}%` }}
                  />
                </div>
              </div>
              <StatStagePills stages={displaySnap.playerStages} />
            </div>
          </div>
        </motion.div>

        {/* Official Single-Beat Interactive Dialogue Box */}
        <button
          type="button"
          onClick={advanceStepNow}
          disabled={!isAnimating}
          className="w-full text-left px-5 py-3.5 bg-[#0e1611] border-b border-[#dbc695]/20 min-h-[68px] flex items-center justify-between gap-3 disabled:cursor-default hover:bg-[#131e17] transition-colors"
        >
          <motion.div
            key={dialogueText}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="text-sm font-medium text-[#f6f1e3] leading-snug"
          >
            {dialogueText}
          </motion.div>
          {isAnimating && (
            <span className="text-[11px] text-[#facc15] font-semibold flex items-center gap-1 shrink-0 animate-pulse">
              Avançar
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          )}
        </button>

        {/* Bottom Command Deck or Victory/Defeat Summary */}
        <div className="p-4 sm:p-5 bg-[#152019] overflow-y-auto custom-scrollbar">
          {isEnded ? (
            <div className="space-y-4">
              {battle.phase === 'victory' && battle.rewardSummary && (
                <div className="p-4 rounded-xl bg-[#1d2e23] border border-[#eab308]/45 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display font-bold text-lg text-[#facc15] flex items-center gap-2">
                      <Trophy className="w-5 h-5" />
                      Vitória Oficial!
                    </div>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-sm text-[#facc15] tabular-nums">
                      <PokeGoldIcon size={18} />+{battle.rewardSummary.pokegold}₽
                    </div>
                  </div>
                  <p className="text-xs text-[#d8e0d2] italic">
                    “{battle.def.victoryQuote}”
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {battle.rewardSummary.badgeName && (
                      <div className="p-3 rounded-lg bg-black/30 border border-[#eab308]/30 flex items-center gap-2.5">
                        <Award className="w-5 h-5 text-[#facc15] shrink-0" />
                        <div>
                          <div className="text-[10px] text-[#aebda8]">Insígnia Conquistada</div>
                          <div className="text-sm font-bold text-[#f6f1e3]">
                            {battle.rewardSummary.badgeName}
                          </div>
                        </div>
                      </div>
                    )}

                    {battle.rewardSummary.tm && (
                      <div className="p-3 rounded-lg bg-black/30 border border-[#7dd3fc]/35 flex items-center gap-2.5">
                        <Disc3 className="w-5 h-5 text-[#7dd3fc] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#aebda8]">
                            TM Recompensa ({battle.rewardSummary.tm.genLabel} ·{' '}
                            {TYPE_LABELS_PT[battle.rewardSummary.tm.type]})
                          </div>
                          <div className="text-sm font-bold text-[#f6f1e3] truncate">
                            {battle.rewardSummary.tm.code} —{' '}
                            {MOVES[battle.rewardSummary.tm.moveId]?.name ??
                              battle.rewardSummary.tm.moveId}
                          </div>
                        </div>
                      </div>
                    )}
                    {battle.def.kind === 'gym_leader' && (
                      <div className="p-3 rounded-lg bg-black/30 border border-amber-400/35 flex items-center gap-2.5">
                        <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                        <div>
                          <div className="text-[10px] text-[#aebda8]">Placar de Treinadores</div>
                          <div className="text-sm font-bold text-amber-200">
                            +1 Ponto de Treinador
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {(battle.rewardSummary.unlockedRouteName ||
                    battle.rewardSummary.unlockedGymName) && (
                    <div className="text-xs text-[#4ade80] font-semibold">
                      {battle.rewardSummary.unlockedRouteName
                        ? `Nova rota liberada: ${battle.rewardSummary.unlockedRouteName}!`
                        : `Ginásio liberado: ${battle.rewardSummary.unlockedGymName}!`}
                    </div>
                  )}
                </div>
              )}

              {battle.phase === 'defeat' && (
                <div className="p-4 rounded-xl bg-black/30 border border-[#f87171]/35 text-xs text-[#fca5a5]">
                  Todos os seus Pokémon foram derrotados! Você será levado ao Centro Pokémon para
                  curar a equipe e perderá 10% do seu PokéGold atual
                  {battle.def.kind === 'gym_leader' ? ' além de -1 Ponto de Treinador.' : '.'}
                </div>
              )}

              <button
                type="button"
                onClick={handleCloseAfterEnd}
                className="w-full py-2.5 px-4 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-bold text-sm transition-colors"
              >
                {battle.phase === 'victory'
                  ? 'Receber Recompensas e Voltar'
                  : battle.phase === 'defeat'
                    ? 'Ir para o Centro Pokémon'
                    : 'Voltar para a Rota'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Command Selector Row */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={isAnimating || battle.phase === 'force_switch'}
                  onClick={() => {
                    setMenuTab('fight');
                    setPendingItemId(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-40 ${
                    effectiveTab === 'fight'
                      ? 'bg-[#eab308] text-[#17201a] border-[#fef08a]'
                      : 'bg-black/30 text-[#f6f1e3] border-white/15 hover:border-[#eab308]/50'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  Lutar
                </button>
                <button
                  type="button"
                  disabled={isAnimating || battle.phase === 'force_switch'}
                  onClick={() => {
                    setMenuTab('bag');
                    setPendingItemId(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-40 ${
                    effectiveTab === 'bag'
                      ? 'bg-[#eab308] text-[#17201a] border-[#fef08a]'
                      : 'bg-black/30 text-[#f6f1e3] border-white/15 hover:border-[#eab308]/50'
                  }`}
                >
                  <Backpack className="w-3.5 h-3.5" />
                  Mochila
                </button>
                <button
                  type="button"
                  disabled={isAnimating}
                  onClick={() => {
                    setMenuTab('switch');
                    setPendingItemId(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-40 ${
                    effectiveTab === 'switch'
                      ? 'bg-[#eab308] text-[#17201a] border-[#fef08a]'
                      : 'bg-black/30 text-[#f6f1e3] border-white/15 hover:border-[#eab308]/50'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  Pokémon
                </button>
                <button
                  type="button"
                  disabled={isAnimating}
                  onClick={handleForfeit}
                  className="py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border bg-black/30 text-[#fca5a5] border-white/15 hover:border-[#f87171]/60 disabled:opacity-40 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Fugir
                </button>
              </div>

              {/* FIGHT SUBMENU */}
              {effectiveTab === 'fight' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activePlayer.moves.map((moveId) => {
                    const move = MOVES[moveId];
                    if (!move) return null;
                    const ppLeft = battle.movePp[activePlayer.uid]?.[moveId] ?? move.pp;
                    const eff =
                      move.category === 'status' || !enemySpecies
                        ? 1
                        : getTypeEffectiveness(move.type, enemySpecies.types);
                    const effHint =
                      move.category === 'status'
                        ? move.statusEffect
                          ? `Status: ${STATUS_META_PT[move.statusEffect.condition].name}`
                          : 'Status'
                        : eff === 0
                          ? 'Sem efeito (0×)'
                          : eff >= 2
                            ? `Super efetivo (${eff}×)`
                            : eff < 1
                              ? `Pouco efetivo (${eff}×)`
                              : 'Neutro (1×)';
                    return (
                      <button
                        key={moveId}
                        type="button"
                        disabled={isAnimating || ppLeft <= 0}
                        onClick={() => handleUseMove(moveId)}
                        className="p-3 rounded-xl bg-[#1c2b22] hover:bg-[#24382c] disabled:opacity-45 border border-white/12 hover:border-[#eab308]/70 text-left transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-[#f6f1e3]">
                            {move.name}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold text-[#0e1511]"
                            style={{ backgroundColor: TYPE_COLORS[move.type] }}
                          >
                            {TYPE_LABELS_PT[move.type]}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#aebda8] tabular-nums">
                          <span>
                            {move.category === 'physical'
                              ? 'Physical'
                              : move.category === 'special'
                                ? 'Special'
                                : 'Status'}{' '}
                            · Pow {move.power || '—'} · Acc {move.accuracy}%
                          </span>
                          <span className="font-mono text-[#f6f1e3]">
                            PP {ppLeft}/{move.pp}
                          </span>
                        </div>
                        <div
                          className={`mt-1 text-[10px] font-semibold ${
                            eff >= 2
                              ? 'text-[#4ade80]'
                              : eff === 0 || eff < 1
                                ? 'text-[#fca5a5]'
                                : 'text-[#9fb09a]'
                          }`}
                        >
                          {effHint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* BAG SUBMENU */}
              {effectiveTab === 'bag' && (
                <div className="space-y-2.5">
                  {pendingItemId ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#f6f1e3]">
                        <span>
                          Usar <strong>{BATTLE_ITEMS[pendingItemId].name}</strong> em qual Pokémon?
                        </span>
                        <button
                          type="button"
                          onClick={() => setPendingItemId(null)}
                          className="text-[11px] text-[#7dd3fc] hover:underline"
                        >
                          Voltar aos itens
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {battle.playerParty.map((pk, idx) => {
                          const item = BATTLE_ITEMS[pendingItemId];
                          const usable = item.reviveRatio
                            ? pk.currentHp <= 0
                            : pk.currentHp > 0 &&
                              (item.healAmount || item.fullHealHp
                                ? pk.currentHp < pk.maxHp
                                : pk.status !== 'none');
                          return (
                            <button
                              key={pk.uid}
                              type="button"
                              disabled={isAnimating || !usable}
                              onClick={() => handleUseItemOnTarget(pendingItemId, idx)}
                              className="p-2.5 rounded-lg bg-[#1c2b22] hover:border-[#eab308] disabled:opacity-40 border border-white/12 flex items-center gap-2.5 text-left"
                            >
                              <PokemonSprite slug={pk.speciesSlug} alt={pk.nickname} size={36} />
                              <div className="flex-1 min-w-0 text-xs">
                                <div className="font-semibold text-[#f6f1e3] truncate flex items-center gap-1.5">
                                  <span>
                                    {pk.nickname} Nv.{pk.level}
                                  </span>
                                  <StatusTag status={pk.status} />
                                </div>
                                <div className="text-[11px] font-mono tabular-nums text-[#aebda8]">
                                  HP {pk.currentHp}/{pk.maxHp}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ITEM_ORDER.map((itemId) => {
                        const item = BATTLE_ITEMS[itemId];
                        const count = battle.bagItems[itemId] ?? 0;
                        return (
                          <button
                            key={itemId}
                            type="button"
                            disabled={isAnimating || count <= 0}
                            onClick={() => setPendingItemId(itemId)}
                            className="p-3 rounded-xl bg-[#1c2b22] hover:bg-[#24382c] disabled:opacity-40 border border-white/12 hover:border-[#eab308]/70 flex items-center gap-3 text-left transition-colors"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/30">
                              <ItemSprite item={itemId} alt={item.name} size={30} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-[#f6f1e3] truncate">{item.name}</span>
                                <span className="font-mono tabular-nums text-[#facc15]">
                                  ×{count}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#aebda8] mt-0.5 truncate">
                                {item.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SWITCH SUBMENU */}
              {effectiveTab === 'switch' && (
                <div className="space-y-2">
                  {battle.phase === 'force_switch' && (
                    <div className="text-xs font-semibold text-[#facc15]">
                      Escolha o próximo Pokémon da sua equipe para continuar a batalha:
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {battle.playerParty.map((pk, idx) => {
                      const isActive = idx === battle.activePlayerIndex;
                      const fainted = pk.currentHp <= 0;
                      const pct = Math.round((pk.currentHp / Math.max(1, pk.maxHp)) * 100);
                      return (
                        <button
                          key={pk.uid}
                          type="button"
                          disabled={isAnimating || isActive || fainted}
                          onClick={() => handleSwitch(idx)}
                          className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                            isActive
                              ? 'bg-[#2a3f30] border-[#eab308]'
                              : fainted
                                ? 'bg-black/30 border-white/5 opacity-45'
                                : 'bg-[#1c2b22] border-white/12 hover:border-[#eab308]/70'
                          }`}
                        >
                          <PokemonSprite slug={pk.speciesSlug} alt={pk.nickname} size={38} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 text-xs">
                              <span className="font-bold text-[#f6f1e3] truncate flex items-center gap-1">
                                <span>{pk.nickname}</span>
                                <StatusTag status={pk.status} />
                              </span>
                              <span className="font-mono text-[10px] text-[#facc15]">
                                Nv.{pk.level}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor:
                                    pct > 50 ? '#4ade80' : pct > 20 ? '#facc15' : '#ef4444',
                                }}
                              />
                            </div>
                            <div className="mt-0.5 text-[10px] font-mono tabular-nums text-[#aebda8]">
                              {fainted
                                ? 'Desmaiado'
                                : isActive
                                  ? 'Em combate'
                                  : `HP ${pk.currentHp}/${pk.maxHp}`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
          </div>

          {/* RIGHT COLUMN: Chronological Battle Log */}
          <aside
            data-testid="trainer-battle-log"
            className="w-full lg:w-[295px] xl:w-[320px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#dbc695]/20 bg-[#101813] flex flex-col max-h-[210px] lg:max-h-none"
          >
            <div className="px-4 py-2.5 border-b border-white/10 bg-[#0d1410] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-[#facc15]" />
                <span className="font-display font-bold text-xs uppercase tracking-wider text-[#f6f1e3]">
                  Log da Batalha
                </span>
              </div>
              <span className="text-[10px] font-mono tabular-nums text-[#9fb09a]">
                {visibleBattleLog.length} {visibleBattleLog.length === 1 ? 'evento' : 'eventos'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1.5">
              {visibleBattleLog.map((entry, idx) => {
                const isLatest = idx === visibleBattleLog.length - 1;
                const lower = entry.toLowerCase();
                const accentClass =
                  lower.includes('vitória') || lower.includes('conquistou') || lower.includes('evoluiu')
                    ? 'border-l-[#facc15] text-[#fef08a] bg-[#eab308]/10'
                    : lower.includes('desmaiou') || lower.includes('crítico') || lower.includes('super efetivo')
                      ? 'border-l-[#fb923c] text-[#fed7aa] bg-[#f97316]/10'
                      : lower.includes('curou') || lower.includes('recuperou') || lower.includes('reviveu') || lower.includes('exp')
                        ? 'border-l-[#4ade80] text-[#bbf7d0] bg-[#22c55e]/10'
                        : lower.includes('queimadura') || lower.includes('veneno') || lower.includes('paralis') || lower.includes('dormir') || lower.includes('congel')
                          ? 'border-l-[#c084fc] text-[#e9d5ff] bg-[#a855f7]/10'
                          : 'border-l-white/20 text-[#d8e0d2] bg-white/[0.03]';
                return (
                  <div
                    key={`${idx}_${entry.slice(0, 18)}`}
                    className={`px-2.5 py-1.5 rounded-r-md border-l-2 text-[11px] leading-snug ${accentClass} ${
                      isLatest ? 'ring-1 ring-[#eab308]/35 font-medium' : 'opacity-90'
                    }`}
                  >
                    <span className="font-mono text-[9px] text-[#8d9d88] mr-1.5 tabular-nums">
                      #{idx + 1}
                    </span>
                    {entry}
                  </div>
                );
              })}
              <div ref={logEndRef} />
            </div>
          </aside>
        </div>
      </motion.div>
    </div>
  );
}
