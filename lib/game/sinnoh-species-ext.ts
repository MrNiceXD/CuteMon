import { MoveDef, PokemonSpecies } from './types';

// Official English moves for Gyms 3–8 (Fighting, Water, Ghost, Steel, Ice, Electric) & expanded Sinnoh Dex
export const EXTRA_MOVES_EXT: Record<string, MoveDef> = {
  // Fighting (Maylene & multi-gen Fighting TMs)
  force_palm: { id: 'force_palm', name: 'Force Palm', type: 'fighting', category: 'physical', power: 60, accuracy: 100, pp: 10, isContact: true, description: 'Onda de choque com a palma que pode paralisar.', statusEffect: { condition: 'paralysis', chance: 0.3 } },
  low_sweep: { id: 'low_sweep', name: 'Low Sweep', type: 'fighting', category: 'physical', power: 65, accuracy: 100, pp: 20, isContact: true, statChanges: [{ stat: 'spe', stages: -1, target: 'opponent', chance: 1.0 }], description: 'Rasteira veloz que reduz a Velocidade do alvo (-1).' },
  brick_break: { id: 'brick_break', name: 'Brick Break', type: 'fighting', category: 'physical', power: 75, accuracy: 100, pp: 15, isContact: true, description: 'Golpe marcial capaz de quebrar barreiras defensivas.' },
  drain_punch: { id: 'drain_punch', name: 'Drain Punch', type: 'fighting', category: 'physical', power: 75, accuracy: 100, pp: 10, drainRatio: 0.5, isContact: true, isPunch: true, description: 'Soco concentrado que drena metade do dano em HP.' },
  aura_sphere: { id: 'aura_sphere', name: 'Aura Sphere', type: 'fighting', category: 'special', power: 80, accuracy: 100, pp: 20, isBullet: true, neverMiss: true, description: 'Esfera pura de aura que nunca erra o alvo.' },
  focus_blast: { id: 'focus_blast', name: 'Focus Blast', type: 'fighting', category: 'special', power: 120, accuracy: 70, pp: 5, isBullet: true, statChanges: [{ stat: 'spd', stages: -1, target: 'opponent', chance: 0.1 }], description: 'Rajada devastadora de energia (10% -1 Def. Esp.).' },
  high_jump_kick: { id: 'high_jump_kick', name: 'High Jump Kick', type: 'fighting', category: 'physical', power: 130, accuracy: 90, pp: 10, isContact: true, description: 'Joelhada aérea explosiva de altíssimo impacto.' },

  // Water (Crasher Wake & multi-gen Water TMs)
  chilling_water: { id: 'chilling_water', name: 'Chilling Water', type: 'water', category: 'special', power: 50, accuracy: 100, pp: 20, statChanges: [{ stat: 'atk', stages: -1, target: 'opponent', chance: 1.0 }], description: 'Jato de água gélida que reduz Ataque do alvo (-1).' },
  brine: { id: 'brine', name: 'Brine', type: 'water', category: 'special', power: 65, accuracy: 100, pp: 10, description: 'Dobra o poder (130) contra alvos com HP ≤ 50%.' },
  scald: { id: 'scald', name: 'Scald', type: 'water', category: 'special', power: 80, accuracy: 100, pp: 15, description: 'Jato de água fervente com chance de queimar.', statusEffect: { condition: 'burn', chance: 0.3 } },
  liquidation: { id: 'liquidation', name: 'Liquidation', type: 'water', category: 'physical', power: 85, accuracy: 100, pp: 10, isContact: true, statChanges: [{ stat: 'def', stages: -1, target: 'opponent', chance: 0.2 }], description: 'Golpe aquático de alta pressão (20% -1 Defesa).' },
  muddy_water: { id: 'muddy_water', name: 'Muddy Water', type: 'water', category: 'special', power: 90, accuracy: 85, pp: 10, description: 'Enxurrada lamacenta lançada com grande força.' },

  // Ghost (Fantina & multi-gen Ghost TMs)
  shadow_sneak: { id: 'shadow_sneak', name: 'Shadow Sneak', type: 'ghost', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, isContact: true, description: 'Estende a própria sombra para atacar primeiro.' },
  ominous_wind: { id: 'ominous_wind', name: 'Ominous Wind', type: 'ghost', category: 'special', power: 60, accuracy: 100, pp: 5, statChanges: [{ stat: 'atk', stages: 1, target: 'self', chance: 0.1 }, { stat: 'def', stages: 1, target: 'self', chance: 0.1 }, { stat: 'spa', stages: 1, target: 'self', chance: 0.1 }, { stat: 'spd', stages: 1, target: 'self', chance: 0.1 }, { stat: 'spe', stages: 1, target: 'self', chance: 0.1 }], description: 'Rajada sinistra (10% +1 em todos os atributos).' },
  shadow_claw: { id: 'shadow_claw', name: 'Shadow Claw', type: 'ghost', category: 'physical', power: 70, accuracy: 100, pp: 15, isContact: true, highCrit: true, description: 'Corte sombrio com garras afiadas e alta chance de crítico.' },
  phantom_force: { id: 'phantom_force', name: 'Phantom Force', type: 'ghost', category: 'physical', power: 90, accuracy: 100, pp: 10, isContact: true, description: 'Desaparece nas sombras e acerta com impacto espectral.' },
  poltergeist: { id: 'poltergeist', name: 'Poltergeist', type: 'ghost', category: 'physical', power: 110, accuracy: 90, pp: 5, description: 'Libera fúria espiritual devastadora sobre o alvo.' },

  // Steel (Byron & multi-gen Steel TMs)
  bullet_punch: { id: 'bullet_punch', name: 'Bullet Punch', type: 'steel', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, isContact: true, isPunch: true, description: 'Soco metálico veloz como uma bala que ataca primeiro.' },
  steel_wing: { id: 'steel_wing', name: 'Steel Wing', type: 'steel', category: 'physical', power: 70, accuracy: 90, pp: 25, isContact: true, statChanges: [{ stat: 'def', stages: 1, target: 'self', chance: 0.1 }], description: 'Asas endurecidas como aço (10% +1 Defesa).' },
  smart_strike: { id: 'smart_strike', name: 'Smart Strike', type: 'steel', category: 'physical', power: 70, accuracy: 100, pp: 10, isContact: true, neverMiss: true, description: 'Perfuração metálica precisa que nunca erra o alvo.' },
  gyro_ball: { id: 'gyro_ball', name: 'Gyro Ball', type: 'steel', category: 'physical', power: 75, accuracy: 100, pp: 5, isContact: true, isBullet: true, description: 'Investida giratória metálica de impacto pesado.' },
  iron_head: { id: 'iron_head', name: 'Iron Head', type: 'steel', category: 'physical', power: 80, accuracy: 100, pp: 15, isContact: true, flinchChance: 0.3, description: 'Cabeçada com crânio de aço (30% recuo).' },
  heavy_slam: { id: 'heavy_slam', name: 'Heavy Slam', type: 'steel', category: 'physical', power: 90, accuracy: 100, pp: 10, isContact: true, description: 'Esmaga o oponente com todo o peso metálico.' },

  // Ice (Candice & multi-gen Ice TMs)
  ice_shard: { id: 'ice_shard', name: 'Ice Shard', type: 'ice', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, description: 'Arremessa cacos de gelo que sempre atacam primeiro.' },
  icy_wind: { id: 'icy_wind', name: 'Icy Wind', type: 'ice', category: 'special', power: 55, accuracy: 95, pp: 15, statChanges: [{ stat: 'spe', stages: -1, target: 'opponent', chance: 1.0 }], description: 'Rajada polar que reduz a Velocidade do oponente (-1).' },
  avalanche: { id: 'avalanche', name: 'Avalanche', type: 'ice', category: 'physical', power: 60, accuracy: 100, pp: 10, isContact: true, description: 'Desmoronamento glacial que golpeia com força esmagadora.' },
  ice_fang: { id: 'ice_fang', name: 'Ice Fang', type: 'ice', category: 'physical', power: 65, accuracy: 95, pp: 15, isContact: true, flinchChance: 0.1, description: 'Mordida congelante (10% congelar / 10% recuo).', statusEffect: { condition: 'freeze', chance: 0.1 } },
  freeze_dry: { id: 'freeze_dry', name: 'Freeze-Dry', type: 'ice', category: 'special', power: 70, accuracy: 100, pp: 20, description: 'Super efetivo contra Água com chance de congelar.', statusEffect: { condition: 'freeze', chance: 0.1 } },
  ice_punch: { id: 'ice_punch', name: 'Ice Punch', type: 'ice', category: 'physical', power: 75, accuracy: 100, pp: 15, isContact: true, isPunch: true, description: 'Soco gélido com chance de congelar o alvo.', statusEffect: { condition: 'freeze', chance: 0.1 } },
  icicle_crash: { id: 'icicle_crash', name: 'Icicle Crash', type: 'ice', category: 'physical', power: 85, accuracy: 90, pp: 10, flinchChance: 0.3, description: 'Estalactites de gelo sobre o alvo (30% recuo).' },
  blizzard: { id: 'blizzard', name: 'Blizzard', type: 'ice', category: 'special', power: 110, accuracy: 70, pp: 5, description: 'Nevasca violenta (100% precisão na Nevasca).', statusEffect: { condition: 'freeze', chance: 0.1 } },

  // Electric (Volkner & multi-gen Electric TMs)
  charge_beam: { id: 'charge_beam', name: 'Charge Beam', type: 'electric', category: 'special', power: 50, accuracy: 90, pp: 10, statChanges: [{ stat: 'spa', stages: 1, target: 'self', chance: 0.7 }], description: 'Feixe elétrico (70% chance de +1 Atq. Esp.).' },
  volt_switch: { id: 'volt_switch', name: 'Volt Switch', type: 'electric', category: 'special', power: 70, accuracy: 100, pp: 20, description: 'Avanço relâmpago em alta velocidade elétrica.' },
  rising_voltage: { id: 'rising_voltage', name: 'Rising Voltage', type: 'electric', category: 'special', power: 70, accuracy: 100, pp: 20, description: 'Descarga que irrompe do solo com alta voltagem.' },
  thunder_punch: { id: 'thunder_punch', name: 'Thunder Punch', type: 'electric', category: 'physical', power: 75, accuracy: 100, pp: 15, isContact: true, isPunch: true, description: 'Soco eletrificado com chance de paralisar.', statusEffect: { condition: 'paralysis', chance: 0.1 } },
  wild_charge: { id: 'wild_charge', name: 'Wild Charge', type: 'electric', category: 'physical', power: 90, accuracy: 100, pp: 15, isContact: true, recoilRatio: 0.25, description: 'Investida elétrica feroz (25% recuo de HP).' },
  thunder: { id: 'thunder', name: 'Thunder', type: 'electric', category: 'special', power: 110, accuracy: 70, pp: 10, description: 'Raio colossal (100% precisão na Chuva).', statusEffect: { condition: 'paralysis', chance: 0.3 } },

  // Sinnoh signature & coverage moves
  dragon_claw: { id: 'dragon_claw', name: 'Dragon Claw', type: 'dragon', category: 'physical', power: 80, accuracy: 100, pp: 15, isContact: true, description: 'Rasga o alvo com garras envoltas em energia dracônica.' },
  dragon_pulse: { id: 'dragon_pulse', name: 'Dragon Pulse', type: 'dragon', category: 'special', power: 85, accuracy: 100, pp: 10, description: 'Onda de choque dracônica disparada da boca.' },
  outrage: { id: 'outrage', name: 'Outrage', type: 'dragon', category: 'physical', power: 120, accuracy: 100, pp: 10, isContact: true, description: 'Fúria dracônica avassaladora.' },
  zen_headbutt: { id: 'zen_headbutt', name: 'Zen Headbutt', type: 'psychic', category: 'physical', power: 80, accuracy: 90, pp: 15, isContact: true, flinchChance: 0.2, description: 'Cabeçada telecinética (20% recuo).' },
  extrasensory: { id: 'extrasensory', name: 'Extrasensory', type: 'psychic', category: 'special', power: 80, accuracy: 100, pp: 20, flinchChance: 0.1, description: 'Onda psíquica invisível (10% recuo).' },
  poison_jab: { id: 'poison_jab', name: 'Poison Jab', type: 'poison', category: 'physical', power: 80, accuracy: 100, pp: 20, isContact: true, description: 'Estocada venenosa com chance de envenenar.', statusEffect: { condition: 'poison', chance: 0.3 } },
  cross_poison: { id: 'cross_poison', name: 'Cross Poison', type: 'poison', category: 'physical', power: 70, accuracy: 100, pp: 20, isContact: true, highCrit: true, description: 'Corte tóxico em cruz com alta chance de crítico.', statusEffect: { condition: 'poison', chance: 0.1 } },
  earth_power: { id: 'earth_power', name: 'Earth Power', type: 'ground', category: 'special', power: 90, accuracy: 100, pp: 10, statChanges: [{ stat: 'spd', stages: -1, target: 'opponent', chance: 0.1 }], description: 'Erupção sob o oponente (10% -1 Def. Esp.).' },
  dig: { id: 'dig', name: 'Dig', type: 'ground', category: 'physical', power: 80, accuracy: 100, pp: 10, isContact: true, description: 'Escava o solo e ataca por baixo com força.' },
  flame_wheel: { id: 'flame_wheel', name: 'Flame Wheel', type: 'fire', category: 'physical', power: 60, accuracy: 100, pp: 25, isContact: true, description: 'Investida flamejante giratória com chance de queimar.', statusEffect: { condition: 'burn', chance: 0.1 } },
  fire_fang: { id: 'fire_fang', name: 'Fire Fang', type: 'fire', category: 'physical', power: 65, accuracy: 95, pp: 15, isContact: true, flinchChance: 0.1, description: 'Presas incandescentes (10% queimar / 10% recuo).', statusEffect: { condition: 'burn', chance: 0.1 } },
  chatter: { id: 'chatter', name: 'Chatter', type: 'flying', category: 'special', power: 65, accuracy: 100, pp: 20, isSound: true, description: 'Onda sonora estridente típica de Chatot.' },
  payback: { id: 'payback', name: 'Payback', type: 'dark', category: 'physical', power: 60, accuracy: 100, pp: 10, isContact: true, description: 'Contra-ataque sombrio carregado de impacto.' },
  slash: { id: 'slash', name: 'Slash', type: 'normal', category: 'physical', power: 70, accuracy: 100, pp: 20, isContact: true, highCrit: true, description: 'Corte preciso com alta taxa de acerto crítico.' },
};

