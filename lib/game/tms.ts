import { getEvolutionChain, MOVES, SPECIES_BY_SLUG } from './data';
import { RngFn } from './mechanics';
import {
  BallType,
  BattleItemDef,
  BattleItemId,
  EvolutionStoneDef,
  EvolutionStoneId,
  PokemonInstance,
  PokemonSpecies,
  PokemonType,
  TmDef,
} from './types';

// Exact 0.01% chance (1 in 10,000) for defeated Pokémon to drop a matching Evolution Stone
export const EVOLUTION_STONE_DROP_CHANCE = 0.0001;

export const EVOLUTION_STONES: Record<EvolutionStoneId, EvolutionStoneDef> = {
  thunder_stone: {
    id: 'thunder_stone',
    name: 'Pedra do Trovão',
    description: 'Evolui Pokémon Elétricos especiais como Pikachu → Raichu. (Drop 0,01% de Elétrico)',
    dropTypes: ['electric'],
    color: '#facc15',
  },
  water_stone: {
    id: 'water_stone',
    name: 'Pedra da Água',
    description: 'Pedra translúcida para evoluções aquáticas. (Drop 0,01% de Água)',
    dropTypes: ['water'],
    color: '#38bdf8',
  },
  fire_stone: {
    id: 'fire_stone',
    name: 'Pedra do Fogo',
    description: 'Pedra incandescente para evoluções de Fogo. (Drop 0,01% de Fogo)',
    dropTypes: ['fire'],
    color: '#f97316',
  },
  leaf_stone: {
    id: 'leaf_stone',
    name: 'Pedra da Folha',
    description: 'Pedra esmeralda com padrão foliar. (Drop 0,01% de Grama)',
    dropTypes: ['grass'],
    color: '#4ade80',
  },
  moon_stone: {
    id: 'moon_stone',
    name: 'Pedra da Lua',
    description: 'Fragmento lunar raro para evoluções místicas. (Drop 0,01% de Fada/Normal)',
    dropTypes: ['fairy', 'normal'],
    color: '#cbd5e1',
  },
  shiny_stone: {
    id: 'shiny_stone',
    name: 'Pedra Brilhante',
    description: 'Evolui Pokémon radiantes como Roselia → Roserade. (Drop 0,01% de Grama/Fada/Voador)',
    dropTypes: ['grass', 'fairy', 'flying'],
    color: '#fde047',
  },
  dusk_stone: {
    id: 'dusk_stone',
    name: 'Pedra do Crepúsculo',
    description: 'Evolui Pokémon sombrios como Murkrow → Honchkrow. (Drop 0,01% de Noturno/Fantasma)',
    dropTypes: ['dark', 'ghost'],
    color: '#a855f7',
  },
  ice_stone: {
    id: 'ice_stone',
    name: 'Pedra do Gelo',
    description: 'Cristal gélido para evoluções de Gelo. (Drop 0,01% de Gelo)',
    dropTypes: ['ice'],
    color: '#67e8f9',
  },
  link_stone: {
    id: 'link_stone',
    name: 'Pedra de Conexão',
    description: 'Evolui Pokémon de troca (Kadabra, Graveler, Haunter, Onix). (Drop 0,01% de Pedra/Terra/Psíquico/Fantasma/Aço/Lutador)',
    dropTypes: ['rock', 'ground', 'psychic', 'ghost', 'steel', 'fighting'],
    color: '#2dd4bf',
  },
};

export const EVOLUTION_STONE_ORDER: EvolutionStoneId[] = [
  'thunder_stone',
  'water_stone',
  'fire_stone',
  'leaf_stone',
  'shiny_stone',
  'dusk_stone',
  'moon_stone',
  'ice_stone',
  'link_stone',
];

export function createEmptyEvolutionStones(): Record<EvolutionStoneId, number> {
  return {
    thunder_stone: 0,
    water_stone: 0,
    fire_stone: 0,
    leaf_stone: 0,
    moon_stone: 0,
    shiny_stone: 0,
    dusk_stone: 0,
    ice_stone: 0,
    link_stone: 0,
  };
}

/**
 * Rolls the exact 0.01% (0.0001) drop chance for an evolution stone matching the defeated Pokémon's elemental type(s).
 */
