import {
  getAbilityAccuracyMultiplier,
  getAbilitySpeedMultiplier,
  getEffectiveWeather,
  resolvePokemonAbility,
  WEATHER_META_PT,
} from './abilities';
import { MOVES, SPECIES_BY_SLUG } from './data';
import {
  applyStatStageDelta,
  calculateDamage,
  canInflictStatus,
  createEmptyStatStages,
  getInstanceStats,
  getStatStageMultiplier,
  getStatusEndOfTurnDamage,
  getTypeEffectiveness,
  RngFn,
  STATUS_META_PT,
} from './mechanics';
import { getGymById, getRouteById } from './routes';
import {
  awardExpAndEvs,
  createPokemonInstance,
  findFirstHealthyPartyIndex,
} from './simulation';
import { BATTLE_ITEMS, rollRandomTmForGymType } from './tms';
import {
  BattleItemId,
  BattleStageStatKey,
  BattleStatStages,
  EvolutionEvent,
  MoveCategory,
  MoveDef,
  PokemonInstance,
  PokemonSpecies,
  PokemonType,
  StatusCondition,
  TmDef,
  TrainerBattleDef,
  WeatherType,
} from './types';

export type BattlePhase = 'choose_action' | 'force_switch' | 'victory' | 'defeat' | 'forfeit';

export interface BattleRewardSummary {
  pokegold: number;
  badgeName?: string;
  tm?: TmDef;
  unlockedRouteName?: string;
  unlockedGymName?: string;
  trainerPointsDelta?: number;
}

export interface BattleStageSnapshot {
  activePlayerIndex: number;
  activeEnemyIndex: number;
  playerSpeciesSlug: string;
  playerNickname: string;
  playerLevel: number;
  playerHp: number;
  playerMaxHp: number;
  playerExp: number;
  playerStatus: StatusCondition;
  playerIsShiny: boolean;
  enemySpeciesSlug: string;
  enemyNickname: string;
  enemyLevel: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyStatus: StatusCondition;
  enemyIsShiny: boolean;
  enemyAliveFlags: boolean[];
  weather: WeatherType;
  playerStages: BattleStatStages;
  enemyStages: BattleStatStages;
}

export type BattleStepKind =
  | 'send_out'
  | 'recall'
  | 'attack'
  | 'hit'
  | 'miss'
  | 'no_effect'
  | 'status_inflict'
  | 'status_blocked'
  | 'status_tick'
  | 'status_cure'
  | 'drain'
  | 'heal'
  | 'faint'
  | 'exp'
  | 'level_up'
  | 'evolve'
  | 'message';

export interface BattleAnimStep {
  id: number;
  kind: BattleStepKind;
  actor: 'player' | 'enemy';
  target?: 'player' | 'enemy';
  moveName?: string;
  moveType?: PokemonType;
  moveCategory?: MoveCategory;
  damage?: number;
  healAmount?: number;
  effectiveness?: number;
  isCritical?: boolean;
  status?: StatusCondition;
  text: string;
  durationMs: number;
  snapshot: BattleStageSnapshot;
}

export interface TurnBattleState {
  def: TrainerBattleDef;
  playerParty: PokemonInstance[];
  activePlayerIndex: number;
  enemyTeam: PokemonInstance[];
  activeEnemyIndex: number;
  movePp: Record<string, Record<string, number>>;
  bagItems: Record<BattleItemId, number>;
  phase: BattlePhase;
  turnNumber: number;
  log: string[];
  lastTurnEvents: string[];
  lastTurnSteps: BattleAnimStep[];
  seenEnemySlugs: string[];
  defeatedEnemySlugs: string[];
  evolvedSlugs: string[];
  evolutionEvents: EvolutionEvent[];
  weather: WeatherType;
  weatherTurns: number; // -1 = route-native permanent unless overwritten; >0 = countdown turns
  playerStages: BattleStatStages;
  enemyStages: BattleStatStages;
  playerFlashFire: boolean;
  enemyFlashFire: boolean;
  rewardSummary?: BattleRewardSummary;
}

interface BattleFieldContext {
  weather: WeatherType;
  weatherTurns: number;
  playerStages: BattleStatStages;
  enemyStages: BattleStatStages;
  playerFlashFire: boolean;
  enemyFlashFire: boolean;
}

const STAT_LABEL_PT: Record<BattleStageStatKey, string> = {
  atk: 'Ataque',
  def: 'Defesa',
  spa: 'Atq. Esp.',
  spd: 'Def. Esp.',
  spe: 'Velocidade',
};

const ALL_STAGE_STATS: BattleStageStatKey[] = ['atk', 'def', 'spa', 'spd', 'spe'];

function clonePokemon(p: PokemonInstance): PokemonInstance {
  return {
    ...p,
    ivs: { ...p.ivs },
    evs: { ...p.evs },
    moves: [...p.moves],
    rememberedMoves: p.rememberedMoves ? [...p.rememberedMoves] : [...p.moves],
  };
}

function captureSnapshot(
  playerParty: PokemonInstance[],
  activePlayerIndex: number,
  enemyTeam: PokemonInstance[],
  activeEnemyIndex: number,
  field: BattleFieldContext
): BattleStageSnapshot {
  const player = playerParty[activePlayerIndex] ?? playerParty[0];
  const enemy = enemyTeam[activeEnemyIndex] ?? enemyTeam[0];
  return {
    activePlayerIndex,
    activeEnemyIndex,
    playerSpeciesSlug: player.speciesSlug,
    playerNickname: player.nickname,
    playerLevel: player.level,
    playerHp: player.currentHp,
    playerMaxHp: player.maxHp,
    playerExp: player.exp,
    playerStatus: player.status,
    playerIsShiny: player.isShiny,
    enemySpeciesSlug: enemy.speciesSlug,
    enemyNickname: enemy.nickname,
    enemyLevel: enemy.level,
    enemyHp: enemy.currentHp,
    enemyMaxHp: enemy.maxHp,
    enemyStatus: enemy.status,
    enemyIsShiny: enemy.isShiny,
    enemyAliveFlags: enemyTeam.map((e) => e.currentHp > 0),
    weather: field.weather,
    playerStages: { ...field.playerStages },
    enemyStages: { ...field.enemyStages },
  };
}

function initMovePp(list: PokemonInstance[]): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const pk of list) {
    const map: Record<string, number> = {};
    for (const moveId of pk.moves) {
      map[moveId] = MOVES[moveId]?.pp ?? 20;
    }
    out[pk.uid] = map;
  }
  return out;
}

function getEffectiveSpeed(
  pk: PokemonInstance,
  species: PokemonSpecies,
  stages: BattleStatStages,
  effectiveWeather: WeatherType
): number {
  const stats = getInstanceStats(pk, species);
  const ability = resolvePokemonAbility(pk);
  const withStage = stats.spe * getStatStageMultiplier(stages.spe);
  const base = Math.max(
    1,
    Math.floor(withStage * getAbilitySpeedMultiplier(ability.abilityId, effectiveWeather))
  );
  return pk.status === 'paralysis' ? Math.max(1, Math.floor(base * 0.5)) : base;
}

function getEffectivePriority(move: MoveDef, pk: PokemonInstance): number {
  const base = move.priority ?? 0;
  const ability = resolvePokemonAbility(pk);
  if (move.category === 'status' && ability.abilityId === 'prankster') {
    return base + 1;
  }
  return base;
}

export function chooseEnemyMove(
  enemy: PokemonInstance,
  enemySpecies: PokemonSpecies,
  player: PokemonInstance,
  playerSpecies: PokemonSpecies,
  rng: RngFn = Math.random,
  weather: WeatherType = 'none'
): MoveDef {
  const validMoves = enemy.moves.map((id) => MOVES[id]).filter((m): m is MoveDef => Boolean(m));
  if (validMoves.length === 0) return MOVES.tackle;

  const enemyAbility = resolvePokemonAbility(enemy);
  const playerAbility = resolvePokemonAbility(player);
  const effectiveWeather = getEffectiveWeather(weather, enemyAbility.abilityId, playerAbility.abilityId);

  let bestMove = validMoves[0];
  let bestScore = -1;

  for (const move of validMoves) {
    let score = 0;
    if (move.category === 'status') {
      const canApplyStatus =
        move.statusEffect &&
        canInflictStatus(
          move.statusEffect.condition,
          playerSpecies.types,
          player.status,
          playerAbility.abilityId,
          effectiveWeather
        ).ok;
      const hasStatChange = Boolean(move.statChanges && move.statChanges.length > 0);
      score = canApplyStatus ? 42 : hasStatChange ? 28 : 4;
    } else {
      const eff = getTypeEffectiveness(move.type, playerSpecies.types);
      const stab = enemySpecies.types.includes(move.type) ? 1.5 : 1.0;
      let weatherMult = 1.0;
      if (effectiveWeather === 'sun') {
        weatherMult = move.type === 'fire' ? 1.5 : move.type === 'water' ? 0.5 : 1.0;
      } else if (effectiveWeather === 'rain') {
        weatherMult = move.type === 'water' ? 1.5 : move.type === 'fire' ? 0.5 : 1.0;
      }
      score = move.power * eff * stab * weatherMult * (move.accuracy / 100);
      if (move.priority && player.currentHp <= player.maxHp * 0.25) {
        score *= 1.35;
      }
    }
    const jitter = 0.9 + rng() * 0.2;
    if (score * jitter > bestScore) {
      bestScore = score * jitter;
      bestMove = move;
    }
  }
  return bestMove;
}

interface StepCollector {
  steps: BattleAnimStep[];
  events: string[];
  nextId: number;
  push: (
    step: Omit<BattleAnimStep, 'id' | 'snapshot'>,
    party: PokemonInstance[],
    pIdx: number,
    enemies: PokemonInstance[],
    eIdx: number
  ) => void;
}

