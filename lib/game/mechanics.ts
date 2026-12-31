import {
  checkAbilityTypeImmunity,
  getEffectiveWeather,
  isAbilityImmuneToStatus,
} from './abilities';
import { NATURE_MAP, TYPE_CHART } from './data';
import {
  BALL_BONUS,
  BallType,
  BattleStageStatKey,
  BattleStatStages,
  GrowthGroup,
  MoveDef,
  PIEDADE_COST,
  PokemonInstance,
  PokemonSpecies,
  PokemonType,
  StatKey,
  StatsBlock,
  StatusCondition,
  WeatherType,
} from './types';

export function createEmptyStatStages(): BattleStatStages {
  return { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

export function getStatStageMultiplier(stage: number): number {
  const s = clamp(Math.trunc(stage), -6, 6);
  if (s >= 0) return (2 + s) / 2;
  return 2 / (2 - s);
}

export function applyStatStageDelta(
  stages: BattleStatStages,
  stat: BattleStageStatKey,
  delta: number
): { next: BattleStatStages; applied: number } {
  const prev = stages[stat];
  const updated = clamp(prev + delta, -6, 6);
  return {
    next: { ...stages, [stat]: updated },
    applied: updated - prev,
  };
}

export type RngFn = () => number;

export const MAX_TOTAL_EVS = 510;
export const MAX_STAT_EV = 252;
export const SHINY_BASE_RATE = 1 / 4096;
export const POKEGOLD_DROP_CHANCE = 0.10; // 10% chance per defeated Pokémon

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getNatureMultiplier(natureId: string, stat: Exclude<StatKey, 'hp'>): number {
  const nature = NATURE_MAP[natureId];
  if (!nature) return 1.0;
  if (nature.increased === stat) return 1.1;
  if (nature.decreased === stat) return 0.9;
  return 1.0;
}

/**
 * Official Gen III–IX Stat Formulas:
 * HP = floor(((2 * Base + IV + floor(EV / 4)) * Level) / 100) + Level + 10
 * Other = floor((floor(((2 * Base + IV + floor(EV / 4)) * Level) / 100) + 5) * Nature)
 */
export function calculateHpStat(base: number, iv: number, ev: number, level: number): number {
  const lv = clamp(Math.floor(level), 1, 100);
  return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * lv) / 100) + lv + 10;
}

export function calculateOtherStat(
  base: number,
  iv: number,
  ev: number,
  level: number,
  natureMultiplier = 1.0
): number {
  const lv = clamp(Math.floor(level), 1, 100);
  const core = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * lv) / 100) + 5;
  return Math.max(1, Math.floor(core * natureMultiplier));
}

export function calculateStats(
  baseStats: StatsBlock,
  ivs: StatsBlock,
  evs: StatsBlock,
  level: number,
  natureId: string
): StatsBlock {
  const hp = calculateHpStat(baseStats.hp, ivs.hp, evs.hp, level);
  const calcOther = (stat: Exclude<StatKey, 'hp'>): number =>
    calculateOtherStat(
      baseStats[stat],
      ivs[stat],
      evs[stat],
      level,
      getNatureMultiplier(natureId, stat)
    );

  return {
    hp,
    atk: calcOther('atk'),
    def: calcOther('def'),
    spa: calcOther('spa'),
    spd: calcOther('spd'),
    spe: calcOther('spe'),
  };
}

export function getInstanceStats(instance: PokemonInstance, species: PokemonSpecies): StatsBlock {
  return calculateStats(
    species.baseStats,
    instance.ivs,
    instance.evs,
    instance.level,
    instance.natureId
  );
}

/**
 * Official Type Effectiveness (18-Type chart, up to 4x or 0x)
 */
export function getTypeEffectiveness(moveType: PokemonType, defenderTypes: PokemonType[]): number {
  const row = TYPE_CHART[moveType];
  if (!row) return 1;
  let multiplier = 1;
  for (const defType of defenderTypes) {
    if (row.immune.includes(defType)) return 0;
    if (row.superEffective.includes(defType)) multiplier *= 2;
    else if (row.notVeryEffective.includes(defType)) multiplier *= 0.5;
  }
  return multiplier;
}

