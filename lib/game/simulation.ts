import {
  resolveEvolvedAbility,
  resolvePokemonAbility,
  rollInitialAbility,
} from './abilities';
import { getEvolutionChain, MOVES, NATURES, SPECIES_BY_SLUG } from './data';
import {
  addEvs,
  applyDamageWithPiedade,
  calculateExpGain,
  calculateStats,
  getExpForLevel,
  getLevelFromExp,
  getTypeEffectiveness,
  RngFn,
  rollGender,
  rollIvs,
  rollPokegoldDrop,
  rollShiny,
} from './mechanics';

export { applyDamageWithPiedade, rollPokegoldDrop };
import {
  DEFAULT_ROUTE_ID,
  getTotalGymPoints,
  POKEMON_CENTER_ROUTE_ID,
  SINNOH_GYMS,
} from './routes';
import {
  BATTLE_ITEMS,
  createDefaultBagItems,
  createEmptyEvolutionStones,
  DEFAULT_SHOP_TMS,
  EVOLUTION_STONES,
} from './tms';
import {
  AbilityItemId,
  BallConfig,
  BallType,
  BattleItemId,
  EvolutionStoneId,
  PersistentSaveState,
  PiedadeConfig,
  PokemonInstance,
  PokemonSpecies,
  RouteEncounterDef,
  SpeciesBallRule,
  WeatherType,
  WILD_MAX_LEVEL,
  WILD_MIN_LEVEL,
} from './types';

export const SAVE_STORAGE_KEY = 'pokerealm_save_v1';
export const MAX_PARTY_SIZE = 6;
export const BLACKOUT_GOLD_PENALTY_RATIO = 0.1;

export function rollWildLevel(
  minLevel = WILD_MIN_LEVEL,
  maxLevel = WILD_MAX_LEVEL,
  rng: RngFn = Math.random
): number {
  const span = Math.max(0, maxLevel - minLevel);
  return minLevel + Math.floor(rng() * (span + 1));
}

export interface RouteDiscoveryEncounter extends RouteEncounterDef {
  discovered: boolean;
  seen: boolean;
  caught: boolean;
}

export function getRouteDiscoveryEncounters(
  routeEncounters: RouteEncounterDef[],
  seenSpecies: string[],
  caughtSpecies: string[]
): RouteDiscoveryEncounter[] {
  const seenSet = new Set(seenSpecies);
  const caughtSet = new Set(caughtSpecies);
  return routeEncounters.map((enc) => {
    const seen = seenSet.has(enc.slug);
    const caught = caughtSet.has(enc.slug);
    return {
      ...enc,
      seen,
      caught,
      discovered: seen || caught,
    };
  });
}

export function createDefaultBallConfig(): BallConfig {
  return {
    fallbackBall: 'pokeball',
    rules: {
      starly: { ball: 'pokeball', autoCatch: false },
      bidoof: { ball: 'pokeball', autoCatch: false },
      shinx: { ball: 'pokeball', autoCatch: false },
      pikachu: { ball: 'greatball', autoCatch: false },
    },
  };
}

export function createDefaultPiedadeConfig(): PiedadeConfig {
  return {
    applyToAll: true,
    species: {},
  };
}

export function createDefaultBagBalls(): Record<BallType, number> {
  return {
    pokeball: 10,
    greatball: 0,
    ultraball: 0,
  };
}

export function createDefaultAbilityItems(): Record<AbilityItemId, number> {
  return {
    ability_capsule: 2,
    ability_patch: 2,
  };
}

export function shouldUsePiedadeOnSpecies(
  piedadeActive: boolean,
  piedadeConfig: PiedadeConfig,
  speciesSlug: string
): boolean {
  if (!piedadeActive) return false;
  if (piedadeConfig.applyToAll) return true;
  return Boolean(piedadeConfig.species[speciesSlug]);
}

export const shouldUsePiedadeForTarget = shouldUsePiedadeOnSpecies;

/**
 * Returns true if at least one Pokémon currently in the player's active party knows False Swipe.
 */
export function partyHasFalseSwipe(party: PokemonInstance[]): boolean {
  return party.some((pk) => pk.moves.includes('false_swipe'));
}

/**
 * Evaluates whether a wild Pokémon matches the player's Star Rank & Shiny auto-catch rules.
 * Replaces legacy HP threshold rules.
 */
export function shouldAutoCatchWild(
  rule: SpeciesBallRule | undefined,
  ivStars: number,
  isShiny: boolean
): boolean {
  if (!rule || !rule.autoCatch) return false;
  if (isShiny && rule.alwaysCatchShiny) return true;
  if (rule.onlyShiny) return isShiny;
  if (rule.allowedStars && rule.allowedStars.length > 0) {
    return rule.allowedStars.includes(ivStars);
  }
  return true;
}

