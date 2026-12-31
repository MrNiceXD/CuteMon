import test from 'node:test';
import assert from 'node:assert/strict';
import { getEvolutionChain, MOVES, SPECIES_BY_SLUG, SPECIES_LIST, STARTERS } from './data';
import {
  applyAbilityCapsule,
  applyAbilityPatch,
  getOverworldAbilityEffects,
  getSpeciesAbilityPool,
} from './abilities';
import { evaluateAllQuests, getClaimableQuestCount, PROF_QUESTS } from './quests';
import {
  applyEvYield,
  calculateCatchProbability,
  calculateDamage,
  calculateExpGain,
  calculateHpStat,
  calculateModifiedCatchRate,
  calculateOtherStat,
  canInflictStatus,
  getExpForLevel,
  getIvStarRank,
  getStatusEndOfTurnDamage,
  getTypeEffectiveness,
  rollRandomIvs,
} from './mechanics';
import {
  addCaughtPokemon,
  applyBlackoutPenalty,
  applyDamageWithPiedade,
  applyOverworldItemToPokemon,
  awardExpAndEvs,
  checkAndApplyEvolution,
  createDefaultAbilityItems,
  createDefaultPiedadeConfig,
  createInitialSaveState,
  createPokemonInstance,
  evolvePokemonWithStone,
  findFirstHealthyPartyIndex,
  getRelearnableMoveIds,
  getRouteDiscoveryEncounters,
  healEntireParty,
  movePartyToPc,
  movePcToParty,
  partyHasFalseSwipe,
  resolveAutoReturnRouteId,
  rollPokegoldDrop,
  rollWildLevel,
  setPartyLeader,
  shouldAutoCatchWild,
  shouldAutoReturnFromPokeCenter,
  shouldUsePiedadeForTarget,
  updatePokemonActiveMoves,
} from './simulation';
import { findPath, generateWorldMap, isoToGrid, gridToIso, POKECENTER_LANDMARKS } from './world';
import {
  filterPokedexSpecies,
  getPokedexCounts,
  getPokedexDiscoveryStatus,
} from './pokedex';
import {
  createTrainerBattle,
  executePlayerItemTurn,
  executePlayerMoveTurn,
  executePlayerSwitchTurn,
} from './battle';
import {
  ALL_SINNOH_GYMS,
  buildNextGymTeam,
  getBadgeGroupsForRegions,
  getEncounterRoutesForSpecies,
  getGymById,
  getGymRematchStatus,
  getMapNodeUnlockHint,
  getNextRecommendedMapNodeId,
  getRouteById,
  getRouteProgress,
  getTotalGymPoints,
  isGymUnlocked,
  isRouteChallengeComplete,
  POKEMON_CENTER_ROUTE,
  POKEMON_CENTER_ROUTE_ID,
  REGION_BADGE_GROUPS,
  SINNOH_CHAMPION,
  SINNOH_GYMS,
  SINNOH_MAP_NODES,
  SINNOH_ROUTES,
  STARTER_SANCTUARY_ROUTE_ID,
} from './routes';
import {
  BATTLE_ITEMS,
  canPokemonLearnTm,
  createInitialBagBalls,
  createInitialBagItems,
  DEFAULT_SHOP_TMS,
  EVOLUTION_STONE_DROP_CHANCE,
  EVOLUTION_STONES,
  getTmMoveDetails,
  getTmsForGymType,
  rollEvolutionStoneDrop,
  rollRandomTmForGymType,
  teachTmMoveToPokemon,
  TM_BY_ID,
  TM_LIST,
} from './tms';
import {
  BALL_COSTS,
  MAP_SIZE,
  MAX_PARTY_SIZE,
  PIEDADE_COST,
  TM_SHOP_PRICE,
  WILD_MAX_LEVEL,
  WILD_MIN_LEVEL,
} from './types';

test('all 27 official starters across 9 generations are registered', () => {
  assert.equal(STARTERS.length, 27);
  for (let gen = 1; gen <= 9; gen++) {
    const genStarters = STARTERS.filter((s) => s.generation === gen);
    assert.equal(genStarters.length, 3, `Generation ${gen} should have 3 starters`);
  }
});

test('18-type effectiveness chart matches official Game Freak multipliers', () => {
  assert.equal(getTypeEffectiveness('water', ['fire', 'rock']), 4);
  assert.equal(getTypeEffectiveness('fire', ['water', 'rock']), 0.25);
  assert.equal(getTypeEffectiveness('electric', ['flying']), 2);
  assert.equal(getTypeEffectiveness('electric', ['ground']), 0);
  assert.equal(getTypeEffectiveness('normal', ['ghost']), 0);
  assert.equal(getTypeEffectiveness('fighting', ['normal', 'dark']), 4);
  assert.equal(getTypeEffectiveness('dragon', ['fairy']), 0);
  assert.equal(getTypeEffectiveness('poison', ['steel']), 0);
  assert.equal(getTypeEffectiveness('ground', ['flying']), 0);
  assert.equal(getTypeEffectiveness('fairy', ['dragon', 'dark']), 4);
});

test('Gen III+ HP and stat formulas match official Pikachu Lv.100 values', () => {
  // Pikachu Base HP=35, IV=31, EV=0, Lv=100 => floor((70+31)*100/100) + 110 = 211
  assert.equal(calculateHpStat(35, 31, 0, 100), 211);
  // Pikachu Base Speed=90, IV=31, EV=252 (63), Lv=100, Timid (1.1x)
  // core = floor((180+31+63)*100/100) + 5 = 279; floor(279 * 1.1) = 306
  assert.equal(calculateOtherStat(90, 31, 252, 100, 1.1), 306);
  // Neutral nature
  assert.equal(calculateOtherStat(90, 31, 252, 100, 1.0), 279);
  // Minus nature (0.9x)
  assert.equal(calculateOtherStat(90, 31, 252, 100, 0.9), 251);
});

test('Gen V-IX damage formula applies STAB, effectiveness, crit, burn, and weather', () => {
  const baseParams = {
    attackerLevel: 10,
    attackerTypes: ['fire'] as ['fire'],
    attackerStats: { hp: 30, atk: 20, def: 15, spa: 25, spd: 15, spe: 20 },
    attackerStatus: 'none' as const,
    defenderTypes: ['grass'] as ['grass'],
    defenderStats: { hp: 30, atk: 15, def: 15, spa: 15, spd: 15, spe: 15 },
    move: MOVES.ember, // Special, power 40, fire
    forceCritical: false,
    forceRandomFactor: 1.0,
  };

  const normalHit = calculateDamage(baseParams);
  assert.equal(normalHit.stab, true);
  assert.equal(normalHit.effectiveness, 2);
  assert.equal(normalHit.isCritical, false);

  const critHit = calculateDamage({ ...baseParams, forceCritical: true });
  assert.ok(critHit.damage > normalHit.damage);

  const sunHit = calculateDamage({ ...baseParams, weather: 'sun' });
  assert.ok(sunHit.damage > normalHit.damage);

  const immuneHit = calculateDamage({
    ...baseParams,
    move: MOVES.thunder_shock,
    defenderTypes: ['ground'],
  });
  assert.equal(immuneHit.damage, 0);
  assert.equal(immuneHit.effectiveness, 0);

  // Burn halves physical damage
  const healthyPhys = calculateDamage({
    ...baseParams,
    attackerTypes: ['normal'],
    move: MOVES.tackle,
    defenderTypes: ['normal'],
  });
  const burnedPhys = calculateDamage({
    ...baseParams,
    attackerTypes: ['normal'],
    attackerStatus: 'burn',
    move: MOVES.tackle,
    defenderTypes: ['normal'],
  });
  assert.ok(burnedPhys.damage <= healthyPhys.damage);
});

test('EXP growth curves and Gen VII-IX EXP gain formula match compendium values', () => {
  assert.equal(getExpForLevel('fast', 100), 800000);
  assert.equal(getExpForLevel('medium-fast', 100), 1000000);
  assert.equal(getExpForLevel('medium-slow', 100), 1059860);
  assert.equal(getExpForLevel('slow', 100), 1250000);
  assert.equal(getExpForLevel('erratic', 100), 600000);
  assert.equal(getExpForLevel('fluctuating', 100), 1640000);

  // Higher-level opponent gives more EXP than lower-level opponent
  const vsHigher = calculateExpGain({ baseExp: 51, opponentLevel: 10, playerLevel: 5 });
  const vsLower = calculateExpGain({ baseExp: 51, opponentLevel: 2, playerLevel: 10 });
  assert.ok(vsHigher > vsLower);
});

test('capture formula increases with lower HP, better balls, and status conditions', () => {
  const fullPoke = calculateModifiedCatchRate({
    maxHp: 30,
    currentHp: 30,
    speciesCatchRate: 190,
    ball: 'pokeball',
    status: 'none',
  });
  const lowPoke = calculateModifiedCatchRate({
    maxHp: 30,
    currentHp: 1,
    speciesCatchRate: 190,
    ball: 'pokeball',
    status: 'none',
  });
  const lowUltra = calculateModifiedCatchRate({
    maxHp: 30,
    currentHp: 1,
    speciesCatchRate: 190,
    ball: 'ultraball',
    status: 'none',
  });
  const sleepUltra = calculateModifiedCatchRate({
    maxHp: 30,
    currentHp: 1,
    speciesCatchRate: 190,
    ball: 'ultraball',
    status: 'sleep',
  });

  assert.ok(lowPoke > fullPoke);
  assert.ok(lowUltra > lowPoke);
  assert.ok(sleepUltra > lowUltra);

  const prob1 = calculateCatchProbability({
    maxHp: 30,
    currentHp: 1,
    speciesCatchRate: 255,
    ball: 'ultraball',
    status: 'none',
  });
  assert.equal(prob1, 1);
});

