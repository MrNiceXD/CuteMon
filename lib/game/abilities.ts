import {
  AbilityDef,
  AbilityItemDef,
  AbilityItemId,
  PokemonInstance,
  PokemonType,
  StatusCondition,
} from './types';
import { RngFn } from './mechanics';

export const ABILITIES: Record<string, AbilityDef> = {
  // Starter & Pinch Abilities
  overgrow: { id: 'overgrow', name: 'Overgrow', description: 'Aumenta golpes de Grama em 50% quando HP ≤ 1/3.' },
  blaze: { id: 'blaze', name: 'Blaze', description: 'Aumenta golpes de Fogo em 50% quando HP ≤ 1/3.' },
  torrent: { id: 'torrent', name: 'Torrent', description: 'Aumenta golpes de Água em 50% quando HP ≤ 1/3.' },
  swarm: { id: 'swarm', name: 'Swarm', description: 'Aumenta golpes de Inseto em 50% quando HP ≤ 1/3.' },

  // Immunities & Absorbs
  levitate: { id: 'levitate', name: 'Levitate', description: 'Concede imunidade total a ataques do tipo Terra.' },
  lightning_rod: { id: 'lightning_rod', name: 'Lightning Rod', description: 'Anula ataques Elétricos dirigidos ao Pokémon.' },
  volt_absorb: { id: 'volt_absorb', name: 'Volt Absorb', description: 'Imune a Elétrico e recupera 25% do HP ao ser atingido.' },
  water_absorb: { id: 'water_absorb', name: 'Water Absorb', description: 'Imune a Água e recupera 25% do HP ao ser atingido.' },
  storm_drain: { id: 'storm_drain', name: 'Storm Drain', description: 'Anula ataques do tipo Água e protege o usuário.' },
  flash_fire: { id: 'flash_fire', name: 'Flash Fire', description: 'Imune a golpes do tipo Fogo.' },
  sap_sipper: { id: 'sap_sipper', name: 'Sap Sipper', description: 'Imune a ataques do tipo Grama.' },
  thick_fat: { id: 'thick_fat', name: 'Thick Fat', description: 'Reduz pela metade o dano recebido de Fogo e Gelo.' },
  bulletproof: { id: 'bulletproof', name: 'Bulletproof', description: 'Reduz em 20% o dano de projéteis e esferas.' },

  // Defensive & Survival
  sturdy: { id: 'sturdy', name: 'Sturdy', description: 'Sobrevive com 1 HP a qualquer golpe fatal estando com HP cheio.' },
  intimidate: { id: 'intimidate', name: 'Intimidate', description: 'Reduz em 25% o poder de ataques físicos recebidos.' },
  shell_armor: { id: 'shell_armor', name: 'Shell Armor', description: 'Bloqueia completamente acertos críticos.' },
  battle_armor: { id: 'battle_armor', name: 'Battle Armor', description: 'Armadura rígida que impede acertos críticos.' },
  marvel_scale: { id: 'marvel_scale', name: 'Marvel Scale', description: 'Reduz dano físico recebido em 30% quando afetado por status.' },
  magic_guard: { id: 'magic_guard', name: 'Magic Guard', description: 'Imune a dano residual de Queimadura e Veneno.' },
  rock_head: { id: 'rock_head', name: 'Rock Head', description: 'Reduz em 15% o dano de impactos físicos.' },
  unaware: { id: 'unaware', name: 'Unaware', description: 'Ignora oscilações defensivas do oponente.' },
  damp: { id: 'damp', name: 'Damp', description: 'Umidade natural que reduz dano de golpes de Fogo em 15%.' },
  cloud_nine: { id: 'cloud_nine', name: 'Cloud Nine', description: 'Neutraliza interferências climáticas na batalha.' },

  // Offensive Multipliers
  technician: { id: 'technician', name: 'Technician', description: 'Aumenta em 50% a força de golpes com poder ≤ 60.' },
  iron_fist: { id: 'iron_fist', name: 'Iron Fist', description: 'Aumenta em 25% o poder de socos e golpes físicos diretos.' },
  adaptability: { id: 'adaptability', name: 'Adaptability', description: 'Eleva o bônus de STAB de 1,5× para 2,0×.' },
  guts: { id: 'guts', name: 'Guts', description: '+50% em Ataque Físico sob status e ignora penalidade de Burn.' },
  sheer_force: { id: 'sheer_force', name: 'Sheer Force', description: 'Aumenta em 25% o dano de golpes ofensivos.' },
  reckless: { id: 'reckless', name: 'Reckless', description: 'Aumenta em 20% a força de golpes físicos de alto impacto.' },
  tough_claws: { id: 'tough_claws', name: 'Tough Claws', description: 'Aumenta em 25% a força de ataques físicos de contato.' },
  protean: { id: 'protean', name: 'Protean', description: 'Adapta o tipo ao golpe usado, garantindo STAB em tudo.' },
  libero: { id: 'libero', name: 'Libero', description: 'Concede bônus de STAB em todos os golpes ofensivos.' },
  tinted_lens: { id: 'tinted_lens', name: 'Tinted Lens', description: 'Dobra o dano de golpes pouco efetivos.' },
  mold_breaker: { id: 'mold_breaker', name: 'Mold Breaker', description: 'Ignora habilidades defensivas do alvo ao atacar.' },
  sniper: { id: 'sniper', name: 'Sniper', description: 'Acertos críticos causam 2,25× de dano.' },
  super_luck: { id: 'super_luck', name: 'Super Luck', description: 'Eleva significativamente a taxa de acertos críticos.' },
  solar_power: { id: 'solar_power', name: 'Solar Power', description: 'Aumenta em 20% o poder de golpes Especiais.' },
  liquid_voice: { id: 'liquid_voice', name: 'Liquid Voice', description: 'Fortalece golpes sonoros e de Água em 15%.' },
  grassy_surge: { id: 'grassy_surge', name: 'Grassy Surge', description: 'Aumenta golpes do tipo Grama em 25%.' },
  moxie: { id: 'moxie', name: 'Moxie', description: 'Eleva em 15% o poder de ataques físicos.' },
  defiant: { id: 'defiant', name: 'Defiant', description: 'Espírito combativo que aumenta ataques físicos em 15%.' },
  competitive: { id: 'competitive', name: 'Competitive', description: 'Espírito focado que aumenta ataques especiais em 15%.' },
  long_reach: { id: 'long_reach', name: 'Long Reach', description: 'Ataca à distância com precisão e +10% de dano.' },
  rivalry: { id: 'rivalry', name: 'Rivalry', description: 'Aumenta o dano ofensivo em 15% contra adversários.' },
  contrary: { id: 'contrary', name: 'Contrary', description: 'Inverte efeitos desfavoráveis em +10% de poder.' },
  magician: { id: 'magician', name: 'Magician', description: 'Aumenta golpes Especiais em 15%.' },
  infiltrator: { id: 'infiltrator', name: 'Infiltrator', description: 'Ignora barreiras e causa +10% de dano.' },
  unseen_fist: { id: 'unseen_fist', name: 'Unseen Fist', description: 'Golpes físicos ignoram reduções defensivas.' },

  // Speed & Accuracy
  chlorophyll: { id: 'chlorophyll', name: 'Chlorophyll', description: 'Aumenta a Velocidade efetiva em 25%.' },
  swift_swim: { id: 'swift_swim', name: 'Swift Swim', description: 'Aumenta a Velocidade efetiva em 25%.' },
  speed_boost: { id: 'speed_boost', name: 'Speed Boost', description: 'Aumenta a Velocidade efetiva em 30%.' },
  unburden: { id: 'unburden', name: 'Unburden', description: 'Aumenta a Velocidade efetiva em 20%.' },
  compound_eyes: { id: 'compound_eyes', name: 'Compound Eyes', description: 'Aumenta a precisão de todos os golpes em 30%.' },
  keen_eye: { id: 'keen_eye', name: 'Keen Eye', description: 'Aumenta a precisão dos golpes em 10%.' },
  prankster: { id: 'prankster', name: 'Prankster', description: 'Aumenta a velocidade e agilidade com golpes de Status.' },

  // Status Immunities & Utility
  static: { id: 'static', name: 'Static', description: 'Carga elétrica defensiva com imunidade à paralisia.' },
  limber: { id: 'limber', name: 'Limber', description: 'Flexibilidade total: imune à Paralisia.' },
  immunity: { id: 'immunity', name: 'Immunity', description: 'Sistema imune: não pode ser Envenenado.' },
  insomnia: { id: 'insomnia', name: 'Insomnia', description: 'Sempre alerta: não pode ser colocado para Dormir.' },
  water_veil: { id: 'water_veil', name: 'Water Veil', description: 'Película aquosa que impede Queimadura.' },
  magma_armor: { id: 'magma_armor', name: 'Magma Armor', description: 'Calor interno que impede Congelamento.' },
  leaf_guard: { id: 'leaf_guard', name: 'Leaf Guard', description: 'Protege contra condições de status.' },
  natural_cure: { id: 'natural_cure', name: 'Natural Cure', description: 'Cura condições de status ao sair de campo.' },
  shed_skin: { id: 'shed_skin', name: 'Shed Skin', description: '30% de chance de curar status automaticamente.' },
  poison_point: { id: 'poison_point', name: 'Poison Point', description: 'Espinhos tóxicos que protegem contra envenenamento.' },
  flame_body: { id: 'flame_body', name: 'Flame Body', description: 'Corpo incandescente imune a Congelamento.' },
  rain_dish: { id: 'rain_dish', name: 'Rain Dish', description: 'Resistência aquática natural em batalha.' },
  inner_focus: { id: 'inner_focus', name: 'Inner Focus', description: 'Concentração absoluta que eleva precisão em 10%.' },
  synchronize: { id: 'synchronize', name: 'Synchronize', description: 'Mente sincronizada com +10% em golpes Psíquicos.' },
  cursed_body: { id: 'cursed_body', name: 'Cursed Body', description: 'Aura espectral que reduz dano físico recebido em 10%.' },
  run_away: { id: 'run_away', name: 'Run Away', description: 'Agilidade natural (+10% Velocidade).' },
  pickup: { id: 'pickup', name: 'Pickup', description: 'Olho atento para itens durante a exploração.' },
  honey_gather: { id: 'honey_gather', name: 'Honey Gather', description: 'Habilidade natural de coleta nas flores.' },
  simple: { id: 'simple', name: 'Simple', description: 'Potencializa ganhos ofensivos em +10%.' },
  moody: { id: 'moody', name: 'Moody', description: 'Instável e perigoso: +15% de poder ofensivo.' },
  klutz: { id: 'klutz', name: 'Klutz', description: 'Estilo imprevisível em combate.' },
  sticky_hold: { id: 'sticky_hold', name: 'Sticky Hold', description: 'Corpo viscoso que reduz dano recebido em 10%.' },
  sand_veil: { id: 'sand_veil', name: 'Sand Veil', description: 'Camuflagem mineral em cavernas e rotas.' },
  aftermath: { id: 'aftermath', name: 'Aftermath', description: 'Energia residual explosiva ao lutar.' },
  flower_gift: { id: 'flower_gift', name: 'Flower Gift', description: 'Energia floral que eleva golpes de Grama em 20%.' },
  pressure: { id: 'pressure', name: 'Pressure', description: 'Presença intimidadora que impõe respeito.' },
  hustle: { id: 'hustle', name: 'Hustle', description: 'Aumenta ataques físicos em 25%.' },
  tangled_feet: { id: 'tangled_feet', name: 'Tangled Feet', description: 'Passos ágeis em combate (+10% Velocidade).' },
  big_pecks: { id: 'big_pecks', name: 'Big Pecks', description: 'Reduz dano físico recebido em 10%.' },
  shield_dust: { id: 'shield_dust', name: 'Shield Dust', description: 'Pó protetor que reduz efeitos secundários.' },
  swarm_hidden: { id: 'swarm', name: 'Swarm', description: 'Aumenta golpes de Inseto em 50% quando HP ≤ 1/3.' },
  cheek_pouch: { id: 'cheek_pouch', name: 'Cheek Pouch', description: 'Energia extra nas bochechas (+10% Velocidade).' },
};

