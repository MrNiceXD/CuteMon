import { MoveDef, PokemonSpecies } from './types';
import { EXTRA_MOVES_EXT, SINNOH_SPECIES_EXT } from './sinnoh-species-ext';

// Additional official English moves used by Sinnoh wild Pokémon, Gyms, and multi-gen TMs
export const EXTRA_MOVES: Record<string, MoveDef> = {
  ...EXTRA_MOVES_EXT,
  // Priority & Normal
  mach_punch: { id: 'mach_punch', name: 'Mach Punch', type: 'fighting', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, isContact: true, isPunch: true, description: 'Soco ultrarrápido que ataca primeiro.' },
  false_swipe: { id: 'false_swipe', name: 'False Swipe', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 40, isContact: true, description: 'Golpe controlado que sempre deixa o alvo com pelo menos 1 HP.' },
  headbutt: { id: 'headbutt', name: 'Headbutt', type: 'normal', category: 'physical', power: 70, accuracy: 100, pp: 15, isContact: true, flinchChance: 0.3, description: 'Cabeçada firme com 30% de chance de recuo.' },
  take_down: { id: 'take_down', name: 'Take Down', type: 'normal', category: 'physical', power: 90, accuracy: 85, pp: 20, isContact: true, recoilRatio: 0.25, description: 'Investida de corpo inteiro (25% de recuo de HP).' },
  hyper_voice: { id: 'hyper_voice', name: 'Hyper Voice', type: 'normal', category: 'special', power: 90, accuracy: 100, pp: 10, isSound: true, description: 'Onda sonora estrondosa.' },
  // Rock (Roark & Rock TMs across Gens I–IX)
  rock_throw: { id: 'rock_throw', name: 'Rock Throw', type: 'rock', category: 'physical', power: 50, accuracy: 90, pp: 15, description: 'Arremessa uma rocha contra o oponente.' },
  rock_tomb: { id: 'rock_tomb', name: 'Rock Tomb', type: 'rock', category: 'physical', power: 60, accuracy: 95, pp: 15, statChanges: [{ stat: 'spe', stages: -1, target: 'opponent', chance: 1.0 }], description: 'Prende o alvo sob pedregulhos (-1 Velocidade).' },
  rock_blast: { id: 'rock_blast', name: 'Rock Blast', type: 'rock', category: 'physical', power: 75, accuracy: 90, pp: 10, isBullet: true, description: 'Dispara rajada de pedras afiadas.' },
  rock_slide: { id: 'rock_slide', name: 'Rock Slide', type: 'rock', category: 'physical', power: 75, accuracy: 90, pp: 10, flinchChance: 0.3, description: 'Deslizamento de rochas (30% chance de recuo).' },
  power_gem: { id: 'power_gem', name: 'Power Gem', type: 'rock', category: 'special', power: 80, accuracy: 100, pp: 20, description: 'Feixe cristalino brilhante de energia mineral.' },
  stone_edge: { id: 'stone_edge', name: 'Stone Edge', type: 'rock', category: 'physical', power: 100, accuracy: 80, pp: 5, highCrit: true, description: 'Estacas afiadas de pedra com alta chance de crítico.' },
  smack_down: { id: 'smack_down', name: 'Smack Down', type: 'rock', category: 'physical', power: 50, accuracy: 100, pp: 15, description: 'Derruba o alvo com um projétil rochoso.' },
  ancient_power: { id: 'ancient_power', name: 'Ancient Power', type: 'rock', category: 'special', power: 60, accuracy: 100, pp: 5, statChanges: [{ stat: 'atk', stages: 1, target: 'self', chance: 0.1 }, { stat: 'def', stages: 1, target: 'self', chance: 0.1 }, { stat: 'spa', stages: 1, target: 'self', chance: 0.1 }, { stat: 'spd', stages: 1, target: 'self', chance: 0.1 }, { stat: 'spe', stages: 1, target: 'self', chance: 0.1 }], description: 'Ataque pré-histórico (10% +1 em todos os atributos).' },
  meteor_beam: { id: 'meteor_beam', name: 'Meteor Beam', type: 'rock', category: 'special', power: 120, accuracy: 90, pp: 10, statChanges: [{ stat: 'spa', stages: 1, target: 'self', chance: 1.0 }], description: 'Disparo cósmico que eleva Atq. Esp. (+1).' },
  // Grass (Gardenia & Grass TMs across Gens I–IX)
  absorb: { id: 'absorb', name: 'Absorb', type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, drainRatio: 0.5, description: 'Absorve energia vital do oponente.' },
  giga_drain: { id: 'giga_drain', name: 'Giga Drain', type: 'grass', category: 'special', power: 75, accuracy: 100, pp: 10, drainRatio: 0.5, description: 'Drena grande quantidade de energia vital do alvo.' },
  magical_leaf: { id: 'magical_leaf', name: 'Magical Leaf', type: 'grass', category: 'special', power: 60, accuracy: 100, pp: 20, neverMiss: true, description: 'Folhas místicas que nunca erram o alvo.' },
  grass_knot: { id: 'grass_knot', name: 'Grass Knot', type: 'grass', category: 'special', power: 70, accuracy: 100, pp: 20, isContact: true, description: 'Prende e derruba o alvo com cipós rápidos.' },
  bullet_seed: { id: 'bullet_seed', name: 'Bullet Seed', type: 'grass', category: 'physical', power: 75, accuracy: 100, pp: 30, isBullet: true, description: 'Rajada rápida de sementes endurecidas.' },
  seed_bomb: { id: 'seed_bomb', name: 'Seed Bomb', type: 'grass', category: 'physical', power: 80, accuracy: 100, pp: 15, isBullet: true, description: 'Arremessa sementes explosivas de casca dura.' },
  trailblaze: { id: 'trailblaze', name: 'Trailblaze', type: 'grass', category: 'physical', power: 50, accuracy: 100, pp: 20, isContact: true, statChanges: [{ stat: 'spe', stages: 1, target: 'self', chance: 1.0 }], description: 'Avança envolto em folhagem e eleva Velocidade (+1).' },
  leaf_storm: { id: 'leaf_storm', name: 'Leaf Storm', type: 'grass', category: 'special', power: 130, accuracy: 90, pp: 5, statChanges: [{ stat: 'spa', stages: -2, target: 'self', chance: 1.0 }], description: 'Tempestade devastadora de folhas (-2 Atq. Esp. próprio).' },
  petal_dance: { id: 'petal_dance', name: 'Petal Dance', type: 'grass', category: 'special', power: 120, accuracy: 100, pp: 10, isContact: true, description: 'Dança intensa de pétalas afiadas.' },
  // Bug / Poison / Ghost / Dark / Psychic / Ground / Flying / Water / Electric
  struggle_bug: { id: 'struggle_bug', name: 'Struggle Bug', type: 'bug', category: 'special', power: 50, accuracy: 100, pp: 20, statChanges: [{ stat: 'spa', stages: -1, target: 'opponent', chance: 1.0 }], description: 'Investida de inseto que reduz Atq. Esp. do alvo (-1).' },
  bug_bite: { id: 'bug_bite', name: 'Bug Bite', type: 'bug', category: 'physical', power: 60, accuracy: 100, pp: 20, isContact: true, description: 'Mordida rápida de inseto.' },
  bug_buzz: { id: 'bug_buzz', name: 'Bug Buzz', type: 'bug', category: 'special', power: 90, accuracy: 100, pp: 10, isSound: true, statChanges: [{ stat: 'spd', stages: -1, target: 'opponent', chance: 0.1 }], description: 'Vibração sônica intensa (10% -1 Def. Esp.).' },
  x_scissor: { id: 'x_scissor', name: 'X-Scissor', type: 'bug', category: 'physical', power: 80, accuracy: 100, pp: 15, isContact: true, description: 'Corte cruzado em formato de X.' },
  poison_sting: { id: 'poison_sting', name: 'Poison Sting', type: 'poison', category: 'physical', power: 15, accuracy: 100, pp: 35, description: 'Ferrão venenoso com chance de envenenar.', statusEffect: { condition: 'poison', chance: 0.3 } },
  poison_fang: { id: 'poison_fang', name: 'Poison Fang', type: 'poison', category: 'physical', power: 50, accuracy: 100, pp: 15, isContact: true, description: 'Presas tóxicas que podem envenenar.', statusEffect: { condition: 'poison', chance: 0.5 } },
  astonish: { id: 'astonish', name: 'Astonish', type: 'ghost', category: 'physical', power: 30, accuracy: 100, pp: 15, isContact: true, flinchChance: 0.3, description: 'Ataque surpresa fantasmagórico (30% recuo).' },
  lick: { id: 'lick', name: 'Lick', type: 'ghost', category: 'physical', power: 30, accuracy: 100, pp: 30, isContact: true, description: 'Lambida espectral com chance de paralisar.', statusEffect: { condition: 'paralysis', chance: 0.3 } },
  hex: { id: 'hex', name: 'Hex', type: 'ghost', category: 'special', power: 65, accuracy: 100, pp: 10, description: 'Dobra o poder (130) se o alvo tiver condição de status.' },
  pursuit: { id: 'pursuit', name: 'Pursuit', type: 'dark', category: 'physical', power: 40, accuracy: 100, pp: 20, isContact: true, description: 'Perseguição rápida e precisa.' },
  psybeam: { id: 'psybeam', name: 'Psybeam', type: 'psychic', category: 'special', power: 65, accuracy: 100, pp: 20, description: 'Feixe psíquico colorido.' },
  mud_bomb: { id: 'mud_bomb', name: 'Mud Bomb', type: 'ground', category: 'special', power: 65, accuracy: 85, pp: 10, isBullet: true, description: 'Bola pesada de lama comprimida.' },
  bulldoze: { id: 'bulldoze', name: 'Bulldoze', type: 'ground', category: 'physical', power: 60, accuracy: 100, pp: 20, statChanges: [{ stat: 'spe', stages: -1, target: 'opponent', chance: 1.0 }], description: 'Pisoteia o chão reduzindo Velocidade do alvo (-1).' },
  aerial_ace: { id: 'aerial_ace', name: 'Aerial Ace', type: 'flying', category: 'physical', power: 60, accuracy: 100, pp: 20, isContact: true, neverMiss: true, description: 'Corte aéreo veloz que nunca erra.' },
  nuzzle: { id: 'nuzzle', name: 'Nuzzle', type: 'electric', category: 'physical', power: 20, accuracy: 100, pp: 20, isContact: true, description: 'Choque estático que paralisa o alvo.', statusEffect: { condition: 'paralysis', chance: 1.0 } },
  discharge: { id: 'discharge', name: 'Discharge', type: 'electric', category: 'special', power: 80, accuracy: 100, pp: 15, description: 'Descarga elétrica de alta voltagem.', statusEffect: { condition: 'paralysis', chance: 0.3 } },
  iron_tail: { id: 'iron_tail', name: 'Iron Tail', type: 'steel', category: 'physical', power: 100, accuracy: 75, pp: 15, isContact: true, statChanges: [{ stat: 'def', stages: -1, target: 'opponent', chance: 0.3 }], description: 'Cauda rígida como ferro (30% -1 Defesa).' },
  aqua_tail: { id: 'aqua_tail', name: 'Aqua Tail', type: 'water', category: 'physical', power: 90, accuracy: 90, pp: 10, isContact: true, description: 'Bate com a cauda envolta em onda forte.' },
  // Iconic official Status & Ice moves
  thunder_wave: { id: 'thunder_wave', name: 'Thunder Wave', type: 'electric', category: 'status', power: 0, accuracy: 90, pp: 20, description: 'Descarga fraca que paralisa o alvo.', statusEffect: { condition: 'paralysis', chance: 1.0 } },
  will_o_wisp: { id: 'will_o_wisp', name: 'Will-O-Wisp', type: 'fire', category: 'status', power: 0, accuracy: 85, pp: 15, description: 'Chama sinistra que causa queimadura no alvo.', statusEffect: { condition: 'burn', chance: 1.0 } },
  poison_powder: { id: 'poison_powder', name: 'Poison Powder', type: 'poison', category: 'status', power: 0, accuracy: 75, pp: 35, description: 'Espalha pó tóxico que envenena o alvo.', statusEffect: { condition: 'poison', chance: 1.0 } },
  sleep_powder: { id: 'sleep_powder', name: 'Sleep Powder', type: 'grass', category: 'status', power: 0, accuracy: 75, pp: 15, description: 'Espalha pó sonífero que coloca o alvo para dormir.', statusEffect: { condition: 'sleep', chance: 1.0 } },
  hypnosis: { id: 'hypnosis', name: 'Hypnosis', type: 'psychic', category: 'status', power: 0, accuracy: 60, pp: 20, description: 'Onda hipnótica que induz sono profundo.', statusEffect: { condition: 'sleep', chance: 1.0 } },
  ice_beam: { id: 'ice_beam', name: 'Ice Beam', type: 'ice', category: 'special', power: 90, accuracy: 100, pp: 10, description: 'Feixe congelante com chance de congelar o alvo.', statusEffect: { condition: 'freeze', chance: 0.1 } },
  powder_snow: { id: 'powder_snow', name: 'Powder Snow', type: 'ice', category: 'special', power: 40, accuracy: 100, pp: 25, description: 'Rajada gelada com chance de congelar.', statusEffect: { condition: 'freeze', chance: 0.1 } },
  // Official HM moves
  cut: { id: 'cut', name: 'Cut', type: 'normal', category: 'physical', power: 50, accuracy: 95, pp: 30, isContact: true, description: 'Corte preciso com lâminas ou garras afiadas.' },
  fly: { id: 'fly', name: 'Fly', type: 'flying', category: 'physical', power: 90, accuracy: 95, pp: 15, isContact: true, description: 'Mergulho aéreo veloz vindo do alto.' },
  strength: { id: 'strength', name: 'Strength', type: 'normal', category: 'physical', power: 80, accuracy: 100, pp: 15, isContact: true, description: 'Golpe brutal com força física descomunal.' },
  defog: { id: 'defog', name: 'Defog', type: 'flying', category: 'status', power: 0, accuracy: 100, pp: 15, description: 'Vento forte que dissipa neblina e barreiras.' },
  waterfall: { id: 'waterfall', name: 'Waterfall', type: 'water', category: 'physical', power: 80, accuracy: 100, pp: 15, isContact: true, flinchChance: 0.2, description: 'Investida aquática com 20% de chance de recuo.' },
  rock_climb: { id: 'rock_climb', name: 'Rock Climb', type: 'normal', category: 'physical', power: 90, accuracy: 85, pp: 20, isContact: true, description: 'Avanço poderoso capaz de escalar penhascos.' },
};