export function rollEvolutionStoneDrop(
  defeatedTypes: PokemonType[],
  rng: RngFn = Math.random
): EvolutionStoneId | null {
  const candidates = EVOLUTION_STONE_ORDER.filter((stoneId) =>
    EVOLUTION_STONES[stoneId].dropTypes.some((t) => defeatedTypes.includes(t))
  );
  if (candidates.length === 0) return null;
  if (rng() >= EVOLUTION_STONE_DROP_CHANCE) return null;
  const idx = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[idx];
}

// Multi-generation TMs & Official HMs (HMs included and droppable as Gym Victory Rewards!)
export const TM_LIST: TmDef[] = [
  // ROCK TMs (Gen I – Gen IX)
  { id: 'tm48_rock_slide', code: 'TM48', moveId: 'rock_slide', type: 'rock', generation: 1, genLabel: 'Gen I' },
  { id: 'tm39_rock_tomb', code: 'TM39', moveId: 'rock_tomb', type: 'rock', generation: 3, genLabel: 'Gen III' },
  { id: 'tm71_stone_edge', code: 'TM71', moveId: 'stone_edge', type: 'rock', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm23_smack_down', code: 'TM23', moveId: 'smack_down', type: 'rock', generation: 5, genLabel: 'Gen V' },
  { id: 'tm76_rock_blast', code: 'TM76', moveId: 'rock_blast', type: 'rock', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm101_power_gem', code: 'TM101', moveId: 'power_gem', type: 'rock', generation: 9, genLabel: 'Gen IX' },
  { id: 'tm220_meteor_beam', code: 'TM220', moveId: 'meteor_beam', type: 'rock', generation: 9, genLabel: 'Gen IX' },

  // GRASS TMs (Gen I – Gen IX)
  { id: 'tm22_solar_beam', code: 'TM22', moveId: 'solar_beam', type: 'grass', generation: 1, genLabel: 'Gen I' },
  { id: 'tm19_giga_drain', code: 'TM19', moveId: 'giga_drain', type: 'grass', generation: 2, genLabel: 'Gen II' },
  { id: 'tm09_bullet_seed', code: 'TM09', moveId: 'bullet_seed', type: 'grass', generation: 3, genLabel: 'Gen III' },
  { id: 'tm86_grass_knot', code: 'TM86', moveId: 'grass_knot', type: 'grass', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm53_energy_ball', code: 'TM53', moveId: 'energy_ball', type: 'grass', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm10_magical_leaf', code: 'TM10', moveId: 'magical_leaf', type: 'grass', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm50_leaf_blade', code: 'TM50', moveId: 'leaf_blade', type: 'grass', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm71_leaf_storm', code: 'TM71', moveId: 'leaf_storm', type: 'grass', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm20_trailblaze', code: 'TM20', moveId: 'trailblaze', type: 'grass', generation: 9, genLabel: 'Gen IX' },
  { id: 'tm111_seed_bomb', code: 'TM111', moveId: 'seed_bomb', type: 'grass', generation: 9, genLabel: 'Gen IX' },

  // Extra multi-type TMs
  { id: 'tm24_thunderbolt', code: 'TM24', moveId: 'thunderbolt', type: 'electric', generation: 1, genLabel: 'Gen I' },
  { id: 'tm35_flamethrower', code: 'TM35', moveId: 'flamethrower', type: 'fire', generation: 1, genLabel: 'Gen I' },
  { id: 'tm26_earthquake', code: 'TM26', moveId: 'earthquake', type: 'ground', generation: 1, genLabel: 'Gen I' },
  { id: 'tm30_shadow_ball', code: 'TM30', moveId: 'shadow_ball', type: 'ghost', generation: 2, genLabel: 'Gen II' },
  { id: 'tm36_sludge_bomb', code: 'TM36', moveId: 'sludge_bomb', type: 'poison', generation: 2, genLabel: 'Gen II' },
  { id: 'tm29_psychic', code: 'TM29', moveId: 'psychic', type: 'psychic', generation: 1, genLabel: 'Gen I' },
  { id: 'tm13_ice_beam', code: 'TM13', moveId: 'ice_beam', type: 'ice', generation: 1, genLabel: 'Gen I' },

  // OFFICIAL HMs (Gen IV Sinnoh — included in the TM/HM list AND droppable from matching Gyms!)
  { id: 'hm01_cut', code: 'HM01', moveId: 'cut', type: 'normal', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['grass', 'normal', 'bug'] },
  { id: 'hm02_fly', code: 'HM02', moveId: 'fly', type: 'flying', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['flying', 'dragon'] },
  { id: 'hm03_surf', code: 'HM03', moveId: 'surf', type: 'water', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['water', 'ice'] },
  { id: 'hm04_strength', code: 'HM04', moveId: 'strength', type: 'normal', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['rock', 'fighting', 'normal'] },
  { id: 'hm05_defog', code: 'HM05', moveId: 'defog', type: 'flying', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['flying', 'grass'] },
  { id: 'hm06_rock_smash', code: 'HM06', moveId: 'rock_smash', type: 'fighting', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['rock', 'fighting', 'ground'] },
  { id: 'hm07_waterfall', code: 'HM07', moveId: 'waterfall', type: 'water', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['water'] },
  { id: 'hm08_rock_climb', code: 'HM08', moveId: 'rock_climb', type: 'normal', generation: 4, genLabel: 'Gen IV HM', isHm: true, gymRewardTypes: ['rock', 'ground', 'normal'] },
];

export const TM_BY_ID: Record<string, TmDef> = Object.fromEntries(
  TM_LIST.map((tm) => [tm.id, tm])
);

export function getTmsForGymType(gymType: PokemonType): TmDef[] {
  const matched = TM_LIST.filter(
    (tm) => tm.type === gymType || (tm.gymRewardTypes?.includes(gymType) ?? false)
  );
  return matched.length > 0 ? matched : TM_LIST;
}

export function rollRandomTmForGymType(gymType: PokemonType, rng: RngFn = Math.random): TmDef {
  const pool = getTmsForGymType(gymType);
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

// Official TM/HM move compatibility rules across types and evolutionary families
const MOVE_EXTRA_COMPATIBLE_TYPES: Record<string, PokemonType[]> = {
  // Rock moves — also learned by Ground, Steel, Fighting, and bulky Fire/Dragon
  rock_slide: ['rock', 'ground', 'steel', 'fighting'],
  rock_tomb: ['rock', 'ground', 'steel', 'fighting'],
  stone_edge: ['rock', 'ground', 'steel', 'fighting'],
  smack_down: ['rock', 'ground', 'fighting'],
  rock_blast: ['rock', 'ground'],
  power_gem: ['rock', 'psychic', 'fairy', 'ghost'],
  meteor_beam: ['rock', 'psychic', 'steel'],

  // Grass moves — mostly Grass, select Bug/Poison/Psychic/Fairy
  solar_beam: ['grass', 'fire'],
  giga_drain: ['grass', 'bug', 'poison', 'ghost'],
  bullet_seed: ['grass'],
  grass_knot: ['grass', 'psychic', 'fairy', 'electric'],
  energy_ball: ['grass', 'psychic', 'fairy', 'ghost'],
  magical_leaf: ['grass', 'fairy', 'psychic'],
  leaf_blade: ['grass'],
  leaf_storm: ['grass'],
  trailblaze: ['grass', 'normal', 'bug', 'fire'],
  seed_bomb: ['grass'],

  // Elemental TMs
  thunderbolt: ['electric', 'psychic', 'steel'],
  flamethrower: ['fire', 'dragon'],
  earthquake: ['ground', 'rock', 'steel'],
  shadow_ball: ['ghost', 'psychic', 'dark', 'fairy'],
  sludge_bomb: ['poison', 'grass', 'ghost', 'bug'],
  psychic: ['psychic', 'ghost', 'fairy'],
  ice_beam: ['ice', 'water'],

  // Official HMs
  cut: ['grass', 'bug', 'dark', 'steel', 'fighting'],
  fly: ['flying', 'dragon'],
  surf: ['water'],
  strength: ['rock', 'ground', 'fighting', 'steel'],
  defog: ['flying', 'bug', 'psychic'],
  rock_smash: ['fighting', 'rock', 'ground', 'steel'],
  waterfall: ['water'],
  rock_climb: ['rock', 'ground', 'fighting'],
};

const MOVE_EXTRA_COMPATIBLE_FAMILIES: Record<string, string[]> = {
  cut: ['charmander', 'bulbasaur', 'cyndaquil', 'totodile', 'treecko', 'torchic', 'chimchar', 'piplup', 'snivy', 'oshawott', 'chespin', 'froakie', 'bidoof', 'rattata', 'kricketot', 'buneary', 'sprigatito', 'scorbunny'],
  fly: ['charmander', 'rowlet', 'pidgey', 'starly', 'zubat', 'murkrow', 'drifloon'],
  surf: ['squirtle', 'totodile', 'mudkip', 'piplup', 'oshawott', 'froakie', 'popplio', 'sobble', 'quaxly', 'psyduck', 'buizel', 'shellos', 'bidoof'],
  strength: ['charmander', 'squirtle', 'totodile', 'mudkip', 'turtwig', 'chimchar', 'tepig', 'chespin', 'litten', 'grookey', 'fuecoco', 'bidoof', 'geodude', 'onix', 'cranidos', 'shinx', 'buneary'],
  defog: ['pidgey', 'starly', 'zubat', 'murkrow', 'drifloon', 'rowlet', 'wurmple', 'combee', 'budew'],
  rock_smash: ['charmander', 'squirtle', 'totodile', 'torchic', 'mudkip', 'turtwig', 'chimchar', 'tepig', 'oshawott', 'chespin', 'froakie', 'litten', 'grookey', 'scorbunny', 'bidoof', 'geodude', 'onix', 'cranidos', 'buneary', 'buizel', 'pikachu', 'rattata'],
  waterfall: ['squirtle', 'totodile', 'mudkip', 'piplup', 'oshawott', 'froakie', 'popplio', 'sobble', 'quaxly', 'psyduck', 'buizel', 'bidoof'],
  rock_climb: ['chimchar', 'turtwig', 'charmander', 'totodile', 'mudkip', 'bidoof', 'geodude', 'onix', 'cranidos', 'shinx', 'rattata', 'grookey'],
  rock_tomb: ['chimchar', 'turtwig', 'mudkip', 'tepig', 'chespin', 'cranidos', 'geodude', 'onix', 'buneary'],
  rock_slide: ['chimchar', 'turtwig', 'mudkip', 'tepig', 'chespin', 'cranidos', 'geodude', 'onix', 'charmander', 'totodile'],
  grass_knot: ['pikachu', 'chimchar', 'piplup', 'abra', 'bidoof', 'buneary', 'pachirisu', 'shinx'],
  thunderbolt: ['pikachu', 'shinx', 'pachirisu', 'rattata', 'bidoof', 'abra', 'gastly', 'drifloon'],
  flamethrower: ['charmander', 'cyndaquil', 'torchic', 'chimchar', 'tepig', 'fennekin', 'litten', 'scorbunny', 'fuecoco'],
  earthquake: ['turtwig', 'mudkip', 'geodude', 'onix', 'cranidos', 'shellos', 'charmander', 'squirtle', 'totodile', 'tepig', 'chespin', 'fuecoco'],
  ice_beam: ['squirtle', 'totodile', 'mudkip', 'piplup', 'oshawott', 'froakie', 'popplio', 'sobble', 'quaxly', 'psyduck', 'buizel', 'shellos', 'bidoof', 'rattata', 'buneary'],
  shadow_ball: ['abra', 'gastly', 'drifloon', 'murkrow', 'fennekin', 'rowlet', 'fuecoco', 'rattata', 'buneary'],
};

/**
 * Official-style TM/HM compatibility check.
 * Rejects Pokémon that cannot authentically learn a move instead of allowing every species to learn every TM.
 */
export function canPokemonLearnTm(species: PokemonSpecies, tm: TmDef): boolean {
  const moveId = tm.moveId;
  // 1. Naturally learned anywhere in the species' evolutionary line
  const chain = getEvolutionChain(species.slug);
  if (chain.some((stage) => stage.learnset.some((entry) => entry.moveId === moveId))) {
    return true;
  }

  // 2. Explicit family compatibility (starters, iconic HM users, cross-type learners)
  const familyKey = species.family ?? species.slug;
  const extraFamilies = MOVE_EXTRA_COMPATIBLE_FAMILIES[moveId];
  if (extraFamilies && (extraFamilies.includes(familyKey) || extraFamilies.includes(species.slug))) {
    return true;
  }

  // 3. Elemental type compatibility (specific to each move)
  const allowedTypes = MOVE_EXTRA_COMPATIBLE_TYPES[moveId] ?? [tm.type];
  if (species.types.some((t) => allowedTypes.includes(t))) {
    return true;
  }

  return false;
}

// Official Poké Mart Prices:
// Potion: 10, Super Potion: 50, Hyper Potion: 500, Max Potion: 1500
export const BATTLE_ITEMS: Record<BattleItemId, BattleItemDef> = {
  potion: {
    id: 'potion',
    name: 'Potion',
    cost: 10,
    healAmount: 20,
    description: 'Restaura 20 HP de um Pokémon da equipe.',
  },
  super_potion: {
    id: 'super_potion',
    name: 'Super Potion',
    cost: 50,
    healAmount: 50,
    description: 'Restaura 50 HP de um Pokémon da equipe.',
  },
  hyper_potion: {
    id: 'hyper_potion',
    name: 'Hyper Potion',
    cost: 500,
    healAmount: 200,
    description: 'Restaura 200 HP de um Pokémon da equipe.',
  },
  max_potion: {
    id: 'max_potion',
    name: 'Max Potion',
    cost: 1500,
    fullHealHp: true,
    description: 'Restaura 100% do HP máximo de um Pokémon.',
  },
  full_heal: {
    id: 'full_heal',
    name: 'Full Heal',
    cost: 150,
    cureStatus: true,
    description: 'Cura Paralisia, Queimadura, Veneno, Sono ou Congelamento.',
  },
  revive: {
    id: 'revive',
    name: 'Revive',
    cost: 400,
    reviveRatio: 0.5,
    description: 'Revive um Pokémon desmaiado com 50% do HP máximo.',
  },
};

export function createDefaultBagItems(): Record<BattleItemId, number> {
  return {
    potion: 3,
    super_potion: 1,
    hyper_potion: 0,
    max_potion: 0,
    full_heal: 1,
    revive: 1,
  };
}

export const createInitialBagItems = createDefaultBagItems;

export function createInitialBagBalls(): Record<BallType, number> {
  return {
    pokeball: 10,
    greatball: 0,
    ultraball: 0,
  };
}

export function teachTmMoveToPokemon(
  pokemon: PokemonInstance,
  tmId: string,
  replaceSlotIndex?: number
): { ok: boolean; updated: PokemonInstance; reason?: string } {
  const tm = TM_BY_ID[tmId];
  if (!tm || !MOVES[tm.moveId]) {
    return { ok: false, updated: pokemon, reason: 'TM/HM inválida.' };
  }
  const species = SPECIES_BY_SLUG[pokemon.speciesSlug];
  if (!species || !canPokemonLearnTm(species, tm)) {
    return {
      ok: false,
      updated: pokemon,
      reason: `${pokemon.nickname} não é compatível com ${tm.code} (${MOVES[tm.moveId].name}).`,
    };
  }
  if (pokemon.moves.includes(tm.moveId)) {
    return { ok: false, updated: pokemon, reason: 'Este Pokémon já conhece este golpe.' };
  }

  const nextMoves = [...pokemon.moves];
  if (nextMoves.length < 4) {
    nextMoves.push(tm.moveId);
  } else {
    const idx = replaceSlotIndex !== undefined ? replaceSlotIndex : 0;
    if (idx < 0 || idx >= nextMoves.length) {
      return { ok: false, updated: pokemon, reason: 'Slot de golpe inválido.' };
    }
    nextMoves[idx] = tm.moveId;
  }

  const rememberedSet = new Set<string>([
    ...(pokemon.rememberedMoves ?? []),
    ...pokemon.moves,
    tm.moveId,
  ]);

  return {
    ok: true,
    updated: {
      ...pokemon,
      moves: nextMoves,
      rememberedMoves: Array.from(rememberedSet),
    },
  };
}