export interface DamageResult {
  damage: number;
  effectiveness: number;
  isCritical: boolean;
  isStab: boolean;
  stab: boolean;
  abilityBlockedBy?: string;
  abilityHealRatio?: number;
  abilityBoostStat?: BattleStageStatKey;
  abilityBoostStages?: number;
  abilityFlashFireBoost?: boolean;
  sheerForceBoosted?: boolean;
}

/**
 * Official Gen VII–IX Damage Formula + Weather + Stat Stages + Authentic Abilities:
 * floor(((((2 * Level / 5 + 2) * Power * A / D) / 50) + 2) * Modifiers)
 */
export function calculateDamage(params: {
  attackerLevel: number;
  attackerTypes: PokemonType[];
  attackerStats: StatsBlock;
  attackerStatus: StatusCondition;
  attackerAbilityId?: string;
  attackerHpRatio?: number;
  attackerStages?: BattleStatStages;
  attackerGender?: 'M' | 'F' | 'N';
  attackerFlashFireActive?: boolean;
  attackerMovedSecond?: boolean;
  defenderTypes: PokemonType[];
  defenderStats: StatsBlock;
  defenderAbilityId?: string;
  defenderStatus?: StatusCondition;
  defenderHpRatio?: number;
  defenderStages?: BattleStatStages;
  defenderGender?: 'M' | 'F' | 'N';
  move: MoveDef;
  rng?: RngFn;
  forceCrit?: boolean;
  forceCritical?: boolean;
  forceRandomFactor?: number;
  weather?: WeatherType;
  isOverworldAuto?: boolean;
}): DamageResult {
  const {
    attackerLevel,
    attackerTypes,
    attackerStats,
    attackerStatus,
    attackerAbilityId,
    attackerHpRatio = 1,
    attackerStages,
    attackerGender = 'N',
    attackerFlashFireActive = false,
    attackerMovedSecond = false,
    defenderTypes,
    defenderStats,
    defenderAbilityId,
    defenderStatus = 'none',
    defenderHpRatio = 1,
    defenderStages,
    defenderGender = 'N',
    move,
    rng = Math.random,
    forceCrit,
    forceCritical,
    forceRandomFactor,
    weather = 'none',
    isOverworldAuto = false,
  } = params;

  if (move.category === 'status' || move.power <= 0) {
    return { damage: 0, effectiveness: 1, isCritical: false, isStab: false, stab: false };
  }

  // Liquid Voice turns sound moves into Water type
  const effectiveMoveType: PokemonType =
    attackerAbilityId === 'liquid_voice' && move.isSound ? 'water' : move.type;

  const effectiveWeather = getEffectiveWeather(weather, attackerAbilityId, defenderAbilityId);

  // Defensive type / sound / bullet immunity Abilities
  const immunity = checkAbilityTypeImmunity(
    defenderAbilityId,
    attackerAbilityId,
    effectiveMoveType,
    move
  );
  if (immunity.immune) {
    return {
      damage: 0,
      effectiveness: 0,
      isCritical: false,
      isStab: false,
      stab: false,
      abilityBlockedBy: immunity.reason,
      abilityHealRatio: immunity.healRatio,
      abilityBoostStat: immunity.boostStat,
      abilityBoostStages: immunity.boostStages,
      abilityFlashFireBoost: immunity.flashFireBoost,
    };
  }

  let effectiveness = getTypeEffectiveness(effectiveMoveType, defenderTypes);
  // Freeze-Dry is super effective against Water types
  if (move.id === 'freeze_dry' && defenderTypes.includes('water')) {
    effectiveness *= 4; // converts 0.5x vs Water into 2x
  }
  if (effectiveness === 0) {
    return { damage: 0, effectiveness: 0, isCritical: false, isStab: false, stab: false };
  }

  const ignoresDefAbility = attackerAbilityId === 'mold_breaker';
  const critBlocked =
    !ignoresDefAbility &&
    (defenderAbilityId === 'shell_armor' || defenderAbilityId === 'battle_armor');

  // Official Crit Stages: base 1/24, +1 stage (highCrit or Super Luck) -> 1/8, +2 -> 1/2
  let critStage = 0;
  if (move.highCrit) critStage += 1;
  if (attackerAbilityId === 'super_luck') critStage += 1;
  const critRate = critStage >= 2 ? 0.5 : critStage === 1 ? 1 / 8 : 1 / 24;
  const forcedCrit = forceCrit !== undefined ? forceCrit : forceCritical;
  const isCritical = critBlocked ? false : forcedCrit !== undefined ? forcedCrit : rng() < critRate;

  const isProtean = attackerAbilityId === 'protean' || attackerAbilityId === 'libero';
  const isStab = isProtean || attackerTypes.includes(effectiveMoveType);

  const isPhysical = move.category === 'physical';
  let attackStat = isPhysical ? attackerStats.atk : attackerStats.spa;
  let defenseStat = Math.max(1, isPhysical ? defenderStats.def : defenderStats.spd);

  // Stat Stages (Unaware ignores opponent's stages; Crits ignore negative Atk / positive Def stages)
  const atkStageKey: BattleStageStatKey = isPhysical ? 'atk' : 'spa';
  const defStageKey: BattleStageStatKey = isPhysical ? 'def' : 'spd';
  if (attackerStages && (ignoresDefAbility || defenderAbilityId !== 'unaware')) {
    const rawAtkStage = attackerStages[atkStageKey] ?? 0;
    const effAtkStage = isCritical && rawAtkStage < 0 ? 0 : rawAtkStage;
    attackStat = Math.max(1, Math.floor(attackStat * getStatStageMultiplier(effAtkStage)));
  }
  if (defenderStages && attackerAbilityId !== 'unaware') {
    const rawDefStage = defenderStages[defStageKey] ?? 0;
    const effDefStage = isCritical && rawDefStage > 0 ? 0 : rawDefStage;
    defenseStat = Math.max(1, Math.floor(defenseStat * getStatStageMultiplier(effDefStage)));
  }

  // Official Stat-doubling / Stat-modifying Abilities
  if (isPhysical && (attackerAbilityId === 'pure_power' || attackerAbilityId === 'huge_power')) {
    attackStat = Math.floor(attackStat * 2.0);
  }
  if (isPhysical && attackerAbilityId === 'guts' && attackerStatus !== 'none') {
    attackStat = Math.floor(attackStat * 1.5);
  }
  if (isPhysical && attackerAbilityId === 'hustle') {
    attackStat = Math.floor(attackStat * 1.5);
  }
  if (!isPhysical && attackerAbilityId === 'solar_power' && effectiveWeather === 'sun') {
    attackStat = Math.floor(attackStat * 1.5);
  }
  if (isPhysical && attackerAbilityId === 'flower_gift' && effectiveWeather === 'sun') {
    attackStat = Math.floor(attackStat * 1.5);
  }
  if (!ignoresDefAbility) {
    if (!isPhysical && defenderAbilityId === 'flower_gift' && effectiveWeather === 'sun') {
      defenseStat = Math.floor(defenseStat * 1.5);
    }
    if (isPhysical && defenderAbilityId === 'marvel_scale' && defenderStatus !== 'none') {
      defenseStat = Math.floor(defenseStat * 1.5);
    }
  }

  // Official Weather Defense Boosts:
  // - Turn battle: Sandstorm gives Rock +50% SpD; Hail/Snow gives Ice +50% Def
  // - Overworld auto-combat: Sandstorm gives Rock & Ground +50% Defense; Hail gives Ice +50% Defense
  if (effectiveWeather === 'sandstorm') {
    if (isOverworldAuto) {
      if (defenderTypes.includes('rock') || defenderTypes.includes('ground')) {
        defenseStat = Math.floor(defenseStat * 1.5);
      }
    } else if (!isPhysical && defenderTypes.includes('rock')) {
      defenseStat = Math.floor(defenseStat * 1.5);
    }
  } else if (effectiveWeather === 'hail') {
    if (isOverworldAuto) {
      if (defenderTypes.includes('ice')) {
        defenseStat = Math.floor(defenseStat * 1.5);
      }
    } else if (isPhysical && defenderTypes.includes('ice')) {
      defenseStat = Math.floor(defenseStat * 1.5);
    }
  }

  let effectivePower = move.power;

  // Move-specific power rules
  if (move.id === 'brine' && defenderHpRatio <= 0.5) {
    effectivePower = Math.floor(effectivePower * 2);
  }
  if (move.id === 'hex' && defenderStatus !== 'none') {
    effectivePower = Math.floor(effectivePower * 2);
  }

  // Technician: +50% power for moves with base power <= 60
  if (attackerAbilityId === 'technician' && effectivePower <= 60) {
    effectivePower = Math.floor(effectivePower * 1.5);
  }
  // Pinch abilities (HP <= 1/3)
  if (attackerHpRatio <= 1 / 3) {
    if (
      (attackerAbilityId === 'overgrow' && effectiveMoveType === 'grass') ||
      (attackerAbilityId === 'blaze' && effectiveMoveType === 'fire') ||
      (attackerAbilityId === 'torrent' && effectiveMoveType === 'water') ||
      (attackerAbilityId === 'swarm' && effectiveMoveType === 'bug')
    ) {
      effectivePower = Math.floor(effectivePower * 1.5);
    }
  }
  // Flash Fire activated boost (+50% Fire power)
  if (attackerFlashFireActive && effectiveMoveType === 'fire') {
    effectivePower = Math.floor(effectivePower * 1.5);
  }
  // Iron Fist: +20% on punching moves
  if (attackerAbilityId === 'iron_fist' && move.isPunch) {
    effectivePower = Math.floor(effectivePower * 1.2);
  }
  // Tough Claws: +30% on contact moves
  if (attackerAbilityId === 'tough_claws' && move.isContact) {
    effectivePower = Math.floor(effectivePower * 1.3);
  }
  // Reckless: +20% on recoil moves
  if (attackerAbilityId === 'reckless' && move.recoilRatio && move.recoilRatio > 0) {
    effectivePower = Math.floor(effectivePower * 1.2);
  }
  // Sheer Force: +30% if move has a secondary effect (and suppresses secondary effect)
  const hasSecondaryEffect = Boolean(
    move.statusEffect ||
      (move.flinchChance && move.flinchChance > 0) ||
      (move.statChanges && move.statChanges.some((sc) => sc.target === 'opponent' || sc.stages > 0))
  );
  const sheerForceBoosted = attackerAbilityId === 'sheer_force' && hasSecondaryEffect;
  if (sheerForceBoosted) {
    effectivePower = Math.floor(effectivePower * 1.3);
  }
  // Grassy Surge: +30% Grass moves
  if (attackerAbilityId === 'grassy_surge' && effectiveMoveType === 'grass') {
    effectivePower = Math.floor(effectivePower * 1.3);
  }
  // Analytic: +30% when moving after opponent
  if (attackerAbilityId === 'analytic' && attackerMovedSecond) {
    effectivePower = Math.floor(effectivePower * 1.3);
  }

  const levelFactor = Math.floor((2 * attackerLevel) / 5) + 2;
  const baseDamage =
    Math.floor(Math.floor((levelFactor * effectivePower * attackStat) / defenseStat) / 50) + 2;

  const randomFactor =
    forceRandomFactor !== undefined ? forceRandomFactor : (85 + Math.floor(rng() * 16)) / 100;
  const weatherMult =
    effectiveWeather === 'sun'
      ? effectiveMoveType === 'fire'
        ? 1.5
        : effectiveMoveType === 'water'
          ? 0.5
          : 1.0
      : effectiveWeather === 'rain'
        ? effectiveMoveType === 'water'
          ? 1.5
          : effectiveMoveType === 'fire'
            ? 0.5
            : 1.0
        : 1.0;

  const stabMult = isStab ? (attackerAbilityId === 'adaptability' ? 2.0 : 1.5) : 1.0;
  const critMult = isCritical ? (attackerAbilityId === 'sniper' ? 2.25 : 1.5) : 1.0;
  const burnMult =
    isPhysical && attackerStatus === 'burn' && attackerAbilityId !== 'guts' ? 0.5 : 1.0;

  let abilityMod = 1.0;
  // Rivalry: +25% same gender, -25% opposite gender, neutral if either is genderless
  if (
    attackerAbilityId === 'rivalry' &&
    attackerGender !== 'N' &&
    defenderGender !== 'N'
  ) {
    abilityMod *= attackerGender === defenderGender ? 1.25 : 0.75;
  }
  if (attackerAbilityId === 'tinted_lens' && effectiveness < 1) {
    abilityMod *= 2.0;
  }

  // Defensive abilities (ignored by Mold Breaker)
  if (!ignoresDefAbility) {
    if (defenderAbilityId === 'thick_fat' && (effectiveMoveType === 'fire' || effectiveMoveType === 'ice')) {
      abilityMod *= 0.5;
    }
    if (defenderAbilityId === 'heatproof' && effectiveMoveType === 'fire') {
      abilityMod *= 0.5;
    }
    if (defenderAbilityId === 'dry_skin' && effectiveMoveType === 'fire') {
      abilityMod *= 1.25;
    }
    if (defenderAbilityId === 'solid_rock' && effectiveness >= 2) {
      abilityMod *= 0.75;
    }
  }

  const totalDamage = Math.max(
    1,
    Math.floor(
      baseDamage *
        randomFactor *
        weatherMult *
        stabMult *
        effectiveness *
        critMult *
        burnMult *
        abilityMod
    )
  );

  return {
    damage: totalDamage,
    effectiveness,
    isCritical,
    isStab,
    stab: isStab,
    sheerForceBoosted,
  };
}