function createCollector(field: BattleFieldContext): StepCollector {
  const collector: StepCollector = {
    steps: [],
    events: [],
    nextId: 1,
    push(step, party, pIdx, enemies, eIdx) {
      collector.events.push(step.text);
      collector.steps.push({
        ...step,
        id: collector.nextId++,
        snapshot: captureSnapshot(party, pIdx, enemies, eIdx, field),
      });
    },
  };
  return collector;
}

function applyStageChangeWithAbilities(params: {
  targetSide: 'player' | 'enemy';
  stat: BattleStageStatKey;
  rawDelta: number;
  causedByOpponent: boolean;
  attackerAbilityId?: string;
  party: PokemonInstance[];
  activePlayerIndex: number;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  field: BattleFieldContext;
  collector: StepCollector;
  reasonPrefix?: string;
}): number {
  const {
    targetSide,
    stat,
    rawDelta,
    causedByOpponent,
    attackerAbilityId,
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex,
    field,
    collector,
    reasonPrefix,
  } = params;

  const targetPk = targetSide === 'player' ? party[activePlayerIndex] : enemies[activeEnemyIndex];
  if (!targetPk || targetPk.currentHp <= 0) return 0;

  const targetLabel = targetSide === 'player' ? targetPk.nickname : `${targetPk.nickname} inimigo`;
  const targetAbility = resolvePokemonAbility(targetPk);
  const ignoresTargetAbility = causedByOpponent && attackerAbilityId === 'mold_breaker';

  let delta = rawDelta;
  if (!ignoresTargetAbility && targetAbility.abilityId === 'contrary') {
    delta = -delta;
  }
  if (!ignoresTargetAbility && targetAbility.abilityId === 'simple') {
    delta = delta * 2;
  }

  // Big Pecks prevents opponent-caused Defense drops
  if (
    causedByOpponent &&
    delta < 0 &&
    stat === 'def' &&
    !ignoresTargetAbility &&
    targetAbility.abilityId === 'big_pecks'
  ) {
    collector.push(
      {
        kind: 'message',
        actor: targetSide,
        target: targetSide,
        text: `Big Pecks impediu a queda de Defesa de ${targetLabel}!`,
        durationMs: 560,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    return 0;
  }

  const currentStages = targetSide === 'player' ? field.playerStages : field.enemyStages;
  const { next, applied } = applyStatStageDelta(currentStages, stat, delta);
  if (targetSide === 'player') {
    field.playerStages = next;
  } else {
    field.enemyStages = next;
  }

  if (applied === 0) return 0;

  const statName = STAT_LABEL_PT[stat];
  const verb =
    applied >= 2
      ? 'subiu muito!'
      : applied === 1
        ? 'subiu!'
        : applied <= -2
          ? 'caiu muito!'
          : 'caiu!';
  const prefix = reasonPrefix ? `${reasonPrefix} ` : '';

  collector.push(
    {
      kind: 'message',
      actor: targetSide,
      target: targetSide,
      text: `${prefix}${statName} de ${targetLabel} ${verb}`,
      durationMs: 560,
    },
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex
  );

  // Defiant (+2 Atk) & Competitive (+2 SpA) when an opponent lowers any stat
  if (causedByOpponent && applied < 0 && !ignoresTargetAbility) {
    if (targetAbility.abilityId === 'defiant') {
      applyStageChangeWithAbilities({
        targetSide,
        stat: 'atk',
        rawDelta: 2,
        causedByOpponent: false,
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex,
        field,
        collector,
        reasonPrefix: 'Defiant ativou!',
      });
    } else if (targetAbility.abilityId === 'competitive') {
      applyStageChangeWithAbilities({
        targetSide,
        stat: 'spa',
        rawDelta: 2,
        causedByOpponent: false,
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex,
        field,
        collector,
        reasonPrefix: 'Competitive ativou!',
      });
    }
  }

  return applied;
}

function triggerEntryAbility(params: {
  side: 'player' | 'enemy';
  party: PokemonInstance[];
  activePlayerIndex: number;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  field: BattleFieldContext;
  collector: StepCollector;
}): void {
  const { side, party, activePlayerIndex, enemies, activeEnemyIndex, field, collector } = params;
  const pk = side === 'player' ? party[activePlayerIndex] : enemies[activeEnemyIndex];
  const foeSide: 'player' | 'enemy' = side === 'player' ? 'enemy' : 'player';
  const foe = foeSide === 'player' ? party[activePlayerIndex] : enemies[activeEnemyIndex];
  if (!pk || pk.currentHp <= 0) return;

  const ability = resolvePokemonAbility(pk);
  const label = side === 'player' ? pk.nickname : `${pk.nickname} inimigo`;

  if (ability.abilityId === 'intimidate' && foe && foe.currentHp > 0) {
    const foeAbility = resolvePokemonAbility(foe);
    const foeLabel = foeSide === 'player' ? foe.nickname : `${foe.nickname} inimigo`;
    if (foeAbility.abilityId === 'inner_focus' || foeAbility.abilityId === 'oblivious') {
      collector.push(
        {
          kind: 'message',
          actor: foeSide,
          target: foeSide,
          text: `${foeAbility.def.name} protegeu ${foeLabel} do Intimidate de ${label}!`,
          durationMs: 580,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    } else {
      applyStageChangeWithAbilities({
        targetSide: foeSide,
        stat: 'atk',
        rawDelta: -1,
        causedByOpponent: true,
        attackerAbilityId: ability.abilityId,
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex,
        field,
        collector,
        reasonPrefix: `Intimidate de ${label}!`,
      });
    }
    return;
  }

  if (ability.abilityId === 'drizzle' && field.weather !== 'rain') {
    field.weather = 'rain';
    field.weatherTurns = 5;
    collector.push(
      {
        kind: 'message',
        actor: side,
        text: `Drizzle de ${label} invocou Chuva Forte!`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    return;
  }

  if (ability.abilityId === 'sand_stream' && field.weather !== 'sandstorm') {
    field.weather = 'sandstorm';
    field.weatherTurns = 5;
    collector.push(
      {
        kind: 'message',
        actor: side,
        text: `Sand Stream de ${label} levantou uma Tempestade de Areia!`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    return;
  }

  if (ability.abilityId === 'snow_warning' && field.weather !== 'hail') {
    field.weather = 'hail';
    field.weatherTurns = 5;
    collector.push(
      {
        kind: 'message',
        actor: side,
        text: `Snow Warning de ${label} invocou uma Nevasca!`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    return;
  }

  if (ability.abilityId === 'cloud_nine' && field.weather !== 'none') {
    collector.push(
      {
        kind: 'message',
        actor: side,
        text: `Cloud Nine de ${label} neutralizou os efeitos do clima!`,
        durationMs: 580,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
  }
}

export function createTrainerBattle(params: {
  def: TrainerBattleDef;
  playerParty: PokemonInstance[];
  bagItems: Record<BattleItemId, number>;
  initialWeather?: WeatherType;
  rng?: RngFn;
}): TurnBattleState {
  const {
    def,
    playerParty,
    bagItems,
    initialWeather = 'none',
    rng = Math.random,
  } = params;

  const clonedParty = playerParty.map((pk) => {
    const c = clonePokemon(pk);
    c.currentHp = Math.max(0, Math.min(c.maxHp, c.currentHp));
    return c;
  });
  const firstHealthyIdx = Math.max(0, findFirstHealthyPartyIndex(clonedParty));

  const enemyTeam: PokemonInstance[] = def.team.map((spec, idx) => {
    const species = SPECIES_BY_SLUG[spec.speciesSlug] ?? SPECIES_BY_SLUG.starly;
    const pk = createPokemonInstance({
      species,
      level: spec.level,
      caughtBall: 'pokeball',
      rng,
      forceShiny: false,
      uid: `enemy_${def.id}_${idx}_${species.slug}`,
    });
    pk.sleepTurns = 0;
    if (spec.moves && spec.moves.length > 0) {
      pk.moves = spec.moves.filter((m) => Boolean(MOVES[m])).slice(0, 4);
    }
    return pk;
  });

  const field: BattleFieldContext = {
    weather: initialWeather,
    weatherTurns: initialWeather !== 'none' ? -1 : 0,
    playerStages: createEmptyStatStages(),
    enemyStages: createEmptyStatStages(),
    playerFlashFire: false,
    enemyFlashFire: false,
  };

  const firstEnemy = enemyTeam[0];
  const firstPlayer = clonedParty[firstHealthyIdx];
  const collector = createCollector(field);

  collector.push(
    {
      kind: 'message',
      actor: 'enemy',
      text: `${def.title} ${def.name} desafiou você para uma batalha!`,
      durationMs: 650,
    },
    clonedParty,
    firstHealthyIdx,
    enemyTeam,
    0
  );
  if (initialWeather !== 'none') {
    const meta = WEATHER_META_PT[initialWeather];
    collector.push(
      {
        kind: 'message',
        actor: 'enemy',
        text: `Clima da arena: ${meta.name}! (${meta.battleSummary})`,
        durationMs: 620,
      },
      clonedParty,
      firstHealthyIdx,
      enemyTeam,
      0
    );
  }
  collector.push(
    {
      kind: 'send_out',
      actor: 'enemy',
      target: 'enemy',
      text: `${def.name} enviou ${firstEnemy.nickname} (Nv. ${firstEnemy.level})!`,
      durationMs: 620,
    },
    clonedParty,
    firstHealthyIdx,
    enemyTeam,
    0
  );
  collector.push(
    {
      kind: 'send_out',
      actor: 'player',
      target: 'player',
      text: `Vai, ${firstPlayer.nickname}!`,
      durationMs: 620,
    },
    clonedParty,
    firstHealthyIdx,
    enemyTeam,
    0
  );

  // Trigger official entry abilities (faster Pokémon activates first)
  const pSp = SPECIES_BY_SLUG[firstPlayer.speciesSlug];
  const eSp = SPECIES_BY_SLUG[firstEnemy.speciesSlug];
  const pSpe = pSp ? getEffectiveSpeed(firstPlayer, pSp, field.playerStages, field.weather) : 10;
  const eSpe = eSp ? getEffectiveSpeed(firstEnemy, eSp, field.enemyStages, field.weather) : 10;
  const firstEntrySide: 'player' | 'enemy' = pSpe >= eSpe ? 'player' : 'enemy';
  const secondEntrySide: 'player' | 'enemy' = firstEntrySide === 'player' ? 'enemy' : 'player';

  triggerEntryAbility({
    side: firstEntrySide,
    party: clonedParty,
    activePlayerIndex: firstHealthyIdx,
    enemies: enemyTeam,
    activeEnemyIndex: 0,
    field,
    collector,
  });
  triggerEntryAbility({
    side: secondEntrySide,
    party: clonedParty,
    activePlayerIndex: firstHealthyIdx,
    enemies: enemyTeam,
    activeEnemyIndex: 0,
    field,
    collector,
  });

  return {
    def,
    playerParty: clonedParty,
    activePlayerIndex: firstHealthyIdx,
    enemyTeam,
    activeEnemyIndex: 0,
    movePp: initMovePp([...clonedParty, ...enemyTeam]),
    bagItems: { ...bagItems },
    phase: 'choose_action',
    turnNumber: 1,
    log: [...collector.events],
    lastTurnEvents: collector.events,
    lastTurnSteps: collector.steps,
    seenEnemySlugs: firstEnemy ? [firstEnemy.speciesSlug] : [],
    defeatedEnemySlugs: [],
    evolvedSlugs: [],
    evolutionEvents: [],
    weather: field.weather,
    weatherTurns: field.weatherTurns,
    playerStages: { ...field.playerStages },
    enemyStages: { ...field.enemyStages },
    playerFlashFire: field.playerFlashFire,
    enemyFlashFire: field.enemyFlashFire,
  };
}

function resolveSingleAttack(params: {
  party: PokemonInstance[];
  activePlayerIndex: number;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  move: MoveDef;
  isPlayerAttacking: boolean;
  attackerMovedSecond: boolean;
  movePp: Record<string, Record<string, number>>;
  field: BattleFieldContext;
  collector: StepCollector;
  rng: RngFn;
}): { defenderFainted: boolean; defenderFlinched: boolean } {
  const {
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex,
    move,
    isPlayerAttacking,
    attackerMovedSecond,
    movePp,
    field,
    collector,
    rng,
  } = params;

  const actorSide: 'player' | 'enemy' = isPlayerAttacking ? 'player' : 'enemy';
  const targetSide: 'player' | 'enemy' = isPlayerAttacking ? 'enemy' : 'player';

  const attacker = isPlayerAttacking ? party[activePlayerIndex] : enemies[activeEnemyIndex];
  const defender = isPlayerAttacking ? enemies[activeEnemyIndex] : party[activePlayerIndex];

  const atkSpecies = SPECIES_BY_SLUG[attacker.speciesSlug];
  const defSpecies = SPECIES_BY_SLUG[defender.speciesSlug];
  if (!atkSpecies || !defSpecies) {
    return { defenderFainted: defender.currentHp <= 0, defenderFlinched: false };
  }

  const atkAbility = resolvePokemonAbility(attacker);
  const defAbility = resolvePokemonAbility(defender);
  const effectiveWeather = getEffectiveWeather(
    field.weather,
    atkAbility.abilityId,
    defAbility.abilityId
  );

  const atkLabel = isPlayerAttacking ? attacker.nickname : `${attacker.nickname} inimigo`;
  const defLabel = isPlayerAttacking ? `${defender.nickname} inimigo` : defender.nickname;

  // 1. Freeze check (official: 20% chance to thaw each turn; Fire moves thaw immediately)
  if (attacker.status === 'freeze') {
    const fireSelfThaw = move.type === 'fire';
    if (fireSelfThaw || rng() < 0.2) {
      attacker.status = 'none';
      collector.push(
        {
          kind: 'status_cure',
          actor: actorSide,
          target: actorSide,
          status: 'freeze',
          text: `${atkLabel} descongelou!`,
          durationMs: 650,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    } else {
      collector.push(
        {
          kind: 'status_blocked',
          actor: actorSide,
          target: actorSide,
          status: 'freeze',
          text: `${atkLabel} está completamente congelado!`,
          durationMs: 700,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
      return { defenderFainted: false, defenderFlinched: false };
    }
  }

  // 2. Sleep check (official Gen V+: 1-3 turns; Early Bird counts down twice as fast)
  if (attacker.status === 'sleep') {
    const remaining = attacker.sleepTurns ?? 1;
    const stepDec = atkAbility.abilityId === 'early_bird' ? 2 : 1;
    if (remaining <= stepDec) {
      attacker.status = 'none';
      attacker.sleepTurns = 0;
      collector.push(
        {
          kind: 'status_cure',
          actor: actorSide,
          target: actorSide,
          status: 'sleep',
          text: `${atkLabel} acordou!`,
          durationMs: 650,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    } else {
      attacker.sleepTurns = remaining - stepDec;
      collector.push(
        {
          kind: 'status_blocked',
          actor: actorSide,
          target: actorSide,
          status: 'sleep',
          text: `${atkLabel} está dormindo profundamente!`,
          durationMs: 700,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
      return { defenderFainted: false, defenderFlinched: false };
    }
  }

  // 3. Paralysis full-paralysis check (official: 25% chance unable to move)
  if (attacker.status === 'paralysis' && rng() < 0.25) {
    collector.push(
      {
        kind: 'status_blocked',
        actor: actorSide,
        target: actorSide,
        status: 'paralysis',
        text: `${atkLabel} está paralisado e não conseguiu se mover!`,
        durationMs: 720,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    return { defenderFainted: false, defenderFlinched: false };
  }

  // Decrement PP for player Pokémon
  if (isPlayerAttacking && movePp[attacker.uid]?.[move.id] !== undefined) {
    movePp[attacker.uid][move.id] = Math.max(0, movePp[attacker.uid][move.id] - 1);
  }

  // Announce attack + play attack animation
  collector.push(
    {
      kind: 'attack',
      actor: actorSide,
      target: targetSide,
      moveName: move.name,
      moveType: move.type,
      moveCategory: move.category,
      text: `${atkLabel} usou ${move.name}!`,
      durationMs: 560,
    },
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex
  );

  // Official Accuracy check (No Guard, Never Miss, Rain Thunder, Hail Blizzard, Compound Eyes, Hustle, Sand Veil, Snow Cloak)
  const guaranteedHit =
    Boolean(move.neverMiss) ||
    atkAbility.abilityId === 'no_guard' ||
    defAbility.abilityId === 'no_guard' ||
    (effectiveWeather === 'rain' && move.id === 'thunder') ||
    (effectiveWeather === 'hail' && move.id === 'blizzard');

  if (!guaranteedHit) {
    let acc = move.accuracy * getAbilityAccuracyMultiplier(atkAbility.abilityId, move.category);
    const ignoresDefAbility = atkAbility.abilityId === 'mold_breaker';
    if (!ignoresDefAbility) {
      if (defAbility.abilityId === 'sand_veil' && effectiveWeather === 'sandstorm') {
        acc *= 0.8;
      } else if (defAbility.abilityId === 'snow_cloak' && effectiveWeather === 'hail') {
        acc *= 0.8;
      }
    }
    const effectiveAcc = Math.min(100, Math.round(acc));
    if (effectiveAcc < 100 && rng() * 100 >= effectiveAcc) {
      collector.push(
        {
          kind: 'miss',
          actor: actorSide,
          target: targetSide,
          moveName: move.name,
          text: `O ataque de ${atkLabel} errou!`,
          durationMs: 620,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
      return { defenderFainted: false, defenderFlinched: false };
    }
  }

  // Status-only move
  if (move.category === 'status' || move.power <= 0) {
    let didAnything = false;

    if (move.statusEffect) {
      didAnything = true;
      // Official Gen VI+: Grass types are immune to powder moves
      const isPowderMove = move.id === 'sleep_powder' || move.id === 'poison_powder';
      if (isPowderMove && defSpecies.types.includes('grass')) {
        collector.push(
          {
            kind: 'no_effect',
            actor: actorSide,
            target: targetSide,
            text: `Não afeta ${defLabel}...`,
            durationMs: 620,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
        return { defenderFainted: false, defenderFlinched: false };
      }

      // Electric status move (Thunder Wave) does not affect Ground types
      if (move.type === 'electric' && defSpecies.types.includes('ground')) {
        collector.push(
          {
            kind: 'no_effect',
            actor: actorSide,
            target: targetSide,
            text: `Não afeta ${defLabel}...`,
            durationMs: 620,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
        return { defenderFainted: false, defenderFlinched: false };
      }

      const check = canInflictStatus(
        move.statusEffect.condition,
        defSpecies.types,
        defender.status,
        defAbility.abilityId,
        effectiveWeather
      );
      if (check.ok && rng() < move.statusEffect.chance) {
        defender.status = move.statusEffect.condition;
        if (move.statusEffect.condition === 'sleep') {
          defender.sleepTurns = 1 + Math.floor(rng() * 3);
        }
        const meta = STATUS_META_PT[move.statusEffect.condition];
        collector.push(
          {
            kind: 'status_inflict',
            actor: actorSide,
            target: targetSide,
            status: move.statusEffect.condition,
            text: `${defLabel} ficou ${meta.pastParticiple}!`,
            durationMs: 740,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      } else {
        collector.push(
          {
            kind: 'no_effect',
            actor: actorSide,
            target: targetSide,
            text:
              check.reason === 'ability_immune'
                ? `${defAbility.def.name} protegeu ${defLabel}!`
                : check.reason === 'weather_immune'
                  ? `O clima protegeu ${defLabel}!`
                  : check.reason === 'type_immune'
                    ? `${defLabel} é imune a esse efeito!`
                    : `Mas não teve efeito!`,
            durationMs: 620,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      }
    }

    if (move.statChanges && move.statChanges.length > 0) {
      didAnything = true;
      for (const sc of move.statChanges) {
        if (rng() < sc.chance) {
          const tSide = sc.target === 'self' ? actorSide : targetSide;
          applyStageChangeWithAbilities({
            targetSide: tSide,
            stat: sc.stat,
            rawDelta: sc.stages,
            causedByOpponent: sc.target === 'opponent',
            attackerAbilityId: atkAbility.abilityId,
            party,
            activePlayerIndex,
            enemies,
            activeEnemyIndex,
            field,
            collector,
          });
        }
      }
    }

    if (!didAnything) {
      collector.push(
        {
          kind: 'no_effect',
          actor: actorSide,
          target: targetSide,
          text: `Mas não teve efeito!`,
          durationMs: 580,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    }
    return { defenderFainted: false, defenderFlinched: false };
  }

  // Damaging move calculation (Weather + Stat Stages + Official Abilities!)
  const atkStats = getInstanceStats(attacker, atkSpecies);
  const defStats = getInstanceStats(defender, defSpecies);
  const atkStages = isPlayerAttacking ? field.playerStages : field.enemyStages;
  const defStages = isPlayerAttacking ? field.enemyStages : field.playerStages;
  const atkFlashFire = isPlayerAttacking ? field.playerFlashFire : field.enemyFlashFire;

  const result = calculateDamage({
    attackerLevel: attacker.level,
    attackerTypes: atkSpecies.types,
    attackerStats: atkStats,
    attackerStatus: attacker.status,
    attackerAbilityId: atkAbility.abilityId,
    attackerHpRatio: attacker.currentHp / Math.max(1, attacker.maxHp),
    attackerStages: atkStages,
    attackerGender: attacker.gender,
    attackerFlashFireActive: atkFlashFire,
    attackerMovedSecond,
    defenderTypes: defSpecies.types,
    defenderStats: defStats,
    defenderAbilityId: defAbility.abilityId,
    defenderStatus: defender.status,
    defenderHpRatio: defender.currentHp / Math.max(1, defender.maxHp),
    defenderStages: defStages,
    defenderGender: defender.gender,
    move,
    weather: effectiveWeather,
    rng,
  });

  if (result.effectiveness === 0) {
    if (result.abilityBlockedBy) {
      if (result.abilityHealRatio && defender.currentHp < defender.maxHp) {
        const healAmt = Math.max(1, Math.floor(defender.maxHp * result.abilityHealRatio));
        const before = defender.currentHp;
        defender.currentHp = Math.min(defender.maxHp, defender.currentHp + healAmt);
        const actual = defender.currentHp - before;
        collector.push(
          {
            kind: 'heal',
            actor: targetSide,
            target: targetSide,
            healAmount: actual,
            text: `${result.abilityBlockedBy} de ${defLabel} absorveu o ataque (+${actual} HP)!`,
            durationMs: 680,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      } else if (result.abilityBoostStat && result.abilityBoostStages) {
        collector.push(
          {
            kind: 'no_effect',
            actor: actorSide,
            target: targetSide,
            text: `${result.abilityBlockedBy} absorveu o ataque em ${defLabel}!`,
            durationMs: 600,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
        applyStageChangeWithAbilities({
          targetSide,
          stat: result.abilityBoostStat,
          rawDelta: result.abilityBoostStages,
          causedByOpponent: false,
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex,
          field,
          collector,
        });
      } else if (result.abilityFlashFireBoost) {
        if (targetSide === 'player') {
          field.playerFlashFire = true;
        } else {
          field.enemyFlashFire = true;
        }
        collector.push(
          {
            kind: 'message',
            actor: targetSide,
            target: targetSide,
            text: `Flash Fire de ${defLabel} absorveu o fogo e fortaleceu seus ataques de Fogo!`,
            durationMs: 680,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      } else {
        collector.push(
          {
            kind: 'no_effect',
            actor: actorSide,
            target: targetSide,
            text: `${result.abilityBlockedBy} tornou ${defLabel} imune!`,
            durationMs: 640,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      }
      return { defenderFainted: false, defenderFlinched: false };
    }
    collector.push(
      {
        kind: 'no_effect',
        actor: actorSide,
        target: targetSide,
        text: `Não afeta ${defLabel}...`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    return { defenderFainted: false, defenderFlinched: false };
  }

  // Sturdy: survives fatal damage from full HP with 1 HP (unless attacker has Mold Breaker)
  let sturdyTriggered = false;
  const wasFullHp = defender.currentHp >= defender.maxHp;
  let appliedDamage = result.damage;
  if (
    wasFullHp &&
    appliedDamage >= defender.currentHp &&
    defAbility.abilityId === 'sturdy' &&
    atkAbility.abilityId !== 'mold_breaker' &&
    defender.maxHp > 1
  ) {
    appliedDamage = defender.currentHp - 1;
    sturdyTriggered = true;
  }

  // False Swipe: official rule — always leaves target with at least 1 HP
  if (move.id === 'false_swipe' && appliedDamage >= defender.currentHp && defender.currentHp > 0) {
    appliedDamage = Math.max(0, defender.currentHp - 1);
  }

  defender.currentHp = Math.max(0, defender.currentHp - appliedDamage);
  const critText = result.isCritical ? ' Acerto Crítico!' : '';
  const effText =
    result.effectiveness >= 2
      ? ' É super efetivo!'
      : result.effectiveness < 1
        ? ' Não é muito efetivo...'
        : '';

  collector.push(
    {
      kind: 'hit',
      actor: actorSide,
      target: targetSide,
      moveName: move.name,
      moveType: move.type,
      moveCategory: move.category,
      damage: appliedDamage,
      effectiveness: result.effectiveness,
      isCritical: result.isCritical,
      text: `Causou ${appliedDamage} de dano!${critText}${effText}`,
      durationMs: 680,
    },
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex
  );

  if (sturdyTriggered) {
    collector.push(
      {
        kind: 'message',
        actor: targetSide,
        target: targetSide,
        text: `${defLabel} resistiu com 1 HP graças à habilidade Sturdy!`,
        durationMs: 660,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
  }

  // Official rule: Fire-type damaging hit instantly thaws a frozen defender!
  if (defender.currentHp > 0 && defender.status === 'freeze' && move.type === 'fire') {
    defender.status = 'none';
    collector.push(
      {
        kind: 'status_cure',
        actor: actorSide,
        target: targetSide,
        status: 'freeze',
        text: `O calor descongelou ${defLabel}!`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
  }

  // Drain moves (Absorb / Mega Drain / Giga Drain / Drain Punch)
  if (move.drainRatio && move.drainRatio > 0 && appliedDamage > 0 && attacker.currentHp > 0) {
    const heal = Math.max(1, Math.floor(appliedDamage * move.drainRatio));
    const before = attacker.currentHp;
    attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
    const actualHeal = attacker.currentHp - before;
    if (actualHeal > 0) {
      collector.push(
        {
          kind: 'drain',
          actor: actorSide,
          target: actorSide,
          healAmount: actualHeal,
          text: `${atkLabel} drenou ${actualHeal} HP!`,
          durationMs: 600,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    }
  }

  // Official Recoil Damage (blocked by Rock Head & Magic Guard)
  if (
    move.recoilRatio &&
    move.recoilRatio > 0 &&
    appliedDamage > 0 &&
    attacker.currentHp > 0 &&
    atkAbility.abilityId !== 'rock_head' &&
    atkAbility.abilityId !== 'magic_guard'
  ) {
    const recoilDmg = Math.max(1, Math.floor(appliedDamage * move.recoilRatio));
    attacker.currentHp = Math.max(0, attacker.currentHp - recoilDmg);
    collector.push(
      {
        kind: 'status_tick',
        actor: actorSide,
        target: actorSide,
        damage: recoilDmg,
        text: `${atkLabel} sofreu ${recoilDmg} de dano de recuo!`,
        durationMs: 600,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
  }

  // Contact triggers (Long Reach avoids physical contact)
  const madeContact = Boolean(move.isContact) && atkAbility.abilityId !== 'long_reach';
  if (madeContact && attacker.currentHp > 0) {
    // Rough Skin: 1/8 attacker MaxHP
    if (defAbility.abilityId === 'rough_skin' && atkAbility.abilityId !== 'magic_guard') {
      const chip = Math.max(1, Math.floor(attacker.maxHp / 8));
      attacker.currentHp = Math.max(0, attacker.currentHp - chip);
      collector.push(
        {
          kind: 'status_tick',
          actor: targetSide,
          target: actorSide,
          damage: chip,
          text: `Rough Skin de ${defLabel} causou ${chip} de dano em ${atkLabel}!`,
          durationMs: 600,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    }

    // Aftermath: 1/4 attacker MaxHP when defender faints from contact (blocked by Damp)
    if (
      defender.currentHp <= 0 &&
      defAbility.abilityId === 'aftermath' &&
      atkAbility.abilityId !== 'damp' &&
      atkAbility.abilityId !== 'magic_guard' &&
      attacker.currentHp > 0
    ) {
      const chip = Math.max(1, Math.floor(attacker.maxHp / 4));
      attacker.currentHp = Math.max(0, attacker.currentHp - chip);
      collector.push(
        {
          kind: 'status_tick',
          actor: targetSide,
          target: actorSide,
          damage: chip,
          text: `Aftermath de ${defLabel} causou ${chip} de dano em ${atkLabel}!`,
          durationMs: 620,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    }

    // Defensive Contact Status Abilities: Static / Poison Point / Flame Body (30%)
    if (attacker.currentHp > 0) {
      const contactStatus: Exclude<StatusCondition, 'none'> | null =
        defAbility.abilityId === 'static'
          ? 'paralysis'
          : defAbility.abilityId === 'poison_point'
            ? 'poison'
            : defAbility.abilityId === 'flame_body'
              ? 'burn'
              : null;
      if (contactStatus && rng() < 0.3) {
        const check = canInflictStatus(
          contactStatus,
          atkSpecies.types,
          attacker.status,
          atkAbility.abilityId,
          effectiveWeather
        );
        if (check.ok) {
          attacker.status = contactStatus;
          const meta = STATUS_META_PT[contactStatus];
          collector.push(
            {
              kind: 'status_inflict',
              actor: targetSide,
              target: actorSide,
              status: contactStatus,
              text: `${defAbility.def.name} de ${defLabel} deixou ${atkLabel} ${meta.pastParticiple}!`,
              durationMs: 680,
            },
            party,
            activePlayerIndex,
            enemies,
            activeEnemyIndex
          );
        }
      }
    }

    // Offensive Contact Ability: Poison Touch (30% poison unless Shield Dust)
    if (
      defender.currentHp > 0 &&
      atkAbility.abilityId === 'poison_touch' &&
      defAbility.abilityId !== 'shield_dust' &&
      rng() < 0.3
    ) {
      const check = canInflictStatus(
        'poison',
        defSpecies.types,
        defender.status,
        defAbility.abilityId,
        effectiveWeather
      );
      if (check.ok) {
        defender.status = 'poison';
        collector.push(
          {
            kind: 'status_inflict',
            actor: actorSide,
            target: targetSide,
            status: 'poison',
            text: `Poison Touch de ${atkLabel} envenenou ${defLabel}!`,
            durationMs: 680,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      }
    }
  }

  // Justified: +1 Atk when hit by a Dark-type move
  if (defender.currentHp > 0 && defAbility.abilityId === 'justified' && move.type === 'dark') {
    applyStageChangeWithAbilities({
      targetSide,
      stat: 'atk',
      rawDelta: 1,
      causedByOpponent: false,
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex,
      field,
      collector,
      reasonPrefix: 'Justified ativou!',
    });
  }

  // Secondary status effect chance (suppressed by Sheer Force or Shield Dust)
  if (
    defender.currentHp > 0 &&
    move.statusEffect &&
    !result.sheerForceBoosted &&
    (defAbility.abilityId !== 'shield_dust' || atkAbility.abilityId === 'mold_breaker')
  ) {
    const check = canInflictStatus(
      move.statusEffect.condition,
      defSpecies.types,
      defender.status,
      defAbility.abilityId,
      effectiveWeather
    );
    if (check.ok && rng() < move.statusEffect.chance) {
      defender.status = move.statusEffect.condition;
      if (move.statusEffect.condition === 'sleep') {
        defender.sleepTurns = 1 + Math.floor(rng() * 3);
      }
      const meta = STATUS_META_PT[move.statusEffect.condition];
      collector.push(
        {
          kind: 'status_inflict',
          actor: actorSide,
          target: targetSide,
          status: move.statusEffect.condition,
          text: `${defLabel} ficou ${meta.pastParticiple}!`,
          durationMs: 740,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    }
  }

  // Secondary Stat Changes (Close Combat self-drops, Crunch Def drop, Meteor Mash Atk raise, etc.)
  if (move.statChanges && move.statChanges.length > 0) {
    for (const sc of move.statChanges) {
      if (result.sheerForceBoosted && (sc.target === 'opponent' || sc.stages > 0)) {
        continue;
      }
      if (sc.target === 'opponent') {
        if (defender.currentHp <= 0) continue;
        if (
          defAbility.abilityId === 'shield_dust' &&
          atkAbility.abilityId !== 'mold_breaker' &&
          sc.chance < 1
        ) {
          continue;
        }
      } else if (attacker.currentHp <= 0) {
        continue;
      }
      if (rng() < sc.chance) {
        applyStageChangeWithAbilities({
          targetSide: sc.target === 'self' ? actorSide : targetSide,
          stat: sc.stat,
          rawDelta: sc.stages,
          causedByOpponent: sc.target === 'opponent',
          attackerAbilityId: atkAbility.abilityId,
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex,
          field,
          collector,
        });
      }
    }
  }

  // Secondary Flinch chance (only when moving first and defender survives; blocked by Inner Focus / Shield Dust / Sheer Force)
  let defenderFlinched = false;
  if (
    !attackerMovedSecond &&
    defender.currentHp > 0 &&
    move.flinchChance &&
    move.flinchChance > 0 &&
    !result.sheerForceBoosted &&
    (defAbility.abilityId !== 'shield_dust' || atkAbility.abilityId === 'mold_breaker')
  ) {
    if (rng() < move.flinchChance) {
      if (defAbility.abilityId === 'inner_focus' && atkAbility.abilityId !== 'mold_breaker') {
        // Inner Focus blocks flinch silently/cleanly
      } else {
        defenderFlinched = true;
        if (defAbility.abilityId === 'steadfast') {
          applyStageChangeWithAbilities({
            targetSide,
            stat: 'spe',
            rawDelta: 1,
            causedByOpponent: false,
            party,
            activePlayerIndex,
            enemies,
            activeEnemyIndex,
            field,
            collector,
            reasonPrefix: 'Steadfast ativou!',
          });
        }
      }
    }
  }

  // Moxie: +1 Atk on knocking out an opponent
  if (defender.currentHp <= 0 && attacker.currentHp > 0 && atkAbility.abilityId === 'moxie') {
    applyStageChangeWithAbilities({
      targetSide: actorSide,
      stat: 'atk',
      rawDelta: 1,
      causedByOpponent: false,
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex,
      field,
      collector,
      reasonPrefix: 'Moxie ativou!',
    });
  }

  return { defenderFainted: defender.currentHp <= 0, defenderFlinched };
}

function applyEndOfTurnEffects(params: {
  side: 'player' | 'enemy';
  party: PokemonInstance[];
  activePlayerIndex: number;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  field: BattleFieldContext;
  collector: StepCollector;
  rng?: RngFn;
}): { fainted: boolean } {
  const {
    side,
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex,
    field,
    collector,
    rng = Math.random,
  } = params;
  const pk = side === 'player' ? party[activePlayerIndex] : enemies[activeEnemyIndex];
  const other = side === 'player' ? enemies[activeEnemyIndex] : party[activePlayerIndex];
  if (!pk || pk.currentHp <= 0) return { fainted: true };

  const species = SPECIES_BY_SLUG[pk.speciesSlug];
  const ability = resolvePokemonAbility(pk);
  const otherAbility = other ? resolvePokemonAbility(other) : undefined;
  const effectiveWeather = getEffectiveWeather(
    field.weather,
    ability.abilityId,
    otherAbility?.abilityId
  );
  const label = side === 'player' ? pk.nickname : `${pk.nickname} inimigo`;

  // 1. Hydration: cures any status condition in Rain
  if (pk.status !== 'none' && ability.abilityId === 'hydration' && effectiveWeather === 'rain') {
    const cured = pk.status;
    pk.status = 'none';
    pk.sleepTurns = 0;
    collector.push(
      {
        kind: 'status_cure',
        actor: side,
        target: side,
        status: cured,
        text: `Hydration sob a chuva curou o status de ${label}!`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
  }

  // 2. Shed Skin: 30% chance to cure status at end of turn
  if (pk.status !== 'none' && ability.abilityId === 'shed_skin' && rng() < 0.3) {
    const cured = pk.status;
    pk.status = 'none';
    pk.sleepTurns = 0;
    collector.push(
      {
        kind: 'status_cure',
        actor: side,
        target: side,
        status: cured,
        text: `Shed Skin curou o status de ${label}!`,
        durationMs: 620,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
  }

  // 3. Burn / Poison status damage (respects Magic Guard & Heatproof)
  const chip = getStatusEndOfTurnDamage(pk.status, pk.maxHp, ability.abilityId);
  if (chip > 0) {
    pk.currentHp = Math.max(0, pk.currentHp - chip);
    const reason = pk.status === 'burn' ? 'queimadura' : 'veneno';
    collector.push(
      {
        kind: 'status_tick',
        actor: side,
        target: side,
        status: pk.status,
        damage: chip,
        text: `${label} sofreu ${chip} de dano por ${reason}!`,
        durationMs: 660,
      },
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex
    );
    if (pk.currentHp <= 0) return { fainted: true };
  }

  // 4. Official Weather End-of-Turn Chip & Weather-Gated Healing/Drain Abilities
  if (effectiveWeather === 'sandstorm' && species) {
    const immune =
      species.types.includes('rock') ||
      species.types.includes('ground') ||
      species.types.includes('steel') ||
      ability.abilityId === 'magic_guard' ||
      ability.abilityId === 'sand_veil';
    if (!immune) {
      const sandDmg = Math.max(1, Math.floor(pk.maxHp / 16));
      pk.currentHp = Math.max(0, pk.currentHp - sandDmg);
      collector.push(
        {
          kind: 'status_tick',
          actor: side,
          target: side,
          damage: sandDmg,
          text: `A Tempestade de Areia causou ${sandDmg} de dano em ${label}!`,
          durationMs: 620,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
      if (pk.currentHp <= 0) return { fainted: true };
    }
  } else if (effectiveWeather === 'hail' && species) {
    if (ability.abilityId === 'ice_body') {
      if (pk.currentHp < pk.maxHp) {
        const heal = Math.max(1, Math.floor(pk.maxHp / 16));
        const before = pk.currentHp;
        pk.currentHp = Math.min(pk.maxHp, pk.currentHp + heal);
        const actual = pk.currentHp - before;
        if (actual > 0) {
          collector.push(
            {
              kind: 'heal',
              actor: side,
              target: side,
              healAmount: actual,
              text: `Ice Body recuperou ${actual} HP de ${label} na Nevasca!`,
              durationMs: 580,
            },
            party,
            activePlayerIndex,
            enemies,
            activeEnemyIndex
          );
        }
      }
    } else {
      const immune =
        species.types.includes('ice') ||
        ability.abilityId === 'magic_guard' ||
        ability.abilityId === 'snow_cloak';
      if (!immune) {
        const hailDmg = Math.max(1, Math.floor(pk.maxHp / 16));
        pk.currentHp = Math.max(0, pk.currentHp - hailDmg);
        collector.push(
          {
            kind: 'status_tick',
            actor: side,
            target: side,
            damage: hailDmg,
            text: `A Nevasca causou ${hailDmg} de dano em ${label}!`,
            durationMs: 620,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
        if (pk.currentHp <= 0) return { fainted: true };
      }
    }
  } else if (effectiveWeather === 'rain') {
    if (ability.abilityId === 'rain_dish' && pk.currentHp < pk.maxHp) {
      const heal = Math.max(1, Math.floor(pk.maxHp / 16));
      const before = pk.currentHp;
      pk.currentHp = Math.min(pk.maxHp, pk.currentHp + heal);
      const actual = pk.currentHp - before;
      if (actual > 0) {
        collector.push(
          {
            kind: 'heal',
            actor: side,
            target: side,
            healAmount: actual,
            text: `Rain Dish recuperou ${actual} HP de ${label}!`,
            durationMs: 580,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      }
    } else if (ability.abilityId === 'dry_skin' && pk.currentHp < pk.maxHp) {
      const heal = Math.max(1, Math.floor(pk.maxHp / 8));
      const before = pk.currentHp;
      pk.currentHp = Math.min(pk.maxHp, pk.currentHp + heal);
      const actual = pk.currentHp - before;
      if (actual > 0) {
        collector.push(
          {
            kind: 'heal',
            actor: side,
            target: side,
            healAmount: actual,
            text: `Dry Skin recuperou ${actual} HP de ${label} sob a chuva!`,
            durationMs: 580,
          },
          party,
          activePlayerIndex,
          enemies,
          activeEnemyIndex
        );
      }
    }
  } else if (effectiveWeather === 'sun') {
    if (ability.abilityId === 'dry_skin' || ability.abilityId === 'solar_power') {
      const sunDmg = Math.max(1, Math.floor(pk.maxHp / 8));
      pk.currentHp = Math.max(0, pk.currentHp - sunDmg);
      collector.push(
        {
          kind: 'status_tick',
          actor: side,
          target: side,
          damage: sunDmg,
          text: `${ability.def.name} causou ${sunDmg} de dano em ${label} sob o Sol Intenso!`,
          durationMs: 600,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
      if (pk.currentHp <= 0) return { fainted: true };
    }
  }

  // 5. End-of-Turn Stat Abilities: Speed Boost & Moody
  if (ability.abilityId === 'speed_boost') {
    applyStageChangeWithAbilities({
      targetSide: side,
      stat: 'spe',
      rawDelta: 1,
      causedByOpponent: false,
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex,
      field,
      collector,
      reasonPrefix: 'Speed Boost!',
    });
  } else if (ability.abilityId === 'moody') {
    const raiseIdx = Math.floor(rng() * ALL_STAGE_STATS.length) % ALL_STAGE_STATS.length;
    const raiseStat = ALL_STAGE_STATS[raiseIdx];
    const remaining = ALL_STAGE_STATS.filter((s) => s !== raiseStat);
    const dropStat = remaining[Math.floor(rng() * remaining.length) % remaining.length];
    applyStageChangeWithAbilities({
      targetSide: side,
      stat: raiseStat,
      rawDelta: 2,
      causedByOpponent: false,
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex,
      field,
      collector,
      reasonPrefix: 'Moody!',
    });
    applyStageChangeWithAbilities({
      targetSide: side,
      stat: dropStat,
      rawDelta: -1,
      causedByOpponent: false,
      party,
      activePlayerIndex,
      enemies,
      activeEnemyIndex,
      field,
      collector,
      reasonPrefix: 'Moody!',
    });
  }

  return { fainted: pk.currentHp <= 0 };
}

function tickWeatherDuration(
  field: BattleFieldContext,
  party: PokemonInstance[],
  activePlayerIndex: number,
  enemies: PokemonInstance[],
  activeEnemyIndex: number,
  collector: StepCollector
): void {
  if (field.weather !== 'none' && field.weatherTurns > 0) {
    field.weatherTurns -= 1;
    if (field.weatherTurns <= 0) {
      const endedName = WEATHER_META_PT[field.weather].name;
      field.weather = 'none';
      field.weatherTurns = 0;
      collector.push(
        {
          kind: 'message',
          actor: 'player',
          text: `${endedName} dissipou-se!`,
          durationMs: 560,
        },
        party,
        activePlayerIndex,
        enemies,
        activeEnemyIndex
      );
    }
  }
}

function handleEnemyFainted(
  state: TurnBattleState,
  party: PokemonInstance[],
  enemies: PokemonInstance[],
  movePp: Record<string, Record<string, number>>,
  field: BattleFieldContext,
  collector: StepCollector,
  rng: RngFn
): TurnBattleState {
  const defeatedEnemy = enemies[state.activeEnemyIndex];
  const defSpecies = SPECIES_BY_SLUG[defeatedEnemy.speciesSlug];
  collector.push(
    {
      kind: 'faint',
      actor: 'enemy',
      target: 'enemy',
      text: `${defeatedEnemy.nickname} inimigo desmaiou!`,
      durationMs: 740,
    },
    party,
    state.activePlayerIndex,
    enemies,
    state.activeEnemyIndex
  );

  const defeatedEnemySlugs = [...state.defeatedEnemySlugs, defeatedEnemy.speciesSlug];
  const evolvedSlugs = [...state.evolvedSlugs];
  const evolutionEvents = [...state.evolutionEvents];

  // Award official Trainer EXP (1.5x trainer bonus)
  const activePlayer = party[state.activePlayerIndex];
  if (activePlayer && activePlayer.currentHp > 0 && defSpecies) {
    const res = awardExpAndEvs({
      pokemon: activePlayer,
      defeatedSpecies: defSpecies,
      defeatedLevel: defeatedEnemy.level,
      bonusMultiplier: 1.5,
    });
    party[state.activePlayerIndex] = res.updated;
    collector.push(
      {
        kind: 'exp',
        actor: 'player',
        target: 'player',
        text: `${activePlayer.nickname} ganhou ${res.expGained} EXP!`,
        durationMs: 600,
      },
      party,
      state.activePlayerIndex,
      enemies,
      state.activeEnemyIndex
    );

    if (res.leveledUp) {
      const ppMap = { ...(movePp[res.updated.uid] ?? {}) };
      for (const m of res.updated.moves) {
        if (ppMap[m] === undefined) ppMap[m] = MOVES[m]?.pp ?? 20;
      }
      movePp[res.updated.uid] = ppMap;
      collector.push(
        {
          kind: 'level_up',
          actor: 'player',
          target: 'player',
          text: `${res.updated.nickname} subiu para o Nv. ${res.updated.level}!`,
          durationMs: 760,
        },
        party,
        state.activePlayerIndex,
        enemies,
        state.activeEnemyIndex
      );
    }

    if (res.evolvedFrom && res.evolvedTo) {
      evolvedSlugs.push(res.evolvedTo.slug);
      evolutionEvents.push({
        oldSlug: res.evolvedFrom.slug,
        oldName: res.evolvedFrom.name,
        newSlug: res.evolvedTo.slug,
        newName: res.evolvedTo.name,
        isShiny: res.updated.isShiny,
        level: res.updated.level,
      });
      collector.push(
        {
          kind: 'evolve',
          actor: 'player',
          target: 'player',
          text: `${res.evolvedFrom.name} evoluiu para ${res.evolvedTo.name}!`,
          durationMs: 880,
        },
        party,
        state.activePlayerIndex,
        enemies,
        state.activeEnemyIndex
      );
    }
  }

  // Next opponent Pokémon
  const nextEnemyIdx = enemies.findIndex((p, idx) => idx > state.activeEnemyIndex && p.currentHp > 0);
  if (nextEnemyIdx !== -1) {
    const incoming = enemies[nextEnemyIdx];
    const seen = state.seenEnemySlugs.includes(incoming.speciesSlug)
      ? state.seenEnemySlugs
      : [...state.seenEnemySlugs, incoming.speciesSlug];
    field.enemyStages = createEmptyStatStages();
    field.enemyFlashFire = false;
    collector.push(
      {
        kind: 'send_out',
        actor: 'enemy',
        target: 'enemy',
        text: `${state.def.name} enviou ${incoming.nickname} (Nv. ${incoming.level})!`,
        durationMs: 720,
      },
      party,
      state.activePlayerIndex,
      enemies,
      nextEnemyIdx
    );
    triggerEntryAbility({
      side: 'enemy',
      party,
      activePlayerIndex: state.activePlayerIndex,
      enemies,
      activeEnemyIndex: nextEnemyIdx,
      field,
      collector,
    });
    return {
      ...state,
      playerParty: party,
      enemyTeam: enemies,
      activeEnemyIndex: nextEnemyIdx,
      movePp,
      seenEnemySlugs: seen,
      defeatedEnemySlugs,
      evolvedSlugs,
      evolutionEvents,
      weather: field.weather,
      weatherTurns: field.weatherTurns,
      playerStages: { ...field.playerStages },
      enemyStages: { ...field.enemyStages },
      playerFlashFire: field.playerFlashFire,
      enemyFlashFire: field.enemyFlashFire,
      phase: party[state.activePlayerIndex].currentHp <= 0 ? 'force_switch' : 'choose_action',
    };
  }

  // Victory!
  const reward: BattleRewardSummary = {
    pokegold: state.def.rewardGold,
  };
  if (state.def.kind === 'gym_leader' && state.def.gymId) {
    const gym = getGymById(state.def.gymId);
    reward.badgeName = gym?.badgeName ?? state.def.badgeName;
    reward.trainerPointsDelta = gym?.isChampion ? 3 : 1;
    const gymType = gym?.type ?? state.def.gymType;
    if (gymType) {
      reward.tm = rollRandomTmForGymType(gymType, rng);
    }
    if (gym?.unlocksRouteId) {
      reward.unlockedRouteName = getRouteById(gym.unlocksRouteId).name;
    }
  } else if (state.def.kind === 'route_trainer' && state.def.routeId) {
    const route = getRouteById(state.def.routeId);
    if (route.unlocksRouteId) {
      reward.unlockedRouteName = getRouteById(route.unlocksRouteId).name;
    }
    if (route.unlocksGymId) {
      reward.unlockedGymName = getGymById(route.unlocksGymId)?.name;
    }
  }

  collector.push(
    {
      kind: 'message',
      actor: 'player',
      text: `Vitória! Você derrotou ${state.def.title} ${state.def.name} e ganhou ${state.def.rewardGold}₽!`,
      durationMs: 740,
    },
    party,
    state.activePlayerIndex,
    enemies,
    state.activeEnemyIndex
  );
  if (reward.badgeName) {
    collector.push(
      {
        kind: 'level_up',
        actor: 'player',
        text: `Você conquistou ${state.def.isChampion ? 'o' : 'a'} ${reward.badgeName}!`,
        durationMs: 720,
      },
      party,
      state.activePlayerIndex,
      enemies,
      state.activeEnemyIndex
    );
  }
  if (reward.tm) {
    const tmMoveName = MOVES[reward.tm.moveId]?.name ?? reward.tm.moveId;
    collector.push(
      {
        kind: 'message',
        actor: 'player',
        text: `Recompensa: ${reward.tm.code} (${tmMoveName}) [${reward.tm.genLabel}]!`,
        durationMs: 740,
      },
      party,
      state.activePlayerIndex,
      enemies,
      state.activeEnemyIndex
    );
  }

  return {
    ...state,
    playerParty: party,
    enemyTeam: enemies,
    movePp,
    defeatedEnemySlugs,
    evolvedSlugs,
    evolutionEvents,
    weather: field.weather,
    weatherTurns: field.weatherTurns,
    playerStages: { ...field.playerStages },
    enemyStages: { ...field.enemyStages },
    playerFlashFire: field.playerFlashFire,
    enemyFlashFire: field.enemyFlashFire,
    phase: 'victory',
    rewardSummary: reward,
  };
}

function finalizeTurnPhase(
  state: TurnBattleState,
  field: BattleFieldContext,
  collector: StepCollector
): TurnBattleState {
  const synced: TurnBattleState = {
    ...state,
    weather: field.weather,
    weatherTurns: field.weatherTurns,
    playerStages: { ...field.playerStages },
    enemyStages: { ...field.enemyStages },
    playerFlashFire: field.playerFlashFire,
    enemyFlashFire: field.enemyFlashFire,
  };

  if (synced.phase === 'victory' || synced.phase === 'defeat' || synced.phase === 'forfeit') {
    return {
      ...synced,
      turnNumber: synced.turnNumber + 1,
      log: [...synced.log, ...collector.events].slice(-60),
      lastTurnEvents: collector.events,
      lastTurnSteps: collector.steps,
    };
  }

  const activePlayer = synced.playerParty[synced.activePlayerIndex];
  let nextPhase: BattlePhase = synced.phase;
  if (activePlayer.currentHp <= 0) {
    const hasHealthyAlly = synced.playerParty.some((p) => p.currentHp > 0);
    if (hasHealthyAlly) {
      collector.push(
        {
          kind: 'faint',
          actor: 'player',
          target: 'player',
          text: `${activePlayer.nickname} desmaiou! Escolha o próximo Pokémon.`,
          durationMs: 760,
        },
        synced.playerParty,
        synced.activePlayerIndex,
        synced.enemyTeam,
        synced.activeEnemyIndex
      );
      nextPhase = 'force_switch';
    } else {
      collector.push(
        {
          kind: 'faint',
          actor: 'player',
          target: 'player',
          text: `${activePlayer.nickname} desmaiou! Toda sua equipe ficou fora de combate.`,
          durationMs: 820,
        },
        synced.playerParty,
        synced.activePlayerIndex,
        synced.enemyTeam,
        synced.activeEnemyIndex
      );
      nextPhase = 'defeat';
    }
  } else {
    nextPhase = 'choose_action';
  }

  return {
    ...synced,
    phase: nextPhase,
    turnNumber: synced.turnNumber + 1,
    log: [...synced.log, ...collector.events].slice(-60),
    lastTurnEvents: collector.events,
    lastTurnSteps: collector.steps,
  };
}

function makeFieldFromState(state: TurnBattleState): BattleFieldContext {
  return {
    weather: state.weather ?? 'none',
    weatherTurns: state.weatherTurns ?? 0,
    playerStages: state.playerStages ? { ...state.playerStages } : createEmptyStatStages(),
    enemyStages: state.enemyStages ? { ...state.enemyStages } : createEmptyStatStages(),
    playerFlashFire: Boolean(state.playerFlashFire),
    enemyFlashFire: Boolean(state.enemyFlashFire),
  };
}

export function executePlayerMoveTurn(
  state: TurnBattleState,
  moveId: string,
  rng: RngFn = Math.random
): TurnBattleState {
  if (state.phase !== 'choose_action') return state;

  const field = makeFieldFromState(state);
  const collector = createCollector(field);
  const nextMovePp: Record<string, Record<string, number>> = {};
  for (const [uid, map] of Object.entries(state.movePp)) {
    nextMovePp[uid] = { ...map };
  }

  const nextParty = state.playerParty.map(clonePokemon);
  const nextEnemies = state.enemyTeam.map(clonePokemon);
  const player = nextParty[state.activePlayerIndex];
  const enemy = nextEnemies[state.activeEnemyIndex];

  const playerSpecies = SPECIES_BY_SLUG[player.speciesSlug];
  const enemySpecies = SPECIES_BY_SLUG[enemy.speciesSlug];
  const playerMove = MOVES[moveId] ?? MOVES[player.moves[0]] ?? MOVES.tackle;
  const enemyMove = chooseEnemyMove(enemy, enemySpecies, player, playerSpecies, rng, field.weather);

  // Official turn order: Priority (incl. Prankster) -> Effective Speed (stages + weather ability + paralysis) -> Coin flip
  const pPriority = getEffectivePriority(playerMove, player);
  const ePriority = getEffectivePriority(enemyMove, enemy);
  const effectiveWeather = getEffectiveWeather(
    field.weather,
    resolvePokemonAbility(player).abilityId,
    resolvePokemonAbility(enemy).abilityId
  );

  let playerFirst = true;
  if (pPriority !== ePriority) {
    playerFirst = pPriority > ePriority;
  } else {
    const pSpe = getEffectiveSpeed(player, playerSpecies, field.playerStages, effectiveWeather);
    const eSpe = getEffectiveSpeed(enemy, enemySpecies, field.enemyStages, effectiveWeather);
    playerFirst = pSpe === eSpe ? rng() < 0.5 : pSpe > eSpe;
  }

  let workingState: TurnBattleState = {
    ...state,
    playerParty: nextParty,
    enemyTeam: nextEnemies,
    movePp: nextMovePp,
  };

  if (playerFirst) {
    const hit1 = resolveSingleAttack({
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      move: playerMove,
      isPlayerAttacking: true,
      attackerMovedSecond: false,
      movePp: nextMovePp,
      field,
      collector,
      rng,
    });

    if (hit1.defenderFainted) {
      workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, field, collector, rng);
      return finalizeTurnPhase(workingState, field, collector);
    }

    if (hit1.defenderFlinched) {
      collector.push(
        {
          kind: 'status_blocked',
          actor: 'enemy',
          target: 'enemy',
          text: `${enemy.nickname} inimigo recuou e não conseguiu atacar!`,
          durationMs: 680,
        },
        nextParty,
        workingState.activePlayerIndex,
        nextEnemies,
        workingState.activeEnemyIndex
      );
    } else if (nextParty[workingState.activePlayerIndex].currentHp > 0) {
      resolveSingleAttack({
        party: nextParty,
        activePlayerIndex: workingState.activePlayerIndex,
        enemies: nextEnemies,
        activeEnemyIndex: workingState.activeEnemyIndex,
        move: enemyMove,
        isPlayerAttacking: false,
        attackerMovedSecond: true,
        movePp: nextMovePp,
        field,
        collector,
        rng,
      });
    }
  } else {
    const hit1 = resolveSingleAttack({
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      move: enemyMove,
      isPlayerAttacking: false,
      attackerMovedSecond: false,
      movePp: nextMovePp,
      field,
      collector,
      rng,
    });

    if (nextEnemies[workingState.activeEnemyIndex].currentHp <= 0) {
      workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, field, collector, rng);
      return finalizeTurnPhase(workingState, field, collector);
    }

    if (!hit1.defenderFainted) {
      if (hit1.defenderFlinched) {
        collector.push(
          {
            kind: 'status_blocked',
            actor: 'player',
            target: 'player',
            text: `${player.nickname} recuou e não conseguiu atacar!`,
            durationMs: 680,
          },
          nextParty,
          workingState.activePlayerIndex,
          nextEnemies,
          workingState.activeEnemyIndex
        );
      } else {
        const hit2 = resolveSingleAttack({
          party: nextParty,
          activePlayerIndex: workingState.activePlayerIndex,
          enemies: nextEnemies,
          activeEnemyIndex: workingState.activeEnemyIndex,
          move: playerMove,
          isPlayerAttacking: true,
          attackerMovedSecond: true,
          movePp: nextMovePp,
          field,
          collector,
          rng,
        });

        if (hit2.defenderFainted) {
          workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, field, collector, rng);
          return finalizeTurnPhase(workingState, field, collector);
        }
      }
    }
  }

  // End-of-turn Status, Weather, and Ability effects
  if (nextParty[workingState.activePlayerIndex].currentHp > 0) {
    applyEndOfTurnEffects({
      side: 'player',
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      field,
      collector,
      rng,
    });
  }
  if (nextEnemies[workingState.activeEnemyIndex].currentHp > 0) {
    const eTick = applyEndOfTurnEffects({
      side: 'enemy',
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      field,
      collector,
      rng,
    });
    if (eTick.fainted) {
      workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, field, collector, rng);
    }
  }

  if (workingState.phase !== 'victory') {
    tickWeatherDuration(
      field,
      nextParty,
      workingState.activePlayerIndex,
      nextEnemies,
      workingState.activeEnemyIndex,
      collector
    );
  }

  return finalizeTurnPhase(workingState, field, collector);
}

export function executePlayerItemTurn(
  state: TurnBattleState,
  itemId: BattleItemId,
  targetPartyIndex: number,
  rng: RngFn = Math.random
): TurnBattleState {
  if (state.phase !== 'choose_action') return state;
  if ((state.bagItems[itemId] ?? 0) <= 0) return state;

  const target = state.playerParty[targetPartyIndex];
  const item = BATTLE_ITEMS[itemId];
  if (!target || !item) return state;

  if (item.reviveRatio) {
    if (target.currentHp > 0) return state;
  } else {
    if (target.currentHp <= 0) return state;
    if ((item.healAmount || item.fullHealHp) && target.currentHp >= target.maxHp) return state;
    if (item.cureStatus && target.status === 'none') return state;
  }

  const field = makeFieldFromState(state);
  const collector = createCollector(field);
  const nextParty = state.playerParty.map(clonePokemon);
  const nextEnemies = state.enemyTeam.map(clonePokemon);
  const nextBag = { ...state.bagItems, [itemId]: state.bagItems[itemId] - 1 };
  const nextMovePp: Record<string, Record<string, number>> = {};
  for (const [uid, map] of Object.entries(state.movePp)) {
    nextMovePp[uid] = { ...map };
  }

  const healed = nextParty[targetPartyIndex];
  if (item.reviveRatio) {
    healed.currentHp = Math.max(1, Math.floor(healed.maxHp * item.reviveRatio));
    healed.status = 'none';
    healed.sleepTurns = 0;
    collector.push(
      {
        kind: 'heal',
        actor: 'player',
        target: 'player',
        healAmount: healed.currentHp,
        text: `Você usou ${item.name} em ${healed.nickname}! Ele recuperou a consciência!`,
        durationMs: 700,
      },
      nextParty,
      state.activePlayerIndex,
      nextEnemies,
      state.activeEnemyIndex
    );
  } else if (item.cureStatus) {
    const curedStatus = healed.status;
    healed.status = 'none';
    healed.sleepTurns = 0;
    collector.push(
      {
        kind: 'status_cure',
        actor: 'player',
        target: 'player',
        status: curedStatus,
        text: `Você usou ${item.name}! ${healed.nickname} foi curado de status!`,
        durationMs: 680,
      },
      nextParty,
      state.activePlayerIndex,
      nextEnemies,
      state.activeEnemyIndex
    );
  } else if (item.fullHealHp || item.healAmount) {
    const before = healed.currentHp;
    healed.currentHp = item.fullHealHp
      ? healed.maxHp
      : Math.min(healed.maxHp, healed.currentHp + (item.healAmount ?? 0));
    const diff = healed.currentHp - before;
    collector.push(
      {
        kind: 'heal',
        actor: 'player',
        target: 'player',
        healAmount: diff,
        text: `Você usou ${item.name} em ${healed.nickname} (+${diff} HP)!`,
        durationMs: 660,
      },
      nextParty,
      state.activePlayerIndex,
      nextEnemies,
      state.activeEnemyIndex
    );
  }

  // Opponent takes their turn
  const activePlayer = nextParty[state.activePlayerIndex];
  const activeEnemy = nextEnemies[state.activeEnemyIndex];
  const pSpecies = SPECIES_BY_SLUG[activePlayer.speciesSlug];
  const eSpecies = SPECIES_BY_SLUG[activeEnemy.speciesSlug];
  const enemyMove = chooseEnemyMove(activeEnemy, eSpecies, activePlayer, pSpecies, rng, field.weather);

  resolveSingleAttack({
    party: nextParty,
    activePlayerIndex: state.activePlayerIndex,
    enemies: nextEnemies,
    activeEnemyIndex: state.activeEnemyIndex,
    move: enemyMove,
    isPlayerAttacking: false,
    attackerMovedSecond: true,
    movePp: nextMovePp,
    field,
    collector,
    rng,
  });

  let working: TurnBattleState = {
    ...state,
    playerParty: nextParty,
    enemyTeam: nextEnemies,
    bagItems: nextBag,
    movePp: nextMovePp,
  };

  if (nextParty[working.activePlayerIndex].currentHp > 0) {
    applyEndOfTurnEffects({
      side: 'player',
      party: nextParty,
      activePlayerIndex: working.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: working.activeEnemyIndex,
      field,
      collector,
      rng,
    });
  }
  if (nextEnemies[working.activeEnemyIndex].currentHp > 0) {
    const eTick = applyEndOfTurnEffects({
      side: 'enemy',
      party: nextParty,
      activePlayerIndex: working.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: working.activeEnemyIndex,
      field,
      collector,
      rng,
    });
    if (eTick.fainted) {
      working = handleEnemyFainted(working, nextParty, nextEnemies, nextMovePp, field, collector, rng);
    }
  }

  if (working.phase !== 'victory') {
    tickWeatherDuration(
      field,
      nextParty,
      working.activePlayerIndex,
      nextEnemies,
      working.activeEnemyIndex,
      collector
    );
  }

  return finalizeTurnPhase(working, field, collector);
}

export function executePlayerSwitchTurn(
  state: TurnBattleState,
  targetPartyIndex: number,
  rng: RngFn = Math.random
): TurnBattleState {
  if (state.phase !== 'choose_action' && state.phase !== 'force_switch') return state;
  if (targetPartyIndex === state.activePlayerIndex) return state;
  const target = state.playerParty[targetPartyIndex];
  if (!target || target.currentHp <= 0) return state;

  const field = makeFieldFromState(state);
  const collector = createCollector(field);
  const nextParty = state.playerParty.map(clonePokemon);
  const nextEnemies = state.enemyTeam.map(clonePokemon);
  const nextMovePp: Record<string, Record<string, number>> = {};
  for (const [uid, map] of Object.entries(state.movePp)) {
    nextMovePp[uid] = { ...map };
  }

  const isFreeSwitch = state.phase === 'force_switch';
  if (!isFreeSwitch) {
    const outgoing = nextParty[state.activePlayerIndex];
    if (resolvePokemonAbility(outgoing).abilityId === 'natural_cure' && outgoing.status !== 'none') {
      outgoing.status = 'none';
      outgoing.sleepTurns = 0;
    }
    collector.push(
      {
        kind: 'recall',
        actor: 'player',
        target: 'player',
        text: `Volte, ${outgoing.nickname}!`,
        durationMs: 460,
      },
      nextParty,
      state.activePlayerIndex,
      nextEnemies,
      state.activeEnemyIndex
    );
  }

  // Reset player stages & Flash Fire on switch-in
  field.playerStages = createEmptyStatStages();
  field.playerFlashFire = false;

  collector.push(
    {
      kind: 'send_out',
      actor: 'player',
      target: 'player',
      text: `Vai, ${target.nickname}!`,
      durationMs: 640,
    },
    nextParty,
    targetPartyIndex,
    nextEnemies,
    state.activeEnemyIndex
  );

  triggerEntryAbility({
    side: 'player',
    party: nextParty,
    activePlayerIndex: targetPartyIndex,
    enemies: nextEnemies,
    activeEnemyIndex: state.activeEnemyIndex,
    field,
    collector,
  });

  let working: TurnBattleState = {
    ...state,
    playerParty: nextParty,
    enemyTeam: nextEnemies,
    activePlayerIndex: targetPartyIndex,
    movePp: nextMovePp,
    phase: 'choose_action',
  };

  if (!isFreeSwitch) {
    const incoming = nextParty[targetPartyIndex];
    const enemy = nextEnemies[state.activeEnemyIndex];
    const pSpecies = SPECIES_BY_SLUG[incoming.speciesSlug];
    const eSpecies = SPECIES_BY_SLUG[enemy.speciesSlug];
    const enemyMove = chooseEnemyMove(enemy, eSpecies, incoming, pSpecies, rng, field.weather);

    resolveSingleAttack({
      party: nextParty,
      activePlayerIndex: targetPartyIndex,
      enemies: nextEnemies,
      activeEnemyIndex: state.activeEnemyIndex,
      move: enemyMove,
      isPlayerAttacking: false,
      attackerMovedSecond: true,
      movePp: nextMovePp,
      field,
      collector,
      rng,
    });

    if (nextParty[targetPartyIndex].currentHp > 0) {
      applyEndOfTurnEffects({
        side: 'player',
        party: nextParty,
        activePlayerIndex: targetPartyIndex,
        enemies: nextEnemies,
        activeEnemyIndex: state.activeEnemyIndex,
        field,
        collector,
        rng,
      });
    }
    if (nextEnemies[state.activeEnemyIndex].currentHp > 0) {
      const eTick = applyEndOfTurnEffects({
        side: 'enemy',
        party: nextParty,
        activePlayerIndex: targetPartyIndex,
        enemies: nextEnemies,
        activeEnemyIndex: state.activeEnemyIndex,
        field,
        collector,
        rng,
      });
      if (eTick.fainted) {
        working = handleEnemyFainted(working, nextParty, nextEnemies, nextMovePp, field, collector, rng);
      }
    }
    if (working.phase !== 'victory') {
      tickWeatherDuration(
        field,
        nextParty,
        targetPartyIndex,
        nextEnemies,
        state.activeEnemyIndex,
        collector
      );
    }
  }

  return finalizeTurnPhase(working, field, collector);
}

export function forfeitTrainerBattle(state: TurnBattleState): TurnBattleState {
  const field = makeFieldFromState(state);
  const collector = createCollector(field);
  collector.push(
    {
      kind: 'message',
      actor: 'player',
      text: 'Você recuou da batalha e retornou para a rota em segurança.',
      durationMs: 500,
    },
    state.playerParty,
    state.activePlayerIndex,
    state.enemyTeam,
    state.activeEnemyIndex
  );
  return {
    ...state,
    phase: 'forfeit',
    log: [...state.log, ...collector.events].slice(-60),
    lastTurnEvents: collector.events,
    lastTurnSteps: collector.steps,
  };
}