export const ABILITY_ITEMS: Record<AbilityItemId, AbilityItemDef> = {
  ability_capsule: {
    id: 'ability_capsule',
    name: 'Ability Capsule',
    description: 'Alterna entre as duas habilidades normais de um Pokémon.',
    color: '#38bdf8',
  },
  ability_patch: {
    id: 'ability_patch',
    name: 'Ability Patch',
    description: 'Altera a habilidade do Pokémon para sua Hidden Ability (ou reverte para normal).',
    color: '#c084fc',
  },
};

export interface SpeciesAbilityPool {
  normal: string[];
  hidden: string;
}

const SPECIES_ABILITY_MAP: Record<string, SpeciesAbilityPool> = {
  // Gen I Starters
  bulbasaur: { normal: ['overgrow'], hidden: 'chlorophyll' },
  ivysaur: { normal: ['overgrow'], hidden: 'chlorophyll' },
  venusaur: { normal: ['overgrow'], hidden: 'chlorophyll' },
  charmander: { normal: ['blaze'], hidden: 'solar_power' },
  charmeleon: { normal: ['blaze'], hidden: 'solar_power' },
  charizard: { normal: ['blaze'], hidden: 'solar_power' },
  squirtle: { normal: ['torrent'], hidden: 'rain_dish' },
  wartortle: { normal: ['torrent'], hidden: 'rain_dish' },
  blastoise: { normal: ['torrent'], hidden: 'rain_dish' },

  // Gen II Starters
  chikorita: { normal: ['overgrow'], hidden: 'leaf_guard' },
  bayleef: { normal: ['overgrow'], hidden: 'leaf_guard' },
  meganium: { normal: ['overgrow'], hidden: 'leaf_guard' },
  cyndaquil: { normal: ['blaze'], hidden: 'flash_fire' },
  quilava: { normal: ['blaze'], hidden: 'flash_fire' },
  typhlosion: { normal: ['blaze'], hidden: 'flash_fire' },
  totodile: { normal: ['torrent'], hidden: 'sheer_force' },
  croconaw: { normal: ['torrent'], hidden: 'sheer_force' },
  feraligatr: { normal: ['torrent'], hidden: 'sheer_force' },

  // Gen III Starters
  treecko: { normal: ['overgrow'], hidden: 'unburden' },
  grovyle: { normal: ['overgrow'], hidden: 'unburden' },
  sceptile: { normal: ['overgrow'], hidden: 'unburden' },
  torchic: { normal: ['blaze'], hidden: 'speed_boost' },
  combusken: { normal: ['blaze'], hidden: 'speed_boost' },
  blaziken: { normal: ['blaze'], hidden: 'speed_boost' },
  mudkip: { normal: ['torrent'], hidden: 'damp' },
  marshtomp: { normal: ['torrent'], hidden: 'damp' },
  swampert: { normal: ['torrent'], hidden: 'damp' },

  // Gen IV Sinnoh Starters
  turtwig: { normal: ['overgrow'], hidden: 'shell_armor' },
  grotle: { normal: ['overgrow'], hidden: 'shell_armor' },
  torterra: { normal: ['overgrow'], hidden: 'shell_armor' },
  chimchar: { normal: ['blaze'], hidden: 'iron_fist' },
  monferno: { normal: ['blaze'], hidden: 'iron_fist' },
  infernape: { normal: ['blaze'], hidden: 'iron_fist' },
  piplup: { normal: ['torrent'], hidden: 'competitive' },
  prinplup: { normal: ['torrent'], hidden: 'competitive' },
  empoleon: { normal: ['torrent'], hidden: 'competitive' },

  // Gen V Starters
  snivy: { normal: ['overgrow'], hidden: 'contrary' },
  servine: { normal: ['overgrow'], hidden: 'contrary' },
  serperior: { normal: ['overgrow'], hidden: 'contrary' },
  tepig: { normal: ['blaze'], hidden: 'thick_fat' },
  pignite: { normal: ['blaze'], hidden: 'thick_fat' },
  emboar: { normal: ['blaze'], hidden: 'reckless' },
  oshawott: { normal: ['torrent'], hidden: 'shell_armor' },
  dewott: { normal: ['torrent'], hidden: 'shell_armor' },
  samurott: { normal: ['torrent'], hidden: 'shell_armor' },

  // Gen VI Starters
  chespin: { normal: ['overgrow'], hidden: 'bulletproof' },
  quilladin: { normal: ['overgrow'], hidden: 'bulletproof' },
  chesnaught: { normal: ['overgrow'], hidden: 'bulletproof' },
  fennekin: { normal: ['blaze'], hidden: 'magician' },
  braixen: { normal: ['blaze'], hidden: 'magician' },
  delphox: { normal: ['blaze'], hidden: 'magician' },
  froakie: { normal: ['torrent'], hidden: 'protean' },
  frogadier: { normal: ['torrent'], hidden: 'protean' },
  greninja: { normal: ['torrent'], hidden: 'protean' },

  // Gen VII Starters
  rowlet: { normal: ['overgrow'], hidden: 'long_reach' },
  dartrix: { normal: ['overgrow'], hidden: 'long_reach' },
  decidueye: { normal: ['overgrow'], hidden: 'long_reach' },
  litten: { normal: ['blaze'], hidden: 'intimidate' },
  torracat: { normal: ['blaze'], hidden: 'intimidate' },
  incineroar: { normal: ['blaze'], hidden: 'intimidate' },
  popplio: { normal: ['torrent'], hidden: 'liquid_voice' },
  brionne: { normal: ['torrent'], hidden: 'liquid_voice' },
  primarina: { normal: ['torrent'], hidden: 'liquid_voice' },

  // Gen VIII Starters
  grookey: { normal: ['overgrow'], hidden: 'grassy_surge' },
  thwackey: { normal: ['overgrow'], hidden: 'grassy_surge' },
  rillaboom: { normal: ['overgrow'], hidden: 'grassy_surge' },
  scorbunny: { normal: ['blaze'], hidden: 'libero' },
  raboot: { normal: ['blaze'], hidden: 'libero' },
  cinderace: { normal: ['blaze'], hidden: 'libero' },
  sobble: { normal: ['torrent'], hidden: 'sniper' },
  drizzile: { normal: ['torrent'], hidden: 'sniper' },
  inteleon: { normal: ['torrent'], hidden: 'sniper' },

  // Gen IX Starters
  sprigatito: { normal: ['overgrow'], hidden: 'protean' },
  floragato: { normal: ['overgrow'], hidden: 'protean' },
  meowscarada: { normal: ['overgrow'], hidden: 'protean' },
  fuecoco: { normal: ['blaze'], hidden: 'unaware' },
  crocalor: { normal: ['blaze'], hidden: 'unaware' },
  skeledirge: { normal: ['blaze'], hidden: 'unaware' },
  quaxly: { normal: ['torrent'], hidden: 'moxie' },
  quaxwell: { normal: ['torrent'], hidden: 'moxie' },
  quaquaval: { normal: ['torrent'], hidden: 'moxie' },

  // Classic Wilds
  rattata: { normal: ['run_away', 'guts'], hidden: 'hustle' },
  raticate: { normal: ['run_away', 'guts'], hidden: 'hustle' },
  pidgey: { normal: ['keen_eye', 'tangled_feet'], hidden: 'big_pecks' },
  pidgeotto: { normal: ['keen_eye', 'tangled_feet'], hidden: 'big_pecks' },
  pidgeot: { normal: ['keen_eye', 'tangled_feet'], hidden: 'big_pecks' },
  pichu: { normal: ['static'], hidden: 'lightning_rod' },
  pikachu: { normal: ['static'], hidden: 'lightning_rod' },
  raichu: { normal: ['static'], hidden: 'lightning_rod' },

  // Sinnoh & Regional Fauna + Gyms
  starly: { normal: ['keen_eye'], hidden: 'reckless' },
  staravia: { normal: ['intimidate'], hidden: 'reckless' },
  staraptor: { normal: ['intimidate'], hidden: 'reckless' },
  bidoof: { normal: ['simple', 'unaware'], hidden: 'moody' },
  bibarel: { normal: ['simple', 'unaware'], hidden: 'moody' },
  kricketot: { normal: ['shed_skin'], hidden: 'run_away' },
  kricketune: { normal: ['swarm'], hidden: 'technician' },
  shinx: { normal: ['rivalry', 'intimidate'], hidden: 'guts' },
  luxio: { normal: ['rivalry', 'intimidate'], hidden: 'guts' },
  luxray: { normal: ['rivalry', 'intimidate'], hidden: 'guts' },
  abra: { normal: ['synchronize', 'inner_focus'], hidden: 'magic_guard' },
  kadabra: { normal: ['synchronize', 'inner_focus'], hidden: 'magic_guard' },
  alakazam: { normal: ['synchronize', 'inner_focus'], hidden: 'magic_guard' },
  zubat: { normal: ['inner_focus'], hidden: 'infiltrator' },
  golbat: { normal: ['inner_focus'], hidden: 'infiltrator' },
  crobat: { normal: ['inner_focus'], hidden: 'infiltrator' },
  geodude: { normal: ['rock_head', 'sturdy'], hidden: 'sand_veil' },
  graveler: { normal: ['rock_head', 'sturdy'], hidden: 'sand_veil' },
  golem: { normal: ['rock_head', 'sturdy'], hidden: 'sand_veil' },
  psyduck: { normal: ['damp', 'cloud_nine'], hidden: 'swift_swim' },
  golduck: { normal: ['damp', 'cloud_nine'], hidden: 'swift_swim' },
  onix: { normal: ['rock_head', 'sturdy'], hidden: 'sheer_force' },
  steelix: { normal: ['rock_head', 'sturdy'], hidden: 'sheer_force' },
  cranidos: { normal: ['mold_breaker'], hidden: 'sheer_force' },
  rampardos: { normal: ['mold_breaker'], hidden: 'sheer_force' },
  budew: { normal: ['natural_cure', 'poison_point'], hidden: 'leaf_guard' },
  roselia: { normal: ['natural_cure', 'poison_point'], hidden: 'leaf_guard' },
  roserade: { normal: ['natural_cure', 'poison_point'], hidden: 'technician' },
  cherubi: { normal: ['chlorophyll'], hidden: 'flower_gift' },
  cherrim: { normal: ['flower_gift'], hidden: 'chlorophyll' },
  combee: { normal: ['honey_gather'], hidden: 'hustle' },
  vespiquen: { normal: ['pressure'], hidden: 'intimidate' },
  buneary: { normal: ['run_away', 'klutz'], hidden: 'limber' },
  lopunny: { normal: ['run_away', 'klutz'], hidden: 'limber' },
  buizel: { normal: ['swift_swim'], hidden: 'water_veil' },
  floatzel: { normal: ['swift_swim'], hidden: 'water_veil' },
  shellos: { normal: ['sticky_hold', 'storm_drain'], hidden: 'sand_veil' },
  gastrodon: { normal: ['sticky_hold', 'storm_drain'], hidden: 'sand_veil' },
  pachirisu: { normal: ['run_away', 'pickup'], hidden: 'volt_absorb' },
  drifloon: { normal: ['aftermath', 'unburden'], hidden: 'flame_body' },
  drifblim: { normal: ['aftermath', 'unburden'], hidden: 'flame_body' },
  wurmple: { normal: ['shield_dust'], hidden: 'run_away' },
  silcoon: { normal: ['shed_skin'], hidden: 'shield_dust' },
  beautifly: { normal: ['swarm'], hidden: 'rivalry' },
  gastly: { normal: ['levitate'], hidden: 'cursed_body' },
  haunter: { normal: ['levitate'], hidden: 'cursed_body' },
  gengar: { normal: ['cursed_body'], hidden: 'levitate' },
  murkrow: { normal: ['insomnia', 'super_luck'], hidden: 'prankster' },
  honchkrow: { normal: ['insomnia', 'super_luck'], hidden: 'moxie' },
};