/**
 * False Swipe Core Rule:
 * When False Swipe mode is active (requires a party Pokémon knowing False Swipe)
 * and an attack would reduce target HP to <= 0, clamp HP to 1 at zero PokéGold cost.
 */
export interface PiedadeResolution {
  newHp: number;
  piedadeTriggered: boolean;
  pokegoldSpent: number;
  newPokegold: number;
  insufficientFunds: boolean;
}

export function applyDamageWithPiedade(params: {
  currentHp: number;
  damage: number;
  piedadeActive: boolean;
  pokegold: number;
}): PiedadeResolution {
  const { currentHp, damage, piedadeActive, pokegold } = params;
  const rawHp = currentHp - damage;

  if (rawHp > 0) {
    return {
      newHp: rawHp,
      piedadeTriggered: false,
      pokegoldSpent: 0,
      newPokegold: pokegold,
      insufficientFunds: false,
    };
  }

  if (piedadeActive) {
    if (pokegold >= PIEDADE_COST) {
      return {
        newHp: 1,
        piedadeTriggered: true,
        pokegoldSpent: PIEDADE_COST,
        newPokegold: pokegold - PIEDADE_COST,
        insufficientFunds: false,
      };
    }
    return {
      newHp: 0,
      piedadeTriggered: false,
      pokegoldSpent: 0,
      newPokegold: pokegold,
      insufficientFunds: true,
    };
  }

  return {
    newHp: 0,
    piedadeTriggered: false,
    pokegoldSpent: 0,
    newPokegold: pokegold,
    insufficientFunds: false,
  };
}