test('IV randomization stays in 0..31 and EV caps enforce 252/510', () => {
  for (let i = 0; i < 40; i++) {
    const ivs = rollRandomIvs();
    for (const val of Object.values(ivs)) {
      assert.ok(val >= 0 && val <= 31 && Number.isInteger(val));
    }
  }

  const cappedStat = applyEvYield(
    { hp: 250, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    { hp: 10 }
  );
  assert.equal(cappedStat.hp, 252);

  const cappedTotal = applyEvYield(
    { hp: 252, atk: 252, def: 4, spa: 0, spd: 0, spe: 0 },
    { spe: 10 }
  );
  assert.equal(cappedTotal.spe, 2);
});

test('False Swipe clamps wild HP at 1 for free (0 PokéGold), gates on party move, and is sold at Poké Mart for 1000 p$', () => {
  assert.equal(PIEDADE_COST, 0);
  assert.ok(DEFAULT_SHOP_TMS.includes('tm54_false_swipe'));
  assert.equal(TM_SHOP_PRICE, 1000);
  assert.ok(TM_BY_ID.tm54_false_swipe);
  assert.equal(MOVES.false_swipe.power, 40);

  const saved = applyDamageWithPiedade({
    currentHp: 12,
    damage: 30,
    piedadeActive: true,
    pokegold: 100,
  });
  assert.equal(saved.newHp, 1);
  assert.equal(saved.piedadeTriggered, true);
  assert.equal(saved.insufficientFunds, false);
  assert.equal(saved.newPokegold, 100);

  // Works even at 0 PokéGold since False Swipe has no cost
  const freeAtZeroGold = applyDamageWithPiedade({
    currentHp: 12,
    damage: 30,
    piedadeActive: true,
    pokegold: 0,
  });
  assert.equal(freeAtZeroGold.newHp, 1);
  assert.equal(freeAtZeroGold.piedadeTriggered, true);
  assert.equal(freeAtZeroGold.insufficientFunds, false);
  assert.equal(freeAtZeroGold.newPokegold, 0);

  const normal = applyDamageWithPiedade({
    currentHp: 12,
    damage: 30,
    piedadeActive: false,
    pokegold: 100,
  });
  assert.equal(normal.newHp, 0);
  assert.equal(normal.newPokegold, 100);

  // partyHasFalseSwipe requires at least one party Pokémon knowing false_swipe
  const chimchar = createPokemonInstance({
    species: SPECIES_BY_SLUG.chimchar,
    level: 10,
    rng: () => 0.5,
  });
  assert.equal(partyHasFalseSwipe([chimchar]), false);
  const taught = teachTmMoveToPokemon(chimchar, 'tm54_false_swipe', 0);
  assert.equal(taught.ok, true);
  assert.equal(partyHasFalseSwipe([taught.updated]), true);

  // Initial save unlocks TM54 False Swipe in Poké Mart and defaults autoReturnFromCenter to true
  const initialSave = createInitialSaveState('chimchar');
  assert.ok(initialSave.unlockedShopTms.includes('tm54_false_swipe'));
  assert.equal(initialSave.autoReturnFromCenter, true);
});

test('wild spawns, 10% PokéGold drop roll, and EXP level-up work properly', () => {
  for (let i = 0; i < 50; i++) {
    const lv = rollWildLevel();
    assert.ok(lv >= WILD_MIN_LEVEL && lv <= WILD_MAX_LEVEL);
  }
  assert.equal(rollPokegoldDrop(() => 0.05), true);
  assert.equal(rollPokegoldDrop(() => 0.1), false);
  assert.equal(rollPokegoldDrop(() => 0.99), false);

  const charmander = createPokemonInstance({
    species: SPECIES_BY_SLUG.charmander,
    level: 5,
    rng: () => 0.5,
  });
  const res = awardExpAndEvs({
    pokemon: charmander,
    defeatedSpecies: SPECIES_BY_SLUG.pikachu,
    defeatedLevel: 10,
  });
  assert.ok(res.expGained > 0);
  assert.ok(res.updated.exp > charmander.exp);
  assert.equal(res.updated.evs.spe, 2);
});

test('Party (max 6) and PC Box transfers preserve leader and constraints', () => {
  let party = Array.from({ length: MAX_PARTY_SIZE }, (_, i) =>
    createPokemonInstance({
      species: SPECIES_BY_SLUG.rattata,
      level: 3 + i,
      uid: `p_${i}`,
    })
  );
  let pcBox = [] as typeof party;

  // 7th catch goes straight to PC box
  const extra = createPokemonInstance({
    species: SPECIES_BY_SLUG.pikachu,
    level: 7,
    uid: 'p_extra',
  });
  const added = addCaughtPokemon(party, pcBox, extra);
  assert.equal(added.sentToPc, true);
  assert.equal(added.party.length, 6);
  assert.equal(added.pcBox.length, 1);

  party = added.party;
  pcBox = added.pcBox;

  // Promote slot 3 to leader
  const promoted = setPartyLeader(party, 'p_2');
  assert.equal(promoted[0].uid, 'p_2');

  // Move to PC then bring back
  const movedOut = movePartyToPc(promoted, pcBox, 'p_3');
  assert.equal(movedOut.ok, true);
  assert.equal(movedOut.party.length, 5);
  assert.equal(movedOut.pcBox.length, 2);

  const movedIn = movePcToParty(movedOut.party, movedOut.pcBox, 'p_extra');
  assert.equal(movedIn.ok, true);
  assert.equal(movedIn.party.length, 6);
});

test('50x50 isometric world map has walkable spawn and invertible projection', () => {
  const map = generateWorldMap(MAP_SIZE);
  assert.equal(map.size, 50);
  assert.equal(map.tiles.length, 2500);
  assert.ok(map.spawnPoints.length > 200);
  const spawnTile = map.tiles[map.playerSpawn.y * map.size + map.playerSpawn.x];
  assert.equal(spawnTile.walkable, true);

  const iso = gridToIso(17.5, 29.25);
  const back = isoToGrid(iso.sx, iso.sy);
  assert.ok(Math.abs(back.gx - 17.5) < 0.0001);
  assert.ok(Math.abs(back.gy - 29.25) < 0.0001);
});

test('full Pokédex has 197 valid species, complete starter evolution chains, and English move names', () => {
  assert.equal(SPECIES_LIST.length, 197);

  // Every starter has a 3-stage evolution chain
  for (const starter of STARTERS) {
    const chain = getEvolutionChain(starter.slug);
    assert.equal(chain.length, 3, `${starter.name} chain should have 3 stages`);
    assert.equal(chain[0].slug, starter.slug);
    assert.ok(chain[0].evolution && SPECIES_BY_SLUG[chain[0].evolution.toSlug]);
    assert.ok(chain[1].evolution && SPECIES_BY_SLUG[chain[1].evolution.toSlug]);
  }

  // Every learnset move exists in MOVES and none use leftover PT-BR names
  const forbiddenPt = new Set([
    'Investida',
    'Arranhão',
    'Brasas',
    'Ataque Rápido',
    'Mordida',
    'Chicote de Vinha',
    'Lança-Chamas',
    'Choque do Trovão',
    'Lufada de Vento',
  ]);
  for (const move of Object.values(MOVES)) {
    assert.ok(!forbiddenPt.has(move.name), `Move ${move.id} still has Portuguese name: ${move.name}`);
  }
  for (const sp of SPECIES_LIST) {
    for (const entry of sp.learnset) {
      assert.ok(MOVES[entry.moveId], `Species ${sp.slug} references missing move ${entry.moveId}`);
    }
    if (sp.evolution) {
      assert.ok(
        SPECIES_BY_SLUG[sp.evolution.toSlug],
        `Species ${sp.slug} evolves to missing slug ${sp.evolution.toSlug}`
      );
    }
  }
});

test('automatic evolution updates species, nickname, stats, and moves', () => {
  const chimchar = createPokemonInstance({
    species: SPECIES_BY_SLUG.chimchar,
    level: 14,
    rng: () => 0.5,
  });
  const evo1 = checkAndApplyEvolution(chimchar);
  assert.equal(evo1.evolvedTo?.slug, 'monferno');
  assert.equal(evo1.updated.speciesSlug, 'monferno');
  assert.equal(evo1.updated.nickname, 'Monferno');
  assert.ok(evo1.updated.maxHp > chimchar.maxHp);

  const highLevelMonferno = { ...evo1.updated, level: 36 };
  const evo2 = checkAndApplyEvolution(highLevelMonferno);
  assert.equal(evo2.evolvedTo?.slug, 'infernape');
  assert.equal(evo2.updated.speciesSlug, 'infernape');
  assert.equal(evo2.updated.nickname, 'Infernape');
  assert.ok(evo2.updated.moves.includes('close_combat'));

  // Pichu -> Pikachu -> Raichu
  const pichuChain = getEvolutionChain('pikachu').map((s) => s.slug);
  assert.deepEqual(pichuChain, ['pichu', 'pikachu', 'raichu']);
});

test('A* pathfinding routes around obstacles and avoids corner clipping', () => {
  const map = generateWorldMap(MAP_SIZE);
  // Route around the central fence at y=20, x=11..17
  const path = findPath(map, 14, 18, 14, 22);
  assert.ok(path.length >= 4, 'Expected a multi-step detour path around the fence');
  for (let i = 0; i < path.length; i++) {
    const wp = path[i];
    const tx = Math.floor(wp.x);
    const ty = Math.floor(wp.y);
    const tile = map.tiles[ty * map.size + tx];
    assert.equal(tile.walkable, true, `Path crossed blocked tile (${tx},${ty})`);
    if (i > 0) {
      const px = Math.floor(path[i - 1].x);
      const py = Math.floor(path[i - 1].y);
      if (tx !== px && ty !== py) {
        assert.equal(map.tiles[py * map.size + tx].walkable, true, 'Diagonal corner clip X');
        assert.equal(map.tiles[ty * map.size + px].walkable, true, 'Diagonal corner clip Y');
      }
    }
  }
});

test('Pokédex progressive discovery gates unseen, seen, and caught entries without leaking hidden info', () => {
  const seenSet = new Set(['bulbasaur', 'rattata']);
  const caughtSet = new Set(['bulbasaur']);

  assert.equal(getPokedexDiscoveryStatus('bulbasaur', seenSet, caughtSet), 'caught');
  assert.equal(getPokedexDiscoveryStatus('rattata', seenSet, caughtSet), 'seen');
  assert.equal(getPokedexDiscoveryStatus('charmander', seenSet, caughtSet), 'unseen');

  const counts = getPokedexCounts(SPECIES_LIST, seenSet, caughtSet);
  assert.equal(counts.total, SPECIES_LIST.length);
  assert.equal(counts.caught, 1);
  assert.equal(counts.seen, 2);

  // Searching by name must NOT reveal unseen Pokémon (Charmander)
  const searchUnseen = filterPokedexSpecies(SPECIES_LIST, {
    search: 'charmander',
    genFilter: 0,
    typeFilter: 'all',
    statusFilter: 'all',
    seenSet,
    caughtSet,
  });
  assert.equal(searchUnseen.length, 0);

  // Searching by #id still finds unseen slot by Pokédex number
  const searchById = filterPokedexSpecies(SPECIES_LIST, {
    search: '#004',
    genFilter: 0,
    typeFilter: 'all',
    statusFilter: 'all',
    seenSet,
    caughtSet,
  });
  assert.deepEqual(searchById.map((s) => s.slug), ['charmander']);

  // Searching by name finds seen Pokémon (Rattata), but searching by region does NOT leak it
  const searchSeenByName = filterPokedexSpecies(SPECIES_LIST, {
    search: 'rattata',
    genFilter: 0,
    typeFilter: 'all',
    statusFilter: 'all',
    seenSet,
    caughtSet,
  });
  assert.deepEqual(searchSeenByName.map((s) => s.slug), ['rattata']);

  const searchRegion = filterPokedexSpecies(SPECIES_LIST, {
    search: 'kanto',
    genFilter: 0,
    typeFilter: 'all',
    statusFilter: 'all',
    seenSet,
    caughtSet,
  });
  assert.deepEqual(searchRegion.map((s) => s.slug), ['bulbasaur']);

  // Type filter only matches caught Pokémon so types of seen/unseen species aren't leaked
  const filterNormal = filterPokedexSpecies(SPECIES_LIST, {
    search: '',
    genFilter: 0,
    typeFilter: 'normal',
    statusFilter: 'all',
    seenSet,
    caughtSet,
  });
  assert.equal(filterNormal.length, 0);

  const filterGrass = filterPokedexSpecies(SPECIES_LIST, {
    search: '',
    genFilter: 0,
    typeFilter: 'grass',
    statusFilter: 'all',
    seenSet,
    caughtSet,
  });
  assert.deepEqual(filterGrass.map((s) => s.slug), ['bulbasaur']);
});

test('Sinnoh progression has 22 routes across 8 Gyms + Champion Cynthia + Starter Sanctuary', () => {
  assert.equal(SINNOH_ROUTES.length, 22);
  assert.equal(SINNOH_GYMS.length, 8);
  assert.equal(ALL_SINNOH_GYMS.length, 9);
  assert.equal(SINNOH_MAP_NODES.length, 32);

  const routeIds = SINNOH_ROUTES.map((r) => r.id);
  assert.ok(routeIds.includes('sinnoh_route_201'));
  assert.ok(routeIds.includes('sinnoh_oreburgh_gate'));
  assert.ok(routeIds.includes('sinnoh_floaroma_town'));
  assert.ok(routeIds.includes('sinnoh_valley_windworks'));
  assert.ok(routeIds.includes('sinnoh_eterna_forest'));
  assert.ok(routeIds.includes('sinnoh_route_206'));
  assert.ok(routeIds.includes('sinnoh_great_marsh'));
  assert.ok(routeIds.includes('sinnoh_lost_tower'));
  assert.ok(routeIds.includes('sinnoh_iron_island'));
  assert.ok(routeIds.includes('sinnoh_lake_acuity'));
  assert.ok(routeIds.includes('sinnoh_route_222'));

  // All route encounters and trainers reference valid species & moves
  for (const route of SINNOH_ROUTES) {
    assert.ok(route.encounters.length >= 2);
    for (const enc of route.encounters) {
      assert.ok(SPECIES_BY_SLUG[enc.slug], `Missing encounter species ${enc.slug}`);
    }
    for (const tp of route.challenge.trainer.team) {
      assert.ok(SPECIES_BY_SLUG[tp.speciesSlug], `Missing trainer species ${tp.speciesSlug}`);
      for (const m of tp.moves ?? []) {
        assert.ok(MOVES[m], `Missing trainer move ${m}`);
      }
    }
    // Every biome generates a valid 50x50 map with walkable spawn
    const m = generateWorldMap(MAP_SIZE, route.biome, route.mapSeed);
    assert.equal(m.biome, route.biome);
    assert.equal(m.tiles[m.playerSpawn.y * m.size + m.playerSpawn.x].walkable, true);
  }

  // Pokédex encounter routes report Sinnoh locations cleanly
  const shinxRoutes = getEncounterRoutesForSpecies('shinx');
  assert.ok(shinxRoutes.length >= 3);
  const drifloonRoutes = getEncounterRoutesForSpecies('drifloon');
  assert.deepEqual(drifloonRoutes.map((r) => r.route.id), ['sinnoh_valley_windworks']);
});

test('route challenge completion gates next route and Gym unlocks properly', () => {
  const gate = getRouteById('sinnoh_oreburgh_gate');
  const roarkGym = getGymById('gym_oreburgh')!;
  assert.equal(isRouteChallengeComplete(gate, getRouteProgress({}, gate.id)), false);
  assert.equal(isGymUnlocked(roarkGym, {}), false);

  // Wild goals met without defeating trainer -> still locked
  const partialProgress = {
    sinnoh_oreburgh_gate: {
      defeated: gate.challenge.defeatWildCount,
      caught: gate.challenge.catchWildCount,
      trainerDefeated: false,
    },
  };
  assert.equal(isRouteChallengeComplete(gate, getRouteProgress(partialProgress, gate.id)), false);
  assert.equal(isGymUnlocked(roarkGym, partialProgress), false);

  // Both wild goals + route trainer defeated -> Oreburgh Gym unlocked!
  const completeProgress = {
    sinnoh_oreburgh_gate: {
      defeated: gate.challenge.defeatWildCount,
      caught: gate.challenge.catchWildCount,
      trainerDefeated: true,
    },
  };
  assert.equal(isRouteChallengeComplete(gate, getRouteProgress(completeProgress, gate.id)), true);
  assert.equal(isGymUnlocked(roarkGym, completeProgress), true);
});

test('Gym TMs & HMs strictly match Gym elemental type (HM04 Strength only in Normal Gyms) and enforce compatibility', () => {
  // Rock Gym pool MUST NOT contain Normal/Fighting HMs such as HM04 Strength or HM06 Rock Smash
  const rockPool = getTmsForGymType('rock');
  assert.ok(rockPool.length >= 5);
  assert.ok(rockPool.every((tm) => tm.type === 'rock'));
  assert.equal(rockPool.some((tm) => tm.id === 'hm04_strength'), false);
  assert.equal(rockPool.some((tm) => tm.id === 'hm06_rock_smash'), false);

  // Normal Gym pool includes Normal-type HMs (Strength, Cut, Rock Climb)
  const normalPool = getTmsForGymType('normal');
  assert.ok(normalPool.every((tm) => tm.type === 'normal'));
  assert.equal(normalPool.some((tm) => tm.id === 'hm04_strength'), true);
  assert.equal(normalPool.some((tm) => tm.id === 'hm01_cut'), true);
  assert.equal(normalPool.some((tm) => tm.id === 'hm08_rock_climb'), true);

  // Water Gym pool includes Surf & Waterfall; Flying includes Fly & Defog; Fighting includes Rock Smash
  assert.equal(getTmsForGymType('water').some((tm) => tm.id === 'hm03_surf'), true);
  assert.equal(getTmsForGymType('flying').some((tm) => tm.id === 'hm02_fly'), true);
  assert.equal(getTmsForGymType('fighting').some((tm) => tm.id === 'hm06_rock_smash'), true);

  const rockTms = new Set<string>();
  const grassTms = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const r = rollRandomTmForGymType('rock', () => (i % 10) / 10);
    assert.equal(r.type, 'rock');
    assert.notEqual(r.id, 'hm04_strength');
    assert.ok(MOVES[r.moveId]);
    rockTms.add(r.id);

    const g = rollRandomTmForGymType('grass', () => (i % 12) / 12);
    assert.equal(g.type, 'grass');
    assert.ok(MOVES[g.moveId]);
    grassTms.add(g.id);
  }
  assert.ok(rockTms.size >= 5, 'Should roll multiple Rock TMs across generations');
  assert.ok(grassTms.size >= 5, 'Should roll multiple Grass TMs across generations');

  // Monferno can learn TM39 Rock Tomb & TM86 Grass Knot (official compatibility)
  const monferno = createPokemonInstance({
    species: SPECIES_BY_SLUG.monferno,
    level: 16,
    rng: () => 0.5,
  });
  const taught = teachTmMoveToPokemon(monferno, 'tm39_rock_tomb', 0);
  assert.equal(taught.ok, true);
  assert.ok(taught.updated.moves.includes('rock_tomb'));

  // Replacing slot 0 on a 4-move Pokémon puts the TM move in slot 0
  const fourMoveMon = { ...taught.updated, moves: ['ember', 'mach_punch', 'fury_swipes', 'flame_wheel'] };
  const replaced = teachTmMoveToPokemon(fourMoveMon, 'tm86_grass_knot', 0);
  assert.equal(replaced.ok, true);
  assert.equal(replaced.updated.moves[0], 'grass_knot');
});