export function getSpeciesAbilityPool(speciesSlug: string): SpeciesAbilityPool {
  return SPECIES_ABILITY_MAP[speciesSlug] ?? { normal: ['keen_eye'], hidden: 'adaptability' };
}

export function getAbilityDef(abilityId?: string): AbilityDef {
  if (abilityId && ABILITIES[abilityId]) return ABILITIES[abilityId];
  return ABILITIES.keen_eye;
}

export function rollInitialAbility(
  speciesSlug: string,
  rng: RngFn = Math.random,
  hiddenChance = 0.05
): { abilityId: string; isHiddenAbility: boolean } {
  const pool = getSpeciesAbilityPool(speciesSlug);
  if (hiddenChance > 0 && rng() < hiddenChance) {
    return { abilityId: pool.hidden, isHiddenAbility: true };
  }
  const idx = Math.floor(rng() * pool.normal.length) % pool.normal.length;
  return { abilityId: pool.normal[idx], isHiddenAbility: false };
}

export function resolvePokemonAbility(pokemon: PokemonInstance): {
  abilityId: string;
  isHiddenAbility: boolean;
  def: AbilityDef;
} {
  const pool = getSpeciesAbilityPool(pokemon.speciesSlug);
  const abilityId = pokemon.abilityId && ABILITIES[pokemon.abilityId] ? pokemon.abilityId : pool.normal[0];
  const isHiddenAbility =
    pokemon.isHiddenAbility !== undefined ? pokemon.isHiddenAbility : abilityId === pool.hidden && !pool.normal.includes(abilityId);
  return {
    abilityId,
    isHiddenAbility,
    def: getAbilityDef(abilityId),
  };
}