export function getStatusBonus(status: StatusCondition): number {
  if (status === 'sleep' || status === 'freeze') return 2.0;
  if (status === 'paralysis' || status === 'burn' || status === 'poison') return 1.5;
  return 1.0;
}

export interface StatusMeta {
  code: string;
  name: string;
  pastParticiple: string;
  color: string;
  effectSummary: string;
}

export const STATUS_META_PT: Record<Exclude<StatusCondition, 'none'>, StatusMeta> = {
  paralysis: {
    code: 'PAR',
    name: 'Paralisia',
    pastParticiple: 'paralisado',
    color: '#facc15',
    effectSummary: 'Velocidade -50% e 25% de chance de não agir',
  },
  burn: {
    code: 'BRN',
    name: 'Queimadura',
    pastParticiple: 'queimado',
    color: '#f97316',
    effectSummary: 'Ataque físico -50% e perde 1/16 do HP por turno',
  },
  poison: {
    code: 'PSN',
    name: 'Envenenamento',
    pastParticiple: 'envenenado',
    color: '#c084fc',
    effectSummary: 'Perde 1/8 do HP máximo por turno',
  },
  sleep: {
    code: 'SLP',
    name: 'Sono',
    pastParticiple: 'adormecido',
    color: '#94a3b8',
    effectSummary: 'Impede ataques por 1–3 turnos',
  },
  freeze: {
    code: 'FRZ',
    name: 'Congelamento',
    pastParticiple: 'congelado',
    color: '#38bdf8',
    effectSummary: 'Impede ataques até descongelar (20%/turno ou golpe de Fogo)',
  },
};