// 59 Iconic Sinnoh Pokédex species (Gyms 3–8 & Routes 206–222, Mt. Coronet, Great Marsh, Lost Tower, Iron Island, Lake Acuity)
export const SINNOH_SPECIES_EXT: PokemonSpecies[] = [
  // 1. Ponyta -> Rapidash (Route 206 / 214 / 215)
  {
    id: 77, slug: 'ponyta', name: 'Ponyta', generation: 1, region: 'Kanto', isStarter: false,
    types: ['fire'], baseStats: { hp: 50, atk: 85, def: 55, spa: 65, spd: 65, spe: 90 },
    baseExp: 82, catchRate: 190, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 30.0, stage: 1, family: 'ponyta', evolution: { toSlug: 'rapidash', level: 40 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 10, moveId: 'ember' },
      { level: 17, moveId: 'flame_wheel' },
      { level: 25, moveId: 'take_down' },
      { level: 34, moveId: 'flamethrower' },
    ],
    primaryColor: '#fef3c7', secondaryColor: '#f97316', accentColor: '#ef4444',
  },
  {
    id: 78, slug: 'rapidash', name: 'Rapidash', generation: 1, region: 'Kanto', isStarter: false,
    types: ['fire'], baseStats: { hp: 65, atk: 100, def: 70, spa: 80, spd: 80, spe: 105 },
    baseExp: 175, catchRate: 60, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 0.5,
    heightM: 1.7, weightKg: 95.0, stage: 2, family: 'ponyta', evolvesFrom: 'ponyta',
    learnset: [
      { level: 1, moveId: 'flame_wheel' },
      { level: 25, moveId: 'take_down' },
      { level: 34, moveId: 'flamethrower' },
      { level: 40, moveId: 'smart_strike' },
      { level: 45, moveId: 'flare_blitz' },
    ],
    primaryColor: '#fef3c7', secondaryColor: '#ea580c', accentColor: '#dc2626',
  },

  // 2. Bronzor -> Bronzong (Mt. Coronet / Wayward Cave / Byron)
  {
    id: 436, slug: 'bronzor', name: 'Bronzor', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['steel', 'psychic'], baseStats: { hp: 57, atk: 24, def: 86, spa: 24, spd: 86, spe: 23 },
    baseExp: 60, catchRate: 255, growthGroup: 'medium-fast', evYield: { def: 1 }, femaleRatio: -1,
    heightM: 0.5, weightKg: 60.5, stage: 1, family: 'bronzor', evolution: { toSlug: 'bronzong', level: 33 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 8, moveId: 'confusion' },
      { level: 15, moveId: 'gyro_ball' },
      { level: 22, moveId: 'extrasensory' },
      { level: 29, moveId: 'flash_cannon' },
    ],
    primaryColor: '#2dd4bf', secondaryColor: '#0f766e', accentColor: '#facc15',
  },
  {
    id: 437, slug: 'bronzong', name: 'Bronzong', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['steel', 'psychic'], baseStats: { hp: 67, atk: 89, def: 116, spa: 79, spd: 116, spe: 33 },
    baseExp: 175, catchRate: 90, growthGroup: 'medium-fast', evYield: { def: 1, spd: 1 }, femaleRatio: -1,
    heightM: 1.3, weightKg: 187.0, stage: 2, family: 'bronzor', evolvesFrom: 'bronzor',
    learnset: [
      { level: 1, moveId: 'gyro_ball' },
      { level: 22, moveId: 'extrasensory' },
      { level: 33, moveId: 'flash_cannon' },
      { level: 38, moveId: 'iron_head' },
      { level: 44, moveId: 'psychic' },
    ],
    primaryColor: '#14b8a6', secondaryColor: '#115e59', accentColor: '#ef4444',
  },

  // 3. Gible -> Gabite -> Garchomp (Route 206 Wayward Cave / Mt. Coronet Summit)
  {
    id: 443, slug: 'gible', name: 'Gible', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['dragon', 'ground'], baseStats: { hp: 58, atk: 70, def: 45, spa: 40, spd: 45, spe: 42 },
    baseExp: 60, catchRate: 45, growthGroup: 'slow', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 0.7, weightKg: 20.5, stage: 1, family: 'gible', evolution: { toSlug: 'gabite', level: 24 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 7, moveId: 'dragon_breath' },
      { level: 15, moveId: 'bulldoze' },
      { level: 21, moveId: 'dig' },
    ],
    primaryColor: '#3b82f6', secondaryColor: '#ef4444', accentColor: '#1e3a8a',
  },
  {
    id: 444, slug: 'gabite', name: 'Gabite', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['dragon', 'ground'], baseStats: { hp: 68, atk: 90, def: 65, spa: 50, spd: 55, spe: 82 },
    baseExp: 144, catchRate: 45, growthGroup: 'slow', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 1.4, weightKg: 56.0, stage: 2, family: 'gible', evolvesFrom: 'gible', evolution: { toSlug: 'garchomp', level: 48 },
    learnset: [
      { level: 1, moveId: 'bulldoze' },
      { level: 24, moveId: 'dragon_claw' },
      { level: 30, moveId: 'dig' },
      { level: 38, moveId: 'crunch' },
      { level: 44, moveId: 'earthquake' },
    ],
    primaryColor: '#2563eb', secondaryColor: '#ef4444', accentColor: '#facc15',
  },
  {
    id: 445, slug: 'garchomp', name: 'Garchomp', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['dragon', 'ground'], baseStats: { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 },
    baseExp: 270, catchRate: 45, growthGroup: 'slow', evYield: { atk: 3 }, femaleRatio: 0.5,
    heightM: 1.9, weightKg: 95.0, stage: 3, family: 'gible', evolvesFrom: 'gabite',
    learnset: [
      { level: 1, moveId: 'dragon_claw' },
      { level: 38, moveId: 'crunch' },
      { level: 44, moveId: 'earthquake' },
      { level: 48, moveId: 'outrage' },
    ],
    primaryColor: '#1d4ed8', secondaryColor: '#dc2626', accentColor: '#facc15',
  },

  // 4. Machop -> Machoke -> Machamp (Route 206 / Mt. Coronet / Maylene)
  {
    id: 66, slug: 'machop', name: 'Machop', generation: 1, region: 'Kanto', isStarter: false,
    types: ['fighting'], baseStats: { hp: 70, atk: 80, def: 50, spa: 35, spd: 35, spe: 35 },
    baseExp: 61, catchRate: 180, growthGroup: 'medium-slow', evYield: { atk: 1 }, femaleRatio: 0.25,
    heightM: 0.8, weightKg: 19.5, stage: 1, family: 'machop', evolution: { toSlug: 'machoke', level: 28 },
    learnset: [
      { level: 1, moveId: 'rock_smash' },
      { level: 10, moveId: 'low_sweep' },
      { level: 18, moveId: 'brick_break' },
      { level: 24, moveId: 'payback' },
    ],
    primaryColor: '#7c93a8', secondaryColor: '#e2e8f0', accentColor: '#f59e0b',
  },
  {
    id: 67, slug: 'machoke', name: 'Machoke', generation: 1, region: 'Kanto', isStarter: false,
    types: ['fighting'], baseStats: { hp: 80, atk: 100, def: 70, spa: 50, spd: 60, spe: 45 },
    baseExp: 142, catchRate: 90, growthGroup: 'medium-slow', evYield: { atk: 2 }, femaleRatio: 0.25,
    heightM: 1.5, weightKg: 70.5, stage: 2, family: 'machop', evolvesFrom: 'machop', evolution: { toSlug: 'machamp', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'low_sweep' },
      { level: 20, moveId: 'brick_break' },
      { level: 28, moveId: 'strength' },
      { level: 34, moveId: 'drain_punch' },
      { level: 40, moveId: 'close_combat' },
    ],
    primaryColor: '#6b7fa8', secondaryColor: '#1e293b', accentColor: '#ef4444',
  },
  {
    id: 68, slug: 'machamp', name: 'Machamp', generation: 1, region: 'Kanto', isStarter: false,
    types: ['fighting'], baseStats: { hp: 90, atk: 130, def: 80, spa: 65, spd: 85, spe: 55 },
    baseExp: 227, catchRate: 45, growthGroup: 'medium-slow', evYield: { atk: 3 }, femaleRatio: 0.25,
    heightM: 1.6, weightKg: 130.0, stage: 3, family: 'machop', evolvesFrom: 'machoke',
    learnset: [
      { level: 1, moveId: 'brick_break' },
      { level: 30, moveId: 'drain_punch' },
      { level: 38, moveId: 'stone_edge' },
      { level: 44, moveId: 'close_combat' },
    ],
    primaryColor: '#6478a0', secondaryColor: '#1e293b', accentColor: '#facc15',
  },

  // 5. Meditite -> Medicham (Mt. Coronet / Route 215 / Maylene)
  {
    id: 307, slug: 'meditite', name: 'Meditite', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['fighting', 'psychic'], baseStats: { hp: 30, atk: 40, def: 55, spa: 40, spd: 55, spe: 60 },
    baseExp: 56, catchRate: 180, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.6, weightKg: 11.2, stage: 1, family: 'meditite', evolution: { toSlug: 'medicham', level: 37 },
    learnset: [
      { level: 1, moveId: 'confusion' },
      { level: 12, moveId: 'force_palm' },
      { level: 20, moveId: 'drain_punch' },
      { level: 28, moveId: 'zen_headbutt' },
      { level: 34, moveId: 'high_jump_kick' },
    ],
    primaryColor: '#60a5fa', secondaryColor: '#f8fafc', accentColor: '#334155',
  },
  {
    id: 308, slug: 'medicham', name: 'Medicham', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['fighting', 'psychic'], baseStats: { hp: 60, atk: 60, def: 75, spa: 60, spd: 75, spe: 80 },
    baseExp: 144, catchRate: 90, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 0.5,
    heightM: 1.3, weightKg: 31.5, stage: 2, family: 'meditite', evolvesFrom: 'meditite',
    learnset: [
      { level: 1, moveId: 'force_palm' },
      { level: 24, moveId: 'drain_punch' },
      { level: 32, moveId: 'zen_headbutt' },
      { level: 37, moveId: 'ice_punch' },
      { level: 42, moveId: 'high_jump_kick' },
    ],
    primaryColor: '#e11d48', secondaryColor: '#94a3b8', accentColor: '#facc15',
  },

  // 6. Riolu -> Lucario (Route 215 rare / Iron Island / Maylene Ace!)
  {
    id: 447, slug: 'riolu', name: 'Riolu', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['fighting'], baseStats: { hp: 40, atk: 70, def: 40, spa: 35, spd: 40, spe: 60 },
    baseExp: 57, catchRate: 75, growthGroup: 'medium-slow', evYield: { atk: 1 }, femaleRatio: 0.125,
    heightM: 0.7, weightKg: 20.2, stage: 1, family: 'riolu', evolution: { toSlug: 'lucario', level: 30 },
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 10, moveId: 'force_palm' },
      { level: 18, moveId: 'metal_claw' },
      { level: 24, moveId: 'brick_break' },
    ],
    primaryColor: '#3b82f6', secondaryColor: '#1e293b', accentColor: '#facc15',
  },
  {
    id: 448, slug: 'lucario', name: 'Lucario', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['fighting', 'steel'], baseStats: { hp: 70, atk: 110, def: 70, spa: 115, spd: 70, spe: 90 },
    baseExp: 184, catchRate: 45, growthGroup: 'medium-slow', evYield: { atk: 1, spa: 1 }, femaleRatio: 0.125,
    heightM: 1.2, weightKg: 54.0, stage: 2, family: 'riolu', evolvesFrom: 'riolu',
    learnset: [
      { level: 1, moveId: 'force_palm' },
      { level: 24, moveId: 'metal_claw' },
      { level: 30, moveId: 'aura_sphere' },
      { level: 36, moveId: 'drain_punch' },
      { level: 42, moveId: 'flash_cannon' },
      { level: 46, moveId: 'close_combat' },
    ],
    primaryColor: '#2563eb', secondaryColor: '#111827', accentColor: '#fde047',
  },

  // 7. Houndour -> Houndoom (Route 214)
  {
    id: 228, slug: 'houndour', name: 'Houndour', generation: 2, region: 'Johto', isStarter: false,
    types: ['dark', 'fire'], baseStats: { hp: 45, atk: 60, def: 30, spa: 80, spd: 50, spe: 65 },
    baseExp: 66, catchRate: 120, growthGroup: 'slow', evYield: { spa: 1 }, femaleRatio: 0.5,
    heightM: 0.6, weightKg: 10.8, stage: 1, family: 'houndour', evolution: { toSlug: 'houndoom', level: 24 },
    learnset: [
      { level: 1, moveId: 'ember' },
      { level: 10, moveId: 'bite' },
      { level: 18, moveId: 'fire_fang' },
      { level: 23, moveId: 'snarl' },
    ],
    primaryColor: '#27272a', secondaryColor: '#ea580c', accentColor: '#e2e8f0',
  },
  {
    id: 229, slug: 'houndoom', name: 'Houndoom', generation: 2, region: 'Johto', isStarter: false,
    types: ['dark', 'fire'], baseStats: { hp: 75, atk: 90, def: 50, spa: 110, spd: 80, spe: 95 },
    baseExp: 175, catchRate: 45, growthGroup: 'slow', evYield: { spa: 2 }, femaleRatio: 0.5,
    heightM: 1.4, weightKg: 35.0, stage: 2, family: 'houndour', evolvesFrom: 'houndour',
    learnset: [
      { level: 1, moveId: 'fire_fang' },
      { level: 24, moveId: 'crunch' },
      { level: 32, moveId: 'flamethrower' },
      { level: 38, moveId: 'dark_pulse' },
    ],
    primaryColor: '#18181b', secondaryColor: '#dc2626', accentColor: '#f1f5f9',
  },

  // 8. Rhyhorn -> Rhydon -> Rhyperior (Route 214 / Mt. Coronet Summit)
  {
    id: 111, slug: 'rhyhorn', name: 'Rhyhorn', generation: 1, region: 'Kanto', isStarter: false,
    types: ['ground', 'rock'], baseStats: { hp: 80, atk: 85, def: 95, spa: 30, spd: 30, spe: 25 },
    baseExp: 69, catchRate: 120, growthGroup: 'slow', evYield: { def: 1 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 115.0, stage: 1, family: 'rhyhorn', evolution: { toSlug: 'rhydon', level: 42 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 14, moveId: 'rock_blast' },
      { level: 22, moveId: 'bulldoze' },
      { level: 32, moveId: 'rock_slide' },
      { level: 38, moveId: 'earthquake' },
    ],
    primaryColor: '#64748b', secondaryColor: '#94a3b8', accentColor: '#e2e8f0',
  },
  {
    id: 112, slug: 'rhydon', name: 'Rhydon', generation: 1, region: 'Kanto', isStarter: false,
    types: ['ground', 'rock'], baseStats: { hp: 105, atk: 130, def: 120, spa: 45, spd: 45, spe: 40 },
    baseExp: 170, catchRate: 60, growthGroup: 'slow', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 1.9, weightKg: 120.0, stage: 2, family: 'rhyhorn', evolvesFrom: 'rhyhorn', evolution: { toSlug: 'rhyperior', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'rock_slide' },
      { level: 36, moveId: 'earthquake' },
      { level: 42, moveId: 'stone_edge' },
      { level: 48, moveId: 'heavy_slam' },
    ],
    primaryColor: '#71717a', secondaryColor: '#e2e8f0', accentColor: '#f59e0b',
  },
  {
    id: 464, slug: 'rhyperior', name: 'Rhyperior', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ground', 'rock'], baseStats: { hp: 115, atk: 140, def: 130, spa: 55, spd: 55, spe: 40 },
    baseExp: 241, catchRate: 30, growthGroup: 'slow', evYield: { atk: 3 }, femaleRatio: 0.5,
    heightM: 2.4, weightKg: 282.8, stage: 3, family: 'rhyhorn', evolvesFrom: 'rhydon',
    learnset: [
      { level: 1, moveId: 'rock_slide' },
      { level: 38, moveId: 'earthquake' },
      { level: 44, moveId: 'stone_edge' },
      { level: 50, moveId: 'heavy_slam' },
    ],
    primaryColor: '#57534e', secondaryColor: '#ea580c', accentColor: '#fde68a',
  },

  // 9. Hippopotas -> Hippowdon (Route 214)
  {
    id: 449, slug: 'hippopotas', name: 'Hippopotas', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ground'], baseStats: { hp: 68, atk: 72, def: 78, spa: 38, spd: 42, spe: 32 },
    baseExp: 66, catchRate: 140, growthGroup: 'slow', evYield: { def: 1 }, femaleRatio: 0.5,
    heightM: 0.8, weightKg: 49.5, stage: 1, family: 'hippopotas', evolution: { toSlug: 'hippowdon', level: 34 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 12, moveId: 'bite' },
      { level: 20, moveId: 'dig' },
      { level: 28, moveId: 'crunch' },
      { level: 32, moveId: 'earthquake' },
    ],
    primaryColor: '#d4a359', secondaryColor: '#8c5e34', accentColor: '#fef3c7',
  },
  {
    id: 450, slug: 'hippowdon', name: 'Hippowdon', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ground'], baseStats: { hp: 108, atk: 112, def: 118, spa: 68, spd: 72, spe: 47 },
    baseExp: 184, catchRate: 60, growthGroup: 'slow', evYield: { def: 2 }, femaleRatio: 0.5,
    heightM: 2.0, weightKg: 300.0, stage: 2, family: 'hippopotas', evolvesFrom: 'hippopotas',
    learnset: [
      { level: 1, moveId: 'dig' },
      { level: 28, moveId: 'crunch' },
      { level: 34, moveId: 'earthquake' },
      { level: 42, moveId: 'ice_fang' },
    ],
    primaryColor: '#b5884a', secondaryColor: '#5c4028', accentColor: '#ef4444',
  },

  // 10. Croagunk -> Toxicroak (Great Marsh / Route 212)
  {
    id: 453, slug: 'croagunk', name: 'Croagunk', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['poison', 'fighting'], baseStats: { hp: 48, atk: 61, def: 40, spa: 61, spd: 40, spe: 50 },
    baseExp: 60, catchRate: 140, growthGroup: 'medium-fast', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 0.7, weightKg: 23.0, stage: 1, family: 'croagunk', evolution: { toSlug: 'toxicroak', level: 37 },
    learnset: [
      { level: 1, moveId: 'poison_sting' },
      { level: 14, moveId: 'low_sweep' },
      { level: 22, moveId: 'mud_bomb' },
      { level: 30, moveId: 'poison_jab' },
      { level: 35, moveId: 'drain_punch' },
    ],
    primaryColor: '#3b82f6', secondaryColor: '#1e293b', accentColor: '#f97316',
  },
  {
    id: 454, slug: 'toxicroak', name: 'Toxicroak', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['poison', 'fighting'], baseStats: { hp: 83, atk: 106, def: 65, spa: 86, spd: 65, spe: 85 },
    baseExp: 172, catchRate: 75, growthGroup: 'medium-fast', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 1.3, weightKg: 44.4, stage: 2, family: 'croagunk', evolvesFrom: 'croagunk',
    learnset: [
      { level: 1, moveId: 'low_sweep' },
      { level: 30, moveId: 'poison_jab' },
      { level: 37, moveId: 'drain_punch' },
      { level: 44, moveId: 'sludge_bomb' },
    ],
    primaryColor: '#2563eb', secondaryColor: '#0f172a', accentColor: '#ef4444',
  },

  // 11. Skorupi -> Drapion (Great Marsh / Route 212)
  {
    id: 451, slug: 'skorupi', name: 'Skorupi', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['poison', 'bug'], baseStats: { hp: 40, atk: 50, def: 90, spa: 30, spd: 55, spe: 65 },
    baseExp: 66, catchRate: 120, growthGroup: 'slow', evYield: { def: 1 }, femaleRatio: 0.5,
    heightM: 0.8, weightKg: 12.0, stage: 1, family: 'skorupi', evolution: { toSlug: 'drapion', level: 40 },
    learnset: [
      { level: 1, moveId: 'poison_sting' },
      { level: 14, moveId: 'bug_bite' },
      { level: 22, moveId: 'poison_fang' },
      { level: 30, moveId: 'cross_poison' },
      { level: 36, moveId: 'night_slash' },
    ],
    primaryColor: '#7e22ce', secondaryColor: '#c084fc', accentColor: '#f8fafc',
  },
  {
    id: 452, slug: 'drapion', name: 'Drapion', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['poison', 'dark'], baseStats: { hp: 70, atk: 90, def: 110, spa: 60, spd: 75, spe: 95 },
    baseExp: 175, catchRate: 45, growthGroup: 'slow', evYield: { def: 2 }, femaleRatio: 0.5,
    heightM: 1.3, weightKg: 61.5, stage: 2, family: 'skorupi', evolvesFrom: 'skorupi',
    learnset: [
      { level: 1, moveId: 'cross_poison' },
      { level: 34, moveId: 'night_slash' },
      { level: 40, moveId: 'crunch' },
      { level: 46, moveId: 'poison_jab' },
    ],
    primaryColor: '#6b21a8', secondaryColor: '#a855f7', accentColor: '#dc2626',
  },

  // 12. Wooper -> Quagsire (Great Marsh / Route 212 / Crasher Wake)
  {
    id: 194, slug: 'wooper', name: 'Wooper', generation: 2, region: 'Johto', isStarter: false,
    types: ['water', 'ground'], baseStats: { hp: 55, atk: 45, def: 45, spa: 25, spd: 25, spe: 15 },
    baseExp: 42, catchRate: 255, growthGroup: 'medium-fast', evYield: { hp: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 8.5, stage: 1, family: 'wooper', evolution: { toSlug: 'quagsire', level: 20 },
    learnset: [
      { level: 1, moveId: 'water_gun' },
      { level: 9, moveId: 'mud_slap' },
      { level: 15, moveId: 'mud_bomb' },
      { level: 19, moveId: 'water_pulse' },
    ],
    primaryColor: '#60a5fa', secondaryColor: '#1e3a8a', accentColor: '#f472b6',
  },
  {
    id: 195, slug: 'quagsire', name: 'Quagsire', generation: 2, region: 'Johto', isStarter: false,
    types: ['water', 'ground'], baseStats: { hp: 95, atk: 85, def: 85, spa: 65, spd: 65, spe: 35 },
    baseExp: 151, catchRate: 90, growthGroup: 'medium-fast', evYield: { hp: 2 }, femaleRatio: 0.5,
    heightM: 1.4, weightKg: 75.0, stage: 2, family: 'wooper', evolvesFrom: 'wooper',
    learnset: [
      { level: 1, moveId: 'mud_bomb' },
      { level: 20, moveId: 'water_pulse' },
      { level: 28, moveId: 'scald' },
      { level: 34, moveId: 'earthquake' },
      { level: 40, moveId: 'aqua_tail' },
    ],
    primaryColor: '#38bdf8', secondaryColor: '#1d4ed8', accentColor: '#93c5fd',
  },

  // 13. Magikarp -> Gyarados (Great Marsh / Route 218 / Crasher Wake)
  {
    id: 129, slug: 'magikarp', name: 'Magikarp', generation: 1, region: 'Kanto', isStarter: false,
    types: ['water'], baseStats: { hp: 20, atk: 10, def: 55, spa: 15, spd: 20, spe: 80 },
    baseExp: 40, catchRate: 255, growthGroup: 'slow', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 10.0, stage: 1, family: 'magikarp', evolution: { toSlug: 'gyarados', level: 20 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 15, moveId: 'water_gun' },
    ],
    primaryColor: '#ef4444', secondaryColor: '#facc15', accentColor: '#fef3c7',
  },
  {
    id: 130, slug: 'gyarados', name: 'Gyarados', generation: 1, region: 'Kanto', isStarter: false,
    types: ['water', 'flying'], baseStats: { hp: 95, atk: 125, def: 79, spa: 60, spd: 100, spe: 81 },
    baseExp: 189, catchRate: 45, growthGroup: 'slow', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 6.5, weightKg: 235.0, stage: 2, family: 'magikarp', evolvesFrom: 'magikarp',
    learnset: [
      { level: 1, moveId: 'bite' },
      { level: 22, moveId: 'brine' },
      { level: 28, moveId: 'ice_fang' },
      { level: 33, moveId: 'waterfall' },
      { level: 40, moveId: 'crunch' },
      { level: 46, moveId: 'hydro_pump' },
    ],
    primaryColor: '#2563eb', secondaryColor: '#fef08a', accentColor: '#ef4444',
  },

  // 14. Marill -> Azumarill (Great Marsh / Route 212)
  {
    id: 183, slug: 'marill', name: 'Marill', generation: 2, region: 'Johto', isStarter: false,
    types: ['water', 'fairy'], baseStats: { hp: 70, atk: 20, def: 50, spa: 20, spd: 50, spe: 40 },
    baseExp: 88, catchRate: 190, growthGroup: 'fast', evYield: { hp: 2 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 8.5, stage: 1, family: 'marill', evolution: { toSlug: 'azumarill', level: 18 },
    learnset: [
      { level: 1, moveId: 'water_gun' },
      { level: 10, moveId: 'aqua_jet' },
      { level: 16, moveId: 'disarming_voice' },
    ],
    primaryColor: '#3b82f6', secondaryColor: '#f8fafc', accentColor: '#f472b6',
  },
  {
    id: 184, slug: 'azumarill', name: 'Azumarill', generation: 2, region: 'Johto', isStarter: false,
    types: ['water', 'fairy'], baseStats: { hp: 100, atk: 50, def: 80, spa: 60, spd: 80, spe: 50 },
    baseExp: 189, catchRate: 75, growthGroup: 'fast', evYield: { hp: 3 }, femaleRatio: 0.5,
    heightM: 0.8, weightKg: 28.5, stage: 2, family: 'marill', evolvesFrom: 'marill',
    learnset: [
      { level: 1, moveId: 'aqua_jet' },
      { level: 22, moveId: 'aqua_tail' },
      { level: 30, moveId: 'dazzling_gleam' },
      { level: 38, moveId: 'liquidation' },
    ],
    primaryColor: '#2563eb', secondaryColor: '#f8fafc', accentColor: '#f472b6',
  },

  // 15. Misdreavus -> Mismagius (Lost Tower / Fantina Ace!)
  {
    id: 200, slug: 'misdreavus', name: 'Misdreavus', generation: 2, region: 'Johto', isStarter: false,
    types: ['ghost'], baseStats: { hp: 60, atk: 60, def: 60, spa: 85, spd: 85, spe: 85 },
    baseExp: 87, catchRate: 45, growthGroup: 'fast', evYield: { spd: 1 }, femaleRatio: 0.5,
    heightM: 0.7, weightKg: 1.0, stage: 1, family: 'misdreavus', evolution: { toSlug: 'mismagius', stone: 'dusk_stone' },
    learnset: [
      { level: 1, moveId: 'astonish' },
      { level: 14, moveId: 'psybeam' },
      { level: 22, moveId: 'hex' },
      { level: 30, moveId: 'shadow_ball' },
      { level: 36, moveId: 'power_gem' },
    ],
    primaryColor: '#334155', secondaryColor: '#ec4899', accentColor: '#ef4444',
  },
  {
    id: 429, slug: 'mismagius', name: 'Mismagius', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ghost'], baseStats: { hp: 60, atk: 60, def: 60, spa: 105, spd: 105, spe: 105 },
    baseExp: 173, catchRate: 45, growthGroup: 'fast', evYield: { spa: 1, spd: 1 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 4.4, stage: 2, family: 'misdreavus', evolvesFrom: 'misdreavus',
    learnset: [
      { level: 1, moveId: 'magical_leaf' },
      { level: 26, moveId: 'hex' },
      { level: 34, moveId: 'shadow_ball' },
      { level: 38, moveId: 'power_gem' },
      { level: 42, moveId: 'dazzling_gleam' },
    ],
    primaryColor: '#6d28d9', secondaryColor: '#db2777', accentColor: '#ef4444',
  },

  // 16. Duskull -> Dusclops -> Dusknoir (Lost Tower / Fantina)
  {
    id: 355, slug: 'duskull', name: 'Duskull', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['ghost'], baseStats: { hp: 20, atk: 40, def: 90, spa: 30, spd: 90, spe: 25 },
    baseExp: 59, catchRate: 190, growthGroup: 'fast', evYield: { spd: 1 }, femaleRatio: 0.5,
    heightM: 0.8, weightKg: 15.0, stage: 1, family: 'duskull', evolution: { toSlug: 'dusclops', level: 37 },
    learnset: [
      { level: 1, moveId: 'astonish' },
      { level: 12, moveId: 'shadow_sneak' },
      { level: 20, moveId: 'will_o_wisp' },
      { level: 28, moveId: 'hex' },
      { level: 34, moveId: 'shadow_ball' },
    ],
    primaryColor: '#334155', secondaryColor: '#f1f5f9', accentColor: '#ef4444',
  },
  {
    id: 356, slug: 'dusclops', name: 'Dusclops', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['ghost'], baseStats: { hp: 40, atk: 70, def: 130, spa: 60, spd: 130, spe: 25 },
    baseExp: 159, catchRate: 90, growthGroup: 'fast', evYield: { def: 1, spd: 1 }, femaleRatio: 0.5,
    heightM: 1.6, weightKg: 30.6, stage: 2, family: 'duskull', evolvesFrom: 'duskull', evolution: { toSlug: 'dusknoir', stone: 'dusk_stone' },
    learnset: [
      { level: 1, moveId: 'shadow_sneak' },
      { level: 24, moveId: 'will_o_wisp' },
      { level: 32, moveId: 'shadow_ball' },
      { level: 37, moveId: 'ice_punch' },
      { level: 42, moveId: 'phantom_force' },
    ],
    primaryColor: '#475569', secondaryColor: '#cbd5e1', accentColor: '#ef4444',
  },
  {
    id: 477, slug: 'dusknoir', name: 'Dusknoir', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ghost'], baseStats: { hp: 45, atk: 100, def: 135, spa: 65, spd: 135, spe: 45 },
    baseExp: 236, catchRate: 45, growthGroup: 'fast', evYield: { def: 1, spd: 2 }, femaleRatio: 0.5,
    heightM: 2.2, weightKg: 106.6, stage: 3, family: 'duskull', evolvesFrom: 'dusclops',
    learnset: [
      { level: 1, moveId: 'shadow_sneak' },
      { level: 36, moveId: 'shadow_claw' },
      { level: 42, moveId: 'phantom_force' },
      { level: 48, moveId: 'poltergeist' },
    ],
    primaryColor: '#334155', secondaryColor: '#facc15', accentColor: '#ef4444',
  },

  // 17. Spiritomb (Lost Tower rare / Fantina)
  {
    id: 442, slug: 'spiritomb', name: 'Spiritomb', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ghost', 'dark'], baseStats: { hp: 50, atk: 92, def: 108, spa: 92, spd: 108, spe: 35 },
    baseExp: 170, catchRate: 100, growthGroup: 'medium-fast', evYield: { def: 1, spd: 1 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 108.0, stage: 2, family: 'spiritomb',
    learnset: [
      { level: 1, moveId: 'shadow_sneak' },
      { level: 22, moveId: 'ominous_wind' },
      { level: 30, moveId: 'shadow_ball' },
      { level: 36, moveId: 'dark_pulse' },
    ],
    primaryColor: '#9333ea', secondaryColor: '#4ade80', accentColor: '#a8a29e',
  },

  // 18. Rotom (Lost Tower / Route 212 rare / Volkner)
  {
    id: 479, slug: 'rotom', name: 'Rotom', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric', 'ghost'], baseStats: { hp: 50, atk: 50, def: 77, spa: 95, spd: 77, spe: 91 },
    baseExp: 154, catchRate: 45, growthGroup: 'medium-fast', evYield: { spa: 1, spe: 1 }, femaleRatio: -1,
    heightM: 0.3, weightKg: 0.3, stage: 2, family: 'rotom',
    learnset: [
      { level: 1, moveId: 'thunder_shock' },
      { level: 18, moveId: 'hex' },
      { level: 28, moveId: 'discharge' },
      { level: 36, moveId: 'shadow_ball' },
      { level: 44, moveId: 'volt_switch' },
    ],
    primaryColor: '#f97316', secondaryColor: '#38bdf8', accentColor: '#f8fafc',
  },

  // 19. Shieldon -> Bastiodon (Iron Island / Byron Ace!)
  {
    id: 410, slug: 'shieldon', name: 'Shieldon', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['rock', 'steel'], baseStats: { hp: 30, atk: 42, def: 118, spa: 42, spd: 88, spe: 30 },
    baseExp: 70, catchRate: 45, growthGroup: 'erratic', evYield: { def: 1 }, femaleRatio: 0.125,
    heightM: 0.5, weightKg: 57.0, stage: 1, family: 'shieldon', evolution: { toSlug: 'bastiodon', level: 30 },
    learnset: [
      { level: 1, moveId: 'tackle' },
      { level: 14, moveId: 'take_down' },
      { level: 22, moveId: 'ancient_power' },
      { level: 28, moveId: 'iron_head' },
    ],
    primaryColor: '#d4a359', secondaryColor: '#475569', accentColor: '#f8fafc',
  },
  {
    id: 411, slug: 'bastiodon', name: 'Bastiodon', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['rock', 'steel'], baseStats: { hp: 60, atk: 52, def: 168, spa: 47, spd: 138, spe: 30 },
    baseExp: 173, catchRate: 45, growthGroup: 'erratic', evYield: { def: 2 }, femaleRatio: 0.125,
    heightM: 1.3, weightKg: 149.5, stage: 2, family: 'shieldon', evolvesFrom: 'shieldon',
    learnset: [
      { level: 1, moveId: 'ancient_power' },
      { level: 30, moveId: 'iron_head' },
      { level: 36, moveId: 'flash_cannon' },
      { level: 40, moveId: 'stone_edge' },
      { level: 45, moveId: 'heavy_slam' },
    ],
    primaryColor: '#64748b', secondaryColor: '#eab308', accentColor: '#f8fafc',
  },

  // 20. Magnemite -> Magneton -> Magnezone (Route 218 / Iron Island / Byron)
  {
    id: 81, slug: 'magnemite', name: 'Magnemite', generation: 1, region: 'Kanto', isStarter: false,
    types: ['electric', 'steel'], baseStats: { hp: 25, atk: 35, def: 70, spa: 95, spd: 55, spe: 45 },
    baseExp: 65, catchRate: 190, growthGroup: 'medium-fast', evYield: { spa: 1 }, femaleRatio: -1,
    heightM: 0.3, weightKg: 6.0, stage: 1, family: 'magnemite', evolution: { toSlug: 'magneton', level: 30 },
    learnset: [
      { level: 1, moveId: 'thunder_shock' },
      { level: 12, moveId: 'spark' },
      { level: 22, moveId: 'flash_cannon' },
      { level: 28, moveId: 'discharge' },
    ],
    primaryColor: '#cbd5e1', secondaryColor: '#ef4444', accentColor: '#3b82f6',
  },
  {
    id: 82, slug: 'magneton', name: 'Magneton', generation: 1, region: 'Kanto', isStarter: false,
    types: ['electric', 'steel'], baseStats: { hp: 50, atk: 60, def: 95, spa: 120, spd: 70, spe: 70 },
    baseExp: 163, catchRate: 60, growthGroup: 'medium-fast', evYield: { spa: 2 }, femaleRatio: -1,
    heightM: 1.0, weightKg: 60.0, stage: 2, family: 'magnemite', evolvesFrom: 'magnemite', evolution: { toSlug: 'magnezone', stone: 'thunder_stone' },
    learnset: [
      { level: 1, moveId: 'spark' },
      { level: 26, moveId: 'flash_cannon' },
      { level: 34, moveId: 'discharge' },
      { level: 40, moveId: 'thunderbolt' },
    ],
    primaryColor: '#94a3b8', secondaryColor: '#ef4444', accentColor: '#2563eb',
  },
  {
    id: 462, slug: 'magnezone', name: 'Magnezone', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric', 'steel'], baseStats: { hp: 70, atk: 70, def: 115, spa: 130, spd: 90, spe: 60 },
    baseExp: 241, catchRate: 30, growthGroup: 'medium-fast', evYield: { spa: 3 }, femaleRatio: -1,
    heightM: 1.2, weightKg: 180.0, stage: 3, family: 'magnemite', evolvesFrom: 'magneton',
    learnset: [
      { level: 1, moveId: 'flash_cannon' },
      { level: 34, moveId: 'discharge' },
      { level: 42, moveId: 'thunderbolt' },
      { level: 48, moveId: 'thunder' },
    ],
    primaryColor: '#64748b', secondaryColor: '#ef4444', accentColor: '#facc15',
  },

  // 21. Scyther -> Scizor (Route 215 / Iron Island)
  {
    id: 123, slug: 'scyther', name: 'Scyther', generation: 1, region: 'Kanto', isStarter: false,
    types: ['bug', 'flying'], baseStats: { hp: 70, atk: 110, def: 80, spa: 55, spd: 80, spe: 105 },
    baseExp: 100, catchRate: 45, growthGroup: 'medium-fast', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 1.5, weightKg: 56.0, stage: 1, family: 'scyther', evolution: { toSlug: 'scizor', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 14, moveId: 'wing_attack' },
      { level: 22, moveId: 'false_swipe' },
      { level: 28, moveId: 'aerial_ace' },
      { level: 34, moveId: 'x_scissor' },
    ],
    primaryColor: '#4ade80', secondaryColor: '#fef9c3', accentColor: '#16a34a',
  },
  {
    id: 212, slug: 'scizor', name: 'Scizor', generation: 2, region: 'Johto', isStarter: false,
    types: ['bug', 'steel'], baseStats: { hp: 70, atk: 130, def: 100, spa: 55, spd: 80, spe: 65 },
    baseExp: 175, catchRate: 25, growthGroup: 'medium-fast', evYield: { atk: 2 }, femaleRatio: 0.5,
    heightM: 1.8, weightKg: 118.0, stage: 2, family: 'scyther', evolvesFrom: 'scyther',
    learnset: [
      { level: 1, moveId: 'bullet_punch' },
      { level: 26, moveId: 'false_swipe' },
      { level: 34, moveId: 'x_scissor' },
      { level: 40, moveId: 'iron_head' },
    ],
    primaryColor: '#dc2626', secondaryColor: '#1e293b', accentColor: '#facc15',
  },

  // 22. Sneasel -> Weavile (Route 216 / Lake Acuity / Candice)
  {
    id: 215, slug: 'sneasel', name: 'Sneasel', generation: 2, region: 'Johto', isStarter: false,
    types: ['dark', 'ice'], baseStats: { hp: 55, atk: 95, def: 55, spa: 35, spd: 75, spe: 115 },
    baseExp: 86, catchRate: 60, growthGroup: 'medium-slow', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.9, weightKg: 28.0, stage: 1, family: 'sneasel', evolution: { toSlug: 'weavile', stone: 'ice_stone' },
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 18, moveId: 'ice_shard' },
      { level: 28, moveId: 'slash' },
      { level: 35, moveId: 'ice_punch' },
      { level: 40, moveId: 'night_slash' },
    ],
    primaryColor: '#1e293b', secondaryColor: '#ef4444', accentColor: '#facc15',
  },
  {
    id: 461, slug: 'weavile', name: 'Weavile', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['dark', 'ice'], baseStats: { hp: 70, atk: 120, def: 65, spa: 45, spd: 85, spe: 125 },
    baseExp: 179, catchRate: 45, growthGroup: 'medium-slow', evYield: { atk: 1, spe: 1 }, femaleRatio: 0.5,
    heightM: 1.1, weightKg: 34.0, stage: 2, family: 'sneasel', evolvesFrom: 'sneasel',
    learnset: [
      { level: 1, moveId: 'ice_shard' },
      { level: 34, moveId: 'ice_punch' },
      { level: 40, moveId: 'night_slash' },
      { level: 46, moveId: 'icicle_crash' },
    ],
    primaryColor: '#0f172a', secondaryColor: '#dc2626', accentColor: '#facc15',
  },

  // 23. Snover -> Abomasnow (Route 216 / Lake Acuity / Candice Ace!)
  {
    id: 459, slug: 'snover', name: 'Snover', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['grass', 'ice'], baseStats: { hp: 60, atk: 62, def: 50, spa: 62, spd: 60, spe: 40 },
    baseExp: 67, catchRate: 120, growthGroup: 'slow', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 1.0, weightKg: 50.5, stage: 1, family: 'snover', evolution: { toSlug: 'abomasnow', level: 40 },
    learnset: [
      { level: 1, moveId: 'powder_snow' },
      { level: 15, moveId: 'razor_leaf' },
      { level: 24, moveId: 'icy_wind' },
      { level: 32, moveId: 'ice_shard' },
      { level: 38, moveId: 'energy_ball' },
    ],
    primaryColor: '#f8fafc', secondaryColor: '#22c55e', accentColor: '#92400e',
  },
  {
    id: 460, slug: 'abomasnow', name: 'Abomasnow', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['grass', 'ice'], baseStats: { hp: 90, atk: 92, def: 75, spa: 92, spd: 85, spe: 60 },
    baseExp: 173, catchRate: 60, growthGroup: 'slow', evYield: { atk: 1, spa: 1 }, femaleRatio: 0.5,
    heightM: 2.2, weightKg: 135.5, stage: 2, family: 'snover', evolvesFrom: 'snover',
    learnset: [
      { level: 1, moveId: 'ice_shard' },
      { level: 36, moveId: 'energy_ball' },
      { level: 40, moveId: 'avalanche' },
      { level: 45, moveId: 'blizzard' },
    ],
    primaryColor: '#f1f5f9', secondaryColor: '#16a34a', accentColor: '#7c3aed',
  },

  // 24. Swinub -> Piloswine -> Mamoswine (Route 216 / Lake Acuity / Candice)
  {
    id: 220, slug: 'swinub', name: 'Swinub', generation: 2, region: 'Johto', isStarter: false,
    types: ['ice', 'ground'], baseStats: { hp: 50, atk: 50, def: 40, spa: 30, spd: 30, spe: 50 },
    baseExp: 50, catchRate: 225, growthGroup: 'slow', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 0.4, weightKg: 6.5, stage: 1, family: 'swinub', evolution: { toSlug: 'piloswine', level: 33 },
    learnset: [
      { level: 1, moveId: 'powder_snow' },
      { level: 14, moveId: 'mud_bomb' },
      { level: 22, moveId: 'ice_shard' },
      { level: 30, moveId: 'avalanche' },
    ],
    primaryColor: '#92400e', secondaryColor: '#78350f', accentColor: '#f472b6',
  },
  {
    id: 221, slug: 'piloswine', name: 'Piloswine', generation: 2, region: 'Johto', isStarter: false,
    types: ['ice', 'ground'], baseStats: { hp: 100, atk: 100, def: 80, spa: 60, spd: 60, spe: 50 },
    baseExp: 158, catchRate: 75, growthGroup: 'slow', evYield: { hp: 1, atk: 1 }, femaleRatio: 0.5,
    heightM: 1.1, weightKg: 55.8, stage: 2, family: 'swinub', evolvesFrom: 'swinub', evolution: { toSlug: 'mamoswine', level: 44 },
    learnset: [
      { level: 1, moveId: 'ice_shard' },
      { level: 33, moveId: 'avalanche' },
      { level: 38, moveId: 'earthquake' },
      { level: 43, moveId: 'ancient_power' },
    ],
    primaryColor: '#a16207', secondaryColor: '#713f12', accentColor: '#f8fafc',
  },
  {
    id: 473, slug: 'mamoswine', name: 'Mamoswine', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ice', 'ground'], baseStats: { hp: 110, atk: 130, def: 80, spa: 70, spd: 60, spe: 80 },
    baseExp: 239, catchRate: 50, growthGroup: 'slow', evYield: { atk: 3 }, femaleRatio: 0.5,
    heightM: 2.5, weightKg: 291.0, stage: 3, family: 'swinub', evolvesFrom: 'piloswine',
    learnset: [
      { level: 1, moveId: 'ice_shard' },
      { level: 38, moveId: 'earthquake' },
      { level: 44, moveId: 'icicle_crash' },
      { level: 50, moveId: 'blizzard' },
    ],
    primaryColor: '#78350f', secondaryColor: '#38bdf8', accentColor: '#f8fafc',
  },

  // 25. Snorunt -> Froslass (Lake Acuity / Candice)
  {
    id: 361, slug: 'snorunt', name: 'Snorunt', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['ice'], baseStats: { hp: 50, atk: 50, def: 50, spa: 50, spd: 50, spe: 50 },
    baseExp: 60, catchRate: 190, growthGroup: 'medium-fast', evYield: { hp: 1 }, femaleRatio: 0.5,
    heightM: 0.7, weightKg: 16.8, stage: 1, family: 'snorunt', evolution: { toSlug: 'froslass', stone: 'ice_stone' },
    learnset: [
      { level: 1, moveId: 'powder_snow' },
      { level: 16, moveId: 'icy_wind' },
      { level: 26, moveId: 'bite' },
      { level: 34, moveId: 'ice_beam' },
    ],
    primaryColor: '#facc15', secondaryColor: '#1e293b', accentColor: '#ea580c',
  },
  {
    id: 478, slug: 'froslass', name: 'Froslass', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['ice', 'ghost'], baseStats: { hp: 70, atk: 80, def: 70, spa: 80, spd: 70, spe: 110 },
    baseExp: 168, catchRate: 75, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 1.0,
    heightM: 1.3, weightKg: 26.6, stage: 2, family: 'snorunt', evolvesFrom: 'snorunt',
    learnset: [
      { level: 1, moveId: 'icy_wind' },
      { level: 34, moveId: 'shadow_ball' },
      { level: 40, moveId: 'ice_beam' },
      { level: 45, moveId: 'blizzard' },
    ],
    primaryColor: '#f8fafc', secondaryColor: '#38bdf8', accentColor: '#e11d48',
  },

  // 26. Electabuzz -> Electivire (Route 222 / Volkner Ace!)
  {
    id: 125, slug: 'electabuzz', name: 'Electabuzz', generation: 1, region: 'Kanto', isStarter: false,
    types: ['electric'], baseStats: { hp: 65, atk: 83, def: 57, spa: 95, spd: 85, spe: 105 },
    baseExp: 172, catchRate: 45, growthGroup: 'medium-fast', evYield: { spe: 2 }, femaleRatio: 0.25,
    heightM: 1.1, weightKg: 30.0, stage: 1, family: 'electabuzz', evolution: { toSlug: 'electivire', stone: 'link_stone' },
    learnset: [
      { level: 1, moveId: 'quick_attack' },
      { level: 22, moveId: 'shock_wave' in EXTRA_MOVES_EXT ? 'charge_beam' : 'charge_beam' },
      { level: 32, moveId: 'thunder_punch' },
      { level: 40, moveId: 'discharge' },
      { level: 46, moveId: 'thunderbolt' },
    ],
    primaryColor: '#facc15', secondaryColor: '#18181b', accentColor: '#fef08a',
  },
  {
    id: 466, slug: 'electivire', name: 'Electivire', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['electric'], baseStats: { hp: 75, atk: 123, def: 67, spa: 95, spd: 85, spe: 95 },
    baseExp: 243, catchRate: 30, growthGroup: 'medium-fast', evYield: { atk: 3 }, femaleRatio: 0.25,
    heightM: 1.8, weightKg: 138.6, stage: 2, family: 'electabuzz', evolvesFrom: 'electabuzz',
    learnset: [
      { level: 1, moveId: 'thunder_punch' },
      { level: 38, moveId: 'brick_break' },
      { level: 44, moveId: 'wild_charge' },
      { level: 50, moveId: 'thunder' },
    ],
    primaryColor: '#eab308', secondaryColor: '#18181b', accentColor: '#ef4444',
  },

  // 27. Wingull -> Pelipper (Route 218 / Route 222)
  {
    id: 278, slug: 'wingull', name: 'Wingull', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['water', 'flying'], baseStats: { hp: 40, atk: 30, def: 30, spa: 55, spd: 30, spe: 85 },
    baseExp: 54, catchRate: 190, growthGroup: 'medium-fast', evYield: { spe: 1 }, femaleRatio: 0.5,
    heightM: 0.6, weightKg: 9.5, stage: 1, family: 'wingull', evolution: { toSlug: 'pelipper', level: 25 },
    learnset: [
      { level: 1, moveId: 'water_gun' },
      { level: 12, moveId: 'wing_attack' },
      { level: 19, moveId: 'water_pulse' },
      { level: 24, moveId: 'air_slash' },
    ],
    primaryColor: '#f8fafc', secondaryColor: '#38bdf8', accentColor: '#f59e0b',
  },
  {
    id: 279, slug: 'pelipper', name: 'Pelipper', generation: 3, region: 'Hoenn', isStarter: false,
    types: ['water', 'flying'], baseStats: { hp: 60, atk: 50, def: 100, spa: 95, spd: 70, spe: 65 },
    baseExp: 154, catchRate: 45, growthGroup: 'medium-fast', evYield: { def: 2 }, femaleRatio: 0.5,
    heightM: 1.2, weightKg: 28.0, stage: 2, family: 'wingull', evolvesFrom: 'wingull',
    learnset: [
      { level: 1, moveId: 'water_pulse' },
      { level: 28, moveId: 'air_slash' },
      { level: 36, moveId: 'scald' },
      { level: 44, moveId: 'hydro_pump' },
    ],
    primaryColor: '#f8fafc', secondaryColor: '#0284c7', accentColor: '#facc15',
  },

  // 28. Chatot (Route 218 / Route 222)
  {
    id: 441, slug: 'chatot', name: 'Chatot', generation: 4, region: 'Sinnoh', isStarter: false,
    types: ['normal', 'flying'], baseStats: { hp: 76, atk: 65, def: 45, spa: 92, spd: 42, spe: 91 },
    baseExp: 144, catchRate: 30, growthGroup: 'medium-slow', evYield: { atk: 1 }, femaleRatio: 0.5,
    heightM: 0.5, weightKg: 1.9, stage: 2, family: 'chatot',
    learnset: [
      { level: 1, moveId: 'peck' },
      { level: 20, moveId: 'chatter' },
      { level: 32, moveId: 'hyper_voice' },
      { level: 42, moveId: 'air_slash' },
    ],
    primaryColor: '#1e293b', secondaryColor: '#38bdf8', accentColor: '#facc15',
  },
];