/**
 * When a Pokémon evolves, preserve its Hidden Ability status or map its normal slot cleanly.
 */
export function resolveEvolvedAbility(
  fromSlug: string,
  toSlug: string,
  currentAbilityId?: string,
  isHidden?: boolean
): { abilityId: string; isHiddenAbility: boolean } {
  const fromPool = getSpeciesAbilityPool(fromSlug);
  const toPool = getSpeciesAbilityPool(toSlug);
  if (isHidden) {
    return { abilityId: toPool.hidden, isHiddenAbility: true };
  }
  const slotIdx = currentAbilityId ? Math.max(0, fromPool.normal.indexOf(currentAbilityId)) : 0;
  const nextId = toPool.normal[slotIdx] ?? toPool.normal[0];
  return { abilityId: nextId, isHiddenAbility: false };
}

/**
 * Ability Capsule (Official rule): Switches between a Pokémon's 2 normal abilities.
 * Does NOT work if the Pokémon currently has its Hidden Ability or only has 1 normal ability.
 */
export function applyAbilityCapsule(pokemon: PokemonInstance): {
  ok: boolean;
  updated: PokemonInstance;
  message: string;
} {
  const pool = getSpeciesAbilityPool(pokemon.speciesSlug);
  const resolved = resolvePokemonAbility(pokemon);

  if (resolved.isHiddenAbility) {
    return {
      ok: false,
      updated: pokemon,
      message: `${pokemon.nickname} possui uma Hidden Ability. Use um Ability Patch para alterá-la.`,
    };
  }
  if (pool.normal.length < 2) {
    return {
      ok: false,
      updated: pokemon,
      message: `${pokemon.nickname} possui apenas 1 habilidade normal (${getAbilityDef(pool.normal[0]).name}).`,
    };
  }
  const currentIdx = pool.normal.indexOf(resolved.abilityId);
  const nextId = pool.normal[(currentIdx + 1) % pool.normal.length];
  const nextDef = getAbilityDef(nextId);
  return {
    ok: true,
    updated: {
      ...pokemon,
      abilityId: nextId,
      isHiddenAbility: false,
    },
    message: `Ability Capsule usada! A habilidade de ${pokemon.nickname} mudou para ${nextDef.name}!`,
  };
}