/**
 * Official Gen VI+ Status Type & Ability Immunities:
 * - Electric types cannot be Paralyzed (also Limber / Static)
 * - Fire types cannot be Burned (also Water Veil / Flash Fire)
 * - Poison & Steel types cannot be Poisoned (also Immunity / Poison Point)
 * - Ice types cannot be Frozen (also Magma Armor / Flame Body)
 * - Insomnia blocks Sleep; Leaf Guard blocks all statuses
 */
export function canInflictStatus(
  condition: Exclude<StatusCondition, 'none'>,
  targetTypes: PokemonType[],
  currentStatus: StatusCondition,
  targetAbilityId?: string,
  weather: WeatherType = 'none'
): { ok: boolean; reason?: 'already_status' | 'type_immune' | 'ability_immune' | 'weather_immune' } {
  if (currentStatus !== 'none') {
    return { ok: false, reason: 'already_status' };
  }
  if (condition === 'freeze' && weather === 'sun') {
    return { ok: false, reason: 'weather_immune' };
  }
  if (condition === 'paralysis' && targetTypes.includes('electric')) {
    return { ok: false, reason: 'type_immune' };
  }
  if (condition === 'burn' && targetTypes.includes('fire')) {
    return { ok: false, reason: 'type_immune' };
  }
  if (
    condition === 'poison' &&
    (targetTypes.includes('poison') || targetTypes.includes('steel'))
  ) {
    return { ok: false, reason: 'type_immune' };
  }
  if (condition === 'freeze' && targetTypes.includes('ice')) {
    return { ok: false, reason: 'type_immune' };
  }
  if (isAbilityImmuneToStatus(targetAbilityId, condition, weather)) {
    return { ok: false, reason: 'ability_immune' };
  }
  return { ok: true };
}