// Sinnoh regional fauna & Gym Leader Pokémon (Routes 201–204, Oreburgh Gate, Floaroma Town, Valley Windworks, Eterna Forest + Roark & Gardenia Gyms + evolutions)
export const SINNOH_SPECIES_LIST: PokemonSpecies[] = [
  // Starly -> Staravia -> Staraptor
  {
    id: 396, slug: 'starly', name: 'Starly', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal', 'flying'], baseStats: { hp: 40, atk: 55, def: 30, spa: 30, spd: 30, spe: 60 },
    baseExp: 49, catchRate: 255, growthGroup: 'medium-slow', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.3, weightKg: 2.0, stage: 1, family: 'starly', evolution: { toSlug: 'staravia', level: 14 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 4, moveId: 'quick_attack' },
      { level: 8, moveId: 'wing_attack' },
      { level: 13, moveId: 'aerial_ace' },
    ],
    primaryColor: '#5c5856', secondaryColor: '#f5f1e8', accentColor: '#e07a3d',
  },
  {
    id: 397, slug: 'staravia', name: 'Staravia', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal', 'flying'], baseStats: { hp: 55, atk: 75, def: 50, spa: 40, spd: 40, spe: 80 },
    baseExp: 119, catchRate: 120, growthGroup: 'medium-slow', evYield: { spe: 2 }, femaleRatio: 0.5,
    heightM: 0.6, weightKg: 15.5, stage: 2, family: 'starly', evolvesFrom: 'starly', evolution: { toSlug: 'staraptor', level: 34 },
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 9, moveId: 'wing_attack' },
      { level: 16, moveId: 'aerial_ace' },
      { level: 24, moveId: 'take_down' },
    ],
    primaryColor: '#4f4a48', secondaryColor: '#f3ede2', accentColor: '#e07a3d',
  },
  {
    id: 398, slug: 'staraptor', name: 'Staraptor', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal', 'flying'], baseStats: { hp: 85, atk: 120, def: 70, spa: 50, spd: 60, spe: 100 },
    baseExp: 218, catchRate: 45, growthGroup: 'medium-slow', evYield: { atk: 3 }, femaleRatio: 0.5,
    heightM: 1.2, weightKg: 24.9, stage: 3, family: 'starly', evolvesFrom: 'staravia',
    learnset: [
      { level: 1, moveId: 'wing_attack' },
      { level: 18, moveId: 'aerial_ace' },
      { level: 34, moveId: 'close_combat' },
      { level: 40, moveId: 'brave_bird' },
    ],
    primaryColor: '#3f3d42', secondaryColor: '#f5efe6', accentColor: '#dc2626',
  },

  // Bidoof -> Bibarel
  {
    id: 399, slug: 'bidoof', name: 'Bidoof', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal'], baseStats: { hp: 59, atk: 45, def: 40, spa: 35, spd: 40, spe: 31 },
    baseExp: 50, catchRate: 255, growthGroup: 'medium-fast', evYield: { hp: 1 }, femaleRatio: 0.5,
    heightM: 0.5, weightKg: 20.0, stage: 1, family: 'bidoof', evolution: { toSlug: 'bibarel', level: 15 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 5, moveId: 'bite' },
      { level: 9, moveId: 'headbutt' },
      { level: 14, moveId: 'hyper_fang' },
    ],
    primaryColor: '#9c6b43', secondaryColor: '#e9d3a8', accentColor: '#dc6b6b',
  },
  {
    id: 400, slug: 'bibarel', name: 'Bibarel', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal', 'water'], baseStats: { hp: 79, atk: 85, def: 60, spa: 55, spd: 60, spe: 71 },
    baseExp: 144, catchRate: 127, growthGroup: 'medium-fast', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 31.5, stage: 2, family: 'bidoof', evolvesFrom: 'bidoof',
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 15, moveId: 'water_gun' },
      { level: 18, moveId: 'hyper_fang' },
      { level: 26, moveId: 'aqua_tail' },
    ],
    primaryColor: '#8c5a34', secondaryColor: '#ead4a4', accentColor: '#3b2414',
  },

  // Kricketot -> Kricketune
  {
    id: 401, slug: 'kricketot', name: 'Kricketot', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['bug'], baseStats: { hp: 37, atk: 25, def: 41, spa: 25, spd: 41, spe: 25 },
    baseExp: 39, catchRate: 255, growthGroup: 'medium-slow', evYield: { def: 1 }, femaleRatio: 0.5,
    heightM: 0.3, weightKg: 2.2, stage: 1, family: 'kricketot', evolution: { toSlug: 'kricketune', level: 10 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 4, moveId: 'struggle_bug' },
      { level: 8, moveId: 'bug_bite' },
    ],
    primaryColor: '#d9483b', secondaryColor: '#f6d69c', accentColor: '#262322',
  },
  {
    id: 402, slug: 'kricketune', name: 'Kricketune', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['bug'], baseStats: { hp: 77, atk: 85, def: 51, spa: 55, spd: 51, spe: 65 },
    baseExp: 134, catchRate: 45, growthGroup: 'medium-slow', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 25.5, stage: 2, family: 'kricketot', evolvesFrom: 'kricketot',
    learnset: [
      { level: 1, moveId: 'struggle_bug' },
      { level: 10, moveId: 'bug_bite' },
      { level: 18, moveId: 'x_scissor' },
      { level: 26, moveId: 'bug_buzz' },
    ],
    primaryColor: '#c9382b', secondaryColor: '#f5d28e', accentColor: '#262322',
  },

  // Shinx -> Luxio -> Luxray
  {
    id: 403, slug: 'shinx', name: 'Shinx', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric'], baseStats: { hp: 45, atk: 65, def: 34, spa: 40, spd: 34, spe: 45 },
    baseExp: 53, catchRate: 235, growthGroup: 'medium-slow', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 0.5, weightKg: 9.5, stage: 1, family: 'shinx', evolution: { toSlug: 'luxio', level: 15 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 5, moveId: 'thunder_shock' },
      { level: 9, moveId: 'bite' },
      { level: 13, moveId: 'spark' },
    ],
    primaryColor: '#60a5fa', secondaryColor: '#242936', accentColor: '#facc15',
  },
  {
    id: 404, slug: 'luxio', name: 'Luxio', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric'], baseStats: { hp: 60, atk: 85, def: 49, spa: 60, spd: 49, spe: 60 },
    baseExp: 127, catchRate: 120, growthGroup: 'medium-slow', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 30.5, stage: 2, family: 'shinx', evolvesFrom: 'shinx', evolution: { toSlug: 'luxray', level: 30 },
    learnset: [
      { level: 1, moveId: 'bite' },
      { level: 13, moveId: 'spark' },
      { level: 22, moveId: 'crunch' },
      { level: 28, moveId: 'discharge' },
    ],
    primaryColor: '#4f94eb', secondaryColor: '#1f2430', accentColor: '#facc15',
  },
  {
    id: 405, slug: 'luxray', name: 'Luxray', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric'], baseStats: { hp: 80, atk: 120, def: 79, spa: 95, spd: 79, spe: 70 },
    baseExp: 235, catchRate: 45, growthGroup: 'medium-slow', evYield: { atk: 3 }, femaleRatio: 0.5,
    heightM: 1.4, weightKg: 42.0, stage: 3, family: 'shinx', evolvesFrom: 'luxio',
    learnset: [
      { level: 1, moveId: 'spark' },
      { level: 24, moveId: 'crunch' },
      { level: 32, moveId: 'discharge' },
      { level: 40, moveId: 'thunderbolt' },
    ],
    primaryColor: '#3b82f6', secondaryColor: '#161a24', accentColor: '#facc15',
  },

  // Abra -> Kadabra -> Alakazam
  {
    id: 63, slug: 'abra', name: 'Abra', generation: 1, region: 'Kanto', isStarter: false,
    types: ['psychic'], baseStats: { hp: 25, atk: 20, def: 15, spa: 105, spd: 55, spe: 90 },
    baseExp: 62, catchRate: 200, growthGroup: 'medium-slow', evYield: { spa: 1 }, femaleRatio: 0.25,
    heightM: 0.9, weightKg: 19.5, stage: 1, family: 'abra', evolution: { toSlug: 'kadabra', level: 16 },
    learnset: [
      { level: 1, moveId: 'confusion' },
      { level: 9, moveId: 'psybeam' },
      { level: 15, moveId: 'psychic' },
    ],
    primaryColor: '#f2cf5b', secondaryColor: '#7c5338', accentColor: '#c084fc',
  },
  {
    id: 64, slug: 'kadabra', name: 'Kadabra', generation: 1, region: 'Kanto', isStarter: false,
    types: ['psychic'], baseStats: { hp: 40, atk: 35, def: 30, spa: 120, spd: 70, spe: 105 },
    baseExp: 140, catchRate: 100, growthGroup: 'medium-slow', evYield: { spa: 2 }, femaleRatio: 0.25,
    heightM: 1.3, weightKg: 56.5, stage: 2, family: 'abra', evolvesFrom: 'abra', evolution: { toSlug: 'alakazam', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'confusion' },
      { level: 16, moveId: 'psybeam' },
      { level: 26, moveId: 'psychic' },
      { level: 32, moveId: 'shadow_ball' },
    ],
    primaryColor: '#f0c446', secondaryColor: '#7c5338', accentColor: '#e11d48',
  },
  {
    id: 65, slug: 'alakazam', name: 'Alakazam', generation: 1, region: 'Kanto', isStarter: false,
    types: ['psychic'], baseStats: { hp: 55, atk: 50, def: 45, spa: 135, spd: 95, spe: 120 },
    baseExp: 225, catchRate: 50, growthGroup: 'medium-slow', evYield: { spa: 3 }, femaleRatio: 0.25,
    heightM: 1.5, weightKg: 48.0, stage: 3, family: 'abra', evolvesFrom: 'kadabra',
    learnset: [
      { level: 1, moveId: 'psybeam' },
      { level: 26, moveId: 'psychic' },
      { level: 34, moveId: 'shadow_ball' },
      { level: 40, moveId: 'dazzling_gleam' },
    ],
    primaryColor: '#f5cc4c', secondaryColor: '#6b4730', accentColor: '#cbd5e1',
  },

  // Zubat -> Golbat -> Crobat
  {
    id: 41, slug: 'zubat', name: 'Zubat', generation: 1, region: 'Kanto', isStarter: false,
    types: ['poison', 'flying'], baseStats: { hp: 40, atk: 45, def: 35, spa: 30, spd: 40, spe: 55 },
    baseExp: 49, catchRate: 255, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.8, weightKg: 7.5, stage: 1, family: 'zubat', evolution: { toSlug: 'golbat', level: 22 },
    learnset: [
      { level: 1, moveId: 'absorb' },
      { level: 5, moveId: 'astonish' },
      { level: 9, moveId: 'bite' },
      { level: 13, moveId: 'wing_attack' },
      { level: 17, moveId: 'poison_fang' },
    ],
    primaryColor: '#4c73c9', secondaryColor: '#a855f7', accentColor: '#312e81',
  },
  {
    id: 42, slug: 'golbat', name: 'Golbat', generation: 1, region: 'Kanto', isStarter: false,
    types: ['poison', 'flying'], baseStats: { hp: 75, atk: 80, def: 70, spa: 65, spd: 75, spe: 90 },
    baseExp: 159, catchRate: 90, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 0.5,
    heightM: 1.6, weightKg: 55.0, stage: 2, family: 'zubat', evolvesFrom: 'zubat', evolution: { toSlug: 'crobat', level: 34 },
    learnset: [
      { level: 1, moveId: 'bite' },
      { level: 13, moveId: 'wing_attack' },
      { level: 20, moveId: 'poison_fang' },
      { level: 28, moveId: 'air_slash' },
    ],
    primaryColor: '#466cc4', secondaryColor: '#9333ea', accentColor: '#f8fafc',
  },
  {
    id: 169, slug: 'crobat', name: 'Crobat', generation: 2, region: 'Johto', isStarter: false,
    types: ['poison', 'flying'], baseStats: { hp: 85, atk: 90, def: 80, spa: 70, spd: 80, spe: 130 },
    baseExp: 241, catchRate: 45, growthGroup: 'medium-fast', evYield: { spe: 3 }, femaleRatio: 0.5,
    heightM: 1.8, weightKg: 75.0, stage: 3, family: 'zubat', evolvesFrom: 'golbat',
    learnset: [
      { level: 1, moveId: 'poison_fang' },
      { level: 24, moveId: 'air_slash' },
      { level: 34, moveId: 'sludge_bomb' },
      { level: 40, moveId: 'brave_bird' },
    ],
    primaryColor: '#7e3af2', secondaryColor: '#3b82f6', accentColor: '#facc15',
  },

  // Geodude -> Graveler -> Golem
  {
    id: 74, slug: 'geodude', name: 'Geodude', generation: 1, region: 'Kanto', isStarter: false,
    types: ['rock', 'ground'], baseStats: { hp: 40, atk: 80, def: 100, spa: 30, spd: 30, spe: 20 },
    baseExp: 60, catchRate: 255, growthGroup: 'medium-slow', evYield: { def: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 20.0, stage: 1, family: 'geodude', evolution: { toSlug: 'graveler', level: 25 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 6, moveId: 'mud_slap' },
      { level: 10, moveId: 'rock_throw' },
      { level: 14, moveId: 'bulldoze' },
      { level: 18, moveId: 'rock_blast' },
    ],
    primaryColor: '#9c9282', secondaryColor: '#736a5d', accentColor: '#d6cfc2',
  },
  {
    id: 75, slug: 'graveler', name: 'Graveler', generation: 1, region: 'Kanto', isStarter: false,
    types: ['rock', 'ground'], baseStats: { hp: 55, atk: 95, def: 115, spa: 45, spd: 45, spe: 35 },
    baseExp: 137, catchRate: 120, growthGroup: 'medium-slow', evYield: { def: 2 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 105.0, stage: 2, family: 'geodude', evolvesFrom: 'geodude', evolution: { toSlug: 'golem', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'rock_throw' },
      { level: 16, moveId: 'bulldoze' },
      { level: 25, moveId: 'rock_slide' },
      { level: 34, moveId: 'earthquake' },
    ],
    primaryColor: '#918778', secondaryColor: '#696054', accentColor: '#e2dcd0',
  },
  {
    id: 76, slug: 'golem', name: 'Golem', generation: 1, region: 'Kanto', isStarter: false,
    types: ['rock', 'ground'], baseStats: { hp: 80, atk: 120, def: 130, spa: 55, spd: 65, spe: 45 },
    baseExp: 223, catchRate: 45, growthGroup: 'medium-slow', evYield: { def: 3 }, femaleRatio: 0.5,
    heightM: 1.4, weightKg: 300.0, stage: 3, family: 'geodude', evolvesFrom: 'graveler',
    learnset: [
      { level: 1, moveId: 'bulldoze' },
      { level: 26, moveId: 'rock_slide' },
      { level: 36, moveId: 'earthquake' },
      { level: 42, moveId: 'stone_edge' },
    ],
    primaryColor: '#7c705e', secondaryColor: '#9b8f7a', accentColor: '#dc2626',
  },

  // Psyduck -> Golduck
  {
    id: 54, slug: 'psyduck', name: 'Psyduck', generation: 1, region: 'Kanto', isStarter: false,
    types: ['water'], baseStats: { hp: 50, atk: 52, def: 48, spa: 65, spd: 50, spe: 55 },
    baseExp: 64, catchRate: 190, growthGroup: 'medium-fast', evYield: { spa: 1 }, femaleRatio: 0.5,
    heightM: 0.8, weightKg: 19.6, stage: 1, family: 'psyduck', evolution: { toSlug: 'golduck', level: 33 },
    learnset: [
      { level: 1, moveId: 'scratch' },
      { level: 6, moveId: 'water_gun' },
      { level: 10, moveId: 'confusion' },
      { level: 16, moveId: 'water_pulse' },
    ],
    primaryColor: '#f5cb42', secondaryColor: '#f8e6b4', accentColor: '#1f2937',
  },
  {
    id: 55, slug: 'golduck', name: 'Golduck', generation: 1, region: 'Kanto', isStarter: false,
    types: ['water'], baseStats: { hp: 80, atk: 82, def: 78, spa: 95, spd: 80, spe: 85 },
    baseExp: 175, catchRate: 75, growthGroup: 'medium-fast', evYield: { spa: 2 }, femaleRatio: 0.5,
    heightM: 1.7, weightKg: 76.6, stage: 2, family: 'psyduck', evolvesFrom: 'psyduck',
    learnset: [
      { level: 1, moveId: 'confusion' },
      { level: 16, moveId: 'water_pulse' },
      { level: 28, moveId: 'surf' },
      { level: 36, moveId: 'hydro_pump' },
    ],
    primaryColor: '#3b82f6', secondaryColor: '#f8e6b4', accentColor: '#ef4444',
  },

  // Onix -> Steelix (Roark's Gym!)
  {
    id: 95, slug: 'onix', name: 'Onix', generation: 1, region: 'Kanto', isStarter: false,
    types: ['rock', 'ground'], baseStats: { hp: 35, atk: 45, def: 160, spa: 30, spd: 45, spe: 70 },
    baseExp: 77, catchRate: 45, growthGroup: 'medium-fast', evYield: { def: 1 }, femaleRatio: 0.5,
    heightM: 8.8, weightKg: 210.0, stage: 1, family: 'onix', evolution: { toSlug: 'steelix', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 7, moveId: 'rock_throw' },
      { level: 12, moveId: 'rock_tomb' },
      { level: 18, moveId: 'slam' },
      { level: 25, moveId: 'rock_slide' },
    ],
    primaryColor: '#8d9299', secondaryColor: '#5f646b', accentColor: '#cbd5e1',
  },
  {
    id: 208, slug: 'steelix', name: 'Steelix', generation: 2, region: 'Johto', isStarter: false,
    types: ['steel', 'ground'], baseStats: { hp: 75, atk: 85, def: 200, spa: 55, spd: 65, spe: 30 },
    baseExp: 179, catchRate: 25, growthGroup: 'medium-fast', evYield: { def: 2 }, femaleRatio: 0.5,
    heightM: 9.2, weightKg: 400.0, stage: 2, family: 'onix', evolvesFrom: 'onix',
    learnset: [
      { level: 1, moveId: 'rock_tomb' },
      { level: 20, moveId: 'crunch' },
      { level: 32, moveId: 'iron_tail' },
      { level: 38, moveId: 'earthquake' },
    ],
    primaryColor: '#94a3b8', secondaryColor: '#475569', accentColor: '#dc2626',
  },

  // Cranidos -> Rampardos (Roark's Ace!)
  {
    id: 408, slug: 'cranidos', name: 'Cranidos', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['rock'], baseStats: { hp: 67, atk: 125, def: 40, spa: 30, spd: 30, spe: 58 },
    baseExp: 70, catchRate: 45, growthGroup: 'erratic', evYield: { atk: 1 }, femaleRatio: 0.125,
    heightM: 0.9, weightKg: 31.5, stage: 1, family: 'cranidos', evolution: { toSlug: 'rampardos', level: 30 },
    learnset: [
      { level: 1, moveId: 'headbutt' },
      { level: 6, moveId: 'pursuit' },
      { level: 12, moveId: 'take_down' },
      { level: 14, moveId: 'rock_tomb' },
      { level: 24, moveId: 'ancient_power' },
    ],
    primaryColor: '#8d96a0', secondaryColor: '#2563eb', accentColor: '#ef4444',
  },
  {
    id: 409, slug: 'rampardos', name: 'Rampardos', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['rock'], baseStats: { hp: 97, atk: 165, def: 60, spa: 65, spd: 50, spe: 58 },
    baseExp: 173, catchRate: 45, growthGroup: 'erratic', evYield: { atk: 2 }, femaleRatio: 0.125,
    heightM: 1.6, weightKg: 102.5, stage: 2, family: 'cranidos', evolvesFrom: 'cranidos',
    learnset: [
      { level: 1, moveId: 'headbutt' },
      { level: 18, moveId: 'rock_slide' },
      { level: 30, moveId: 'stone_edge' },
      { level: 38, moveId: 'earthquake' },
    ],
    primaryColor: '#69727d', secondaryColor: '#1d4ed8', accentColor: '#ef4444',
  },

  // Budew -> Roselia -> Roserade (Route 204, Floaroma, Eterna Forest + Gardenia's Ace!)
  {
    id: 406, slug: 'budew', name: 'Budew', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['grass', 'poison'], baseStats: { hp: 40, atk: 30, def: 35, spa: 50, spd: 70, spe: 55 },
    baseExp: 56, catchRate: 255, growthGroup: 'medium-slow', evYield: { spa: 1 }, femaleRatio: 0.5,
    heightM: 0.2, weightKg: 1.2, stage: 1, family: 'budew', evolution: { toSlug: 'roselia', level: 16 },
    learnset: [
      { level: 1, moveId: 'absorb' },
      { level: 6, moveId: 'poison_sting' },
      { level: 10, moveId: 'mega_drain' },
      { level: 15, moveId: 'magical_leaf' },
    ],
    primaryColor: '#76c453', secondaryColor: '#fde047', accentColor: '#ef4444',
  },
  {
    id: 315, slug: 'roselia', name: 'Roselia', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['grass', 'poison'], baseStats: { hp: 50, atk: 60, def: 45, spa: 100, spd: 80, spe: 65 },
    baseExp: 140, catchRate: 150, growthGroup: 'medium-slow', evYield: { spa: 2 }, femaleRatio: 0.5,
    heightM: 0.3, weightKg: 2.0, stage: 2, family: 'budew', evolvesFrom: 'budew', evolution: { toSlug: 'roserade', stone: 'shiny_stone' },
    learnset: [
      { level: 1, moveId: 'mega_drain' },
      { level: 16, moveId: 'magical_leaf' },
      { level: 20, moveId: 'sludge' },
      { level: 25, moveId: 'giga_drain' },
    ],
    primaryColor: '#5cb85c', secondaryColor: '#ef4444', accentColor: '#3b82f6',
  },
  {
    id: 407, slug: 'roserade', name: 'Roserade', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['grass', 'poison'], baseStats: { hp: 60, atk: 70, def: 65, spa: 125, spd: 105, spe: 90 },
    baseExp: 232, catchRate: 75, growthGroup: 'medium-slow', evYield: { spa: 3 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 14.5, stage: 3, family: 'budew', evolvesFrom: 'roselia',
    learnset: [
      { level: 1, moveId: 'magical_leaf' },
      { level: 18, moveId: 'grass_knot' },
      { level: 22, moveId: 'giga_drain' },
      { level: 28, moveId: 'sludge_bomb' },
      { level: 36, moveId: 'energy_ball' },
    ],
    primaryColor: '#3f9946', secondaryColor: '#f8fafc', accentColor: '#ef4444',
  },

  // Cherubi -> Cherrim (Floaroma Town & Gardenia's Gym!)
  {
    id: 420, slug: 'cherubi', name: 'Cherubi', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['grass'], baseStats: { hp: 45, atk: 35, def: 45, spa: 62, spd: 53, spe: 35 },
    baseExp: 55, catchRate: 190, growthGroup: 'medium-fast', evYield: { spa: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 3.3, stage: 1, family: 'cherubi', evolution: { toSlug: 'cherrim', level: 25 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 7, moveId: 'leafage' },
      { level: 13, moveId: 'magical_leaf' },
      { level: 19, moveId: 'grass_knot' },
    ],
    primaryColor: '#e85d88', secondaryColor: '#4ade80', accentColor: '#f43f5e',
  },
  {
    id: 421, slug: 'cherrim', name: 'Cherrim', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['grass'], baseStats: { hp: 70, atk: 60, def: 70, spa: 87, spd: 78, spe: 85 },
    baseExp: 158, catchRate: 75, growthGroup: 'medium-fast', evYield: { spa: 2 }, femaleRatio: 0.5,
    heightM: 0.5, weightKg: 9.3, stage: 2, family: 'cherubi', evolvesFrom: 'cherubi',
    learnset: [
      { level: 1, moveId: 'magical_leaf' },
      { level: 20, moveId: 'giga_drain' },
      { level: 26, moveId: 'energy_ball' },
      { level: 34, moveId: 'solar_beam' },
    ],
    primaryColor: '#f472b6', secondaryColor: '#fde047', accentColor: '#4ade80',
  },

  // Combee -> Vespiquen (Floaroma Town!)
  {
    id: 415, slug: 'combee', name: 'Combee', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['bug', 'flying'], baseStats: { hp: 30, atk: 30, def: 42, spa: 30, spd: 42, spe: 70 },
    baseExp: 49, catchRate: 120, growthGroup: 'medium-slow', evYield: { spe: 1 }, femaleRatio: 0.125,
    heightM: 0.3, weightKg: 5.5, stage: 1, family: 'combee', evolution: { toSlug: 'vespiquen', level: 21 },
    learnset: [
      { level: 1, moveId: 'gust' },
      { level: 8, moveId: 'struggle_bug' },
      { level: 13, moveId: 'bug_bite' },
    ],
    primaryColor: '#f5b82e', secondaryColor: '#292524', accentColor: '#ef4444',
  },
  {
    id: 416, slug: 'vespiquen', name: 'Vespiquen', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['bug', 'flying'], baseStats: { hp: 70, atk: 80, def: 102, spa: 80, spd: 102, spe: 40 },
    baseExp: 166, catchRate: 45, growthGroup: 'medium-slow', evYield: { def: 1, spd: 1 }, femaleRatio: 1.0,
    heightM: 1.2, weightKg: 38.5, stage: 2, family: 'combee', evolvesFrom: 'combee',
    learnset: [
      { level: 1, moveId: 'bug_bite' },
      { level: 21, moveId: 'power_gem' },
      { level: 26, moveId: 'air_slash' },
      { level: 32, moveId: 'bug_buzz' },
    ],
    primaryColor: '#eab308', secondaryColor: '#1c1917', accentColor: '#dc2626',
  },

  // Buneary -> Lopunny (Floaroma Town & Eterna Forest!)
  {
    id: 427, slug: 'buneary', name: 'Buneary', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal'], baseStats: { hp: 55, atk: 66, def: 44, spa: 44, spd: 56, spe: 85 },
    baseExp: 70, catchRate: 190, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 5.5, stage: 1, family: 'buneary', evolution: { toSlug: 'lopunny', level: 24 },
    learnset: [
      { level: 1, moveId: 'pound' },
      { level: 6, moveId: 'quick_attack' },
      { level: 12, moveId: 'double_kick' },
      { level: 16, moveId: 'headbutt' },
    ],
    primaryColor: '#8d5b3c', secondaryColor: '#f5e2c4', accentColor: '#f472b6',
  },
  {
    id: 428, slug: 'lopunny', name: 'Lopunny', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal'], baseStats: { hp: 65, atk: 76, def: 84, spa: 54, spd: 96, spe: 105 },
    baseExp: 168, catchRate: 60, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 0.5,
    heightM: 1.2, weightKg: 33.3, stage: 2, family: 'buneary', evolvesFrom: 'buneary',
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 16, moveId: 'double_kick' },
      { level: 24, moveId: 'take_down' },
      { level: 34, moveId: 'close_combat' },
    ],
    primaryColor: '#7c4e32', secondaryColor: '#f7e5c8', accentColor: '#f472b6',
  },

  // Buizel -> Floatzel (Valley Windworks!)
  {
    id: 418, slug: 'buizel', name: 'Buizel', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['water'], baseStats: { hp: 55, atk: 65, def: 35, spa: 60, spd: 30, spe: 85 },
    baseExp: 66, catchRate: 190, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.7, weightKg: 29.5, stage: 1, family: 'buizel', evolution: { toSlug: 'floatzel', level: 26 },
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 7, moveId: 'water_gun' },
      { level: 12, moveId: 'aqua_jet' },
      { level: 17, moveId: 'water_pulse' },
    ],
    primaryColor: '#f28238', secondaryColor: '#fde047', accentColor: '#fff7e6',
  },
  {
    id: 419, slug: 'floatzel', name: 'Floatzel', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['water'], baseStats: { hp: 85, atk: 105, def: 55, spa: 85, spd: 50, spe: 115 },
    baseExp: 173, catchRate: 75, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 0.5,
    heightM: 1.1, weightKg: 33.5, stage: 2, family: 'buizel', evolvesFrom: 'buizel',
    learnset: [
      { level: 1, moveId: 'aqua_jet' },
      { level: 18, moveId: 'crunch' },
      { level: 26, moveId: 'aqua_tail' },
      { level: 34, moveId: 'hydro_pump' },
    ],
    primaryColor: '#ea6f28', secondaryColor: '#facc15', accentColor: '#fff7e6',
  },

  // Shellos -> Gastrodon (Valley Windworks!)
  {
    id: 422, slug: 'shellos', name: 'Shellos', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['water'], baseStats: { hp: 76, atk: 48, def: 48, spa: 57, spd: 62, spe: 34 },
    baseExp: 65, catchRate: 190, growthGroup: 'medium-fast', evYield: { hp: 1 }, femaleRatio: 0.5,
    heightM: 0.3, weightKg: 6.3, stage: 1, family: 'shellos', evolution: { toSlug: 'gastrodon', level: 30 },
    learnset: [
      { level: 1, moveId: 'mud_slap' },
      { level: 7, moveId: 'water_pulse' },
      { level: 13, moveId: 'mud_bomb' },
      { level: 19, moveId: 'ancient_power' },
    ],
    primaryColor: '#ec6b9b', secondaryColor: '#fff4e6', accentColor: '#facc15',
  },
  {
    id: 423, slug: 'gastrodon', name: 'Gastrodon', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['water', 'ground'], baseStats: { hp: 111, atk: 83, def: 68, spa: 92, spd: 82, spe: 39 },
    baseExp: 166, catchRate: 75, growthGroup: 'medium-fast', evYield: { hp: 2 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 29.9, stage: 2, family: 'shellos', evolvesFrom: 'shellos',
    learnset: [
      { level: 1, moveId: 'water_pulse' },
      { level: 16, moveId: 'mud_bomb' },
      { level: 30, moveId: 'surf' },
      { level: 36, moveId: 'earthquake' },
    ],
    primaryColor: '#d95384', secondaryColor: '#7c5338', accentColor: '#fde047',
  },

  // Pachirisu (Valley Windworks!)
  {
    id: 417, slug: 'pachirisu', name: 'Pachirisu', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric'], baseStats: { hp: 60, atk: 45, def: 70, spa: 45, spd: 90, spe: 95 },
    baseExp: 142, catchRate: 200, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 3.9, stage: 1, family: 'pachirisu',
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 6, moveId: 'nuzzle' },
      { level: 12, moveId: 'spark' },
      { level: 18, moveId: 'electro_ball' },
      { level: 26, moveId: 'discharge' },
    ],
    primaryColor: '#f1f5f9', secondaryColor: '#60a5fa', accentColor: '#facc15',
  },

  // Drifloon -> Drifblim (Valley Windworks signature Pokémon!)
  {
    id: 425, slug: 'drifloon', name: 'Drifloon', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ghost', 'flying'], baseStats: { hp: 90, atk: 50, def: 34, spa: 60, spd: 44, spe: 70 },
    baseExp: 70, catchRate: 125, growthGroup: 'fluctuating', evYield: { hp: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 1.2, stage: 1, family: 'drifloon', evolution: { toSlug: 'drifblim', level: 28 },
    learnset: [
      { level: 1, moveId: 'astonish' },
      { level: 6, moveId: 'gust' },
      { level: 12, moveId: 'hex' },
      { level: 18, moveId: 'shadow_ball' },
    ],
    primaryColor: '#9b67d8', secondaryColor: '#f8fafc', accentColor: '#facc15',
  },
  {
    id: 426, slug: 'drifblim', name: 'Drifblim', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ghost', 'flying'], baseStats: { hp: 150, atk: 80, def: 44, spa: 90, spd: 54, spe: 80 },
    baseExp: 174, catchRate: 60, growthGroup: 'fluctuating', evYield: { hp: 2 }, femaleRatio: 0.5,
    heightM: 1.2, weightKg: 15.0, stage: 2, family: 'drifloon', evolvesFrom: 'drifloon',
    learnset: [
      { level: 1, moveId: 'gust' },
      { level: 16, moveId: 'hex' },
      { level: 26, moveId: 'shadow_ball' },
      { level: 34, moveId: 'air_slash' },
    ],
    primaryColor: '#864ec9', secondaryColor: '#f8fafc', accentColor: '#facc15',
  },

  // Wurmple -> Silcoon -> Beautifly (Eterna Forest!)
  {
    id: 265, slug: 'wurmple', name: 'Wurmple', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['bug'], baseStats: { hp: 45, atk: 45, def: 35, spa: 20, spd: 30, spe: 20 },
    baseExp: 56, catchRate: 255, growthGroup: 'medium-fast', evYield: { hp: 1 }, femaleRatio: 0.5,
    heightM: 0.3, weightKg: 3.6, stage: 1, family: 'wurmple', evolution: { toSlug: 'silcoon', level: 7 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 4, moveId: 'poison_sting' },
      { level: 6, moveId: 'bug_bite' },
    ],
    primaryColor: '#e05353', secondaryColor: '#f5e6a8', accentColor: '#fde047',
  },
  {
    id: 266, slug: 'silcoon', name: 'Silcoon', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['bug'], baseStats: { hp: 50, atk: 35, def: 55, spa: 25, spd: 25, spe: 15 },
    baseExp: 72, catchRate: 120, growthGroup: 'medium-fast', evYield: { def: 2 }, femaleRatio: 0.5,
    heightM: 0.6, weightKg: 10.0, stage: 2, family: 'wurmple', evolvesFrom: 'wurmple', evolution: { toSlug: 'beautifly', level: 10 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 7, moveId: 'bug_bite' },
    ],
    primaryColor: '#f1f5f9', secondaryColor: '#cbd5e1', accentColor: '#ef4444',
  },
  {
    id: 267, slug: 'beautifly', name: 'Beautifly', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['bug', 'flying'], baseStats: { hp: 60, atk: 70, def: 50, spa: 100, spd: 50, spe: 65 },
    baseExp: 178, catchRate: 45, growthGroup: 'medium-fast', evYield: { spa: 3 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 28.4, stage: 3, family: 'wurmple', evolvesFrom: 'silcoon',
    learnset: [
      { level: 1, moveId: 'gust' },
      { level: 10, moveId: 'absorb' },
      { level: 15, moveId: 'mega_drain' },
      { level: 20, moveId: 'air_slash' },
      { level: 26, moveId: 'bug_buzz' },
    ],
    primaryColor: '#facc15', secondaryColor: '#1f2937', accentColor: '#38bdf8',
  },

  // Gastly -> Haunter -> Gengar (Eterna Forest!)
  {
    id: 92, slug: 'gastly', name: 'Gastly', generation: 1, region: 'Kanto', isStarter: false,
    types: ['ghost', 'poison'], baseStats: { hp: 30, atk: 35, def: 30, spa: 100, spd: 35, spe: 80 },
    baseExp: 62, catchRate: 190, growthGroup: 'medium-slow', evYield: { spa: 1 }, femaleRatio: 0.5,
    heightM: 1.3, weightKg: 0.1, stage: 1, family: 'gastly', evolution: { toSlug: 'haunter', level: 25 },
    learnset: [
      { level: 1, moveId: 'lick' },
      { level: 8, moveId: 'astonish' },
      { level: 14, moveId: 'hex' },
      { level: 20, moveId: 'shadow_ball' },
    ],
    primaryColor: '#2d243b', secondaryColor: '#9333ea', accentColor: '#f8fafc',
  },
  {
    id: 93, slug: 'haunter', name: 'Haunter', generation: 1, region: 'Kanto', isStarter: false,
    types: ['ghost', 'poison'], baseStats: { hp: 45, atk: 50, def: 45, spa: 115, spd: 55, spe: 95 },
    baseExp: 142, catchRate: 90, growthGroup: 'medium-slow', evYield: { spa: 2 }, femaleRatio: 0.5,
    heightM: 1.6, weightKg: 0.1, stage: 2, family: 'gastly', evolvesFrom: 'gastly', evolution: { toSlug: 'gengar', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'lick' },
      { level: 15, moveId: 'hex' },
      { level: 25, moveId: 'shadow_ball' },
      { level: 32, moveId: 'sludge_bomb' },
    ],
    primaryColor: '#5b3c88', secondaryColor: '#ec4899', accentColor: '#f8fafc',
  },
  {
    id: 94, slug: 'gengar', name: 'Gengar', generation: 1, region: 'Kanto', isStarter: false,
    types: ['ghost', 'poison'], baseStats: { hp: 60, atk: 65, def: 60, spa: 130, spd: 75, spe: 110 },
    baseExp: 225, catchRate: 45, growthGroup: 'medium-slow', evYield: { spa: 3 }, femaleRatio: 0.5,
    heightM: 1.5, weightKg: 40.5, stage: 3, family: 'gastly', evolvesFrom: 'haunter',
    learnset: [
      { level: 1, moveId: 'hex' },
      { level: 26, moveId: 'shadow_ball' },
      { level: 34, moveId: 'sludge_bomb' },
      { level: 40, moveId: 'dark_pulse' },
    ],
    primaryColor: '#4c3275', secondaryColor: '#ef4444', accentColor: '#f8fafc',
  },

  // Murkrow -> Honchkrow (Eterna Forest!)
  {
    id: 198, slug: 'murkrow', name: 'Murkrow', generation: 2, region: 'Johto', isStarter: false,
    types: ['dark', 'flying'], baseStats: { hp: 60, atk: 85, def: 42, spa: 85, spd: 42, spe: 91 },
    baseExp: 81, catchRate: 30, growthGroup: 'medium-slow', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.5, weightKg: 2.1, stage: 1, family: 'murkrow', evolution: { toSlug: 'honchkrow', stone: 'dusk_stone' },
    learnset: [
      { level: 1, moveId: 'peck' },
      { level: 6, moveId: 'astonish' },
      { level: 11, moveId: 'pursuit' },
      { level: 16, moveId: 'wing_attack' },
      { level: 22, moveId: 'night_slash' },
    ],
    primaryColor: '#252b42', secondaryColor: '#facc15', accentColor: '#dc2626',
  },
  {
    id: 430, slug: 'honchkrow', name: 'Honchkrow', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['dark', 'flying'], baseStats: { hp: 100, atk: 125, def: 52, spa: 105, spd: 52, spe: 71 },
    baseExp: 177, catchRate: 30, growthGroup: 'medium-slow', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 27.3, stage: 2, family: 'murkrow', evolvesFrom: 'murkrow',
    learnset: [
      { level: 1, moveId: 'wing_attack' },
      { level: 22, moveId: 'night_slash' },
      { level: 30, moveId: 'dark_pulse' },
      { level: 38, moveId: 'brave_bird' },
    ],
    primaryColor: '#1e2438', secondaryColor: '#f8fafc', accentColor: '#dc2626',
  },
  ...SINNOH_SPECIES_EXT,
];