/**
 * Ability Patch (Official Scarlet/Violet rule):
 * - Normal ability -> unlocks Hidden Ability!
 * - Hidden Ability -> reverts to primary Normal ability!
 */
export function applyAbilityPatch(pokemon: PokemonInstance): {
  ok: boolean;
  updated: PokemonInstance;
  message: string;
} {
  const pool = getSpeciesAbilityPool(pokemon.speciesSlug);
  const resolved = resolvePokemonAbility(pokemon);

  if (!resolved.isHiddenAbility) {
    const nextDef = getAbilityDef(pool.hidden);
    return {
      ok: true,
      updated: {
        ...pokemon,
        abilityId: pool.hidden,
        isHiddenAbility: true,
      },
      message: `Ability Patch usada! ${pokemon.nickname} despertou a Hidden Ability ${nextDef.name}!`,
    };
  }

  const nextId = pool.normal[0];
  const nextDef = getAbilityDef(nextId);
  return {
    ok: true,
    updated: {
      ...pokemon,
      abilityId: nextId,
      isHiddenAbility: false,
    },
    message: `Ability Patch usada! ${pokemon.nickname} retornou para a habilidade normal ${nextDef.name}!`,
  };
}

/**
 * Checks if a Pokémon's ability makes it immune to a given status condition.
 */