/**
 * Official Gen VII+ End-of-Turn Status Residual Damage (respects Magic Guard & Heatproof):
 * - Burn: 1/16 Max HP (1/32 with Heatproof)
 * - Poison: 1/8 Max HP
 */
export function getStatusEndOfTurnDamage(
  status: StatusCondition,
  maxHp: number,
  abilityId?: string
): number {
  if (abilityId === 'magic_guard') return 0;
  if (status === 'burn') {
    if (abilityId === 'heatproof') return Math.max(1, Math.floor(maxHp / 32));
    return Math.max(1, Math.floor(maxHp / 16));
  }
  if (status === 'poison') return Math.max(1, Math.floor(maxHp / 8));
  return 0;
}

export interface CatchAttemptResult {
  caught: boolean;
  shakes: number; // 0..3 (3 = caught)
  probability: number; // 0..1
  aValue: number;
  criticalCapture: boolean;
}

/**
 * Official Gen III–IX Modified Catch Rate Formula:
 * a = ((3 * MaxHP - 2 * CurrentHP) / (3 * MaxHP)) * CatchRate * BallBonus * StatusBonus
 * b = 1048560 / sqrt(sqrt(16711680 / a))  -> Gen III/IV shake check (4 checks against 65536)
 */
export function calculateModifiedCatchRate(params: {
  maxHp: number;
  currentHp: number;
  speciesCatchRate: number;
  ball: BallType;
  status: StatusCondition;
}): number {
  const { maxHp, currentHp, speciesCatchRate, ball, status } = params;
  const safeMax = Math.max(1, maxHp);
  const safeCur = clamp(currentHp, 1, safeMax);
  return (
    ((3 * safeMax - 2 * safeCur) / (3 * safeMax)) *
    speciesCatchRate *
    BALL_BONUS[ball] *
    getStatusBonus(status)
  );
}