export function selectBestMove(
  attacker: PokemonInstance,
  defenderSpecies: PokemonSpecies,
  weather: WeatherType = 'none'
): string {
  const attackerSpecies = SPECIES_BY_SLUG[attacker.speciesSlug];
  let bestId = attacker.moves[0] ?? 'tackle';
  let bestScore = -1;

  for (const moveId of attacker.moves) {
    const move = MOVES[moveId];
    if (!move || move.power <= 0) continue;
    const eff = getTypeEffectiveness(move.type, defenderSpecies.types);
    const stab = attackerSpecies?.types.includes(move.type) ? 1.5 : 1.0;
    const wMult =
      weather === 'sun'
        ? move.type === 'fire'
          ? 1.5
          : move.type === 'water'
            ? 0.5
            : 1.0
        : weather === 'rain'
          ? move.type === 'water'
            ? 1.5
            : move.type === 'fire'
              ? 0.5
              : 1.0
          : 1.0;
    const score = move.power * stab * eff * wMult;
    if (score > bestScore) {
      bestScore = score;
      bestId = moveId;
    }
  }
  return bestId;
}

export function getLearnedMoves(species: PokemonSpecies, level: number): string[] {
  const learned = species.learnset
    .filter((entry) => entry.level <= level)
    .map((entry) => entry.moveId);

  const unique: string[] = [];
  for (const m of learned) {
    if (!unique.includes(m)) unique.push(m);
  }
  if (unique.length === 0 && species.learnset.length > 0) {
    unique.push(species.learnset[0].moveId);
  }
  return unique.slice(-4);
}

/**
 * Scarlet/Violet Move Relearner helper:
 * Returns ALL moves this Pokémon can freely equip right now:
 * - Every level-up move <= current level from its species AND pre-evolutions in its family
 * - Plus any TM/HM or previously learned moves stored in rememberedMoves / current moves
 */
export function getRelearnableMoveIds(pokemon: PokemonInstance): string[] {
  const species = SPECIES_BY_SLUG[pokemon.speciesSlug];
  const pool = new Set<string>();

  if (species) {
    const chain = getEvolutionChain(species.slug);
    const currentStage = species.stage ?? 1;
    for (const member of chain) {
      if ((member.stage ?? 1) <= currentStage) {
        for (const entry of member.learnset) {
          if (entry.level <= pokemon.level && MOVES[entry.moveId]) {
            pool.add(entry.moveId);
          }
        }
      }
    }
  }

  for (const m of pokemon.rememberedMoves ?? []) {
    if (MOVES[m]) pool.add(m);
  }
  for (const m of pokemon.moves) {
    if (MOVES[m]) pool.add(m);
  }

  return Array.from(pool);
}

/**
 * Updates a Pokémon's equipped active moves (1 to 4 unique moves) from its relearnable move pool.
 */
export function updatePokemonActiveMoves(
  pokemon: PokemonInstance,
  nextMoves: string[]
): { ok: boolean; updated: PokemonInstance; reason?: string } {
  const cleaned: string[] = [];
  for (const m of nextMoves) {
    if (!cleaned.includes(m) && MOVES[m]) {
      cleaned.push(m);
    }
  }
  if (cleaned.length < 1 || cleaned.length > 4) {
    return {
      ok: false,
      updated: pokemon,
      reason: 'O Pokémon precisa ter entre 1 e 4 golpes equipados.',
    };
  }

  const allowed = new Set(getRelearnableMoveIds(pokemon));
  for (const m of cleaned) {
    if (!allowed.has(m)) {
      return {
        ok: false,
        updated: pokemon,
        reason: `${pokemon.nickname} ainda não aprendeu ${MOVES[m]?.name ?? m}.`,
      };
    }
  }

  const remembered = new Set<string>([
    ...(pokemon.rememberedMoves ?? []),
    ...pokemon.moves,
    ...cleaned,
  ]);

  return {
    ok: true,
    updated: {
      ...pokemon,
      moves: cleaned,
      rememberedMoves: Array.from(remembered),
    },
  };
}