test('official turn-based Gym battle engine supports full team, items, switching, and Gym TM victory rewards', () => {
  const roarkGym = getGymById('gym_oreburgh')!;
  const piplup = createPokemonInstance({
    species: SPECIES_BY_SLUG.prinplup,
    level: 26,
    rng: () => 0.5,
    uid: 'ally_1',
  });
  const turtwig = createPokemonInstance({
    species: SPECIES_BY_SLUG.grotle,
    level: 25,
    rng: () => 0.5,
    uid: 'ally_2',
  });

  let state = createTrainerBattle({
    def: roarkGym.leader,
    playerParty: [piplup, turtwig],
    bagItems: createInitialBagItems(),
    rng: () => 0.4,
  });
  assert.equal(state.phase, 'choose_action');
  assert.equal(state.enemyTeam.length, 3);
  assert.deepEqual(state.seenEnemySlugs, ['geodude']);

  // Switch to ally 2 (Grotle) and verify active index changes and opponent attacks
  state = executePlayerSwitchTurn(state, 1, () => 0.4);
  assert.equal(state.activePlayerIndex, 1);

  // If damaged, test Potion usage decrements bag count
  if (state.playerParty[1].currentHp < state.playerParty[1].maxHp) {
    const beforePotions = state.bagItems.potion;
    state = executePlayerItemTurn(state, 'potion', 1, () => 0.4);
    assert.equal(state.bagItems.potion, beforePotions - 1);
  }

  // Fight turns until Gym victory
  let guard = 0;
  while (state.phase === 'choose_action' && guard < 25) {
    const active = state.playerParty[state.activePlayerIndex];
    const bestMove = active.moves[active.moves.length - 1] ?? 'tackle';
    state = executePlayerMoveTurn(state, bestMove, () => 0.4);
    guard++;
  }

  assert.equal(state.phase, 'victory');
  assert.ok(state.rewardSummary);
  assert.equal(state.rewardSummary?.pokegold, roarkGym.leader.rewardGold);
  assert.equal(state.rewardSummary?.badgeName, 'Coal Badge');
  assert.equal(state.rewardSummary?.trainerPointsDelta, 1);
  assert.equal(state.rewardSummary?.tm?.type, 'rock');
  assert.ok(state.seenEnemySlugs.includes('geodude'));
  assert.ok(state.seenEnemySlugs.includes('onix'));
  assert.ok(state.seenEnemySlugs.includes('cranidos'));
});

test('official status immunities and end-of-turn damage fractions match Game Freak rules', () => {
  // Type immunities
  assert.equal(canInflictStatus('burn', ['fire'], 'none').ok, false);
  assert.equal(canInflictStatus('burn', ['fire'], 'none').reason, 'type_immune');
  assert.equal(canInflictStatus('burn', ['grass'], 'none').ok, true);
  assert.equal(canInflictStatus('paralysis', ['electric'], 'none').ok, false);
  assert.equal(canInflictStatus('paralysis', ['flying'], 'none').ok, true);
  assert.equal(canInflictStatus('poison', ['poison'], 'none').ok, false);
  assert.equal(canInflictStatus('poison', ['steel'], 'none').ok, false);
  assert.equal(canInflictStatus('poison', ['grass'], 'none').ok, true);
  assert.equal(canInflictStatus('freeze', ['ice'], 'none').ok, false);
  assert.equal(canInflictStatus('freeze', ['water'], 'none').ok, true);
  // Cannot stack a second major status condition
  assert.equal(canInflictStatus('sleep', ['normal'], 'burn').ok, false);
  assert.equal(canInflictStatus('sleep', ['normal'], 'burn').reason, 'already_status');

  // Official EOT damage: Burn = 1/16 max HP, Poison = 1/8 max HP (minimum 1)
  assert.equal(getStatusEndOfTurnDamage('burn', 160), 10);
  assert.equal(getStatusEndOfTurnDamage('poison', 160), 20);
  assert.equal(getStatusEndOfTurnDamage('burn', 12), 1);
  assert.equal(getStatusEndOfTurnDamage('poison', 12), 1);
  assert.equal(getStatusEndOfTurnDamage('paralysis', 160), 0);
  assert.equal(getStatusEndOfTurnDamage('sleep', 160), 0);
  assert.equal(getStatusEndOfTurnDamage('freeze', 160), 0);
});

