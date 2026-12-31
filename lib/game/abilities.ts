import {
  AbilityDef,
  AbilityItemDef,
  AbilityItemId,
  BattleStageStatKey,
  MoveDef,
  PokemonInstance,
  PokemonType,
  StatusCondition,
  WeatherType,
} from './types';
import { RngFn } from './mechanics';

export interface WeatherMeta {
  id: Exclude<WeatherType, 'none'>;
  name: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  battleSummary: string;
  overworldSummary: string;
}

export const WEATHER_META_PT: Record<Exclude<WeatherType, 'none'>, WeatherMeta> = {
  sun: {
    id: 'sun',
    name: 'Sol Intenso',
    shortLabel: 'Sol',
    color: '#fbbf24',
    bgColor: 'rgba(245, 158, 11, 0.2)',
    battleSummary: 'Fogo +50%, Água -50% e impede Congelamento.',
    overworldSummary: 'Combate automático: golpes de Fogo +50%, Água -50%.',
  },
  rain: {
    id: 'rain',
    name: 'Chuva Forte',
    shortLabel: 'Chuva',
    color: '#38bdf8',
    bgColor: 'rgba(14, 165, 233, 0.2)',
    battleSummary: 'Água +50%, Fogo -50% e Thunder tem 100% de precisão.',
    overworldSummary: 'Combate automático: golpes de Água +50%, Fogo -50%.',
  },
  sandstorm: {
    id: 'sandstorm',
    name: 'Tempestade de Areia',
    shortLabel: 'Areia',
    color: '#eab308',
    bgColor: 'rgba(202, 138, 4, 0.2)',
    battleSummary: 'Def. Esp. de Pedra +50% e dano de 1/16 por turno em outros tipos.',
    overworldSummary: 'Combate automático: Defesa de Pedra e Terra +50%.',
  },
  hail: {
    id: 'hail',
    name: 'Nevasca',
    shortLabel: 'Neve',
    color: '#67e8f9',
    bgColor: 'rgba(6, 182, 212, 0.2)',
    battleSummary: 'Defesa de Gelo +50%, Blizzard 100% e dano de 1/16 em não-Gelo.',
    overworldSummary: 'Combate automático: Defesa de Pokémon de Gelo +50%.',
  },
};

export function isWeatherNegated(attackerAbilityId?: string, defenderAbilityId?: string): boolean {
  return attackerAbilityId === 'cloud_nine' || defenderAbilityId === 'cloud_nine';
}

export function getEffectiveWeather(
  weather: WeatherType | undefined,
  attackerAbilityId?: string,
  defenderAbilityId?: string
): WeatherType {
  if (!weather || weather === 'none') return 'none';
  if (isWeatherNegated(attackerAbilityId, defenderAbilityId)) return 'none';
  return weather;
}

