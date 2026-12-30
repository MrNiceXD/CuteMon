import {
  getAbilityAccuracyMultiplier,
  getAbilitySpeedMultiplier,
  resolvePokemonAbility,
} from './abilities';
import { MOVES, SPECIES_BY_SLUG } from './data';
import {
  calculateDamage,
  canInflictStatus,
  getInstanceStats,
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
  MoveCategory,
  MoveDef,
  PokemonInstance,
  PokemonSpecies,
  PokemonType,
  StatusCondition,
  TmDef,
  TrainerBattleDef,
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
  evolvedSlugs: string[];
  rewardSummary?: BattleRewardSummary;
}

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
  activeEnemyIndex: number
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

function getEffectiveSpeed(pk: PokemonInstance, species: PokemonSpecies): number {
  const stats = getInstanceStats(pk, species);
  const ability = resolvePokemonAbility(pk);
  const base = Math.floor(stats.spe * getAbilitySpeedMultiplier(ability.abilityId));
  return pk.status === 'paralysis' ? Math.max(1, Math.floor(base * 0.5)) : base;
}

export function chooseEnemyMove(
  enemy: PokemonInstance,
  enemySpecies: PokemonSpecies,
  player: PokemonInstance,
  playerSpecies: PokemonSpecies,
  rng: RngFn = Math.random
): MoveDef {
  const validMoves = enemy.moves.map((id) => MOVES[id]).filter((m): m is MoveDef => Boolean(m));
  if (validMoves.length === 0) return MOVES.tackle;

  let bestMove = validMoves[0];
  let bestScore = -1;

  for (const move of validMoves) {
    let score = 0;
    if (move.category === 'status') {
      const playerAbility = resolvePokemonAbility(player);
      const canApply =
        move.statusEffect &&
        canInflictStatus(
          move.statusEffect.condition,
          playerSpecies.types,
          player.status,
          playerAbility.abilityId
        ).ok;
      score = canApply ? 42 : 4;
    } else {
      const eff = getTypeEffectiveness(move.type, playerSpecies.types);
      const stab = enemySpecies.types.includes(move.type) ? 1.5 : 1.0;
      score = move.power * eff * stab * (move.accuracy / 100);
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

function createCollector(): StepCollector {
  const collector: StepCollector = {
    steps: [],
    events: [],
    nextId: 1,
    push(step, party, pIdx, enemies, eIdx) {
      collector.events.push(step.text);
      collector.steps.push({
        ...step,
        id: collector.nextId++,
        snapshot: captureSnapshot(party, pIdx, enemies, eIdx),
      });
    },
  };
  return collector;
}

export function createTrainerBattle(params: {
  def: TrainerBattleDef;
  playerParty: PokemonInstance[];
  bagItems: Record<BattleItemId, number>;
  rng?: RngFn;
}): TurnBattleState {
  const { def, playerParty, bagItems, rng = Math.random } = params;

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

  const firstEnemy = enemyTeam[0];
  const firstPlayer = clonedParty[firstHealthyIdx];
  const collector = createCollector();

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
    evolvedSlugs: [],
  };
}

function resolveSingleAttack(params: {
  party: PokemonInstance[];
  activePlayerIndex: number;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  move: MoveDef;
  isPlayerAttacking: boolean;
  movePp: Record<string, Record<string, number>>;
  collector: StepCollector;
  rng: RngFn;
}): { defenderFainted: boolean } {
  const {
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex,
    move,
    isPlayerAttacking,
    movePp,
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
    return { defenderFainted: defender.currentHp <= 0 };
  }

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
      return { defenderFainted: false };
    }
  }

  // 2. Sleep check (official Gen V+: lasts 1–3 turns, wakes and attacks immediately when counter reaches 0)
  if (attacker.status === 'sleep') {
    const remaining = attacker.sleepTurns ?? 1;
    if (remaining <= 1) {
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
      attacker.sleepTurns = remaining - 1;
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
      return { defenderFainted: false };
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
    return { defenderFainted: false };
  }

  // Decrement PP for player Pokémon
  if (isPlayerAttacking && movePp[attacker.uid]?.[move.id] !== undefined) {
    movePp[attacker.uid][move.id] = Math.max(0, movePp[attacker.uid][move.id] - 1);
  }

  // Announce attack + play attack animation (lunge / projectile / aura)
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

  const atkAbility = resolvePokemonAbility(attacker);
  const defAbility = resolvePokemonAbility(defender);

  // Accuracy check (with Compound Eyes / Keen Eye / Inner Focus)
  const effectiveAcc = Math.min(
    100,
    Math.round(move.accuracy * getAbilityAccuracyMultiplier(atkAbility.abilityId))
  );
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
    return { defenderFainted: false };
  }

  // Status-only move
  if (move.category === 'status' || move.power <= 0) {
    if (move.statusEffect) {
      // Official Gen VI+: Grass types are immune to powder moves (Sleep Powder, Poison Powder)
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
        return { defenderFainted: false };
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
        return { defenderFainted: false };
      }

      const check = canInflictStatus(
        move.statusEffect.condition,
        defSpecies.types,
        defender.status,
        defAbility.abilityId
      );
      if (check.ok && rng() < move.statusEffect.chance) {
        defender.status = move.statusEffect.condition;
        if (move.statusEffect.condition === 'sleep') {
          defender.sleepTurns = 1 + Math.floor(rng() * 3); // 1 to 3 turns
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
    } else {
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
    return { defenderFainted: false };
  }

  // Damaging move calculation (with full Abilities integration!)
  const atkStats = getInstanceStats(attacker, atkSpecies);
  const defStats = getInstanceStats(defender, defSpecies);
  const result = calculateDamage({
    attackerLevel: attacker.level,
    attackerTypes: atkSpecies.types,
    attackerStats: atkStats,
    attackerStatus: attacker.status,
    attackerAbilityId: atkAbility.abilityId,
    attackerHpRatio: attacker.currentHp / Math.max(1, attacker.maxHp),
    defenderTypes: defSpecies.types,
    defenderStats: defStats,
    defenderAbilityId: defAbility.abilityId,
    defenderStatus: defender.status,
    move,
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
      return { defenderFainted: false };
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
    return { defenderFainted: false };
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

  // Drain moves (Absorb / Mega Drain / Giga Drain)
  if (move.drainRatio && move.drainRatio > 0 && result.damage > 0 && attacker.currentHp > 0) {
    const heal = Math.max(1, Math.floor(result.damage * move.drainRatio));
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

  // Secondary status effect chance (respecting official type & ability immunities)
  if (defender.currentHp > 0 && move.statusEffect) {
    const check = canInflictStatus(
      move.statusEffect.condition,
      defSpecies.types,
      defender.status,
      defAbility.abilityId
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

  return { defenderFainted: defender.currentHp <= 0 };
}

function applyEndOfTurnStatus(params: {
  side: 'player' | 'enemy';
  party: PokemonInstance[];
  activePlayerIndex: number;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  collector: StepCollector;
  rng?: RngFn;
}): { fainted: boolean } {
  const { side, party, activePlayerIndex, enemies, activeEnemyIndex, collector, rng = Math.random } = params;
  const pk = side === 'player' ? party[activePlayerIndex] : enemies[activeEnemyIndex];
  if (pk.currentHp <= 0) return { fainted: true };

  const ability = resolvePokemonAbility(pk);
  const label = side === 'player' ? pk.nickname : `${pk.nickname} inimigo`;

  // Shed Skin: 30% chance to cure status at end of turn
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
    return { fainted: false };
  }

  const chip = getStatusEndOfTurnDamage(pk.status, pk.maxHp, ability.abilityId);
  if (chip <= 0) return { fainted: false };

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
      durationMs: 680,
    },
    party,
    activePlayerIndex,
    enemies,
    activeEnemyIndex
  );
  return { fainted: pk.currentHp <= 0 };
}

function handleEnemyFainted(
  state: TurnBattleState,
  party: PokemonInstance[],
  enemies: PokemonInstance[],
  movePp: Record<string, Record<string, number>>,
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

  const evolvedSlugs = [...state.evolvedSlugs];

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
    return {
      ...state,
      playerParty: party,
      enemyTeam: enemies,
      activeEnemyIndex: nextEnemyIdx,
      movePp,
      seenEnemySlugs: seen,
      evolvedSlugs,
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
    reward.trainerPointsDelta = 1;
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
        text: `Você conquistou a ${reward.badgeName}!`,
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
        text: `Recompensa do Ginásio: ${reward.tm.code} (${tmMoveName}) [${reward.tm.genLabel}]!`,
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
    evolvedSlugs,
    phase: 'victory',
    rewardSummary: reward,
  };
}

function finalizeTurnPhase(state: TurnBattleState, collector: StepCollector): TurnBattleState {
  if (state.phase === 'victory' || state.phase === 'defeat' || state.phase === 'forfeit') {
    return {
      ...state,
      turnNumber: state.turnNumber + 1,
      log: [...state.log, ...collector.events].slice(-50),
      lastTurnEvents: collector.events,
      lastTurnSteps: collector.steps,
    };
  }

  const activePlayer = state.playerParty[state.activePlayerIndex];
  let nextPhase: BattlePhase = state.phase;
  if (activePlayer.currentHp <= 0) {
    const hasHealthyAlly = state.playerParty.some((p) => p.currentHp > 0);
    if (hasHealthyAlly) {
      collector.push(
        {
          kind: 'faint',
          actor: 'player',
          target: 'player',
          text: `${activePlayer.nickname} desmaiou! Escolha o próximo Pokémon.`,
          durationMs: 760,
        },
        state.playerParty,
        state.activePlayerIndex,
        state.enemyTeam,
        state.activeEnemyIndex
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
        state.playerParty,
        state.activePlayerIndex,
        state.enemyTeam,
        state.activeEnemyIndex
      );
      nextPhase = 'defeat';
    }
  } else {
    nextPhase = 'choose_action';
  }

  return {
    ...state,
    phase: nextPhase,
    turnNumber: state.turnNumber + 1,
    log: [...state.log, ...collector.events].slice(-50),
    lastTurnEvents: collector.events,
    lastTurnSteps: collector.steps,
  };
}

export function executePlayerMoveTurn(
  state: TurnBattleState,
  moveId: string,
  rng: RngFn = Math.random
): TurnBattleState {
  if (state.phase !== 'choose_action') return state;

  const collector = createCollector();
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
  const enemyMove = chooseEnemyMove(enemy, enemySpecies, player, playerSpecies, rng);

  // Official turn order: Priority first, then effective Speed (halved if paralyzed), then coin flip
  const pPriority = playerMove.priority ?? 0;
  const ePriority = enemyMove.priority ?? 0;
  let playerFirst = true;
  if (pPriority !== ePriority) {
    playerFirst = pPriority > ePriority;
  } else {
    const pSpe = getEffectiveSpeed(player, playerSpecies);
    const eSpe = getEffectiveSpeed(enemy, enemySpecies);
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
      movePp: nextMovePp,
      collector,
      rng,
    });

    if (hit1.defenderFainted) {
      workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, collector, rng);
      return finalizeTurnPhase(workingState, collector);
    }

    resolveSingleAttack({
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      move: enemyMove,
      isPlayerAttacking: false,
      movePp: nextMovePp,
      collector,
      rng,
    });
  } else {
    const hit1 = resolveSingleAttack({
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      move: enemyMove,
      isPlayerAttacking: false,
      movePp: nextMovePp,
      collector,
      rng,
    });

    if (!hit1.defenderFainted) {
      const hit2 = resolveSingleAttack({
        party: nextParty,
        activePlayerIndex: workingState.activePlayerIndex,
        enemies: nextEnemies,
        activeEnemyIndex: workingState.activeEnemyIndex,
        move: playerMove,
        isPlayerAttacking: true,
        movePp: nextMovePp,
        collector,
        rng,
      });

      if (hit2.defenderFainted) {
        workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, collector, rng);
        return finalizeTurnPhase(workingState, collector);
      }
    }
  }

  // End-of-turn Burn (1/16) & Poison (1/8) residual damage
  if (nextParty[workingState.activePlayerIndex].currentHp > 0) {
    applyEndOfTurnStatus({
      side: 'player',
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      collector,
    });
  }
  if (nextEnemies[workingState.activeEnemyIndex].currentHp > 0) {
    const eTick = applyEndOfTurnStatus({
      side: 'enemy',
      party: nextParty,
      activePlayerIndex: workingState.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: workingState.activeEnemyIndex,
      collector,
    });
    if (eTick.fainted) {
      workingState = handleEnemyFainted(workingState, nextParty, nextEnemies, nextMovePp, collector, rng);
    }
  }

  return finalizeTurnPhase(workingState, collector);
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

  const collector = createCollector();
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
  const enemyMove = chooseEnemyMove(activeEnemy, eSpecies, activePlayer, pSpecies, rng);

  resolveSingleAttack({
    party: nextParty,
    activePlayerIndex: state.activePlayerIndex,
    enemies: nextEnemies,
    activeEnemyIndex: state.activeEnemyIndex,
    move: enemyMove,
    isPlayerAttacking: false,
    movePp: nextMovePp,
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

  // End-of-turn Burn/Poison ticks
  if (nextParty[working.activePlayerIndex].currentHp > 0) {
    applyEndOfTurnStatus({
      side: 'player',
      party: nextParty,
      activePlayerIndex: working.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: working.activeEnemyIndex,
      collector,
    });
  }
  if (nextEnemies[working.activeEnemyIndex].currentHp > 0) {
    const eTick = applyEndOfTurnStatus({
      side: 'enemy',
      party: nextParty,
      activePlayerIndex: working.activePlayerIndex,
      enemies: nextEnemies,
      activeEnemyIndex: working.activeEnemyIndex,
      collector,
    });
    if (eTick.fainted) {
      working = handleEnemyFainted(working, nextParty, nextEnemies, nextMovePp, collector, rng);
    }
  }

  return finalizeTurnPhase(working, collector);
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

  const collector = createCollector();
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

  let working: TurnBattleState = {
    ...state,
    playerParty: nextParty,
    enemyTeam: nextEnemies,
    activePlayerIndex: targetPartyIndex,
    movePp: nextMovePp,
    phase: 'choose_action',
  };

  // On voluntary switch, opponent attacks the incoming Pokémon and end-of-turn statuses tick
  if (!isFreeSwitch) {
    const incoming = nextParty[targetPartyIndex];
    const enemy = nextEnemies[state.activeEnemyIndex];
    const pSpecies = SPECIES_BY_SLUG[incoming.speciesSlug];
    const eSpecies = SPECIES_BY_SLUG[enemy.speciesSlug];
    const enemyMove = chooseEnemyMove(enemy, eSpecies, incoming, pSpecies, rng);

    resolveSingleAttack({
      party: nextParty,
      activePlayerIndex: targetPartyIndex,
      enemies: nextEnemies,
      activeEnemyIndex: state.activeEnemyIndex,
      move: enemyMove,
      isPlayerAttacking: false,
      movePp: nextMovePp,
      collector,
      rng,
    });

    if (nextParty[targetPartyIndex].currentHp > 0) {
      applyEndOfTurnStatus({
        side: 'player',
        party: nextParty,
        activePlayerIndex: targetPartyIndex,
        enemies: nextEnemies,
        activeEnemyIndex: state.activeEnemyIndex,
        collector,
      });
    }
    if (nextEnemies[state.activeEnemyIndex].currentHp > 0) {
      const eTick = applyEndOfTurnStatus({
        side: 'enemy',
        party: nextParty,
        activePlayerIndex: targetPartyIndex,
        enemies: nextEnemies,
        activeEnemyIndex: state.activeEnemyIndex,
        collector,
      });
      if (eTick.fainted) {
        working = handleEnemyFainted(working, nextParty, nextEnemies, nextMovePp, collector, rng);
      }
    }
  }

  return finalizeTurnPhase(working, collector);
}

export function forfeitTrainerBattle(state: TurnBattleState): TurnBattleState {
  const collector = createCollector();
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
    log: [...state.log, ...collector.events].slice(-50),
    lastTurnEvents: collector.events,
    lastTurnSteps: collector.steps,
  };
}