test('turn-based battle handles Freeze thaw, Sleep countdown, Paralysis skip, Poison 1/8 vs Burn 1/16, and animation timeline', () => {
  const customTrainer = {
    id: 'test_status_trainer',
    kind: 'route_trainer' as const,
    title: 'Teste',
    name: 'Cynthia',
    rewardGold: 100,
    team: [{ speciesSlug: 'snorlax', level: 20, moves: ['tackle'] }],
  };

  // 1. Burn (1/16) vs Poison (1/8) + Will-O-Wisp / Fire immunity + choreographed BattleAnimStep timeline
  const chimchar = createPokemonInstance({
    species: SPECIES_BY_SLUG.chimchar,
    level: 20,
    rng: () => 0.5,
    uid: 'p_chim',
  });
  chimchar.moves = ['will_o_wisp', 'ember', 'tackle', 'ice_beam'];

  let state = createTrainerBattle({
    def: customTrainer,
    playerParty: [chimchar],
    bagItems: createInitialBagItems(),
    rng: () => 0.5,
  });

  // Opening battle produces send-out animation steps
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'send_out' && s.actor === 'enemy'));
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'send_out' && s.actor === 'player'));

  // Inflict Burn with Will-O-Wisp and verify EOT Burn damage (1/16)
  const enemyMaxHp = state.enemyTeam[0].maxHp;
  state = executePlayerMoveTurn(state, 'will_o_wisp', () => 0.5);
  assert.equal(state.enemyTeam[0].status, 'burn');
  assert.equal(
    state.enemyTeam[0].currentHp,
    enemyMaxHp - getStatusEndOfTurnDamage('burn', enemyMaxHp)
  );
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'status_inflict' && s.status === 'burn'));

  // 2. Poison deals 1/8 max HP even on an Item turn (e.g., player uses Potion)
  state.enemyTeam[0].status = 'poison';
  state.enemyTeam[0].currentHp = enemyMaxHp;
  state.playerParty[0].currentHp = Math.max(1, state.playerParty[0].maxHp - 15);
  state = executePlayerItemTurn(state, 'potion', 0, () => 0.5);
  assert.equal(
    state.enemyTeam[0].currentHp,
    enemyMaxHp - getStatusEndOfTurnDamage('poison', enemyMaxHp)
  );
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'heal'));

  // 3. Freeze blocks action when rng >= 0.20, and Fire move thaws immediately!
  state.enemyTeam[0].status = 'freeze';
  state.enemyTeam[0].currentHp = enemyMaxHp;
  const playerHpBeforeFreezeTurn = state.playerParty[0].currentHp;
  // Player uses Tackle (non-Fire), rng=0.5 means enemy fails 20% thaw check and cannot attack
  state = executePlayerMoveTurn(state, 'tackle', () => 0.5);
  assert.equal(state.enemyTeam[0].status, 'freeze');
  assert.equal(state.playerParty[0].currentHp, playerHpBeforeFreezeTurn);
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'attack' && s.moveName === 'Tackle'));
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'hit' && s.damage && s.damage > 0));

  // Now player uses Ember (Fire move) -> enemy thaws immediately!
  state = executePlayerMoveTurn(state, 'ember', () => 0.5);
  assert.equal(state.enemyTeam[0].status, 'none');

  // 4. Sleep prevents action for remaining turns, then wakes and acts
  state.playerParty[0].currentHp = state.playerParty[0].maxHp;
  state.enemyTeam[0].currentHp = enemyMaxHp;
  state.enemyTeam[0].status = 'sleep';
  state.enemyTeam[0].sleepTurns = 2;
  const hpBeforeSleep = state.playerParty[0].currentHp;
  state = executePlayerMoveTurn(state, 'tackle', () => 0.5);
  assert.equal(state.enemyTeam[0].status, 'sleep');
  assert.equal(state.enemyTeam[0].sleepTurns, 1);
  assert.equal(state.playerParty[0].currentHp, hpBeforeSleep);

  // Next turn: sleepTurns hits 0 -> wakes up and attacks!
  state = executePlayerMoveTurn(state, 'tackle', () => 0.5);
  assert.equal(state.enemyTeam[0].status, 'none');
  assert.ok(state.playerParty[0].currentHp < hpBeforeSleep);

  // 5. Paralysis skips turn when rng < 0.25 and halves speed
  state.playerParty[0].currentHp = state.playerParty[0].maxHp;
  state.enemyTeam[0].currentHp = enemyMaxHp;
  state.enemyTeam[0].status = 'paralysis';
  const hpBeforePara = state.playerParty[0].currentHp;
  state = executePlayerMoveTurn(state, 'tackle', () => 0.1);
  assert.equal(state.playerParty[0].currentHp, hpBeforePara);
  assert.ok(state.lastTurnSteps.some((s) => s.kind === 'status_blocked' && s.status === 'paralysis'));

  // 6. Grass-type is immune to Sleep Powder; Ground-type is immune to Thunder Wave
  const grassTargetTrainer = {
    id: 'test_grass_trainer',
    kind: 'route_trainer' as const,
    title: 'Teste',
    name: 'Gardenia',
    rewardGold: 100,
    team: [{ speciesSlug: 'turtwig', level: 12, moves: ['tackle'] }],
  };
  const statusTester = createPokemonInstance({
    species: SPECIES_BY_SLUG.shinx,
    level: 20,
    rng: () => 0.5,
    uid: 'p_shinx',
  });
  statusTester.moves = ['sleep_powder', 'thunder_wave', 'tackle'];
  let grassBattle = createTrainerBattle({
    def: grassTargetTrainer,
    playerParty: [statusTester],
    bagItems: createInitialBagItems(),
    rng: () => 0.5,
  });
  grassBattle = executePlayerMoveTurn(grassBattle, 'sleep_powder', () => 0.5);
  assert.equal(grassBattle.enemyTeam[0].status, 'none');

  const groundTargetTrainer = {
    id: 'test_ground_trainer',
    kind: 'route_trainer' as const,
    title: 'Teste',
    name: 'Roark',
    rewardGold: 100,
    team: [{ speciesSlug: 'geodude', level: 12, moves: ['tackle'] }],
  };
  let groundBattle = createTrainerBattle({
    def: groundTargetTrainer,
    playerParty: [statusTester],
    bagItems: createInitialBagItems(),
    rng: () => 0.5,
  });
  groundBattle = executePlayerMoveTurn(groundBattle, 'thunder_wave', () => 0.5);
  assert.equal(groundBattle.enemyTeam[0].status, 'none');
});

test('Gym rematch requires 200 defeats of the Gym elemental type plus a PokéGold entry fee', () => {
  const oreburgh = getGymById('gym_oreburgh')!;
  const eterna = getGymById('gym_eterna')!;
  const gate = getRouteById('sinnoh_oreburgh_gate');

  const unlockedProgress = {
    sinnoh_oreburgh_gate: {
      defeated: gate.challenge.defeatWildCount,
      caught: gate.challenge.catchWildCount,
      trainerDefeated: true,
    },
  };

  // First clear is free once unlocked
  const firstClear = getGymRematchStatus({
    gym: oreburgh,
    routeProgress: unlockedProgress,
    defeatedGymIds: [],
    gymRematchDefeats: {},
    pokegold: 0,
  });
  assert.equal(firstClear.unlocked, true);
  assert.equal(firstClear.isRematch, false);
  assert.equal(firstClear.canChallenge, true);
  assert.equal(firstClear.pokegoldCost, 0);

  // After first defeat, rematch is blocked until 200 Rock defeats + 600₽
  const blockedBoth = getGymRematchStatus({
    gym: oreburgh,
    routeProgress: unlockedProgress,
    defeatedGymIds: [oreburgh.id],
    gymRematchDefeats: { [oreburgh.id]: 120 },
    pokegold: 300,
  });
  assert.equal(blockedBoth.isRematch, true);
  assert.equal(blockedBoth.canChallenge, false);
  assert.equal(blockedBoth.defeatsRequired, 200);
  assert.equal(blockedBoth.defeatsRemaining, 80);
  assert.equal(blockedBoth.pokegoldCost, 600);
  assert.equal(blockedBoth.hasEnoughGold, false);

  // 200 defeats met, but insufficient PokéGold -> still blocked
  const blockedGold = getGymRematchStatus({
    gym: oreburgh,
    routeProgress: unlockedProgress,
    defeatedGymIds: [oreburgh.id],
    gymRematchDefeats: { [oreburgh.id]: 200 },
    pokegold: 599,
  });
  assert.equal(blockedGold.defeatsRemaining, 0);
  assert.equal(blockedGold.hasEnoughGold, false);
  assert.equal(blockedGold.canChallenge, false);

  // Both 200 Rock defeats + 600₽ met -> rematch unlocked!
  const ready = getGymRematchStatus({
    gym: oreburgh,
    routeProgress: unlockedProgress,
    defeatedGymIds: [oreburgh.id],
    gymRematchDefeats: { [oreburgh.id]: 205 },
    pokegold: 600,
  });
  assert.equal(ready.canChallenge, true);
  assert.equal(ready.defeatsRemaining, 0);
  assert.equal(ready.hasEnoughGold, true);

  // Eterna Gym rematch requires 200 Grass defeats + 1000₽
  assert.equal(eterna.rematchRequirement.defeatTypeCount, 200);
  assert.equal(eterna.rematchRequirement.pokegoldCost, 1000);
  assert.ok(eterna.rematchRequirement.pokegoldCost > eterna.leader.rewardGold);
  assert.ok(oreburgh.rematchRequirement.pokegoldCost > oreburgh.leader.rewardGold);
});

test('Piedade species configuration filters targets accurately and route config gates unseen species', () => {
  const defaultCfg = createDefaultPiedadeConfig();
  // Master toggle OFF -> never triggers
  assert.equal(shouldUsePiedadeForTarget(false, defaultCfg, 'starly'), false);
  // Default applyToAll=true + master ON -> applies to any species
  assert.equal(shouldUsePiedadeForTarget(true, defaultCfg, 'starly'), true);
  assert.equal(shouldUsePiedadeForTarget(true, defaultCfg, 'bidoof'), true);

  // Selective mode -> only marked species are protected at 1 HP
  const selectiveCfg = {
    applyToAll: false,
    species: { shinx: true, starly: false },
  };
  assert.equal(shouldUsePiedadeForTarget(true, selectiveCfg, 'shinx'), true);
  assert.equal(shouldUsePiedadeForTarget(true, selectiveCfg, 'starly'), false);
  assert.equal(shouldUsePiedadeForTarget(true, selectiveCfg, 'bidoof'), false);
  assert.equal(shouldUsePiedadeForTarget(false, selectiveCfg, 'shinx'), false);

  // Route discovery filter exposes only seen/caught species on the current route
  const route201 = getRouteById('sinnoh_route_201');
  const annotated = getRouteDiscoveryEncounters(route201.encounters, ['starly'], []);
  const starlyEntry = annotated.find((e) => e.slug === 'starly');
  const bidoofEntry = annotated.find((e) => e.slug === 'bidoof');
  assert.equal(starlyEntry?.discovered, true);
  assert.equal(bidoofEntry?.discovered, false);
});

test('blackout deducts 10% PokéGold, heals party at Centro Pokémon, and preserves fainting/switching order', () => {
  assert.deepEqual(applyBlackoutPenalty(500), { lostGold: 50, newPokegold: 450 });
  assert.deepEqual(applyBlackoutPenalty(95), { lostGold: 9, newPokegold: 86 });
  assert.deepEqual(applyBlackoutPenalty(0), { lostGold: 0, newPokegold: 0 });
  assert.deepEqual(applyBlackoutPenalty(9), { lostGold: 0, newPokegold: 9 });

  const p1 = createPokemonInstance({
    species: SPECIES_BY_SLUG.chimchar,
    level: 10,
    rng: () => 0.5,
    uid: 'party_1',
  });
  const p2 = createPokemonInstance({
    species: SPECIES_BY_SLUG.shinx,
    level: 10,
    rng: () => 0.5,
    uid: 'party_2',
  });
  p1.currentHp = 0;
  p1.status = 'burn';
  p2.currentHp = 4;
  p2.status = 'paralysis';

  assert.equal(findFirstHealthyPartyIndex([p1, p2]), 1);
  assert.equal(findFirstHealthyPartyIndex([p1, { ...p2, currentHp: 0 }]), -1);

  const healed = healEntireParty([p1, p2]);
  assert.equal(healed[0].currentHp, healed[0].maxHp);
  assert.equal(healed[0].status, 'none');
  assert.equal(healed[1].currentHp, healed[1].maxHp);
  assert.equal(healed[1].status, 'none');
});

