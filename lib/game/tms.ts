import { getEvolutionChain, MOVES, SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from './data';
import { RngFn, STATUS_META_PT } from './mechanics';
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
    description: 'Evolui Pokémon Elétricos especiais como Pikachu → Raichu e Magneton → Magnezone. (Drop 0,01% de Elétrico)',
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
    description: 'Evolui Pokémon sombrios como Murkrow, Misdreavus e Dusclops. (Drop 0,01% de Noturno/Fantasma)',
    dropTypes: ['dark', 'ghost'],
    color: '#a855f7',
  },
  ice_stone: {
    id: 'ice_stone',
    name: 'Pedra do Gelo',
    description: 'Cristal gélido para evoluções como Sneasel → Weavile e Snorunt → Froslass. (Drop 0,01% de Gelo)',
    dropTypes: ['ice'],
    color: '#67e8f9',
  },
  link_stone: {
    id: 'link_stone',
    name: 'Pedra do Elo',
    description: 'Evolui Pokémon de troca (Kadabra, Graveler, Haunter, Onix, Machoke, Rhydon, Scyther, Electabuzz). (Drop 0,01%)',
    dropTypes: ['rock', 'ground', 'psychic', 'ghost', 'steel', 'fighting', 'electric', 'bug'],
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
  rng: RngFn = Math.random,
  chanceMultiplier = 1
): EvolutionStoneId | null {
  const candidates = EVOLUTION_STONE_ORDER.filter((stoneId) =>
    EVOLUTION_STONES[stoneId].dropTypes.some((t) => defeatedTypes.includes(t))
  );
  if (candidates.length === 0) return null;
  const effectiveChance = EVOLUTION_STONE_DROP_CHANCE * Math.max(0, chanceMultiplier);
  if (rng() >= effectiveChance) return null;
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

  // FIGHTING TMs (Maylene — Gen III – Gen IX)
  { id: 'tm31_brick_break', code: 'TM31', moveId: 'brick_break', type: 'fighting', generation: 3, genLabel: 'Gen III' },
  { id: 'tm60_drain_punch', code: 'TM60', moveId: 'drain_punch', type: 'fighting', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm52_focus_blast', code: 'TM52', moveId: 'focus_blast', type: 'fighting', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm47_low_sweep', code: 'TM47', moveId: 'low_sweep', type: 'fighting', generation: 5, genLabel: 'Gen V' },
  { id: 'tm112_aura_sphere', code: 'TM112', moveId: 'aura_sphere', type: 'fighting', generation: 9, genLabel: 'Gen IX' },
  { id: 'tm167_close_combat', code: 'TM167', moveId: 'close_combat', type: 'fighting', generation: 9, genLabel: 'Gen IX' },

  // WATER TMs (Crasher Wake — Gen III – Gen IX)
  { id: 'tm03_water_pulse', code: 'TM03', moveId: 'water_pulse', type: 'water', generation: 3, genLabel: 'Gen III' },
  { id: 'tm55_brine', code: 'TM55', moveId: 'brine', type: 'water', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm55_scald', code: 'TM55', moveId: 'scald', type: 'water', generation: 5, genLabel: 'Gen V' },
  { id: 'tm98_liquidation', code: 'TM98', moveId: 'liquidation', type: 'water', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm22_chilling_water', code: 'TM22', moveId: 'chilling_water', type: 'water', generation: 9, genLabel: 'Gen IX' },
  { id: 'tm142_hydro_pump', code: 'TM142', moveId: 'hydro_pump', type: 'water', generation: 9, genLabel: 'Gen IX' },

  // GHOST TMs (Fantina — Gen II – Gen IX)
  { id: 'tm30_shadow_ball', code: 'TM30', moveId: 'shadow_ball', type: 'ghost', generation: 2, genLabel: 'Gen II' },
  { id: 'tm65_shadow_claw', code: 'TM65', moveId: 'shadow_claw', type: 'ghost', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm61_ominous_wind', code: 'TM61', moveId: 'ominous_wind', type: 'ghost', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm77_hex', code: 'TM77', moveId: 'hex', type: 'ghost', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm86_phantom_force', code: 'TM86', moveId: 'phantom_force', type: 'ghost', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm198_poltergeist', code: 'TM198', moveId: 'poltergeist', type: 'ghost', generation: 9, genLabel: 'Gen IX' },

  // STEEL TMs (Byron — Gen II – Gen IX)
  { id: 'tm47_steel_wing', code: 'TM47', moveId: 'steel_wing', type: 'steel', generation: 2, genLabel: 'Gen II' },
  { id: 'tm23_iron_tail', code: 'TM23', moveId: 'iron_tail', type: 'steel', generation: 3, genLabel: 'Gen III' },
  { id: 'tm91_flash_cannon', code: 'TM91', moveId: 'flash_cannon', type: 'steel', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm74_gyro_ball', code: 'TM74', moveId: 'gyro_ball', type: 'steel', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm67_smart_strike', code: 'TM67', moveId: 'smart_strike', type: 'steel', generation: 7, genLabel: 'Gen VII' },
  { id: 'tm99_iron_head', code: 'TM99', moveId: 'iron_head', type: 'steel', generation: 9, genLabel: 'Gen IX' },
  { id: 'tm121_heavy_slam', code: 'TM121', moveId: 'heavy_slam', type: 'steel', generation: 9, genLabel: 'Gen IX' },

  // ICE TMs (Candice — Gen I – Gen IX)
  { id: 'tm13_ice_beam', code: 'TM13', moveId: 'ice_beam', type: 'ice', generation: 1, genLabel: 'Gen I' },
  { id: 'tm14_blizzard', code: 'TM14', moveId: 'blizzard', type: 'ice', generation: 1, genLabel: 'Gen I' },
  { id: 'tm16_icy_wind', code: 'TM16', moveId: 'icy_wind', type: 'ice', generation: 2, genLabel: 'Gen II' },
  { id: 'tm72_avalanche', code: 'TM72', moveId: 'avalanche', type: 'ice', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm67_ice_punch', code: 'TM67', moveId: 'ice_punch', type: 'ice', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm10_ice_fang', code: 'TM10', moveId: 'ice_fang', type: 'ice', generation: 9, genLabel: 'Gen IX' },

  // ELECTRIC TMs (Volkner — Gen I – Gen IX)
  { id: 'tm24_thunderbolt', code: 'TM24', moveId: 'thunderbolt', type: 'electric', generation: 1, genLabel: 'Gen I' },
  { id: 'tm25_thunder', code: 'TM25', moveId: 'thunder', type: 'electric', generation: 1, genLabel: 'Gen I' },
  { id: 'tm57_charge_beam', code: 'TM57', moveId: 'charge_beam', type: 'electric', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm73_thunder_wave', code: 'TM73', moveId: 'thunder_wave', type: 'electric', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm72_volt_switch', code: 'TM72', moveId: 'volt_switch', type: 'electric', generation: 5, genLabel: 'Gen V' },
  { id: 'tm93_wild_charge', code: 'TM93', moveId: 'wild_charge', type: 'electric', generation: 5, genLabel: 'Gen V' },
  { id: 'tm68_thunder_punch', code: 'TM68', moveId: 'thunder_punch', type: 'electric', generation: 8, genLabel: 'Gen VIII' },
  { id: 'tm210_rising_voltage', code: 'TM210', moveId: 'rising_voltage', type: 'electric', generation: 9, genLabel: 'Gen IX' },

  // Extra multi-type TMs (including TM54 False Swipe permanently stocked in Poké Mart)
  { id: 'tm54_false_swipe', code: 'TM54', moveId: 'false_swipe', type: 'normal', generation: 4, genLabel: 'Gen IV' },
  { id: 'tm35_flamethrower', code: 'TM35', moveId: 'flamethrower', type: 'fire', generation: 1, genLabel: 'Gen I' },
  { id: 'tm26_earthquake', code: 'TM26', moveId: 'earthquake', type: 'ground', generation: 1, genLabel: 'Gen I' },
  { id: 'tm36_sludge_bomb', code: 'TM36', moveId: 'sludge_bomb', type: 'poison', generation: 2, genLabel: 'Gen II' },
  { id: 'tm29_psychic', code: 'TM29', moveId: 'psychic', type: 'psychic', generation: 1, genLabel: 'Gen I' },

  // OFFICIAL HMs (Gen IV Sinnoh — non-consumable & strictly rewarded ONLY by Gyms matching their elemental type!)
  { id: 'hm01_cut', code: 'HM01', moveId: 'cut', type: 'normal', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm02_fly', code: 'HM02', moveId: 'fly', type: 'flying', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm03_surf', code: 'HM03', moveId: 'surf', type: 'water', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm04_strength', code: 'HM04', moveId: 'strength', type: 'normal', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm05_defog', code: 'HM05', moveId: 'defog', type: 'flying', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm06_rock_smash', code: 'HM06', moveId: 'rock_smash', type: 'fighting', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm07_waterfall', code: 'HM07', moveId: 'waterfall', type: 'water', generation: 4, genLabel: 'Gen IV HM', isHm: true },
  { id: 'hm08_rock_climb', code: 'HM08', moveId: 'rock_climb', type: 'normal', generation: 4, genLabel: 'Gen IV HM', isHm: true },
];

// TMs permanently available in the Poké Mart from the start of the adventure
export const DEFAULT_SHOP_TMS: string[] = ['tm54_false_swipe'];

export const TM_BY_ID: Record<string, TmDef> = Object.fromEntries(
  TM_LIST.map((tm) => [tm.id, tm])
);

export function getTmsForGymType(gymType: PokemonType): TmDef[] {
  const matched = TM_LIST.filter((tm) => tm.type === gymType);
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

  // Fighting TMs
  brick_break: ['fighting', 'rock', 'ground', 'steel', 'dark', 'dragon'],
  drain_punch: ['fighting', 'normal', 'psychic', 'ghost', 'poison'],
  focus_blast: ['fighting', 'psychic', 'ghost', 'dark', 'fire', 'dragon'],
  low_sweep: ['fighting', 'dark', 'normal', 'electric'],
  aura_sphere: ['fighting', 'psychic', 'dragon', 'ghost'],
  close_combat: ['fighting', 'dark', 'normal'],

  // Water TMs
  water_pulse: ['water', 'psychic', 'ice', 'dragon'],
  brine: ['water', 'ice'],
  scald: ['water'],
  liquidation: ['water', 'ice', 'ground'],
  chilling_water: ['water', 'ice'],
  hydro_pump: ['water'],

  // Ghost TMs
  shadow_ball: ['ghost', 'psychic', 'dark', 'fairy'],
  shadow_claw: ['ghost', 'dark', 'fighting', 'dragon', 'steel'],
  ominous_wind: ['ghost', 'flying', 'bug', 'psychic'],
  hex: ['ghost', 'dark', 'psychic', 'poison'],
  phantom_force: ['ghost', 'dark'],
  poltergeist: ['ghost'],

  // Steel TMs
  steel_wing: ['steel', 'flying', 'dragon'],
  iron_tail: ['steel', 'rock', 'ground', 'dragon', 'electric', 'normal'],
  flash_cannon: ['steel', 'rock', 'electric', 'psychic'],
  gyro_ball: ['steel', 'rock', 'ground', 'psychic'],
  smart_strike: ['steel', 'rock', 'bug', 'dark'],
  iron_head: ['steel', 'rock', 'ground', 'dragon', 'fighting'],
  heavy_slam: ['steel', 'rock', 'ground', 'fighting'],

  // Ice TMs
  ice_beam: ['ice', 'water'],
  blizzard: ['ice', 'water'],
  icy_wind: ['ice', 'water', 'ghost', 'psychic'],
  avalanche: ['ice', 'rock', 'ground', 'water'],
  ice_punch: ['ice', 'water', 'fighting', 'psychic', 'normal'],
  ice_fang: ['ice', 'water', 'dark', 'dragon', 'ground'],

  // Electric TMs
  thunderbolt: ['electric', 'psychic', 'steel'],
  thunder: ['electric', 'dragon', 'steel'],
  charge_beam: ['electric', 'psychic', 'steel', 'ghost'],
  thunder_wave: ['electric', 'psychic', 'steel', 'fairy', 'ghost'],
  volt_switch: ['electric', 'steel'],
  wild_charge: ['electric', 'fire', 'normal', 'steel'],
  thunder_punch: ['electric', 'fighting', 'fire', 'normal'],
  rising_voltage: ['electric'],

  // Other Elemental TMs
  flamethrower: ['fire', 'dragon'],
  earthquake: ['ground', 'rock', 'steel'],
  sludge_bomb: ['poison', 'grass', 'ghost', 'bug'],
  psychic: ['psychic', 'ghost', 'fairy'],

  // Official HMs & Utility TMs
  false_swipe: ['normal', 'bug', 'grass', 'fighting', 'dark', 'steel', 'dragon', 'flying'],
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
  false_swipe: [
    'bulbasaur', 'charmander', 'squirtle', 'chikorita', 'cyndaquil', 'totodile',
    'treecko', 'torchic', 'mudkip', 'turtwig', 'chimchar', 'piplup',
    'snivy', 'tepig', 'oshawott', 'chespin', 'fennekin', 'froakie',
    'rowlet', 'litten', 'popplio', 'grookey', 'scorbunny', 'sobble',
    'sprigatito', 'fuecoco', 'quaxly',
    'starly', 'bidoof', 'kricketot', 'shinx', 'buneary', 'buizel', 'murkrow', 'pachirisu', 'pikachu', 'rattata', 'pidgey', 'cranidos',
    'scyther', 'sneasel', 'gible', 'skorupi', 'riolu',
  ],
  cut: ['charmander', 'bulbasaur', 'cyndaquil', 'totodile', 'treecko', 'torchic', 'chimchar', 'piplup', 'snivy', 'oshawott', 'chespin', 'froakie', 'bidoof', 'rattata', 'kricketot', 'buneary', 'sprigatito', 'scorbunny', 'scyther', 'sneasel', 'gible'],
  fly: ['charmander', 'rowlet', 'pidgey', 'starly', 'zubat', 'murkrow', 'drifloon', 'wingull', 'chatot'],
  surf: ['squirtle', 'totodile', 'mudkip', 'piplup', 'oshawott', 'froakie', 'popplio', 'sobble', 'quaxly', 'psyduck', 'buizel', 'shellos', 'bidoof', 'wooper', 'magikarp', 'marill', 'wingull', 'sneasel', 'gible'],
  strength: ['charmander', 'squirtle', 'totodile', 'mudkip', 'turtwig', 'chimchar', 'tepig', 'chespin', 'litten', 'grookey', 'fuecoco', 'bidoof', 'geodude', 'onix', 'cranidos', 'shinx', 'buneary', 'machop', 'riolu', 'rhyhorn', 'hippopotas', 'gible', 'electabuzz', 'snover'],
  defog: ['pidgey', 'starly', 'zubat', 'murkrow', 'drifloon', 'rowlet', 'wurmple', 'combee', 'budew', 'wingull', 'chatot', 'scyther'],
  rock_smash: ['charmander', 'squirtle', 'totodile', 'torchic', 'mudkip', 'turtwig', 'chimchar', 'tepig', 'oshawott', 'chespin', 'froakie', 'litten', 'grookey', 'scorbunny', 'bidoof', 'geodude', 'onix', 'cranidos', 'buneary', 'buizel', 'pikachu', 'rattata', 'machop', 'meditite', 'riolu', 'croagunk', 'rhyhorn', 'gible', 'electabuzz'],
  waterfall: ['squirtle', 'totodile', 'mudkip', 'piplup', 'oshawott', 'froakie', 'popplio', 'sobble', 'quaxly', 'psyduck', 'buizel', 'bidoof', 'wooper', 'magikarp', 'marill'],
  rock_climb: ['chimchar', 'turtwig', 'charmander', 'totodile', 'mudkip', 'bidoof', 'geodude', 'onix', 'cranidos', 'shinx', 'rattata', 'grookey', 'machop', 'rhyhorn', 'gible', 'snover', 'electabuzz'],
  rock_tomb: ['chimchar', 'turtwig', 'mudkip', 'tepig', 'chespin', 'cranidos', 'geodude', 'onix', 'buneary', 'machop', 'rhyhorn', 'hippopotas', 'gible', 'swinub', 'shieldon'],
  rock_slide: ['chimchar', 'turtwig', 'mudkip', 'tepig', 'chespin', 'cranidos', 'geodude', 'onix', 'charmander', 'totodile', 'machop', 'rhyhorn', 'hippopotas', 'gible', 'swinub', 'shieldon'],
  grass_knot: ['pikachu', 'chimchar', 'piplup', 'abra', 'bidoof', 'buneary', 'pachirisu', 'shinx', 'meditite', 'snover', 'electabuzz'],
  thunderbolt: ['pikachu', 'shinx', 'pachirisu', 'rattata', 'bidoof', 'abra', 'gastly', 'drifloon', 'magnemite', 'rotom', 'electabuzz', 'misdreavus', 'rhyhorn'],
  flamethrower: ['charmander', 'cyndaquil', 'torchic', 'chimchar', 'tepig', 'fennekin', 'litten', 'scorbunny', 'fuecoco', 'ponyta', 'houndour', 'gible', 'rhyhorn', 'electabuzz'],
  earthquake: ['turtwig', 'mudkip', 'geodude', 'onix', 'cranidos', 'shellos', 'charmander', 'squirtle', 'totodile', 'tepig', 'chespin', 'fuecoco', 'gible', 'rhyhorn', 'hippopotas', 'wooper', 'swinub', 'machop', 'gyarados', 'snover', 'shieldon'],
  ice_beam: ['squirtle', 'totodile', 'mudkip', 'piplup', 'oshawott', 'froakie', 'popplio', 'sobble', 'quaxly', 'psyduck', 'buizel', 'shellos', 'bidoof', 'rattata', 'buneary', 'wooper', 'magikarp', 'marill', 'wingull', 'sneasel', 'snover', 'swinub', 'snorunt'],
  shadow_ball: ['abra', 'gastly', 'drifloon', 'murkrow', 'fennekin', 'rowlet', 'fuecoco', 'rattata', 'buneary', 'misdreavus', 'duskull', 'spiritomb', 'rotom', 'snorunt', 'bronzor', 'riolu'],
  brick_break: ['chimchar', 'torchic', 'blaziken', 'machop', 'meditite', 'riolu', 'croagunk', 'sneasel', 'electabuzz', 'scyther', 'gible', 'rhyhorn'],
  drain_punch: ['chimchar', 'machop', 'meditite', 'riolu', 'croagunk', 'buneary', 'snover'],
  aura_sphere: ['riolu', 'squirtle', 'abra', 'misdreavus'],
  iron_head: ['turtwig', 'onix', 'cranidos', 'shieldon', 'bronzor', 'riolu', 'scyther', 'rhyhorn', 'gible', 'swinub'],
  flash_cannon: ['piplup', 'magnemite', 'bronzor', 'shieldon', 'riolu', 'onix'],
  volt_switch: ['pikachu', 'shinx', 'pachirisu', 'magnemite', 'rotom', 'electabuzz'],
  wild_charge: ['pikachu', 'shinx', 'ponyta', 'electabuzz'],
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

export interface TmMoveDetails {
  tm: TmDef;
  moveId: string;
  moveName: string;
  type: PokemonType;
  typeLabel: string;
  typeColor: string;
  category: 'physical' | 'special' | 'status';
  categoryLabel: string;
  power: number;
  powerLabel: string;
  accuracy: number;
  accuracyLabel: string;
  pp: number;
  effectsSummary: string;
  description: string;
}

const MOVE_CATEGORY_LABELS_PT: Record<'physical' | 'special' | 'status', string> = {
  physical: 'Físico',
  special: 'Especial',
  status: 'Status',
};

const ICONIC_MOVE_EFFECTS_PT: Record<string, string> = {
  false_swipe: 'Sempre deixa o Pokémon alvo com pelo menos 1 HP (habilita o botão False Swipe no mapa, grátis)',
  rock_slide: 'Pode fazer o alvo recuar (flinch)',
  rock_tomb: 'Reduz a Velocidade do alvo',
  stone_edge: 'Alta taxa de acerto crítico',
  leaf_blade: 'Alta taxa de acerto crítico',
  magical_leaf: 'Nunca erra o alvo',
  aerial_ace: 'Nunca erra o alvo',
  smack_down: 'Derruba Pokémon voadores ao solo',
  rock_blast: 'Acerta múltiplas vezes no mesmo turno',
  bullet_seed: 'Acerta múltiplas vezes no mesmo turno',
  grass_knot: 'Dano escala conforme o peso do alvo',
  energy_ball: 'Pode reduzir a Defesa Especial do alvo',
  shadow_ball: 'Pode reduzir a Defesa Especial do alvo',
  psychic: 'Pode reduzir a Defesa Especial do alvo',
  rock_smash: 'Pode reduzir a Defesa do alvo',
  trailblaze: 'Aumenta a Velocidade do usuário',
  leaf_storm: 'Poder extremo (reduz Ataque Especial após uso)',
  meteor_beam: 'Concentra energia cósmica antes do disparo',
  solar_beam: 'Disparo de altíssimo poder solar',
  defog: 'Dissipa neblina, barreiras e perigos de campo',
  waterfall: 'Pode fazer o alvo recuar (flinch)',
  rock_climb: 'Pode deixar o alvo confuso',
  brick_break: 'Destrói barreiras defensivas como Reflect e Light Screen',
  low_sweep: 'Reduz a Velocidade do alvo ao acertar',
  aura_sphere: 'Nunca erra o alvo',
  focus_blast: 'Pode reduzir a Defesa Especial do alvo',
  close_combat: 'Poder extremo corpo a corpo',
  water_pulse: 'Pode deixar o alvo confuso',
  brine: 'Dobra a força contra alvos abaixo de 50% de HP',
  liquidation: 'Pode reduzir a Defesa física do alvo',
  chilling_water: 'Reduz o Ataque físico do alvo',
  shadow_claw: 'Alta taxa de acerto crítico',
  ominous_wind: 'Pode elevar todos os atributos do usuário',
  hex: 'Causa dano ampliado em alvos com status',
  phantom_force: 'Ignora proteções defensivas do oponente',
  poltergeist: 'Golpe espectral físico de poder massivo',
  steel_wing: 'Pode aumentar a Defesa do usuário',
  iron_tail: 'Pode reduzir a Defesa do alvo',
  flash_cannon: 'Pode reduzir a Defesa Especial do alvo',
  gyro_ball: 'Dano metálico giratório de alto impacto',
  smart_strike: 'Nunca erra o alvo',
  iron_head: 'Pode fazer o alvo recuar (flinch)',
  heavy_slam: 'Impacto esmagador baseado no peso',
  icy_wind: 'Reduz a Velocidade do alvo',
  avalanche: 'Poder amplificado quando contra-ataca',
  charge_beam: 'Pode elevar o Ataque Especial do usuário',
  volt_switch: 'Disparo elétrico veloz com reposicionamento tático',
  wild_charge: 'Avanço elétrico físico de altíssimo impacto',
  rising_voltage: 'Descarga de voltagem amplificada em terreno elétrico',
};

/**
 * Returns complete, structured Portuguese battle metadata for any TM/HM
 * (damage/power, accuracy, type, category, secondary effects, and description).
 */
export function getTmMoveDetails(tmId: string): TmMoveDetails | null {
  const tm = TM_BY_ID[tmId];
  if (!tm) return null;
  const move = MOVES[tm.moveId];
  if (!move) return null;

  const effectParts: string[] = [];

  if (move.statusEffect) {
    const pct = Math.round(move.statusEffect.chance * 100);
    const statusLabel = STATUS_META_PT[move.statusEffect.condition]?.name ?? move.statusEffect.condition;
    if (pct >= 100) {
      effectParts.push(`Causa ${statusLabel} garantida`);
    } else {
      effectParts.push(`${pct}% de chance de causar ${statusLabel}`);
    }
  }

  if (move.drainRatio && move.drainRatio > 0) {
    effectParts.push(`Recupera ${Math.round(move.drainRatio * 100)}% do dano causado em HP`);
  }

  if (move.priority && move.priority !== 0) {
    effectParts.push(
      move.priority > 0
        ? `Prioridade +${move.priority} (ataca primeiro)`
        : `Prioridade ${move.priority}`
    );
  }

  if (effectParts.length === 0 && ICONIC_MOVE_EFFECTS_PT[move.id]) {
    effectParts.push(ICONIC_MOVE_EFFECTS_PT[move.id]);
  }

  const effectsSummary =
    effectParts.length > 0
      ? effectParts.join(' · ')
      : move.category === 'status'
        ? 'Golpe de suporte sem dano direto'
        : 'Dano direto sem efeito secundário';

  return {
    tm,
    moveId: move.id,
    moveName: move.name,
    type: move.type,
    typeLabel: TYPE_LABELS_PT[move.type],
    typeColor: TYPE_COLORS[move.type],
    category: move.category,
    categoryLabel: MOVE_CATEGORY_LABELS_PT[move.category],
    power: move.power,
    powerLabel: move.power > 0 ? String(move.power) : '—',
    accuracy: move.accuracy,
    accuracyLabel: move.accuracy > 0 ? `${move.accuracy}%` : 'Sempre acerta',
    pp: move.pp,
    effectsSummary,
    description: move.description,
  };
}