let uidCounter = 1;
export function generateUid(prefix = 'pkm'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function createPokemonInstance(params: {
  species: PokemonSpecies;
  level: number;
  caughtBall?: BallType;
  rng?: RngFn;
  forceShiny?: boolean;
  forcePerfectIvs?: boolean;
  forcedNatureId?: string;
  uid?: string;
}): PokemonInstance {
  const {
    species,
    level,
    caughtBall = 'pokeball',
    rng = Math.random,
    forceShiny,
    forcePerfectIvs = false,
    forcedNatureId,
    uid,
  } = params;

  const ivs = forcePerfectIvs
    ? { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }
    : rollIvs(rng);
  const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  const matchedNature = forcedNatureId
    ? NATURES.find((n) => n.id === forcedNatureId)
    : undefined;
  const nature =
    matchedNature ?? NATURES[Math.floor(rng() * NATURES.length) % NATURES.length];
  const stats = calculateStats(species.baseStats, ivs, evs, level, nature.id);
  const exp = getExpForLevel(species.growthGroup, level);
  const moves = getLearnedMoves(species, level);
  const abilityRoll = rollInitialAbility(species.slug, rng, 0.05);

  return {
    uid: uid ?? generateUid(species.slug),
    speciesSlug: species.slug,
    nickname: species.name,
    level,
    exp,
    ivs,
    evs,
    natureId: nature.id,
    gender: rollGender(species.femaleRatio, rng),
    isShiny: forceShiny !== undefined ? forceShiny : rollShiny(rng),
    currentHp: stats.hp,
    maxHp: stats.hp,
    status: 'none',
    moves,
    rememberedMoves: [...moves],
    abilityId: abilityRoll.abilityId,
    isHiddenAbility: abilityRoll.isHiddenAbility,
    caughtBall,
    caughtAt: Date.now(),
  };
}

export interface EvolutionOutcome {
  evolved: boolean;
  updated: PokemonInstance;
  fromSpecies: PokemonSpecies;
  toSpecies: PokemonSpecies;
  evolvedFrom?: PokemonSpecies;
  evolvedTo?: PokemonSpecies;
  newMovesLearned: string[];
}

function applyEvolutionTransform(
  pokemon: PokemonInstance,
  fromSpecies: PokemonSpecies,
  toSpecies: PokemonSpecies
): EvolutionOutcome {
  const nextStats = calculateStats(
    toSpecies.baseStats,
    pokemon.ivs,
    pokemon.evs,
    pokemon.level,
    pokemon.natureId
  );
  const hpGain = Math.max(0, nextStats.hp - pokemon.maxHp);

  const nextMoves = [...pokemon.moves];
  const remembered = new Set<string>([...(pokemon.rememberedMoves ?? []), ...pokemon.moves]);
  const newMovesLearned: string[] = [];

  for (const entry of toSpecies.learnset) {
    if (entry.level <= pokemon.level) {
      remembered.add(entry.moveId);
      if (!nextMoves.includes(entry.moveId)) {
        if (nextMoves.length < 4) {
          nextMoves.push(entry.moveId);
        } else {
          nextMoves.shift();
          nextMoves.push(entry.moveId);
        }
        newMovesLearned.push(entry.moveId);
      }
    }
  }

  const nextAbility = resolveEvolvedAbility(
    fromSpecies.slug,
    toSpecies.slug,
    pokemon.abilityId,
    pokemon.isHiddenAbility
  );

  const evolvedInstance: PokemonInstance = {
    ...pokemon,
    speciesSlug: toSpecies.slug,
    nickname: pokemon.nickname === fromSpecies.name ? toSpecies.name : pokemon.nickname,
    maxHp: nextStats.hp,
    currentHp:
      pokemon.currentHp <= 0
        ? 0
        : Math.min(nextStats.hp, pokemon.currentHp + hpGain),
    moves: nextMoves,
    rememberedMoves: Array.from(remembered),
    abilityId: nextAbility.abilityId,
    isHiddenAbility: nextAbility.isHiddenAbility,
  };

  return {
    evolved: true,
    updated: evolvedInstance,
    fromSpecies,
    toSpecies,
    evolvedFrom: fromSpecies,
    evolvedTo: toSpecies,
    newMovesLearned,
  };
}

/**
 * Checks if a Pokémon qualifies for a LEVEL-based evolution.
 * Stone and Link Stone evolutions NEVER auto-trigger on level-up!
 */
export function checkAndApplyEvolution(pokemon: PokemonInstance): {
  evolved: boolean;
  updated: PokemonInstance;
  fromSpecies?: PokemonSpecies;
  toSpecies?: PokemonSpecies;
  evolvedFrom?: PokemonSpecies;
  evolvedTo?: PokemonSpecies;
  newMovesLearned: string[];
} {
  const noEvo = { evolved: false, updated: pokemon, newMovesLearned: [] as string[] };
  const currentSpecies = SPECIES_BY_SLUG[pokemon.speciesSlug];
  if (!currentSpecies?.evolution) return noEvo;
  if (currentSpecies.evolution.stone) return noEvo;
  if (
    currentSpecies.evolution.level === undefined ||
    pokemon.level < currentSpecies.evolution.level
  ) {
    return noEvo;
  }
  const targetSpecies = SPECIES_BY_SLUG[currentSpecies.evolution.toSlug];
  if (!targetSpecies) return noEvo;

  return applyEvolutionTransform(pokemon, currentSpecies, targetSpecies);
}

/**
 * Evolves a Pokémon using an official Evolution Stone or Link Stone (for trade evolutions).
 */
export function evolvePokemonWithStone(
  pokemon: PokemonInstance,
  stoneId: EvolutionStoneId
): {
  ok: boolean;
  updated: PokemonInstance;
  fromSpecies?: PokemonSpecies;
  toSpecies?: PokemonSpecies;
  evolvedFrom?: PokemonSpecies;
  evolvedTo?: PokemonSpecies;
  newMovesLearned: string[];
  message: string;
} {
  const currentSpecies = SPECIES_BY_SLUG[pokemon.speciesSlug];
  const stoneDef = EVOLUTION_STONES[stoneId];
  if (!currentSpecies || !stoneDef) {
    return { ok: false, updated: pokemon, newMovesLearned: [], message: 'Pedra inválida.' };
  }
  if (!currentSpecies.evolution || currentSpecies.evolution.stone !== stoneId) {
    return {
      ok: false,
      updated: pokemon,
      newMovesLearned: [],
      message: `${stoneDef.name} não tem efeito em ${pokemon.nickname}.`,
    };
  }
  const targetSpecies = SPECIES_BY_SLUG[currentSpecies.evolution.toSlug];
  if (!targetSpecies) {
    return { ok: false, updated: pokemon, newMovesLearned: [], message: 'Evolução indisponível.' };
  }

  const res = applyEvolutionTransform(pokemon, currentSpecies, targetSpecies);
  return {
    ok: true,
    updated: res.updated,
    fromSpecies: res.fromSpecies,
    toSpecies: res.toSpecies,
    evolvedFrom: res.fromSpecies,
    evolvedTo: res.toSpecies,
    newMovesLearned: res.newMovesLearned,
    message: `✨ ${res.fromSpecies.name} evoluiu para ${res.toSpecies.name} com ${stoneDef.name}!`,
  };
}

export interface ExpAwardResult {
  updated: PokemonInstance;
  expGained: number;
  leveledUp: boolean;
  oldLevel: number;
  newLevel: number;
  newMovesLearned: string[];
  evolvedFrom?: PokemonSpecies;
  evolvedTo?: PokemonSpecies;
}

export function awardExpAndEvs(params: {
  pokemon: PokemonInstance;
  defeatedSpecies: PokemonSpecies;
  defeatedLevel: number;
  bonusMultiplier?: number;
}): ExpAwardResult {
  const { pokemon, defeatedSpecies, defeatedLevel, bonusMultiplier = 1.0 } = params;
  const species = SPECIES_BY_SLUG[pokemon.speciesSlug];
  if (!species) {
    return {
      updated: pokemon,
      expGained: 0,
      leveledUp: false,
      oldLevel: pokemon.level,
      newLevel: pokemon.level,
      newMovesLearned: [],
    };
  }

  const expGained = calculateExpGain({
    defeatedBaseExp: defeatedSpecies.baseExp,
    defeatedLevel,
    winnerLevel: pokemon.level,
    bonusMultiplier,
  });

  const nextExp = pokemon.exp + expGained;
  const nextLevel = getLevelFromExp(species.growthGroup, nextExp);
  const nextEvs = addEvs(pokemon.evs, defeatedSpecies.evYield);
  const nextStats = calculateStats(
    species.baseStats,
    pokemon.ivs,
    nextEvs,
    nextLevel,
    pokemon.natureId
  );

  const hpGain = Math.max(0, nextStats.hp - pokemon.maxHp);
  const nextMoves = [...pokemon.moves];
  const remembered = new Set<string>([...(pokemon.rememberedMoves ?? []), ...pokemon.moves]);
  const newMovesLearned: string[] = [];

  if (nextLevel > pokemon.level) {
    for (const entry of species.learnset) {
      if (entry.level > pokemon.level && entry.level <= nextLevel) {
        remembered.add(entry.moveId);
        if (!nextMoves.includes(entry.moveId)) {
          if (nextMoves.length < 4) {
            nextMoves.push(entry.moveId);
          } else {
            nextMoves.shift();
            nextMoves.push(entry.moveId);
          }
          newMovesLearned.push(entry.moveId);
        }
      }
    }
  }

  let updated: PokemonInstance = {
    ...pokemon,
    level: nextLevel,
    exp: nextExp,
    evs: nextEvs,
    maxHp: nextStats.hp,
    currentHp:
      pokemon.currentHp <= 0
        ? 0
        : Math.min(nextStats.hp, pokemon.currentHp + hpGain),
    moves: nextMoves,
    rememberedMoves: Array.from(remembered),
  };

  let evolvedFrom: PokemonSpecies | undefined;
  let evolvedTo: PokemonSpecies | undefined;
  const evoResult = checkAndApplyEvolution(updated);
  if (evoResult?.evolved) {
    updated = evoResult.updated;
    evolvedFrom = evoResult.fromSpecies;
    evolvedTo = evoResult.toSpecies;
    for (const m of evoResult.newMovesLearned) {
      if (!newMovesLearned.includes(m)) newMovesLearned.push(m);
    }
  }

  return {
    updated,
    expGained,
    leveledUp: nextLevel > pokemon.level,
    oldLevel: pokemon.level,
    newLevel: nextLevel,
    newMovesLearned,
    evolvedFrom,
    evolvedTo,
  };
}

export function addCaughtPokemon(
  party: PokemonInstance[],
  pcBox: PokemonInstance[],
  caught: PokemonInstance
): {
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  destination: 'party' | 'pc';
  sentToPc: boolean;
} {
  if (party.length < MAX_PARTY_SIZE) {
    return {
      party: [...party, caught],
      pcBox,
      destination: 'party',
      sentToPc: false,
    };
  }
  return {
    party,
    pcBox: [...pcBox, caught],
    destination: 'pc',
    sentToPc: true,
  };
}

export function setPartyLeader(party: PokemonInstance[], uid: string): PokemonInstance[] {
  const idx = party.findIndex((p) => p.uid === uid);
  if (idx <= 0) return party;
  const chosen = party[idx];
  return [chosen, ...party.slice(0, idx), ...party.slice(idx + 1)];
}

export function movePartyToPc(
  party: PokemonInstance[],
  pcBox: PokemonInstance[],
  uid: string
): { party: PokemonInstance[]; pcBox: PokemonInstance[]; moved: boolean; ok: boolean } {
  if (party.length <= 1) return { party, pcBox, moved: false, ok: false };
  const idx = party.findIndex((p) => p.uid === uid);
  if (idx === -1) return { party, pcBox, moved: false, ok: false };
  const removed = party[idx];
  return {
    party: [...party.slice(0, idx), ...party.slice(idx + 1)],
    pcBox: [...pcBox, removed],
    moved: true,
    ok: true,
  };
}

export function movePcToParty(
  party: PokemonInstance[],
  pcBox: PokemonInstance[],
  uid: string
): { party: PokemonInstance[]; pcBox: PokemonInstance[]; moved: boolean; ok: boolean } {
  if (party.length >= MAX_PARTY_SIZE) return { party, pcBox, moved: false, ok: false };
  const idx = pcBox.findIndex((p) => p.uid === uid);
  if (idx === -1) return { party, pcBox, moved: false, ok: false };
  const chosen = pcBox[idx];
  return {
    party: [...party, chosen],
    pcBox: [...pcBox.slice(0, idx), ...pcBox.slice(idx + 1)],
    moved: true,
    ok: true,
  };
}

export function releaseFromPc(pcBox: PokemonInstance[], uid: string): PokemonInstance[] {
  return pcBox.filter((p) => p.uid !== uid);
}

/**
 * Finds the index of the first conscious Pokémon (currentHp > 0) in the party, or -1 if all fainted.
 */
export function findFirstHealthyPartyIndex(party: PokemonInstance[]): number {
  return party.findIndex((p) => p.currentHp > 0);
}

/**
 * Fully restores HP and clears status conditions for every Pokémon in the party (Pokémon Center Nurse Joy).
 */
export function healEntireParty(party: PokemonInstance[]): PokemonInstance[] {
  return party.map((pk) => ({
    ...pk,
    currentHp: pk.maxHp,
    status: 'none',
    sleepTurns: 0,
  }));
}

/**
 * Official blackout penalty: player loses 10% of current PokéGold (floored) and respawns at Pokémon Center.
 */
export function applyBlackoutPenalty(pokegold: number): {
  newPokegold: number;
  lostGold: number;
} {
  const safeGold = Math.max(0, Math.floor(pokegold));
  const lostGold = Math.floor(safeGold * BLACKOUT_GOLD_PENALTY_RATIO);
  return {
    newPokegold: safeGold - lostGold,
    lostGold,
  };
}

/**
 * Applies a healing / status / revive item from the Mochila onto a party Pokémon outside of turn-based battle.
 */
export function applyOverworldItemToPokemon(
  pokemon: PokemonInstance,
  itemId: BattleItemId
): { ok: boolean; updated: PokemonInstance; message: string } {
  const item = BATTLE_ITEMS[itemId];
  if (!item) {
    return { ok: false, updated: pokemon, message: 'Item inválido.' };
  }

  if (item.reviveRatio) {
    if (pokemon.currentHp > 0) {
      return {
        ok: false,
        updated: pokemon,
        message: `${pokemon.nickname} não está desmaiado.`,
      };
    }
    const restoredHp = Math.max(1, Math.floor(pokemon.maxHp * item.reviveRatio));
    return {
      ok: true,
      updated: {
        ...pokemon,
        currentHp: restoredHp,
        status: 'none',
        sleepTurns: 0,
      },
      message: `${item.name} reviveu ${pokemon.nickname} com ${restoredHp}/${pokemon.maxHp} HP!`,
    };
  }

  if (pokemon.currentHp <= 0) {
    return {
      ok: false,
      updated: pokemon,
      message: `${pokemon.nickname} está desmaiado! Use um Revive ou vá ao Centro Pokémon.`,
    };
  }

  if (item.cureStatus) {
    if (pokemon.status === 'none') {
      return {
        ok: false,
        updated: pokemon,
        message: `${pokemon.nickname} não possui nenhuma condição de status.`,
      };
    }
    return {
      ok: true,
      updated: {
        ...pokemon,
        status: 'none',
        sleepTurns: 0,
      },
      message: `${item.name} curou o status de ${pokemon.nickname}!`,
    };
  }

  if (item.fullHealHp || item.healAmount) {
    if (pokemon.currentHp >= pokemon.maxHp) {
      return {
        ok: false,
        updated: pokemon,
        message: `${pokemon.nickname} já está com o HP cheio.`,
      };
    }
    const nextHp = item.fullHealHp
      ? pokemon.maxHp
      : Math.min(pokemon.maxHp, pokemon.currentHp + (item.healAmount ?? 0));
    const healed = nextHp - pokemon.currentHp;
    return {
      ok: true,
      updated: {
        ...pokemon,
        currentHp: nextHp,
      },
      message: `${item.name} restaurou +${healed} HP de ${pokemon.nickname}!`,
    };
  }

  return { ok: false, updated: pokemon, message: 'Não foi possível usar o item.' };
}

export function createInitialSaveState(starterSlug: string, rng: RngFn = Math.random): PersistentSaveState {
  const starterSpecies = SPECIES_BY_SLUG[starterSlug] ?? SPECIES_BY_SLUG.chimchar;
  const starter = createPokemonInstance({
    species: starterSpecies,
    level: 5,
    caughtBall: 'pokeball',
    rng,
    forceShiny: false,
  });

  return {
    version: 5,
    starterSlug: starterSpecies.slug,
    pokegold: 40,
    piedadeActive: false,
    piedadeConfig: createDefaultPiedadeConfig(),
    autoReturnFromCenter: true,
    party: [starter],
    pcBox: [],
    ballConfig: createDefaultBallConfig(),
    seenSpecies: [starterSpecies.slug],
    caughtSpecies: [starterSpecies.slug],
    speciesDefeatedCounts: {},
    speciesCaughtCounts: { [starterSpecies.slug]: 1 },
    claimedQuestIds: [],
    evolutionsTriggered: 0,
    currentRouteId: DEFAULT_ROUTE_ID,
    lastAdventureRouteId: DEFAULT_ROUTE_ID,
    unlockedRouteIds: [DEFAULT_ROUTE_ID],
    visitedRouteIds: [DEFAULT_ROUTE_ID],
    routeProgress: {},
    defeatedGymIds: [],
    gymClears: {},
    gymPoints: {},
    gymDynamicTeams: {},
    gymRematchDefeats: {},
    defeatedByType: {},
    trainerPoints: 0,
    unlockedRegionIds: ['sinnoh'],
    badges: [],
    bagBalls: createDefaultBagBalls(),
    bagItems: createDefaultBagItems(),
    ownedTms: {},
    unlockedShopTms: [...DEFAULT_SHOP_TMS],
    evolutionStones: createEmptyEvolutionStones(),
    abilityItems: createDefaultAbilityItems(),
    stats: {
      defeated: 0,
      caught: 0,
      ballsThrown: 0,
      pokegoldDropped: 0,
      pokegoldSpent: 0,
      piedadeTriggers: 0,
      shiniesSeen: 0,
    },
    savedAt: Date.now(),
  };
}

function hydratePokemonInstance(pk: PokemonInstance): PokemonInstance {
  const resolved = resolvePokemonAbility(pk);
  const remembered = Array.from(
    new Set<string>([...(pk.rememberedMoves ?? []), ...pk.moves])
  );
  return {
    ...pk,
    abilityId: resolved.abilityId,
    isHiddenAbility: resolved.isHiddenAbility,
    rememberedMoves: remembered,
  };
}

export function loadSaveState(): PersistentSaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistentSaveState>;
    if (!parsed || !Array.isArray(parsed.party) || parsed.party.length === 0) {
      return null;
    }

    const hydratedParty = parsed.party.map(hydratePokemonInstance);
    const hydratedPc = Array.isArray(parsed.pcBox) ? parsed.pcBox.map(hydratePokemonInstance) : [];

    // Migrate older saves seamlessly
    const ownedSlugs = Array.from(
      new Set([...hydratedParty, ...hydratedPc].map((p) => p.speciesSlug))
    );
    const caughtSpecies =
      Array.isArray(parsed.caughtSpecies) && parsed.caughtSpecies.length > 0
        ? Array.from(new Set([...parsed.caughtSpecies, ...ownedSlugs]))
        : ownedSlugs;
    const seenSpecies =
      Array.isArray(parsed.seenSpecies) && parsed.seenSpecies.length > 0
        ? Array.from(new Set([...parsed.seenSpecies, ...caughtSpecies]))
        : [...caughtSpecies];

    const unlockedRouteIds =
      Array.isArray(parsed.unlockedRouteIds) && parsed.unlockedRouteIds.length > 0
        ? Array.from(new Set([DEFAULT_ROUTE_ID, ...parsed.unlockedRouteIds]))
        : [DEFAULT_ROUTE_ID];

    const currentRouteId =
      parsed.currentRouteId &&
      (parsed.currentRouteId === POKEMON_CENTER_ROUTE_ID ||
        unlockedRouteIds.includes(parsed.currentRouteId))
        ? parsed.currentRouteId
        : DEFAULT_ROUTE_ID;

    const lastAdventureRouteId =
      parsed.lastAdventureRouteId &&
      parsed.lastAdventureRouteId !== POKEMON_CENTER_ROUTE_ID &&
      unlockedRouteIds.includes(parsed.lastAdventureRouteId)
        ? parsed.lastAdventureRouteId
        : currentRouteId !== POKEMON_CENTER_ROUTE_ID
          ? currentRouteId
          : DEFAULT_ROUTE_ID;

    const visitedRouteIds =
      Array.isArray(parsed.visitedRouteIds) && parsed.visitedRouteIds.length > 0
        ? Array.from(new Set([DEFAULT_ROUTE_ID, currentRouteId, ...parsed.visitedRouteIds]))
        : Array.from(new Set([DEFAULT_ROUTE_ID, ...unlockedRouteIds]));

    const piedadeConfig: PiedadeConfig =
      parsed.piedadeConfig && typeof parsed.piedadeConfig.applyToAll === 'boolean'
        ? {
            applyToAll: parsed.piedadeConfig.applyToAll,
            species: { ...(parsed.piedadeConfig.species ?? {}) },
          }
        : createDefaultPiedadeConfig();

    const bagBalls: Record<BallType, number> = {
      ...createDefaultBagBalls(),
      ...(parsed.bagBalls ?? {}),
    };

    const evolutionStones: Record<EvolutionStoneId, number> = {
      ...createEmptyEvolutionStones(),
      ...(parsed.evolutionStones ?? {}),
    };

    // Seed Ability Capsule & Ability Patch if upgrading from an older save!
    const abilityItems: Record<AbilityItemId, number> =
      parsed.abilityItems &&
      typeof parsed.abilityItems.ability_capsule === 'number' &&
      typeof parsed.abilityItems.ability_patch === 'number'
        ? { ...parsed.abilityItems }
        : createDefaultAbilityItems();

    const defeatedGymIds = Array.isArray(parsed.defeatedGymIds) ? parsed.defeatedGymIds : [];
    const ownedTms = parsed.ownedTms ?? {};

    // Backward compatibility: if player already defeated a Gym (e.g. Gardenia before expansion), auto-unlock its next route!
    for (const gym of SINNOH_GYMS) {
      if (
        defeatedGymIds.includes(gym.id) &&
        gym.unlocksRouteId &&
        !unlockedRouteIds.includes(gym.unlocksRouteId)
      ) {
        unlockedRouteIds.push(gym.unlocksRouteId);
      }
    }

    // Hydrate per-badge gym points (migrating legacy trainerPoints seamlessly)
    const gymPoints: Record<string, number> = {};
    if (parsed.gymPoints && typeof parsed.gymPoints === 'object') {
      for (const [gId, val] of Object.entries(parsed.gymPoints)) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          gymPoints[gId] = Math.max(0, Math.floor(val));
        }
      }
    } else if (typeof parsed.trainerPoints === 'number' && parsed.trainerPoints > 0 && defeatedGymIds.length > 0) {
      gymPoints[defeatedGymIds[0]] = Math.floor(parsed.trainerPoints);
    }

    const totalPoints =
      Object.keys(gymPoints).length > 0
        ? getTotalGymPoints(gymPoints)
        : typeof parsed.trainerPoints === 'number'
          ? Math.max(0, Math.floor(parsed.trainerPoints))
          : 0;

    // Default shop TMs (e.g. TM54 False Swipe) + any TM ever owned or unlocked stay permanently available in Poké Mart
    const unlockedShopTms = Array.from(
      new Set<string>([
        ...DEFAULT_SHOP_TMS,
        ...(Array.isArray(parsed.unlockedShopTms) ? parsed.unlockedShopTms : []),
        ...Object.keys(ownedTms),
      ])
    );

    const unlockedRegionIds =
      Array.isArray(parsed.unlockedRegionIds) && parsed.unlockedRegionIds.length > 0
        ? Array.from(new Set(['sinnoh', ...parsed.unlockedRegionIds]))
        : ['sinnoh'];

    const autoReturnFromCenter =
      typeof parsed.autoReturnFromCenter === 'boolean' ? parsed.autoReturnFromCenter : true;

    const piedadeActive =
      Boolean(parsed.piedadeActive) && partyHasFalseSwipe(hydratedParty);

    // Backfill per-species caught/defeated counts & clean legacy ball rules
    const speciesDefeatedCounts: Record<string, number> = {
      ...(parsed.speciesDefeatedCounts ?? {}),
    };
    const speciesCaughtCounts: Record<string, number> = {
      ...(parsed.speciesCaughtCounts ?? {}),
    };
    if (Object.keys(speciesCaughtCounts).length === 0) {
      for (const pk of [...hydratedParty, ...hydratedPc]) {
        speciesCaughtCounts[pk.speciesSlug] = (speciesCaughtCounts[pk.speciesSlug] ?? 0) + 1;
      }
      for (const slug of caughtSpecies) {
        if (!speciesCaughtCounts[slug]) speciesCaughtCounts[slug] = 1;
      }
    }

    const cleanedRules: BallConfig['rules'] = {};
    for (const [slug, r] of Object.entries(parsed.ballConfig?.rules ?? {})) {
      cleanedRules[slug] = {
        ball: r.ball,
        autoCatch: Boolean(r.autoCatch),
        allowedStars: Array.isArray(r.allowedStars) ? r.allowedStars : undefined,
        alwaysCatchShiny: Boolean(r.alwaysCatchShiny),
        onlyShiny: Boolean(r.onlyShiny),
      };
    }

    return {
      ...(parsed as PersistentSaveState),
      version: 7,
      party: hydratedParty,
      pcBox: hydratedPc,
      ballConfig: {
        fallbackBall: parsed.ballConfig?.fallbackBall ?? 'pokeball',
        rules: cleanedRules,
      },
      piedadeActive,
      piedadeConfig,
      autoReturnFromCenter,
      seenSpecies,
      caughtSpecies,
      speciesDefeatedCounts,
      speciesCaughtCounts,
      claimedQuestIds: Array.isArray(parsed.claimedQuestIds) ? parsed.claimedQuestIds : [],
      evolutionsTriggered:
        typeof parsed.evolutionsTriggered === 'number' ? parsed.evolutionsTriggered : 0,
      currentRouteId,
      lastAdventureRouteId,
      unlockedRouteIds,
      visitedRouteIds,
      routeProgress: parsed.routeProgress ?? {},
      defeatedGymIds,
      gymClears: parsed.gymClears ?? {},
      gymPoints,
      gymDynamicTeams: parsed.gymDynamicTeams ?? {},
      gymRematchDefeats: parsed.gymRematchDefeats ?? {},
      defeatedByType: parsed.defeatedByType ?? {},
      trainerPoints: totalPoints,
      unlockedRegionIds,
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      bagBalls,
      bagItems: { ...createDefaultBagItems(), ...(parsed.bagItems ?? {}) },
      ownedTms,
      unlockedShopTms,
      evolutionStones,
      abilityItems,
      stats: {
        defeated: parsed.stats?.defeated ?? 0,
        caught: parsed.stats?.caught ?? 0,
        ballsThrown: parsed.stats?.ballsThrown ?? 0,
        pokegoldDropped: parsed.stats?.pokegoldDropped ?? 0,
        pokegoldSpent: parsed.stats?.pokegoldSpent ?? 0,
        piedadeTriggers: parsed.stats?.piedadeTriggers ?? 0,
        shiniesSeen: parsed.stats?.shiniesSeen ?? 0,
      },
    };
  } catch {
    return null;
  }
}