test('Poké Mart catalog prices and overworld/battle potion items match exact requested values', () => {
  // Exact Poké Ball prices
  assert.equal(BALL_COSTS.pokeball, 10);
  assert.equal(BALL_COSTS.greatball, 50);
  assert.equal(BALL_COSTS.ultraball, 200);

  // Exact Potion prices
  assert.equal(BATTLE_ITEMS.potion.cost, 10);
  assert.equal(BATTLE_ITEMS.super_potion.cost, 50);
  assert.equal(BATTLE_ITEMS.hyper_potion.cost, 500);
  assert.equal(BATTLE_ITEMS.max_potion.cost, 1500);
  assert.equal(BATTLE_ITEMS.max_potion.fullHealHp, true);

  const startBalls = createInitialBagBalls();
  assert.equal(startBalls.pokeball, 10);
  assert.equal(startBalls.greatball, 0);
  assert.equal(startBalls.ultraball, 0);

  // Overworld healing with Potion, Super Potion, Hyper Potion, Max Potion, Full Heal, Revive
  const torterra = createPokemonInstance({
    species: SPECIES_BY_SLUG.torterra,
    level: 60,
    rng: () => 0.5,
    uid: 'p_torterra',
  });
  torterra.currentHp = 10;

  const afterPotion = applyOverworldItemToPokemon(torterra, 'potion');
  assert.equal(afterPotion.ok, true);
  assert.equal(afterPotion.updated.currentHp, 30);

  const afterSuper = applyOverworldItemToPokemon(afterPotion.updated, 'super_potion');
  assert.equal(afterSuper.ok, true);
  assert.equal(afterSuper.updated.currentHp, 80);

  const afterHyper = applyOverworldItemToPokemon(afterSuper.updated, 'hyper_potion');
  assert.equal(afterHyper.ok, true);
  assert.equal(afterHyper.updated.currentHp, Math.min(torterra.maxHp, 280));

  const damagedAgain = { ...torterra, currentHp: 5 };
  const afterMax = applyOverworldItemToPokemon(damagedAgain, 'max_potion');
  assert.equal(afterMax.ok, true);
  assert.equal(afterMax.updated.currentHp, torterra.maxHp);

  const fainted = { ...torterra, currentHp: 0, status: 'poison' as const };
  assert.equal(applyOverworldItemToPokemon(fainted, 'potion').ok, false);
  const revived = applyOverworldItemToPokemon(fainted, 'revive');
  assert.equal(revived.ok, true);
  assert.equal(revived.updated.currentHp, Math.floor(torterra.maxHp / 2));
  assert.equal(revived.updated.status, 'none');

  // Turn-based battle supports Max Potion full heal and respects starting fainted lead
  const ally1 = { ...torterra, uid: 'b1', currentHp: 0 };
  const ally2 = { ...torterra, uid: 'b2', currentHp: 12 };
  const trainer = {
    id: 'test_potion_trainer',
    kind: 'route_trainer' as const,
    title: 'Teste',
    name: 'Barry',
    rewardGold: 50,
    team: [{ speciesSlug: 'starly', level: 5, moves: ['tackle'] }],
  };
  const bag = { ...createInitialBagItems(), max_potion: 2, hyper_potion: 1 };
  let battle = createTrainerBattle({
    def: trainer,
    playerParty: [ally1, ally2],
    bagItems: bag,
    rng: () => 0.5,
  });
  // Should automatically send out healthy ally2 (index 1), not fainted ally1
  assert.equal(battle.activePlayerIndex, 1);
  battle = executePlayerItemTurn(battle, 'max_potion', 1, () => 0.5);
  assert.equal(battle.bagItems.max_potion, 1);
  assert.ok(battle.playerParty[1].currentHp > torterra.maxHp - 15);
});

test('Centro Pokémon safe-zone map generates cleanly with 0 wild spawns and interactive landmarks', () => {
  assert.equal(POKEMON_CENTER_ROUTE.id, POKEMON_CENTER_ROUTE_ID);
  assert.equal(POKEMON_CENTER_ROUTE.isSafeZone, true);
  assert.equal(POKEMON_CENTER_ROUTE.encounters.length, 0);
  assert.equal(getRouteById(POKEMON_CENTER_ROUTE_ID).id, POKEMON_CENTER_ROUTE_ID);

  const centerMap = generateWorldMap(MAP_SIZE, 'pokecenter', POKEMON_CENTER_ROUTE.mapSeed);
  assert.equal(centerMap.biome, 'pokecenter');
  assert.equal(centerMap.spawnPoints.length, 0);
  const spawnTile = centerMap.tiles[centerMap.playerSpawn.y * centerMap.size + centerMap.playerSpawn.x];
  assert.equal(spawnTile.walkable, true);
  assert.ok(centerMap.tiles.some((t) => t.prop === 'heal_counter'));
  assert.ok(centerMap.tiles.some((t) => t.prop === 'mart_counter'));
  assert.ok(centerMap.tiles.some((t) => t.prop === 'pc_terminal'));
  assert.ok(centerMap.tiles.some((t) => t.prop === 'bench'));
  assert.ok(centerMap.tiles.some((t) => t.prop === 'quest_professor'));
  const healTile =
    centerMap.tiles[
      POKECENTER_LANDMARKS.healCounter.y * centerMap.size + POKECENTER_LANDMARKS.healCounter.x
    ];
  assert.equal(healTile.prop, 'heal_counter');
  const profTile =
    centerMap.tiles[
      POKECENTER_LANDMARKS.questProfessor.y * centerMap.size + POKECENTER_LANDMARKS.questProfessor.x
    ];
  assert.equal(profTile.prop, 'quest_professor');
  const profWalkableAdjacent =
    centerMap.tiles[
      POKECENTER_LANDMARKS.questProfessor.y * centerMap.size +
        (POKECENTER_LANDMARKS.questProfessor.x + 1)
    ];
  assert.equal(profWalkableAdjacent.walkable, true);
});

test('official Evolution Stones & Link Stone govern stone/trade evolutions and drop at 0.01% by type', () => {
  // Pikachu MUST NOT auto-evolve at Lv. 22 — it evolves only with Thunder Stone
  const pikachu = createPokemonInstance({
    species: SPECIES_BY_SLUG.pikachu,
    level: 25,
    rng: () => 0.5,
  });
  const autoCheck = checkAndApplyEvolution(pikachu);
  assert.equal(autoCheck.evolved, false);
  assert.equal(autoCheck.updated.speciesSlug, 'pikachu');

  // Wrong stone fails
  const wrongStone = evolvePokemonWithStone(pikachu, 'water_stone');
  assert.equal(wrongStone.ok, false);
  assert.equal(wrongStone.updated.speciesSlug, 'pikachu');

  // Thunder Stone evolves Pikachu -> Raichu
  const thunderEvo = evolvePokemonWithStone(pikachu, 'thunder_stone');
  assert.equal(thunderEvo.ok, true);
  assert.equal(thunderEvo.updated.speciesSlug, 'raichu');

  // Trade evolutions (Kadabra, Graveler, Haunter, Onix) evolve via Link Stone, NOT level-up
  for (const [fromSlug, toSlug] of [
    ['kadabra', 'alakazam'],
    ['graveler', 'golem'],
    ['haunter', 'gengar'],
    ['onix', 'steelix'],
  ]) {
    const mon = createPokemonInstance({
      species: SPECIES_BY_SLUG[fromSlug],
      level: 45,
      rng: () => 0.5,
    });
    assert.equal(checkAndApplyEvolution(mon).evolved, false, `${fromSlug} must not auto-evolve`);
    const linkEvo = evolvePokemonWithStone(mon, 'link_stone');
    assert.equal(linkEvo.ok, true, `${fromSlug} should evolve via Link Stone`);
    assert.equal(linkEvo.updated.speciesSlug, toSlug);
  }

  // Exact 0.01% (0.0001) drop rate by defeated Pokémon elemental type
  assert.equal(EVOLUTION_STONE_DROP_CHANCE, 0.0001);
  assert.equal(rollEvolutionStoneDrop(['electric'], () => 0.00005), 'thunder_stone');
  assert.equal(rollEvolutionStoneDrop(['electric'], () => 0.0001), null);
  assert.equal(rollEvolutionStoneDrop(['electric'], () => 0.5), null);
  assert.equal(rollEvolutionStoneDrop(['water'], () => 0.00001), 'water_stone');
  assert.equal(rollEvolutionStoneDrop(['fire'], () => 0.00001), 'fire_stone');
});

test('IV Star Rank maps 0..186 IV totals cleanly across 0 to 5 stars', () => {
  assert.equal(getIvStarRank({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }), 0);
  assert.equal(getIvStarRank({ hp: 5, atk: 5, def: 5, spa: 5, spd: 5, spe: 5 }), 0);
  assert.equal(getIvStarRank({ hp: 10, atk: 10, def: 10, spa: 10, spd: 10, spe: 10 }), 1);
  assert.equal(getIvStarRank({ hp: 15, atk: 15, def: 15, spa: 15, spd: 15, spe: 15 }), 2);
  assert.equal(getIvStarRank({ hp: 20, atk: 20, def: 20, spa: 20, spd: 20, spe: 20 }), 3);
  assert.equal(getIvStarRank({ hp: 25, atk: 25, def: 25, spa: 25, spd: 25, spe: 25 }), 4);
  assert.equal(getIvStarRank({ hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }), 5);
});

test('Scarlet/Violet Move Relearner swaps active moves with previously learned & TM moves', () => {
  const infernape = createPokemonInstance({
    species: SPECIES_BY_SLUG.infernape,
    level: 36,
    rng: () => 0.5,
  });
  // Teach TM39 Rock Tomb so it enters rememberedMoves
  const taught = teachTmMoveToPokemon(infernape, 'tm39_rock_tomb', 0);
  assert.equal(taught.ok, true);

  const relearnable = getRelearnableMoveIds(taught.updated);
  assert.ok(relearnable.includes('scratch'), 'Should include pre-evolution Chimchar level-1 move');
  assert.ok(relearnable.includes('ember'), 'Should include Chimchar move');
  assert.ok(relearnable.includes('close_combat'), 'Should include Infernape Lv.36 move');
  assert.ok(relearnable.includes('rock_tomb'), 'Should retain taught TM move');

  const swapped = updatePokemonActiveMoves(taught.updated, [
    'ember',
    'close_combat',
    'rock_tomb',
    'scratch',
  ]);
  assert.equal(swapped.ok, true);
  assert.deepEqual(swapped.updated.moves, ['ember', 'close_combat', 'rock_tomb', 'scratch']);

  // Cannot equip an unlearned move like Surf
  const invalid = updatePokemonActiveMoves(taught.updated, ['surf']);
  assert.equal(invalid.ok, false);
});

test('official TM/HM compatibility rejects incompatible learners and includes all 8 Sinnoh HMs', () => {
  // All 8 official Sinnoh HMs are in TM_LIST and eligible as Gym rewards
  const hms = TM_LIST.filter((tm) => tm.isHm);
  assert.equal(hms.length, 8);
  assert.ok(TM_BY_ID.hm01_cut && TM_BY_ID.hm03_surf && TM_BY_ID.hm06_rock_smash && TM_BY_ID.hm08_rock_climb);

  // Pikachu CANNOT learn Surf or Leaf Storm, CAN learn Thunderbolt & Grass Knot
  const pikachuSp = SPECIES_BY_SLUG.pikachu;
  assert.equal(canPokemonLearnTm(pikachuSp, TM_BY_ID.tm24_thunderbolt), true);
  assert.equal(canPokemonLearnTm(pikachuSp, TM_BY_ID.tm86_grass_knot), true);
  assert.equal(canPokemonLearnTm(pikachuSp, TM_BY_ID.hm03_surf), false);
  assert.equal(canPokemonLearnTm(pikachuSp, TM_BY_ID.tm71_leaf_storm), false);

  // Gastly CANNOT learn Rock Slide or Surf, CAN learn Shadow Ball & Thunderbolt
  const gastlySp = SPECIES_BY_SLUG.gastly;
  assert.equal(canPokemonLearnTm(gastlySp, TM_BY_ID.tm30_shadow_ball), true);
  assert.equal(canPokemonLearnTm(gastlySp, TM_BY_ID.tm48_rock_slide), false);
  assert.equal(canPokemonLearnTm(gastlySp, TM_BY_ID.hm03_surf), false);
});