export function calculateCatchProbability(params: {
  maxHp: number;
  currentHp: number;
  speciesCatchRate: number;
  ball: BallType;
  status: StatusCondition;
}): number {
  const a = calculateModifiedCatchRate(params);

  if (a >= 255) return 1.0;
  const b = Math.floor(65536 / Math.pow(255 / Math.max(1, a), 0.1875));
  const perShake = clamp(b / 65536, 0, 1);
  return Math.pow(perShake, 4);
}

export function attemptCatch(params: {
  maxHp: number;
  currentHp: number;
  speciesCatchRate: number;
  ball: BallType;
  status: StatusCondition;
  pokedexCaughtCount?: number;
  rng?: RngFn;
}): CatchAttemptResult {
  const {
    maxHp,
    currentHp,
    speciesCatchRate,
    ball,
    status,
    pokedexCaughtCount = 0,
    rng = Math.random,
  } = params;
  const safeMax = Math.max(1, maxHp);
  const safeCur = clamp(currentHp, 1, safeMax);
  const a =
    ((3 * safeMax - 2 * safeCur) / (3 * safeMax)) *
    speciesCatchRate *
    BALL_BONUS[ball] *
    getStatusBonus(status);

  const probability = calculateCatchProbability({
    maxHp: safeMax,
    currentHp: safeCur,
    speciesCatchRate,
    ball,
    status,
  });

  if (a >= 255) {
    return { caught: true, shakes: 3, probability: 1, aValue: a, criticalCapture: false };
  }

  // Gen V+ Critical Capture check scaled by Pokédex caught species
  const dexMult = pokedexCaughtCount >= 30 ? 1.5 : pokedexCaughtCount >= 10 ? 1.0 : 0.5;
  const critThreshold = Math.floor((Math.min(255, a) * dexMult) / 6);
  const criticalCapture = Math.floor(rng() * 256) < critThreshold;

  const threshold = Math.floor(65536 / Math.pow(255 / Math.max(1, a), 0.1875));
  if (criticalCapture) {
    const caught = Math.floor(rng() * 65536) < threshold;
    return { caught, shakes: 1, probability, aValue: a, criticalCapture: true };
  }

  let shakes = 0;
  for (let i = 0; i < 4; i++) {
    const roll = Math.floor(rng() * 65536);
    if (roll < threshold) {
      if (i < 3) shakes++;
    } else {
      return { caught: false, shakes, probability, aValue: a, criticalCapture: false };
    }
  }
  return { caught: true, shakes: 3, probability, aValue: a, criticalCapture: false };
}

export const attemptCapture = attemptCatch;

/**
 * Official Gen VII–IX Scaled EXP Formula:
 * floor((b * Ld / 5) * ((2 * Ld + 10) / (Ld + Lp + 10))^2.5) + 1
 */
export function calculateExpGain(params: {
  defeatedBaseExp?: number;
  baseExp?: number;
  defeatedLevel?: number;
  opponentLevel?: number;
  winnerLevel?: number;
  playerLevel?: number;
  bonusMultiplier?: number;
}): number {
  const defeatedBaseExp = params.defeatedBaseExp ?? params.baseExp ?? 60;
  const defeatedLevel = params.defeatedLevel ?? params.opponentLevel ?? 5;
  const winnerLevel = params.winnerLevel ?? params.playerLevel ?? 5;
  const bonusMultiplier = params.bonusMultiplier ?? 1.0;
  const baseTerm = (defeatedBaseExp * defeatedLevel) / 5;
  const scaling = Math.pow((2 * defeatedLevel + 10) / (defeatedLevel + winnerLevel + 10), 2.5);
  return Math.max(1, Math.floor(baseTerm * scaling * bonusMultiplier) + 1);
}