export const ABILITIES: Record<string, AbilityDef> = {
  // Starter & Pinch Abilities
  overgrow: { id: 'overgrow', name: 'Overgrow', description: 'Aumenta golpes de Grama em 50% quando HP ≤ 1/3.' },
  blaze: { id: 'blaze', name: 'Blaze', description: 'Aumenta golpes de Fogo em 50% quando HP ≤ 1/3.' },
  torrent: { id: 'torrent', name: 'Torrent', description: 'Aumenta golpes de Água em 50% quando HP ≤ 1/3.' },
  swarm: { id: 'swarm', name: 'Swarm', description: 'Golpes de Inseto +50% com HP ≤ 1/3. Fora de batalha: +30% taxa de encontro selvagem.' },

  // Immunities & Absorbs
  levitate: { id: 'levitate', name: 'Levitate', description: 'Concede imunidade total a ataques do tipo Terra.' },
  lightning_rod: { id: 'lightning_rod', name: 'Lightning Rod', description: 'Anula golpes Elétricos e eleva Atq. Esp. (+1). Fora de batalha: atrai Elétricos (+50%).' },
  volt_absorb: { id: 'volt_absorb', name: 'Volt Absorb', description: 'Imune a Elétrico e recupera 25% do HP ao ser atingido.' },
  water_absorb: { id: 'water_absorb', name: 'Water Absorb', description: 'Imune a Água e recupera 25% do HP ao ser atingido.' },
  storm_drain: { id: 'storm_drain', name: 'Storm Drain', description: 'Anula golpes de Água e eleva Atq. Esp. (+1). Fora de batalha: atrai Pokémon de Água (+50%).' },
  flash_fire: { id: 'flash_fire', name: 'Flash Fire', description: 'Imune a Fogo e fortalece golpes de Fogo em +50%. Fora de batalha: atrai Fogo (+50%).' },
  sap_sipper: { id: 'sap_sipper', name: 'Sap Sipper', description: 'Imune a golpes de Grama e eleva o Ataque (+1).' },
  thick_fat: { id: 'thick_fat', name: 'Thick Fat', description: 'Reduz pela metade o dano recebido de Fogo e Gelo.' },
  bulletproof: { id: 'bulletproof', name: 'Bulletproof', description: 'Concede imunidade a ataques de projétil, bola e bomba.' },

  // Defensive & Survival
  sturdy: { id: 'sturdy', name: 'Sturdy', description: 'Sobrevive com 1 HP a qualquer golpe fatal estando com HP cheio.' },
  intimidate: { id: 'intimidate', name: 'Intimidate', description: 'Reduz o Ataque do oponente em -1 ao entrar. Fora de batalha: afasta selvagens mais fracos.' },
  shell_armor: { id: 'shell_armor', name: 'Shell Armor', description: 'Bloqueia completamente acertos críticos.' },
  battle_armor: { id: 'battle_armor', name: 'Battle Armor', description: 'Armadura rígida que impede acertos críticos.' },
  marvel_scale: { id: 'marvel_scale', name: 'Marvel Scale', description: 'Eleva a Defesa física em 50% quando afetado por status.' },
  magic_guard: { id: 'magic_guard', name: 'Magic Guard', description: 'Imune a dano indireto (Queimadura, Veneno, Clima e Recuo).' },
  rock_head: { id: 'rock_head', name: 'Rock Head', description: 'Protege o Pokémon contra dano de recuo em golpes de impacto.' },
  unaware: { id: 'unaware', name: 'Unaware', description: 'Ignora modificadores de estágios de atributos do oponente.' },
  damp: { id: 'damp', name: 'Damp', description: 'Impede ataques explosivos e autodestruição no campo.' },
  cloud_nine: { id: 'cloud_nine', name: 'Cloud Nine', description: 'Neutraliza todos os efeitos climáticos enquanto em campo.' },

  // Offensive Multipliers
  technician: { id: 'technician', name: 'Technician', description: 'Aumenta em 50% a força de golpes com poder ≤ 60.' },
  iron_fist: { id: 'iron_fist', name: 'Iron Fist', description: 'Aumenta em 20% a força de golpes de soco.' },
  adaptability: { id: 'adaptability', name: 'Adaptability', description: 'Eleva o bônus de STAB de 1,5× para 2,0×.' },
  guts: { id: 'guts', name: 'Guts', description: '+50% em Ataque Físico sob status e ignora penalidade de Burn.' },
  sheer_force: { id: 'sheer_force', name: 'Sheer Force', description: 'Anula efeitos secundários de golpes para ganhar +30% de poder.' },
  reckless: { id: 'reckless', name: 'Reckless', description: 'Aumenta em 20% a força de golpes que causam dano de recuo.' },
  tough_claws: { id: 'tough_claws', name: 'Tough Claws', description: 'Aumenta em 30% a força de golpes de contato físico.' },
  protean: { id: 'protean', name: 'Protean', description: 'Adapta o tipo ao golpe usado, garantindo STAB em tudo.' },
  libero: { id: 'libero', name: 'Libero', description: 'Adapta o tipo ao golpe usado, garantindo STAB em tudo.' },
  tinted_lens: { id: 'tinted_lens', name: 'Tinted Lens', description: 'Dobra o dano de golpes pouco efetivos.' },
  mold_breaker: { id: 'mold_breaker', name: 'Mold Breaker', description: 'Ignora habilidades defensivas do alvo ao atacar.' },
  sniper: { id: 'sniper', name: 'Sniper', description: 'Acertos críticos causam 2,25× de dano.' },
  super_luck: { id: 'super_luck', name: 'Super Luck', description: 'Eleva a taxa de acertos críticos. Fora de batalha: dobra chance de drop de Pedras.' },
  solar_power: { id: 'solar_power', name: 'Solar Power', description: 'Sob Sol Intenso: +50% em Atq. Esp., mas perde 1/8 do HP por turno.' },
  liquid_voice: { id: 'liquid_voice', name: 'Liquid Voice', description: 'Transforma golpes sonoros em tipo Água.' },
  grassy_surge: { id: 'grassy_surge', name: 'Grassy Surge', description: 'Invoca terreno gramado (+30% golpes de Grama).' },
  moxie: { id: 'moxie', name: 'Moxie', description: 'Eleva o Ataque (+1) sempre que derrota um Pokémon.' },
  defiant: { id: 'defiant', name: 'Defiant', description: 'Eleva o Ataque (+2) sempre que um atributo é reduzido pelo oponente.' },
  competitive: { id: 'competitive', name: 'Competitive', description: 'Eleva o Atq. Esp. (+2) sempre que um atributo é reduzido pelo oponente.' },
  long_reach: { id: 'long_reach', name: 'Long Reach', description: 'Ataca à distância sem fazer contato físico com o alvo.' },
  rivalry: { id: 'rivalry', name: 'Rivalry', description: '+25% de dano contra oponentes do mesmo gênero (-25% se oposto).' },
  contrary: { id: 'contrary', name: 'Contrary', description: 'Inverte todas as mudanças de estágio de atributos.' },
  magician: { id: 'magician', name: 'Magician', description: 'Estilo arcano que manipula itens em batalha.' },
  infiltrator: { id: 'infiltrator', name: 'Infiltrator', description: 'Atravessa barreiras defensivas do oponente.' },
  unseen_fist: { id: 'unseen_fist', name: 'Unseen Fist', description: 'Golpes de contato atravessam proteções defensivas.' },

  // Speed & Accuracy
  chlorophyll: { id: 'chlorophyll', name: 'Chlorophyll', description: 'Dobra a Velocidade (2×) durante Sol Intenso.' },
  swift_swim: { id: 'swift_swim', name: 'Swift Swim', description: 'Dobra a Velocidade (2×) durante Chuva Forte.' },
  speed_boost: { id: 'speed_boost', name: 'Speed Boost', description: 'Eleva a Velocidade (+1) automaticamente ao final de cada turno.' },
  unburden: { id: 'unburden', name: 'Unburden', description: 'Dobra a Velocidade após consumir um item.' },
  compound_eyes: { id: 'compound_eyes', name: 'Compound Eyes', description: 'Precisão +30%. Fora de batalha: dobra chance de drop de Pedras de Evolução.' },
  keen_eye: { id: 'keen_eye', name: 'Keen Eye', description: 'Impede queda de precisão. Fora de batalha: afasta selvagens mais fracos.' },
  prankster: { id: 'prankster', name: 'Prankster', description: 'Concede Prioridade +1 para golpes de Status.' },

  // Status Immunities & Utility
  static: { id: 'static', name: 'Static', description: '30% de chance de paralisar no contato. Fora de batalha: atrai Elétricos (+50%).' },
  limber: { id: 'limber', name: 'Limber', description: 'Flexibilidade total: imune à Paralisia.' },
  immunity: { id: 'immunity', name: 'Immunity', description: 'Sistema imune: não pode ser Envenenado.' },
  insomnia: { id: 'insomnia', name: 'Insomnia', description: 'Sempre alerta: não pode ser colocado para Dormir.' },
  water_veil: { id: 'water_veil', name: 'Water Veil', description: 'Película aquosa que impede Queimadura.' },
  magma_armor: { id: 'magma_armor', name: 'Magma Armor', description: 'Calor interno que impede Congelamento.' },
  leaf_guard: { id: 'leaf_guard', name: 'Leaf Guard', description: 'Impede condições de status durante Sol Intenso.' },
  natural_cure: { id: 'natural_cure', name: 'Natural Cure', description: 'Cura condições de status ao sair de campo.' },
  shed_skin: { id: 'shed_skin', name: 'Shed Skin', description: '30% de chance de curar status automaticamente ao fim do turno.' },
  poison_point: { id: 'poison_point', name: 'Poison Point', description: '30% de chance de envenenar quem fizer contato físico.' },
  flame_body: { id: 'flame_body', name: 'Flame Body', description: '30% de chance de queimar quem fizer contato físico.' },
  rain_dish: { id: 'rain_dish', name: 'Rain Dish', description: 'Recupera 1/16 do HP máximo por turno durante Chuva Forte.' },
  inner_focus: { id: 'inner_focus', name: 'Inner Focus', description: 'Imune a recuo (flinch) e ao efeito de Intimidate.' },
  synchronize: { id: 'synchronize', name: 'Synchronize', description: 'Fora de batalha: 50% de chance do selvagem nascer com a mesma Nature do líder.' },
  cursed_body: { id: 'cursed_body', name: 'Cursed Body', description: 'Aura espectral com chance de selar o golpe inimigo.' },
  run_away: { id: 'run_away', name: 'Run Away', description: 'Garante fuga segura de encontros selvagens.' },
  pickup: { id: 'pickup', name: 'Pickup', description: 'Habilidade de coleta reservada para mecânica exclusiva futura.' },
  honey_gather: { id: 'honey_gather', name: 'Honey Gather', description: 'Habilidade natural de coleta nas flores.' },
  simple: { id: 'simple', name: 'Simple', description: 'Dobra todas as alterações de estágio de atributos.' },
  moody: { id: 'moody', name: 'Moody', description: 'Ao fim do turno: +2 em um atributo aleatório e -1 em outro.' },
  klutz: { id: 'klutz', name: 'Klutz', description: 'Não utiliza efeitos de itens equipados.' },
  sticky_hold: { id: 'sticky_hold', name: 'Sticky Hold', description: 'Impede que o item do Pokémon seja removido.' },
  sand_veil: { id: 'sand_veil', name: 'Sand Veil', description: 'Imune ao dano de Areia e reduz precisão inimiga em 20% na Tempestade de Areia.' },
  aftermath: { id: 'aftermath', name: 'Aftermath', description: 'Se nocauteado por golpe de contato, causa 1/4 do HP máximo ao atacante.' },
  flower_gift: { id: 'flower_gift', name: 'Flower Gift', description: 'Sob Sol Intenso: +50% em Ataque e Defesa Especial.' },
  pressure: { id: 'pressure', name: 'Pressure', description: 'Presença intimidadora. Fora de batalha: 50% de chance de selvagens no nível máximo.' },
  hustle: { id: 'hustle', name: 'Hustle', description: 'Ataque Físico +50%, porém precisão física -20%. Fora de batalha: 50% nível máximo.' },
  tangled_feet: { id: 'tangled_feet', name: 'Tangled Feet', description: 'Aumenta evasão quando confuso.' },
  big_pecks: { id: 'big_pecks', name: 'Big Pecks', description: 'Impede que a Defesa física seja reduzida por oponentes.' },
  shield_dust: { id: 'shield_dust', name: 'Shield Dust', description: 'Bloqueia completamente efeitos secundários de golpes inimigos.' },
  swarm_hidden: { id: 'swarm', name: 'Swarm', description: 'Golpes de Inseto +50% com HP ≤ 1/3.' },
  cheek_pouch: { id: 'cheek_pouch', name: 'Cheek Pouch', description: 'Recupera HP extra ao consumir berries.' },
  pure_power: { id: 'pure_power', name: 'Pure Power', description: 'Dobra o atributo de Ataque Físico (2×) em combate.' },
  huge_power: { id: 'huge_power', name: 'Huge Power', description: 'Dobra o atributo de Ataque Físico (2×) em combate.' },
  no_guard: { id: 'no_guard', name: 'No Guard', description: 'Todos os golpes usados por ou contra este Pokémon sempre acertam.' },
  steadfast: { id: 'steadfast', name: 'Steadfast', description: 'Eleva a Velocidade (+1) sempre que sofre recuo (flinch).' },
  justified: { id: 'justified', name: 'Justified', description: 'Eleva o Ataque (+1) ao ser atingido por um golpe Noturno.' },
  dry_skin: { id: 'dry_skin', name: 'Dry Skin', description: 'Absorve Água (+25% HP) e cura 1/8 na Chuva; sofre +25% de Fogo e perde 1/8 no Sol.' },
  heatproof: { id: 'heatproof', name: 'Heatproof', description: 'Reduz pela metade o dano de Fogo e o dano residual de Queimadura.' },
  rough_skin: { id: 'rough_skin', name: 'Rough Skin', description: 'Causa 1/8 do HP máximo ao atacante que fizer contato físico.' },
  sand_stream: { id: 'sand_stream', name: 'Sand Stream', description: 'Invoca Tempestade de Areia ao entrar em batalha.' },
  snow_warning: { id: 'snow_warning', name: 'Snow Warning', description: 'Invoca Nevasca ao entrar em batalha.' },
  snow_cloak: { id: 'snow_cloak', name: 'Snow Cloak', description: 'Imune ao dano da Nevasca e reduz precisão inimiga em 20% na Nevasca.' },
  ice_body: { id: 'ice_body', name: 'Ice Body', description: 'Imune ao dano da Nevasca e recupera 1/16 do HP máximo por turno.' },
  motor_drive: { id: 'motor_drive', name: 'Motor Drive', description: 'Imune a Elétrico e eleva a Velocidade (+1) ao ser atingido.' },
  magnet_pull: { id: 'magnet_pull', name: 'Magnet Pull', description: 'Fora de batalha: atrai Pokémon do tipo Aço (+50% de encontro).' },
  analytic: { id: 'analytic', name: 'Analytic', description: 'Aumenta o dano em 30% quando ataca depois do oponente.' },
  soundproof: { id: 'soundproof', name: 'Soundproof', description: 'Imunidade total contra golpes baseados em som.' },
  drizzle: { id: 'drizzle', name: 'Drizzle', description: 'Invoca Chuva Forte ao entrar em batalha.' },
  hydration: { id: 'hydration', name: 'Hydration', description: 'Cura qualquer condição de status ao fim do turno durante Chuva Forte.' },
  oblivious: { id: 'oblivious', name: 'Oblivious', description: 'Imune a distrações e ao efeito de Intimidate.' },
  vital_spirit: { id: 'vital_spirit', name: 'Vital Spirit', description: 'Imune ao Sono. Fora de batalha: 50% de chance de selvagens no nível máximo.' },
  early_bird: { id: 'early_bird', name: 'Early Bird', description: 'Desperta do Sono na metade do tempo.' },
  solid_rock: { id: 'solid_rock', name: 'Solid Rock', description: 'Reduz em 25% o dano recebido de golpes super efetivos.' },
  poison_touch: { id: 'poison_touch', name: 'Poison Touch', description: '30% de chance de envenenar o alvo ao usar golpes de contato.' },
  frisk: { id: 'frisk', name: 'Frisk', description: 'Observa o adversário ao entrar em batalha.' },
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
  // Expanded Sinnoh Pokédex (Gyms 3–8)
  ponyta: { normal: ['run_away', 'flash_fire'], hidden: 'flame_body' },
  rapidash: { normal: ['run_away', 'flash_fire'], hidden: 'flame_body' },
  bronzor: { normal: ['levitate', 'heatproof'], hidden: 'analytic' },
  bronzong: { normal: ['levitate', 'heatproof'], hidden: 'analytic' },
  gible: { normal: ['sand_veil'], hidden: 'rough_skin' },
  gabite: { normal: ['sand_veil'], hidden: 'rough_skin' },
  garchomp: { normal: ['sand_veil'], hidden: 'rough_skin' },
  machop: { normal: ['guts', 'no_guard'], hidden: 'steadfast' },
  machoke: { normal: ['guts', 'no_guard'], hidden: 'steadfast' },
  machamp: { normal: ['guts', 'no_guard'], hidden: 'steadfast' },
  meditite: { normal: ['pure_power'], hidden: 'inner_focus' },
  medicham: { normal: ['pure_power'], hidden: 'inner_focus' },
  riolu: { normal: ['steadfast', 'inner_focus'], hidden: 'prankster' },
  lucario: { normal: ['steadfast', 'inner_focus'], hidden: 'justified' },
  houndour: { normal: ['early_bird', 'flash_fire'], hidden: 'unburden' },
  houndoom: { normal: ['early_bird', 'flash_fire'], hidden: 'unburden' },
  rhyhorn: { normal: ['lightning_rod', 'rock_head'], hidden: 'reckless' },
  rhydon: { normal: ['lightning_rod', 'rock_head'], hidden: 'reckless' },
  rhyperior: { normal: ['lightning_rod', 'solid_rock'], hidden: 'reckless' },
  hippopotas: { normal: ['sand_stream'], hidden: 'sand_veil' },
  hippowdon: { normal: ['sand_stream'], hidden: 'sand_veil' },
  croagunk: { normal: ['dry_skin', 'poison_touch'], hidden: 'poison_touch' },
  toxicroak: { normal: ['dry_skin', 'poison_touch'], hidden: 'poison_touch' },
  skorupi: { normal: ['battle_armor', 'sniper'], hidden: 'keen_eye' },
  drapion: { normal: ['battle_armor', 'sniper'], hidden: 'keen_eye' },
  wooper: { normal: ['damp', 'water_absorb'], hidden: 'unaware' },
  quagsire: { normal: ['damp', 'water_absorb'], hidden: 'unaware' },
  magikarp: { normal: ['swift_swim'], hidden: 'run_away' },
  gyarados: { normal: ['intimidate'], hidden: 'moxie' },
  marill: { normal: ['thick_fat', 'huge_power'], hidden: 'sap_sipper' },
  azumarill: { normal: ['thick_fat', 'huge_power'], hidden: 'sap_sipper' },
  misdreavus: { normal: ['levitate'], hidden: 'cursed_body' },
  mismagius: { normal: ['levitate'], hidden: 'cursed_body' },
  duskull: { normal: ['levitate'], hidden: 'frisk' },
  dusclops: { normal: ['pressure'], hidden: 'frisk' },
  dusknoir: { normal: ['pressure'], hidden: 'frisk' },
  spiritomb: { normal: ['pressure'], hidden: 'infiltrator' },
  rotom: { normal: ['levitate'], hidden: 'motor_drive' },
  shieldon: { normal: ['sturdy'], hidden: 'soundproof' },
  bastiodon: { normal: ['sturdy'], hidden: 'soundproof' },
  magnemite: { normal: ['magnet_pull', 'sturdy'], hidden: 'analytic' },
  magneton: { normal: ['magnet_pull', 'sturdy'], hidden: 'analytic' },
  magnezone: { normal: ['magnet_pull', 'sturdy'], hidden: 'analytic' },
  scyther: { normal: ['swarm', 'technician'], hidden: 'steadfast' },
  scizor: { normal: ['swarm', 'technician'], hidden: 'tough_claws' },
  sneasel: { normal: ['inner_focus', 'keen_eye'], hidden: 'pressure' },
  weavile: { normal: ['pressure'], hidden: 'infiltrator' },
  snover: { normal: ['snow_warning'], hidden: 'soundproof' },
  abomasnow: { normal: ['snow_warning'], hidden: 'soundproof' },
  swinub: { normal: ['oblivious', 'snow_cloak'], hidden: 'thick_fat' },
  piloswine: { normal: ['oblivious', 'snow_cloak'], hidden: 'thick_fat' },
  mamoswine: { normal: ['oblivious', 'snow_cloak'], hidden: 'thick_fat' },
  snorunt: { normal: ['inner_focus', 'ice_body'], hidden: 'moody' },
  froslass: { normal: ['snow_cloak'], hidden: 'cursed_body' },
  electabuzz: { normal: ['static'], hidden: 'vital_spirit' },
  electivire: { normal: ['motor_drive'], hidden: 'vital_spirit' },
  wingull: { normal: ['keen_eye', 'hydration'], hidden: 'rain_dish' },
  pelipper: { normal: ['keen_eye', 'drizzle'], hidden: 'rain_dish' },
  chatot: { normal: ['keen_eye', 'tangled_feet'], hidden: 'big_pecks' },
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
 * Official status immunities granted by abilities (weather-aware for Leaf Guard).
 * Static / Poison Point / Flame Body do NOT grant status immunity in official games.
 */
export function isAbilityImmuneToStatus(
  abilityId: string | undefined,
  status: Exclude<StatusCondition, 'none'>,
  weather: WeatherType = 'none'
): boolean {
  if (!abilityId) return false;
  if (abilityId === 'leaf_guard' && weather === 'sun') return true;
  if (status === 'paralysis') return abilityId === 'limber';
  if (status === 'poison') return abilityId === 'immunity';
  if (status === 'sleep') return abilityId === 'insomnia' || abilityId === 'vital_spirit';
  if (status === 'burn') return abilityId === 'water_veil';
  if (status === 'freeze') return abilityId === 'magma_armor';
  return false;
}

export interface AbilityImmunityResult {
  immune: boolean;
  healRatio?: number;
  boostStat?: BattleStageStatKey;
  boostStages?: number;
  flashFireBoost?: boolean;
  reason?: string;
}

/**
 * Checks if a defender's ability grants full immunity (and optional heal or stat boost)
 * against an incoming move.
 */
export function checkAbilityTypeImmunity(
  defenderAbilityId: string | undefined,
  attackerAbilityId: string | undefined,
  moveType: PokemonType,
  move?: MoveDef
): AbilityImmunityResult {
  if (!defenderAbilityId || attackerAbilityId === 'mold_breaker') {
    return { immune: false };
  }
  if (defenderAbilityId === 'soundproof' && move?.isSound) {
    return { immune: true, reason: 'Soundproof' };
  }
  if (defenderAbilityId === 'bulletproof' && move?.isBullet) {
    return { immune: true, reason: 'Bulletproof' };
  }
  if (defenderAbilityId === 'levitate' && moveType === 'ground') {
    return { immune: true, reason: 'Levitate' };
  }
  if (defenderAbilityId === 'volt_absorb' && moveType === 'electric') {
    return { immune: true, healRatio: 0.25, reason: 'Volt Absorb' };
  }
  if (defenderAbilityId === 'motor_drive' && moveType === 'electric') {
    return { immune: true, boostStat: 'spe', boostStages: 1, reason: 'Motor Drive' };
  }
  if (defenderAbilityId === 'lightning_rod' && moveType === 'electric') {
    return { immune: true, boostStat: 'spa', boostStages: 1, reason: 'Lightning Rod' };
  }
  if ((defenderAbilityId === 'water_absorb' || defenderAbilityId === 'dry_skin') && moveType === 'water') {
    return {
      immune: true,
      healRatio: 0.25,
      reason: defenderAbilityId === 'dry_skin' ? 'Dry Skin' : 'Water Absorb',
    };
  }
  if (defenderAbilityId === 'storm_drain' && moveType === 'water') {
    return { immune: true, boostStat: 'spa', boostStages: 1, reason: 'Storm Drain' };
  }
  if (defenderAbilityId === 'flash_fire' && moveType === 'fire') {
    return { immune: true, flashFireBoost: true, reason: 'Flash Fire' };
  }
  if (defenderAbilityId === 'sap_sipper' && moveType === 'grass') {
    return { immune: true, boostStat: 'atk', boostStages: 1, reason: 'Sap Sipper' };
  }
  return { immune: false };
}

/**
 * Official weather-gated Speed multipliers (Chlorophyll 2x in Sun, Swift Swim 2x in Rain).
 */
export function getAbilitySpeedMultiplier(
  abilityId?: string,
  weather: WeatherType = 'none'
): number {
  if (!abilityId) return 1;
  if (abilityId === 'chlorophyll' && weather === 'sun') return 2.0;
  if (abilityId === 'swift_swim' && weather === 'rain') return 2.0;
  return 1;
}

/**
 * Official accuracy multipliers (Compound Eyes +30%, Hustle -20% on physical moves).
 */
export function getAbilityAccuracyMultiplier(
  abilityId?: string,
  moveCategory?: 'physical' | 'special' | 'status'
): number {
  if (!abilityId) return 1;
  if (abilityId === 'compound_eyes') return 1.3;
  if (abilityId === 'hustle' && moveCategory === 'physical') return 0.8;
  return 1;
}

export interface OverworldAbilityEffects {
  pullType: PokemonType | null;
  synchronizeNatureId: string | null;
  stoneDropMultiplier: number;
  maxLevelChance: number;
  spawnSpeedMultiplier: number;
  avoidLowestLevel: boolean;
  summary: string | null;
}

/**
 * Official out-of-battle overworld field effects for the lead party Pokémon.
 * NOTE: Pickup and Harvest are intentionally excluded here and left neutral for future custom mechanics.
 */
export function getOverworldAbilityEffects(lead?: PokemonInstance): OverworldAbilityEffects {
  const empty: OverworldAbilityEffects = {
    pullType: null,
    synchronizeNatureId: null,
    stoneDropMultiplier: 1,
    maxLevelChance: 0,
    spawnSpeedMultiplier: 1,
    avoidLowestLevel: false,
    summary: null,
  };
  if (!lead) return empty;
  const { abilityId } = resolvePokemonAbility(lead);
  if (abilityId === 'pickup' || abilityId === 'harvest') return empty;

  switch (abilityId) {
    case 'magnet_pull':
      return { ...empty, pullType: 'steel', summary: 'Magnet Pull: atrai Pokémon de Aço (+50%)' };
    case 'static':
      return { ...empty, pullType: 'electric', summary: 'Static: atrai Pokémon Elétricos (+50%)' };
    case 'lightning_rod':
      return { ...empty, pullType: 'electric', summary: 'Lightning Rod: atrai Pokémon Elétricos (+50%)' };
    case 'flash_fire':
      return { ...empty, pullType: 'fire', summary: 'Flash Fire: atrai Pokémon de Fogo (+50%)' };
    case 'storm_drain':
      return { ...empty, pullType: 'water', summary: 'Storm Drain: atrai Pokémon de Água (+50%)' };
    case 'synchronize':
      return {
        ...empty,
        synchronizeNatureId: lead.natureId,
        summary: 'Synchronize: 50% de mesma Nature nos selvagens',
      };
    case 'compound_eyes':
      return {
        ...empty,
        stoneDropMultiplier: 2,
        summary: 'Compound Eyes: 2× chance de drop de Pedras',
      };
    case 'super_luck':
      return {
        ...empty,
        stoneDropMultiplier: 2,
        summary: 'Super Luck: 2× chance de drop de Pedras',
      };
    case 'vital_spirit':
    case 'hustle':
    case 'pressure':
      return {
        ...empty,
        maxLevelChance: 0.5,
        summary: `${getAbilityDef(abilityId).name}: 50% de selvagens no nível máximo`,
      };
    case 'swarm':
      return {
        ...empty,
        spawnSpeedMultiplier: 1.3,
        summary: 'Swarm: +30% velocidade de encontro selvagem',
      };
    case 'keen_eye':
    case 'intimidate':
      return {
        ...empty,
        avoidLowestLevel: true,
        summary: `${getAbilityDef(abilityId).name}: evita selvagens de nível mínimo`,
      };
    default:
      return empty;
  }
}