export function isAbilityImmuneToStatus(
  abilityId: string | undefined,
  status: Exclude<StatusCondition, 'none'>
): boolean {
  if (!abilityId) return false;
  if (abilityId === 'leaf_guard') return true;
  if (status === 'paralysis') return abilityId === 'limber' || abilityId === 'static';
  if (status === 'poison') return abilityId === 'immunity' || abilityId === 'poison_point';
  if (status === 'sleep') return abilityId === 'insomnia';
  if (status === 'burn') return abilityId === 'water_veil' || abilityId === 'flash_fire';
  if (status === 'freeze') return abilityId === 'magma_armor' || abilityId === 'flame_body';
  return false;
}

/**
 * Checks if a defender's ability grants full immunity (and optional heal) against an incoming move type.
 */
export function checkAbilityTypeImmunity(
  defenderAbilityId: string | undefined,
  attackerAbilityId: string | undefined,
  moveType: PokemonType
): { immune: boolean; healRatio?: number; reason?: string } {
  if (!defenderAbilityId || attackerAbilityId === 'mold_breaker') {
    return { immune: false };
  }
  if (defenderAbilityId === 'levitate' && moveType === 'ground') {
    return { immune: true, reason: 'Levitate' };
  }
  if (defenderAbilityId === 'volt_absorb' && moveType === 'electric') {
    return { immune: true, healRatio: 0.25, reason: 'Volt Absorb' };
  }
  if (defenderAbilityId === 'lightning_rod' && moveType === 'electric') {
    return { immune: true, reason: 'Lightning Rod' };
  }
  if (defenderAbilityId === 'water_absorb' && moveType === 'water') {
    return { immune: true, healRatio: 0.25, reason: 'Water Absorb' };
  }
  if (defenderAbilityId === 'storm_drain' && moveType === 'water') {
    return { immune: true, reason: 'Storm Drain' };
  }
  if (defenderAbilityId === 'flash_fire' && moveType === 'fire') {
    return { immune: true, reason: 'Flash Fire' };
  }
  if (defenderAbilityId === 'sap_sipper' && moveType === 'grass') {
    return { immune: true, reason: 'Sap Sipper' };
  }
  return { immune: false };
}

export function getAbilitySpeedMultiplier(abilityId?: string): number {
  if (!abilityId) return 1;
  if (abilityId === 'speed_boost') return 1.3;
  if (abilityId === 'chlorophyll' || abilityId === 'swift_swim') return 1.25;
  if (abilityId === 'unburden') return 1.2;
  if (abilityId === 'run_away' || abilityId === 'tangled_feet' || abilityId === 'cheek_pouch') {
    return 1.1;
  }
  return 1;
}

export function getAbilityAccuracyMultiplier(abilityId?: string): number {
  if (!abilityId) return 1;
  if (abilityId === 'compound_eyes') return 1.3;
  if (abilityId === 'keen_eye' || abilityId === 'inner_focus') return 1.1;
  return 1;
}