/**
 * Official 6 Experience Growth Groups (Total EXP required to reach level n)
 */
export function getExpForLevel(group: GrowthGroup, level: number): number {
  const n = clamp(Math.floor(level), 1, 100);
  if (n <= 1) return 0;

  switch (group) {
    case 'fast':
      return Math.floor((4 * n * n * n) / 5);
    case 'medium-fast':
      return n * n * n;
    case 'medium-slow':
      return Math.max(0, Math.floor(1.2 * n * n * n - 15 * n * n + 100 * n - 140));
    case 'slow':
      return Math.floor((5 * n * n * n) / 4);
    case 'erratic':
      if (n < 50) return Math.floor((n * n * n * (100 - n)) / 50);
      if (n < 68) return Math.floor((n * n * n * (150 - n)) / 100);
      if (n < 98) return Math.floor((n * n * n * Math.floor((1911 - 10 * n) / 3)) / 500);
      return Math.floor((n * n * n * (160 - n)) / 100);
    case 'fluctuating':
      if (n < 15) return Math.floor((n * n * n * (Math.floor((n + 1) / 3) + 24)) / 50);
      if (n < 36) return Math.floor((n * n * n * (n + 14)) / 50);
      return Math.floor((n * n * n * (Math.floor(n / 2) + 32)) / 50);
  }
}

export function getLevelFromExp(group: GrowthGroup, exp: number): number {
  let lv = 1;
  while (lv < 100 && exp >= getExpForLevel(group, lv + 1)) {
    lv++;
  }
  return lv;
}

/**
 * Effort Values (EV) addition honoring official caps (252 per stat, 510 total)
 */
export function addEvs(current: StatsBlock, yieldMap: Partial<StatsBlock>): StatsBlock {
  const next: StatsBlock = { ...current };
  let total = next.hp + next.atk + next.def + next.spa + next.spd + next.spe;
  const keys: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  for (const k of keys) {
    const add = yieldMap[k] ?? 0;
    if (add <= 0 || total >= MAX_TOTAL_EVS) continue;
    const allowedStat = MAX_STAT_EV - next[k];
    const allowedTotal = MAX_TOTAL_EVS - total;
    const delta = Math.min(add, allowedStat, allowedTotal);
    if (delta > 0) {
      next[k] += delta;
      total += delta;
    }
  }
  return next;
}

export function getTotalEvs(evs: StatsBlock): number {
  return evs.hp + evs.atk + evs.def + evs.spa + evs.spd + evs.spe;
}

export function getIvTotal(ivs: StatsBlock): number {
  return ivs.hp + ivs.atk + ivs.def + ivs.spa + ivs.spd + ivs.spe;
}

export function getIvPercent(ivs: StatsBlock): number {
  return Math.round((getIvTotal(ivs) / 186) * 100);
}

/**
 * IV Star Rank (0 to 5 stars, where 0 is the worst and 5 is the best).
 * Total IVs range from 0 to 186 (6 stats × 0–31).
 */
export function getIvStarRank(ivs: StatsBlock): 0 | 1 | 2 | 3 | 4 | 5 {
  const total = getIvTotal(ivs);
  if (total <= 30) return 0;
  if (total <= 62) return 1;
  if (total <= 93) return 2;
  if (total <= 124) return 3;
  if (total <= 155) return 4;
  return 5;
}

export const applyEvYield = addEvs;

export function rollIvs(rng: RngFn = Math.random): StatsBlock {
  const r = () => Math.floor(rng() * 32);
  return { hp: r(), atk: r(), def: r(), spa: r(), spd: r(), spe: r() };
}

export const rollRandomIvs = rollIvs;

export function rollShiny(rng: RngFn = Math.random): boolean {
  return rng() < SHINY_BASE_RATE;
}

export function rollPokegoldDrop(rng: RngFn = Math.random): boolean {
  return rng() < POKEGOLD_DROP_CHANCE;
}

export function rollGender(femaleRatio: number, rng: RngFn = Math.random): 'M' | 'F' | 'N' {
  if (femaleRatio < 0) return 'N';
  return rng() < femaleRatio ? 'F' : 'M';
}