test('Gym Rematch Scaling adds +5 levels, grows to 6 same-type Pokémon, swaps weakest at 6, and rotates at Lv.100', () => {
  const roarkGym = getGymById('gym_oreburgh')!;
  assert.equal(SINNOH_MAP_NODES.length, 32);
  assert.ok(REGION_BADGE_GROUPS.some((g) => g.regionId === 'sinnoh' && g.badges.length === 9));

  // Clear 1: 3 -> 4 Rock Pokémon, all +5 levels
  const team1 = buildNextGymTeam({
    gym: roarkGym,
    currentTeam: roarkGym.leader.team,
    clearCount: 1,
    rng: () => 0.2,
  });
  assert.equal(team1.length, 4);
  assert.equal(team1[0].level, roarkGym.leader.team[0].level + 5);
  for (const m of team1) {
    assert.ok(SPECIES_BY_SLUG[m.speciesSlug].types.includes('rock'));
  }

  // Grow all the way to 6 Pokémon (Clears 2 and 3)
  const team2 = buildNextGymTeam({ gym: roarkGym, currentTeam: team1, clearCount: 2, rng: () => 0.3 });
  assert.equal(team2.length, 5);
  const team3 = buildNextGymTeam({ gym: roarkGym, currentTeam: team2, clearCount: 3, rng: () => 0.4 });
  assert.equal(team3.length, 6);

  // Clear 4 (at 6 Pokémon): stays 6, swaps weakest for stronger Rock-type, +5 levels
  const team4 = buildNextGymTeam({ gym: roarkGym, currentTeam: team3, clearCount: 4, rng: () => 0.1 });
  assert.equal(team4.length, 6);
  const slugs3 = team3.map((m) => m.speciesSlug);
  const slugs4 = team4.map((m) => m.speciesSlug);
  assert.notDeepEqual(slugs4, slugs3);

  // At Lv. 100 cap: levels stay <= 100 AND 1 Pokémon ALWAYS changes for the next rematch!
  const lv100Team = team4.map((m) => ({ ...m, level: 100 }));
  const teamAfter100 = buildNextGymTeam({
    gym: roarkGym,
    currentTeam: lv100Team,
    clearCount: 20,
    rng: () => 0.5,
  });
  assert.equal(teamAfter100.length, 6);
  assert.ok(teamAfter100.every((m) => m.level === 100));
  assert.notDeepEqual(
    teamAfter100.map((m) => m.speciesSlug),
    lv100Team.map((m) => m.speciesSlug),
    'Even at Lv.100, one Pokémon must rotate for the next rematch'
  );
});