export function persistSaveState(state: PersistentSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({ ...state, savedAt: Date.now() })
    );
  } catch {
    // Ignore quota errors
  }
}

export function clearSaveState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Resolves the adventure route the trainer should return to after visiting or blacking out
 * to the Pokémon Center during auto-farm.
 */
export function resolveAutoReturnRouteId(
  lastAdventureRouteId: string | undefined,
  unlockedRouteIds: string[]
): string {
  if (
    lastAdventureRouteId &&
    lastAdventureRouteId !== POKEMON_CENTER_ROUTE_ID &&
    unlockedRouteIds.includes(lastAdventureRouteId)
  ) {
    return lastAdventureRouteId;
  }
  const firstAdventure = unlockedRouteIds.find((id) => id !== POKEMON_CENTER_ROUTE_ID);
  return firstAdventure ?? DEFAULT_ROUTE_ID;
}

/**
 * Determines whether the engine should automatically return the trainer from the
 * Pokémon Center back to their last adventure route for continuous auto-farming.
 */
export function shouldAutoReturnFromPokeCenter(params: {
  autoBattle: boolean;
  autoReturnFromCenter?: boolean;
  currentRouteId: string;
}): boolean {
  const autoReturnEnabled = params.autoReturnFromCenter ?? true;
  return params.autoBattle && autoReturnEnabled && params.currentRouteId === POKEMON_CENTER_ROUTE_ID;
}