test('Abilities, Hidden Abilities, Ability Capsule, Ability Patch, and combat ability hooks work properly', () => {
  // Default bag includes Ability Capsule & Ability Patch
  const defaultAbilityItems = createDefaultAbilityItems();
  assert.ok(defaultAbilityItems.ability_capsule >= 1);
  assert.ok(defaultAbilityItems.ability_patch >= 1);

  // Shinx has 2 normal abilities (Rivalry, Intimidate) + Hidden Ability (Guts)
  const shinxPool = getSpeciesAbilityPool('shinx');
  assert.ok(shinxPool.normal.length >= 2);
  assert.equal(shinxPool.hidden, 'guts');

  const shinx = createPokemonInstance({
    species: SPECIES_BY_SLUG.shinx,
    level: 10,
    rng: () => 0.5, // Normal ability roll
  });
  assert.equal(shinx.isHiddenAbility, false);
  const rareHiddenShinx = createPokemonInstance({
    species: SPECIES_BY_SLUG.shinx,
    level: 10,
    rng: () => 0.0, // Rare Hidden Ability roll
  });
  assert.equal(rareHiddenShinx.isHiddenAbility, true);
  assert.equal(rareHiddenShinx.abilityId, 'guts');
  const initialAbility = shinx.abilityId;

  // Ability Capsule switches between regular abilities
  const capRes = applyAbilityCapsule(shinx);
  assert.equal(capRes.ok, true);
  assert.notEqual(capRes.updated.abilityId, initialAbility);
  assert.equal(capRes.updated.isHiddenAbility, false);

  // Ability Patch unlocks Hidden Ability (Guts) and can toggle back
  const patchRes = applyAbilityPatch(capRes.updated);
  assert.equal(patchRes.ok, true);
  assert.equal(patchRes.updated.abilityId, 'guts');
  assert.equal(patchRes.updated.isHiddenAbility, true);

  // Combat Hook 1: Levitate grants Ground immunity (unless Mold Breaker)
  const eqVsLevitate = calculateDamage({
    attackerLevel: 30,
    attackerTypes: ['ground'],
    attackerStats: { hp: 80, atk: 80, def: 60, spa: 50, spd: 60, spe: 50 },
    attackerStatus: 'none',
    defenderTypes: ['ghost', 'poison'],
    defenderStats: { hp: 70, atk: 40, def: 50, spa: 80, spd: 50, spe: 70 },
    defenderAbilityId: 'levitate',
    move: MOVES.earthquake,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.equal(eqVsLevitate.damage, 0);
  assert.equal(eqVsLevitate.abilityBlockedBy, 'Levitate');

  // Mold Breaker bypasses Levitate!
  const eqMoldBreaker = calculateDamage({
    attackerLevel: 30,
    attackerTypes: ['ground'],
    attackerStats: { hp: 80, atk: 80, def: 60, spa: 50, spd: 60, spe: 50 },
    attackerStatus: 'none',
    attackerAbilityId: 'mold_breaker',
    defenderTypes: ['ghost', 'poison'],
    defenderStats: { hp: 70, atk: 40, def: 50, spa: 80, spd: 50, spe: 70 },
    defenderAbilityId: 'levitate',
    move: MOVES.earthquake,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(eqMoldBreaker.damage > 0);

  // Combat Hook 2: Overgrow boosts Grass moves by 50% when HP <= 1/3
  const fullHpGrass = calculateDamage({
    attackerLevel: 20,
    attackerTypes: ['grass'],
    attackerStats: { hp: 60, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
    attackerStatus: 'none',
    attackerAbilityId: 'overgrow',
    attackerHpRatio: 1.0,
    defenderTypes: ['normal'],
    defenderStats: { hp: 60, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
    move: MOVES.razor_leaf,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  const lowHpGrass = calculateDamage({
    attackerLevel: 20,
    attackerTypes: ['grass'],
    attackerStats: { hp: 60, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
    attackerStatus: 'none',
    attackerAbilityId: 'overgrow',
    attackerHpRatio: 0.25,
    defenderTypes: ['normal'],
    defenderStats: { hp: 60, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
    move: MOVES.razor_leaf,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(lowHpGrass.damage > fullHpGrass.damage);
});

test('Badge Case only lists started regions (no Kanto/Johto placeholders) and sums per-badge points globally', () => {
  assert.equal(REGION_BADGE_GROUPS.length, 1);
  assert.equal(REGION_BADGE_GROUPS[0].regionId, 'sinnoh');
  assert.equal(REGION_BADGE_GROUPS.some((g) => g.regionId === 'kanto' || g.regionId === 'johto'), false);

  const sinnohOnly = getBadgeGroupsForRegions(['sinnoh']);
  assert.equal(sinnohOnly.length, 1);
  assert.equal(sinnohOnly[0].badges.length, 9);

  // Per-badge points sum cleanly into global total
  assert.equal(getTotalGymPoints({}), 0);
  assert.equal(getTotalGymPoints({ gym_oreburgh: 2, gym_eterna: 3 }), 5);
  assert.equal(getTotalGymPoints({ gym_oreburgh: -1, gym_eterna: 1 }), 1);
});

test('Link Stone is renamed to Pedra do Elo and Poké Mart TM price is p$ 1000', () => {
  assert.equal(EVOLUTION_STONES.link_stone.name, 'Pedra do Elo');
  assert.equal(TM_SHOP_PRICE, 1000);
});

test('Locked Sinnoh map nodes return clear unlock requirement hints', () => {
  const r202Node = SINNOH_MAP_NODES.find((n) => n.id === 'node_r202')!;
  const hintR202 = getMapNodeUnlockHint({
    node: r202Node,
    routeProgress: { sinnoh_route_201: { defeated: 2, caught: 1, trainerDefeated: false } },
    defeatedGymIds: [],
  });
  assert.ok(hintR202);
  assert.ok(hintR202.title.includes('Rota 202'));
  assert.equal(hintR202.steps.length, 2);
  assert.equal(hintR202.steps[0].done, false); // 2/5 defeats
  assert.equal(hintR202.steps[1].done, false); // Barry pending
  assert.equal(hintR202.steps.some((s) => s.label.toLowerCase().includes('capturar')), false);

  const r204Node = SINNOH_MAP_NODES.find((n) => n.id === 'node_r204')!;
  const hintR204 = getMapNodeUnlockHint({
    node: r204Node,
    routeProgress: {},
    defeatedGymIds: [],
  });
  assert.ok(hintR204);
  assert.ok(hintR204.steps.some((s) => s.label.includes('Roark') && s.label.includes('Coal Badge')));

  const oreburghCity = SINNOH_MAP_NODES.find((n) => n.id === 'city_oreburgh')!;
  const hintOreburgh = getMapNodeUnlockHint({
    node: oreburghCity,
    routeProgress: {},
    defeatedGymIds: [],
  });
  assert.ok(hintOreburgh);
  assert.ok(hintOreburgh.summary.includes('Oreburgh Gate'));
});

test('Shiny mechanic works across all species with zero IV influence and persists across evolution', () => {
  // Deterministic RNG stream produces IDENTICAL IVs whether forceShiny is true or false
  const makeSeqRng = () => {
    let i = 0;
    const seq = [0.1, 0.4, 0.7, 0.25, 0.9, 0.55, 0.3, 0.6, 0.8, 0.15];
    return () => seq[i++ % seq.length];
  };

  for (const sp of SPECIES_LIST) {
    const normal = createPokemonInstance({
      species: sp,
      level: 10,
      forceShiny: false,
      rng: makeSeqRng(),
    });
    const shiny = createPokemonInstance({
      species: sp,
      level: 10,
      forceShiny: true,
      rng: makeSeqRng(),
    });
    assert.equal(normal.isShiny, false);
    assert.equal(shiny.isShiny, true);
    assert.deepEqual(shiny.ivs, normal.ivs, `Shiny must NOT affect IVs for ${sp.slug}`);
  }

  // Preserved through stone evolution (Pikachu -> Raichu) and level evolution (Starly -> Staravia)
  const shinyPikachu = createPokemonInstance({
    species: SPECIES_BY_SLUG.pikachu,
    level: 22,
    forceShiny: true,
  });
  const evoRaichu = evolvePokemonWithStone(shinyPikachu, 'thunder_stone');
  assert.equal(evoRaichu.ok, true);
  assert.equal(evoRaichu.updated.speciesSlug, 'raichu');
  assert.equal(evoRaichu.updated.isShiny, true);

  const shinyStarly = createPokemonInstance({
    species: SPECIES_BY_SLUG.starly,
    level: 14,
    forceShiny: true,
  });
  const evoStaravia = checkAndApplyEvolution(shinyStarly);
  assert.ok(evoStaravia?.evolved);
  assert.equal(evoStaravia.updated.speciesSlug, 'staravia');
  assert.equal(evoStaravia.updated.isShiny, true);
});

test('Route unlocking does NOT require capturing wild Pokémon (reserved for quests)', () => {
  for (const route of SINNOH_ROUTES) {
    assert.equal(route.challenge.catchWildCount, 0, `${route.id} should not require captures`);
    const completeWithZeroCatches = isRouteChallengeComplete(route, {
      defeated: route.challenge.defeatWildCount,
      caught: 0,
      trainerDefeated: true,
    });
    assert.equal(completeWithZeroCatches, true, `${route.id} must unlock with 0 captures`);
  }
});

test('Auto-farm Poké Center auto-return respects both autoBattle and autoReturnFromCenter toggle', () => {
  assert.equal(
    shouldAutoReturnFromPokeCenter({
      autoBattle: true,
      autoReturnFromCenter: true,
      currentRouteId: POKEMON_CENTER_ROUTE_ID,
    }),
    true
  );
  assert.equal(
    shouldAutoReturnFromPokeCenter({
      autoBattle: true,
      autoReturnFromCenter: false,
      currentRouteId: POKEMON_CENTER_ROUTE_ID,
    }),
    false
  );
  assert.equal(
    shouldAutoReturnFromPokeCenter({
      autoBattle: false,
      autoReturnFromCenter: true,
      currentRouteId: POKEMON_CENTER_ROUTE_ID,
    }),
    false
  );
  assert.equal(
    shouldAutoReturnFromPokeCenter({
      autoBattle: true,
      autoReturnFromCenter: true,
      currentRouteId: 'sinnoh_route_201',
    }),
    false
  );

  assert.equal(
    resolveAutoReturnRouteId('sinnoh_route_203', ['sinnoh_route_201', 'sinnoh_route_202', 'sinnoh_route_203']),
    'sinnoh_route_203'
  );
  assert.equal(
    resolveAutoReturnRouteId(POKEMON_CENTER_ROUTE_ID, ['sinnoh_route_201']),
    'sinnoh_route_201'
  );
  assert.equal(
    resolveAutoReturnRouteId('sinnoh_route_204', ['sinnoh_route_201', 'sinnoh_route_202']),
    'sinnoh_route_201'
  );
});

test('getTmMoveDetails returns structured damage, accuracy, type, effects, and description for every TM/HM', () => {
  for (const tm of TM_LIST) {
    const details = getTmMoveDetails(tm.id);
    assert.ok(details, `Missing TM move details for ${tm.id}`);
    assert.ok(details.typeLabel.length > 0);
    assert.ok(details.powerLabel.length > 0);
    assert.ok(details.accuracyLabel.length > 0);
    assert.ok(details.effectsSummary.length > 0);
    assert.ok(details.description.length > 0);
  }

  const gigaDrain = getTmMoveDetails('tm19_giga_drain')!;
  assert.equal(gigaDrain.power, 75);
  assert.equal(gigaDrain.accuracyLabel, '100%');
  assert.equal(gigaDrain.typeLabel, 'Grama');
  assert.ok(gigaDrain.effectsSummary.includes('50%'));

  const thunderbolt = getTmMoveDetails('tm24_thunderbolt')!;
  assert.equal(thunderbolt.power, 90);
  assert.ok(thunderbolt.effectsSummary.includes('Paralisia'));

  const defog = getTmMoveDetails('hm05_defog')!;
  assert.equal(defog.powerLabel, '—');
  assert.equal(defog.categoryLabel, 'Status');
});

test('forcePerfectIvs creates 5-star 31/31/31/31/31/31 Pokémon independently of Shiny status', () => {
  const perfect = createPokemonInstance({
    species: SPECIES_BY_SLUG.shinx,
    level: 4,
    forcePerfectIvs: true,
    forceShiny: false,
  });
  assert.deepEqual(perfect.ivs, { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 });
  assert.equal(getIvStarRank(perfect.ivs), 5);
  assert.equal(perfect.isShiny, false);
});

test('Trainer battle clamps False Swipe to 1 HP and records EvolutionEvent on battle level-up evolution', () => {
  const trainer = {
    id: 'test_fs_evo_trainer',
    kind: 'route_trainer' as const,
    title: 'Teste',
    name: 'Lucas',
    rewardGold: 100,
    team: [{ speciesSlug: 'starly', level: 2, moves: ['tackle'] }],
  };
  const starlyAlly = createPokemonInstance({
    species: SPECIES_BY_SLUG.starly,
    level: 13,
    rng: () => 0.5,
    uid: 'ally_starly',
  });
  // Put ally 1 EXP below Lv.14 (evolution threshold for Starly -> Staravia)
  starlyAlly.exp = getExpForLevel(SPECIES_BY_SLUG.starly.growthGroup, 14) - 1;
  starlyAlly.moves = ['false_swipe', 'quick_attack'];

  let battle = createTrainerBattle({
    def: trainer,
    playerParty: [starlyAlly],
    bagItems: createInitialBagItems(),
    rng: () => 0.5,
  });

  // False Swipe leaves Lv.2 Starly at 1 HP instead of KOing!
  battle = executePlayerMoveTurn(battle, 'false_swipe', () => 0.5);
  assert.equal(battle.enemyTeam[0].currentHp, 1);
  assert.equal(battle.phase, 'choose_action');

  // Finishing with Quick Attack triggers Lv.14 evolution and records EvolutionEvent
  battle = executePlayerMoveTurn(battle, 'quick_attack', () => 0.5);
  assert.equal(battle.phase, 'victory');
  assert.equal(battle.playerParty[0].speciesSlug, 'staravia');
  assert.equal(battle.evolutionEvents.length, 1);
  assert.equal(battle.evolutionEvents[0].oldSlug, 'starly');
  assert.equal(battle.evolutionEvents[0].newSlug, 'staravia');
});

test('Full 8-Gym Sinnoh expansion: unlock chain, same-type TM pools, leader teams, abilities, and new biomes', () => {
  // Verify all 8 official Sinnoh Gyms exist in exact order with valid teams & strictly same-type TM pools
  const expectedGyms = [
    ['gym_oreburgh', 'coal_badge', 'rock', 'Roark'],
    ['gym_eterna', 'forest_badge', 'grass', 'Gardenia'],
    ['gym_veilstone', 'cobble_badge', 'fighting', 'Maylene'],
    ['gym_pastoria', 'fen_badge', 'water', 'Crasher Wake'],
    ['gym_hearthome', 'relic_badge', 'ghost', 'Fantina'],
    ['gym_canalave', 'mine_badge', 'steel', 'Byron'],
    ['gym_snowpoint', 'icicle_badge', 'ice', 'Candice'],
    ['gym_sunyshore', 'beacon_badge', 'electric', 'Volkner'],
  ] as const;

  assert.equal(SINNOH_GYMS.length, expectedGyms.length);

  for (let i = 0; i < expectedGyms.length; i++) {
    const [id, badgeId, type, leaderName] = expectedGyms[i];
    const gym = SINNOH_GYMS[i];
    assert.equal(gym.id, id);
    assert.equal(gym.badgeId, badgeId);
    assert.equal(gym.type, type);
    assert.equal(gym.leader.name, leaderName);
    assert.ok(gym.leader.team.length >= 3, `${gym.name} should have at least 3 Pokémon`);
    for (const member of gym.leader.team) {
      assert.ok(SPECIES_BY_SLUG[member.speciesSlug], `Gym ${gym.id} missing species ${member.speciesSlug}`);
      for (const moveId of member.moves ?? []) {
        assert.ok(MOVES[moveId], `Gym ${gym.id} member ${member.speciesSlug} missing move ${moveId}`);
      }
    }
    const pool = getTmsForGymType(gym.type);
    assert.ok(pool.length >= 5, `Gym type ${gym.type} must have >= 5 TMs/HMs`);
    assert.ok(pool.every((tm) => tm.type === gym.type), `Gym type ${gym.type} must only drop matching-type TMs`);
    // Rematch fees scale smoothly and always require 200 defeats
    assert.equal(gym.rematchRequirement.defeatTypeCount, 200);
    assert.ok(gym.rematchRequirement.pokegoldCost > gym.leader.rewardGold);
  }

  // Verify unbroken 21-route -> 8-Gym progression chain from Route 201 to Sunyshore Gym
  let cursorRoute = getRouteById('sinnoh_route_201');
  const visitedRoutes: string[] = [];
  const reachedGyms: string[] = [];
  let guard = 0;
  while (cursorRoute && guard < 30) {
    visitedRoutes.push(cursorRoute.id);
    if (cursorRoute.unlocksRouteId) {
      cursorRoute = getRouteById(cursorRoute.unlocksRouteId);
    } else if (cursorRoute.unlocksGymId) {
      const gym = getGymById(cursorRoute.unlocksGymId);
      assert.ok(gym, `Missing gym ${cursorRoute.unlocksGymId}`);
      reachedGyms.push(gym.id);
      if (gym.unlocksRouteId) {
        cursorRoute = getRouteById(gym.unlocksRouteId);
      } else {
        break;
      }
    } else {
      break;
    }
    guard++;
  }
  assert.equal(visitedRoutes.length, 21, 'All 21 Sinnoh routes should be reachable in sequence');
  assert.equal(reachedGyms.length, 8, 'All 8 Sinnoh Gyms should be reachable in sequence');

  // Verify all 197 species have valid ability pools and Sinnoh stone/link evolutions work
  for (const sp of SPECIES_LIST) {
    const pool = getSpeciesAbilityPool(sp.slug);
    assert.ok(pool.normal.length >= 1, `Missing normal ability for ${sp.slug}`);
    assert.ok(pool.hidden.length > 0, `Missing hidden ability for ${sp.slug}`);
  }

  // Test iconic new Sinnoh evolutions (Gible -> Gabite -> Garchomp, Electabuzz -> Electivire, Sneasel -> Weavile)
  const gabite = createPokemonInstance({ species: SPECIES_BY_SLUG.gabite, level: 48, rng: () => 0.5 });
  const garchompEvo = checkAndApplyEvolution(gabite);
  assert.equal(garchompEvo?.evolved, true);
  assert.equal(garchompEvo?.updated.speciesSlug, 'garchomp');

  const electabuzz = createPokemonInstance({ species: SPECIES_BY_SLUG.electabuzz, level: 45, rng: () => 0.5 });
  assert.equal(checkAndApplyEvolution(electabuzz)?.evolved, false);
  const electivireEvo = evolvePokemonWithStone(electabuzz, 'link_stone');
  assert.equal(electivireEvo.ok, true);
  assert.equal(electivireEvo.updated.speciesSlug, 'electivire');

  const sneasel = createPokemonInstance({ species: SPECIES_BY_SLUG.sneasel, level: 40, rng: () => 0.5 });
  const weavileEvo = evolvePokemonWithStone(sneasel, 'ice_stone');
  assert.equal(weavileEvo.ok, true);
  assert.equal(weavileEvo.updated.speciesSlug, 'weavile');
});

test('Weather System applies official modifiers in turn-based battle AND percentage-only modifiers in overworld auto-combat', () => {
  // 1. Sun boosts Fire +50%, weakens Water -50%, and prevents Freeze
  const clearFire = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['fire'],
    attackerStats: { hp: 100, atk: 80, def: 80, spa: 100, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['normal'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.flamethrower,
    weather: 'none',
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  const sunFire = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['fire'],
    attackerStats: { hp: 100, atk: 80, def: 80, spa: 100, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['normal'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.flamethrower,
    weather: 'sun',
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(sunFire.damage >= Math.floor(clearFire.damage * 1.45));
  assert.equal(canInflictStatus('freeze', ['water'], 'none', undefined, 'sun').ok, false);

  // 2. Rain boosts Water +50% and weakens Fire -50%
  const rainFire = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['fire'],
    attackerStats: { hp: 100, atk: 80, def: 80, spa: 100, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['normal'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.flamethrower,
    weather: 'rain',
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(rainFire.damage <= Math.ceil(clearFire.damage * 0.55));

  // 3. Sandstorm in overworld auto-combat boosts Defense of Rock & Ground Pokémon by +50%
  const clearVsGround = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['normal'],
    attackerStats: { hp: 100, atk: 100, def: 80, spa: 80, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['ground'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.strength,
    weather: 'none',
    isOverworldAuto: true,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  const sandVsGround = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['normal'],
    attackerStats: { hp: 100, atk: 100, def: 80, spa: 80, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['ground'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.strength,
    weather: 'sandstorm',
    isOverworldAuto: true,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(sandVsGround.damage < clearVsGround.damage);

  // 4. Hail/Snow boosts Physical Defense of Ice Pokémon by +50%
  const clearVsIce = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['normal'],
    attackerStats: { hp: 100, atk: 100, def: 80, spa: 80, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['ice'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.strength,
    weather: 'none',
    isOverworldAuto: true,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  const hailVsIce = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['normal'],
    attackerStats: { hp: 100, atk: 100, def: 80, spa: 80, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['ice'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.strength,
    weather: 'hail',
    isOverworldAuto: true,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(hailVsIce.damage < clearVsIce.damage);
});

test('Official Abilities work accurately in-battle and out-of-battle, while Pickup and Harvest stay excluded', () => {
  // Pure Power doubles physical Attack (tested at Lv. 40 with 100-power Earthquake)
  const baseEq = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['fighting'],
    attackerStats: { hp: 100, atk: 80, def: 80, spa: 60, spd: 80, spe: 80 },
    attackerStatus: 'none',
    defenderTypes: ['normal'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.earthquake,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  const purePowerEq = calculateDamage({
    attackerLevel: 40,
    attackerTypes: ['fighting'],
    attackerStats: { hp: 100, atk: 80, def: 80, spa: 60, spd: 80, spe: 80 },
    attackerStatus: 'none',
    attackerAbilityId: 'pure_power',
    defenderTypes: ['normal'],
    defenderStats: { hp: 100, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    move: MOVES.earthquake,
    forceRandomFactor: 1.0,
    forceCrit: false,
  });
  assert.ok(purePowerEq.damage >= Math.floor(baseEq.damage * 1.9));

  // Intimidate lowers opponent Attack by 1 stage on entry in turn-based battle
  const intimidateLead = createPokemonInstance({
    species: SPECIES_BY_SLUG.luxray,
    level: 30,
    rng: () => 0.5,
  });
  intimidateLead.abilityId = 'intimidate';
  const battle = createTrainerBattle({
    def: {
      id: 'test_intimidate',
      kind: 'route_trainer',
      title: 'Teste',
      name: 'Barry',
      rewardGold: 100,
      team: [{ speciesSlug: 'starly', level: 10, moves: ['tackle'] }],
    },
    playerParty: [intimidateLead],
    bagItems: createInitialBagItems(),
    rng: () => 0.5,
  });
  assert.equal(battle.enemyStages.atk, -1);

  // Overworld Lead Ability effects: Magnet Pull, Synchronize, Compound Eyes
  const magnetLead = createPokemonInstance({ species: SPECIES_BY_SLUG.bronzor ?? SPECIES_BY_SLUG.starly, level: 20, rng: () => 0.5 });
  magnetLead.abilityId = 'magnet_pull';
  assert.equal(getOverworldAbilityEffects(magnetLead).pullType, 'steel');

  const syncLead = createPokemonInstance({ species: SPECIES_BY_SLUG.abra ?? SPECIES_BY_SLUG.starly, level: 20, rng: () => 0.5 });
  syncLead.abilityId = 'synchronize';
  assert.equal(getOverworldAbilityEffects(syncLead).synchronizeNatureId, syncLead.natureId);

  const compLead = createPokemonInstance({ species: SPECIES_BY_SLUG.yanma ?? SPECIES_BY_SLUG.starly, level: 20, rng: () => 0.5 });
  compLead.abilityId = 'compound_eyes';
  assert.equal(getOverworldAbilityEffects(compLead).stoneDropMultiplier, 2);

  // Pickup & Harvest MUST remain neutral (excluded for future custom mechanics)
  const pickupLead = createPokemonInstance({ species: SPECIES_BY_SLUG.pachirisu, level: 20, rng: () => 0.5 });
  pickupLead.abilityId = 'pickup';
  const pickupFx = getOverworldAbilityEffects(pickupLead);
  assert.equal(pickupFx.pullType, null);
  assert.equal(pickupFx.stoneDropMultiplier, 1);
  assert.equal(pickupFx.summary, null);

  const harvestLead = createPokemonInstance({ species: SPECIES_BY_SLUG.tropius ?? SPECIES_BY_SLUG.turtwig, level: 20, rng: () => 0.5 });
  harvestLead.abilityId = 'harvest';
  const harvestFx = getOverworldAbilityEffects(harvestLead);
  assert.equal(harvestFx.pullType, null);
  assert.equal(harvestFx.stoneDropMultiplier, 1);
  assert.equal(harvestFx.summary, null);
});

test('Ball Config filters auto-catch by IV Star Rank (0★-5★) and Shiny flags instead of HP thresholds', () => {
  // Only 4★ and 5★, always catch Shiny
  const starRule = {
    autoCatch: true,
    ball: 'greatball' as const,
    allowedStars: [4, 5],
    alwaysCatchShiny: true,
    onlyShiny: false,
  };
  assert.equal(shouldAutoCatchWild(starRule, 2, false), false);
  assert.equal(shouldAutoCatchWild(starRule, 4, false), true);
  assert.equal(shouldAutoCatchWild(starRule, 5, false), true);
  assert.equal(shouldAutoCatchWild(starRule, 0, true), true);

  // Only Shiny ignores non-shiny even if 5★
  const onlyShinyRule = {
    autoCatch: true,
    ball: 'ultraball' as const,
    allowedStars: [0, 1, 2, 3, 4, 5],
    alwaysCatchShiny: true,
    onlyShiny: true,
  };
  assert.equal(shouldAutoCatchWild(onlyShinyRule, 5, false), false);
  assert.equal(shouldAutoCatchWild(onlyShinyRule, 1, true), true);

  // Disabled rule never catches
  assert.equal(shouldAutoCatchWild({ ...starRule, autoCatch: false }, 5, true), false);
});

test('Champion Cynthia requires all 8 Gyms, unlocks Lv. 5 Starter Sanctuary, and Next Route indicator guides progression', () => {
  // Cynthia locked with only 7 gyms
  const sevenGyms = SINNOH_GYMS.slice(0, 7).map((g) => g.id);
  const allEightGyms = SINNOH_GYMS.map((g) => g.id);
  const r222Done = {
    sinnoh_route_222: { defeated: 25, caught: 0, trainerDefeated: true },
  };
  assert.equal(isGymUnlocked(SINNOH_CHAMPION, r222Done, sevenGyms), false);
  assert.equal(isGymUnlocked(SINNOH_CHAMPION, r222Done, allEightGyms), true);
  assert.equal(SINNOH_CHAMPION.unlocksRouteId, STARTER_SANCTUARY_ROUTE_ID);

  // Starter Sanctuary strictly spawns Turtwig, Chimchar, Piplup in first form at Lv. 5
  const sanctuary = getRouteById(STARTER_SANCTUARY_ROUTE_ID);
  assert.equal(sanctuary.minLevel, 5);
  assert.equal(sanctuary.maxLevel, 5);
  assert.deepEqual(
    sanctuary.encounters.map((e) => e.slug).sort(),
    ['chimchar', 'piplup', 'turtwig']
  );
  for (const enc of sanctuary.encounters) {
    assert.equal(enc.minLevel, 5);
    assert.equal(enc.maxLevel, 5);
  }

  // Next recommended map node starts on Route 201 and points to Pokémon League once all 8 Gyms are defeated
  assert.equal(
    getNextRecommendedMapNodeId({
      unlockedRouteIds: ['sinnoh_route_201'],
      routeProgress: {},
      defeatedGymIds: [],
    }),
    'node_r201'
  );
  assert.equal(
    getNextRecommendedMapNodeId({
      unlockedRouteIds: SINNOH_ROUTES.filter((r) => r.id !== STARTER_SANCTUARY_ROUTE_ID).map((r) => r.id),
      routeProgress: Object.fromEntries(
        SINNOH_ROUTES.map((r) => [
          r.id,
          { defeated: r.challenge.defeatWildCount, caught: 0, trainerDefeated: true },
        ])
      ),
      defeatedGymIds: allEightGyms,
    }),
    'city_pokemon_league'
  );
});

test('Prof. Quests evaluates progress, rewards, and claimable counts accurately', () => {
  assert.ok(PROF_QUESTS.length >= 10);
  const emptyCtx = {
    totalDefeated: 0,
    totalCaught: 0,
    caughtSpeciesCount: 1,
    seenSpeciesCount: 1,
    defeatedGymIds: [],
    evolutionsTriggered: 0,
    party: [],
    pcBox: [],
    claimedQuestIds: [],
  };
  assert.equal(getClaimableQuestCount(emptyCtx), 0);

  const activeCtx = {
    ...emptyCtx,
    totalDefeated: 30,
    caughtSpeciesCount: 12,
    evolutionsTriggered: 3,
  };
  const evals = evaluateAllQuests(activeCtx);
  const claimable = evals.filter((e) => e.canClaim);
  assert.ok(claimable.length >= 3);
  assert.equal(getClaimableQuestCount(activeCtx), claimable.length);
});

test('Pokédex roster contains ZERO Mythical, Legendary, Paradox, or Ancient Pokémon', () => {
  const forbiddenSlugs = new Set([
    'articuno', 'zapdos', 'moltres', 'mewtwo', 'mew',
    'raikou', 'entei', 'suicune', 'lugia', 'ho_oh', 'celebi',
    'regirock', 'regice', 'registeel', 'latias', 'latios', 'kyogre', 'groudon', 'rayquaza', 'jirachi', 'deoxys',
    'uxie', 'mesprit', 'azelf', 'dialga', 'palkia', 'heatran', 'regigigas', 'giratina', 'cresselia', 'phione', 'manaphy', 'darkrai', 'shaymin', 'arceus',
    'victini', 'reshiram', 'zekrom', 'kyurem', 'xerneas', 'yveltal', 'zygarde', 'zacian', 'zamazenta', 'eternatus',
    'koraidon', 'miraidon', 'great_tusk', 'scream_tail', 'brute_bonnet', 'flutter_mane', 'slither_wing', 'sandy_shocks', 'roaring_moon', 'walking_wake', 'iron_treads', 'iron_bundle', 'iron_hands', 'iron_jugulis', 'iron_moth', 'iron_thorns', 'iron_valiant',
  ]);
  for (const sp of SPECIES_LIST) {
    assert.equal(forbiddenSlugs.has(sp.slug), false, `Forbidden Legendary/Mythical/Paradox species found: ${sp.slug}`);
  }
});










