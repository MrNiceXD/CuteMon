import { SPECIES_BY_SLUG, SPECIES_LIST } from './data';
import { RngFn } from './mechanics';
import {
  GymDef,
  PokemonSpecies,
  PokemonType,
  RouteDef,
  RouteProgressState,
  TrainerBattleDef,
  TrainerPokemonSpec,
} from './types';

export const POKEMON_CENTER_ROUTE_ID = 'sinnoh_pokemon_center';
export const STARTER_SANCTUARY_ROUTE_ID = 'sinnoh_starter_sanctuary';

export const POKEMON_CENTER_ROUTE: RouteDef = {
  id: POKEMON_CENTER_ROUTE_ID,
  order: 0,
  regionId: 'sinnoh',
  regionName: 'Sinnoh',
  name: 'Centro Pokémon',
  subtitle: 'Enfermaria Gratuita & Praça dos Treinadores',
  biome: 'pokecenter',
  mapSeed: 4000,
  minLevel: 1,
  maxLevel: 1,
  isSafeZone: true,
  encounters: [],
  challenge: {
    defeatWildCount: 0,
    catchWildCount: 0,
    trainer: {
      id: 'trainer_pokecenter_none',
      kind: 'route_trainer',
      name: 'Enfermeira Joy',
      title: 'Centro Pokémon',
      quote: 'Bem-vindo ao Centro Pokémon! Seus Pokémon estão em segurança aqui.',
      victoryQuote: 'Sua equipe está 100% restaurada!',
      rewardGold: 0,
      routeId: POKEMON_CENTER_ROUTE_ID,
      team: [],
    },
  },
};

// Authentic Full Sinnoh Journey Progression (All 8 Official Sinnoh Gyms & 21 Routes):
// Route 201 -> 202 -> 203 -> Oreburgh Gate -> [1º Ginásio: Roark]
// -> Route 204 -> Floaroma Town -> Valley Windworks -> Eterna Forest -> [2º Ginásio: Gardenia]
// -> Route 206 -> Mt. Coronet Sul -> Route 215 -> [3º Ginásio: Maylene]
// -> Route 214 -> Great Marsh -> [4º Ginásio: Crasher Wake]
// -> Route 212 -> Lost Tower -> [5º Ginásio: Fantina]
// -> Route 218 -> Iron Island -> [6º Ginásio: Byron]
// -> Route 216 -> Lake Acuity -> [7º Ginásio: Candice]
// -> Mt. Coronet Pico -> Route 222 -> [8º Ginásio: Volkner]
export const SINNOH_ROUTES: RouteDef[] = [
  {
    id: 'sinnoh_route_201',
    order: 1,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 201',
    subtitle: 'Prados de Twinleaf',
    biome: 'meadow',
    mapSeed: 4201,
    minLevel: 2,
    maxLevel: 4,
    encounters: [
      { slug: 'starly', weight: 50, minLevel: 2, maxLevel: 4 },
      { slug: 'bidoof', weight: 50, minLevel: 2, maxLevel: 4 },
    ],
    challenge: {
      defeatWildCount: 5,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r201_lucas',
        kind: 'route_trainer',
        name: 'Barry',
        title: 'Jovem Rival',
        quote: 'Ei! Antes de avançar para a Rota 202, vamos testar o seu inicial!',
        victoryQuote: 'Uau! Você já domina bem o ritmo de Sinnoh. A Rota 202 está aberta!',
        rewardGold: 25,
        routeId: 'sinnoh_route_201',
        team: [
          { speciesSlug: 'starly', level: 4 },
          { speciesSlug: 'bidoof', level: 4 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_route_202',
  },
  {
    id: 'sinnoh_route_202',
    order: 2,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 202',
    subtitle: 'Caminho para Jubilife',
    biome: 'meadow',
    mapSeed: 4202,
    minLevel: 3,
    maxLevel: 6,
    encounters: [
      { slug: 'starly', weight: 32, minLevel: 3, maxLevel: 5 },
      { slug: 'bidoof', weight: 28, minLevel: 3, maxLevel: 5 },
      { slug: 'shinx', weight: 26, minLevel: 4, maxLevel: 6 },
      { slug: 'kricketot', weight: 14, minLevel: 3, maxLevel: 5 },
    ],
    challenge: {
      defeatWildCount: 6,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r202_tristan',
        kind: 'route_trainer',
        name: 'Tristan',
        title: 'Jovem',
        quote: 'Meu Shinx e meu Starly treinam aqui todo dia. Mostre sua força!',
        victoryQuote: 'Mandou muito bem! Siga em frente para a Rota 203 rumo a Oreburgh.',
        rewardGold: 35,
        routeId: 'sinnoh_route_202',
        team: [
          { speciesSlug: 'starly', level: 5 },
          { speciesSlug: 'shinx', level: 6 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_route_203',
  },
  {
    id: 'sinnoh_route_203',
    order: 3,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 203',
    subtitle: 'Colinas de Oreburgh',
    biome: 'hills',
    weather: 'sun',
    mapSeed: 4203,
    minLevel: 5,
    maxLevel: 8,
    encounters: [
      { slug: 'starly', weight: 26, minLevel: 5, maxLevel: 7 },
      { slug: 'shinx', weight: 26, minLevel: 5, maxLevel: 8 },
      { slug: 'zubat', weight: 22, minLevel: 5, maxLevel: 7 },
      { slug: 'abra', weight: 14, minLevel: 5, maxLevel: 7 },
      { slug: 'kricketot', weight: 12, minLevel: 5, maxLevel: 7 },
    ],
    challenge: {
      defeatWildCount: 7,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r203_dallas',
        kind: 'route_trainer',
        name: 'Dallas',
        title: 'Escoteiro',
        quote: 'Logo adiante fica a caverna Oreburgh Gate! Vença minha equipe para passar!',
        victoryQuote: 'Excelente! A entrada de Oreburgh Gate está liberada para você.',
        rewardGold: 50,
        routeId: 'sinnoh_route_203',
        team: [
          { speciesSlug: 'shinx', level: 7 },
          { speciesSlug: 'abra', level: 7 },
          { speciesSlug: 'starly', level: 8 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_oreburgh_gate',
  },
  {
    id: 'sinnoh_oreburgh_gate',
    order: 4,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Oreburgh Gate',
    subtitle: 'Caverna do Mt. Coronet',
    biome: 'cave',
    weather: 'sandstorm',
    mapSeed: 4204,
    minLevel: 7,
    maxLevel: 11,
    encounters: [
      { slug: 'geodude', weight: 38, minLevel: 7, maxLevel: 11 },
      { slug: 'zubat', weight: 36, minLevel: 7, maxLevel: 10 },
      { slug: 'psyduck', weight: 26, minLevel: 8, maxLevel: 11 },
    ],
    challenge: {
      defeatWildCount: 8,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_gate_curtis',
        kind: 'route_trainer',
        name: 'Curtis',
        title: 'Montanhista',
        quote: 'Quem quer encarar o Líder Roark precisa primeiro aguentar a caverna!',
        victoryQuote: 'Impressionante! O 1º Ginásio de Sinnoh em Oreburgh está pronto para você!',
        rewardGold: 65,
        routeId: 'sinnoh_oreburgh_gate',
        team: [
          { speciesSlug: 'geodude', level: 9 },
          { speciesSlug: 'zubat', level: 9 },
          { speciesSlug: 'psyduck', level: 10 },
        ],
      },
    },
    unlocksGymId: 'gym_oreburgh',
  },
  {
    id: 'sinnoh_route_204',
    order: 5,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 204',
    subtitle: 'Trilha Norte de Jubilife',
    biome: 'meadow',
    mapSeed: 4205,
    minLevel: 9,
    maxLevel: 13,
    encounters: [
      { slug: 'budew', weight: 32, minLevel: 9, maxLevel: 12 },
      { slug: 'starly', weight: 24, minLevel: 9, maxLevel: 12 },
      { slug: 'bidoof', weight: 22, minLevel: 9, maxLevel: 12 },
      { slug: 'shinx', weight: 22, minLevel: 10, maxLevel: 13 },
    ],
    challenge: {
      defeatWildCount: 8,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r204_sarah',
        kind: 'route_trainer',
        name: 'Sarah',
        title: 'Aromaterapeuta',
        quote: 'Com a Insígnia do Carvão você chegou até aqui! Consegue vencer meu time?',
        victoryQuote: 'Que batalha perfumada! Floaroma Town logo adiante vai encantar você.',
        rewardGold: 80,
        routeId: 'sinnoh_route_204',
        team: [
          { speciesSlug: 'budew', level: 11 },
          { speciesSlug: 'shinx', level: 12 },
          { speciesSlug: 'starly', level: 12 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_floaroma_town',
  },
  {
    id: 'sinnoh_floaroma_town',
    order: 6,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Floaroma Town',
    subtitle: 'Prado das Flores & Árvores de Mel',
    biome: 'floaroma',
    mapSeed: 4206,
    minLevel: 11,
    maxLevel: 15,
    encounters: [
      { slug: 'cherubi', weight: 28, minLevel: 11, maxLevel: 14 },
      { slug: 'combee', weight: 26, minLevel: 11, maxLevel: 14 },
      { slug: 'budew', weight: 26, minLevel: 12, maxLevel: 15 },
      { slug: 'buneary', weight: 20, minLevel: 11, maxLevel: 15 },
    ],
    challenge: {
      defeatWildCount: 8,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_floaroma_claire',
        kind: 'route_trainer',
        name: 'Claire',
        title: 'Florista',
        quote: 'Os Pokémon das flores de Floaroma são mais fortes do que parecem!',
        victoryQuote: 'Incrível! Siga para leste até a Valley Windworks!',
        rewardGold: 95,
        routeId: 'sinnoh_floaroma_town',
        team: [
          { speciesSlug: 'cherubi', level: 13 },
          { speciesSlug: 'combee', level: 13 },
          { speciesSlug: 'buneary', level: 14 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_valley_windworks',
  },
  {
    id: 'sinnoh_valley_windworks',
    order: 7,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Valley Windworks',
    subtitle: 'Usina Eólica do Vale',
    biome: 'windworks',
    mapSeed: 4207,
    minLevel: 13,
    maxLevel: 17,
    encounters: [
      { slug: 'buizel', weight: 30, minLevel: 13, maxLevel: 16 },
      { slug: 'shellos', weight: 28, minLevel: 13, maxLevel: 16 },
      { slug: 'pachirisu', weight: 24, minLevel: 14, maxLevel: 17 },
      { slug: 'drifloon', weight: 18, minLevel: 14, maxLevel: 17 },
    ],
    challenge: {
      defeatWildCount: 9,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_windworks_mars',
        kind: 'route_trainer',
        name: 'Comandante Mars',
        title: 'Equipe Galáctica',
        quote: 'A energia desta usina pertence à Equipe Galáctica! Não atrapalhe nossos planos!',
        victoryQuote: 'Grr! Retirada imediata! O caminho para Eterna Forest está livre.',
        rewardGold: 120,
        routeId: 'sinnoh_valley_windworks',
        team: [
          { speciesSlug: 'zubat', level: 15 },
          { speciesSlug: 'buizel', level: 16 },
          { speciesSlug: 'drifloon', level: 17 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_eterna_forest',
  },
  {
    id: 'sinnoh_eterna_forest',
    order: 8,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Eterna Forest',
    subtitle: 'Bosque Ancestral de Eterna',
    biome: 'forest',
    mapSeed: 4208,
    minLevel: 15,
    maxLevel: 19,
    encounters: [
      { slug: 'budew', weight: 24, minLevel: 15, maxLevel: 18 },
      { slug: 'wurmple', weight: 20, minLevel: 15, maxLevel: 17 },
      { slug: 'buneary', weight: 20, minLevel: 15, maxLevel: 18 },
      { slug: 'gastly', weight: 20, minLevel: 16, maxLevel: 19 },
      { slug: 'murkrow', weight: 16, minLevel: 16, maxLevel: 19 },
    ],
    challenge: {
      defeatWildCount: 10,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_eterna_cheryl',
        kind: 'route_trainer',
        name: 'Cheryl',
        title: 'Guardiã da Floresta',
        quote: 'Antes de enfrentar a Líder Gardenia, vamos travar uma batalha digna da floresta!',
        victoryQuote: 'Brilhante! O 2º Ginásio de Sinnoh em Eterna City aguarda você!',
        rewardGold: 140,
        routeId: 'sinnoh_eterna_forest',
        team: [
          { speciesSlug: 'beautifly', level: 17 },
          { speciesSlug: 'roselia', level: 18 },
          { speciesSlug: 'murkrow', level: 18 },
        ],
      },
    },
    unlocksGymId: 'gym_eterna',
  },
  // --- GYM 2 -> GYM 3 (Veilstone City · Maylene) ---
  {
    id: 'sinnoh_route_206',
    order: 9,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 206',
    subtitle: 'Ciclovia & Wayward Cave',
    biome: 'hills',
    weather: 'sun',
    mapSeed: 4209,
    minLevel: 19,
    maxLevel: 23,
    encounters: [
      { slug: 'ponyta', weight: 26, minLevel: 19, maxLevel: 22 },
      { slug: 'machop', weight: 24, minLevel: 19, maxLevel: 22 },
      { slug: 'bronzor', weight: 22, minLevel: 20, maxLevel: 23 },
      { slug: 'kricketune', weight: 16, minLevel: 19, maxLevel: 22 },
      { slug: 'gible', weight: 12, minLevel: 20, maxLevel: 23 },
    ],
    challenge: {
      defeatWildCount: 10,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r206_axel',
        kind: 'route_trainer',
        name: 'Axel',
        title: 'Ciclista',
        quote: 'Na Ciclovia da Rota 206 só passa quem acompanha a nossa velocidade!',
        victoryQuote: 'Mandou demais! A trilha sul do Mt. Coronet está liberada.',
        rewardGold: 165,
        routeId: 'sinnoh_route_206',
        team: [
          { speciesSlug: 'ponyta', level: 21 },
          { speciesSlug: 'staravia', level: 22 },
          { speciesSlug: 'machop', level: 22 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_mt_coronet_south',
  },
  {
    id: 'sinnoh_mt_coronet_south',
    order: 10,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Mt. Coronet Sul',
    subtitle: 'Túnel Central da Montanha',
    biome: 'cave',
    weather: 'sandstorm',
    mapSeed: 4210,
    minLevel: 22,
    maxLevel: 26,
    encounters: [
      { slug: 'meditite', weight: 28, minLevel: 22, maxLevel: 25 },
      { slug: 'machop', weight: 24, minLevel: 22, maxLevel: 25 },
      { slug: 'bronzor', weight: 22, minLevel: 23, maxLevel: 26 },
      { slug: 'graveler', weight: 16, minLevel: 23, maxLevel: 26 },
      { slug: 'golbat', weight: 10, minLevel: 23, maxLevel: 26 },
    ],
    challenge: {
      defeatWildCount: 10,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_coronet_s_bruno',
        kind: 'route_trainer',
        name: 'Gideon',
        title: 'Alpinista',
        quote: 'Atravessar o coração do Mt. Coronet exige uma equipe de ferro!',
        victoryQuote: 'Você venceu a montanha! A Rota 215 até Veilstone aguarda!',
        rewardGold: 190,
        routeId: 'sinnoh_mt_coronet_south',
        team: [
          { speciesSlug: 'bronzor', level: 24 },
          { speciesSlug: 'graveler', level: 25 },
          { speciesSlug: 'meditite', level: 25 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_route_215',
  },
  {
    id: 'sinnoh_route_215',
    order: 11,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 215',
    subtitle: 'Trilha Chuvosa de Veilstone',
    biome: 'forest',
    weather: 'rain',
    mapSeed: 4211,
    minLevel: 24,
    maxLevel: 28,
    encounters: [
      { slug: 'meditite', weight: 24, minLevel: 24, maxLevel: 27 },
      { slug: 'kadabra', weight: 22, minLevel: 24, maxLevel: 27 },
      { slug: 'scyther', weight: 20, minLevel: 25, maxLevel: 28 },
      { slug: 'ponyta', weight: 20, minLevel: 24, maxLevel: 27 },
      { slug: 'riolu', weight: 14, minLevel: 25, maxLevel: 28 },
    ],
    challenge: {
      defeatWildCount: 11,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r215_kyle',
        kind: 'route_trainer',
        name: 'Kenji',
        title: 'Faixa Preta',
        quote: 'Treino sob a chuva para desafiar a Líder Maylene! Teste seus punhos comigo!',
        victoryQuote: 'Espírito inabalável! O 3º Ginásio de Sinnoh em Veilstone está aberto!',
        rewardGold: 220,
        routeId: 'sinnoh_route_215',
        team: [
          { speciesSlug: 'machoke', level: 26 },
          { speciesSlug: 'scyther', level: 27 },
          { speciesSlug: 'meditite', level: 27 },
        ],
      },
    },
    unlocksGymId: 'gym_veilstone',
  },
  // --- GYM 3 -> GYM 4 (Pastoria City · Crasher Wake) ---
  {
    id: 'sinnoh_route_214',
    order: 12,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 214',
    subtitle: 'Encosta das Ruínas & Desfiladeiro',
    biome: 'hills',
    weather: 'sandstorm',
    mapSeed: 4212,
    minLevel: 26,
    maxLevel: 30,
    encounters: [
      { slug: 'houndour', weight: 26, minLevel: 26, maxLevel: 29 },
      { slug: 'rhyhorn', weight: 26, minLevel: 26, maxLevel: 30 },
      { slug: 'hippopotas', weight: 24, minLevel: 27, maxLevel: 30 },
      { slug: 'ponyta', weight: 24, minLevel: 26, maxLevel: 29 },
    ],
    challenge: {
      defeatWildCount: 11,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r214_dario',
        kind: 'route_trainer',
        name: 'Dario',
        title: 'Colecionador de Ruínas',
        quote: 'Entre estas encostas vivem Pokémon ferozes! Vamos medir forças!',
        victoryQuote: 'Excelente! Siga para o sul rumo ao lendário Great Marsh!',
        rewardGold: 250,
        routeId: 'sinnoh_route_214',
        team: [
          { speciesSlug: 'houndoom', level: 28 },
          { speciesSlug: 'rhyhorn', level: 29 },
          { speciesSlug: 'hippopotas', level: 29 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_great_marsh',
  },
  {
    id: 'sinnoh_great_marsh',
    order: 13,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Great Marsh',
    subtitle: 'Pântano Selvagem de Pastoria',
    biome: 'marsh',
    weather: 'rain',
    mapSeed: 4213,
    minLevel: 28,
    maxLevel: 32,
    encounters: [
      { slug: 'croagunk', weight: 24, minLevel: 28, maxLevel: 31 },
      { slug: 'skorupi', weight: 22, minLevel: 28, maxLevel: 32 },
      { slug: 'quagsire', weight: 22, minLevel: 29, maxLevel: 32 },
      { slug: 'marill', weight: 16, minLevel: 28, maxLevel: 31 },
      { slug: 'magikarp', weight: 16, minLevel: 28, maxLevel: 31 },
    ],
    challenge: {
      defeatWildCount: 12,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_marsh_wade',
        kind: 'route_trainer',
        name: 'Wade',
        title: 'Guarda do Pântano',
        quote: 'Antes de encarar a onda do Crasher Wake, prove que sobrevive ao pântano!',
        victoryQuote: 'Fantástico! O 4º Ginásio de Sinnoh em Pastoria City espera você!',
        rewardGold: 280,
        routeId: 'sinnoh_great_marsh',
        team: [
          { speciesSlug: 'croagunk', level: 30 },
          { speciesSlug: 'quagsire', level: 31 },
          { speciesSlug: 'floatzel', level: 32 },
        ],
      },
    },
    unlocksGymId: 'gym_pastoria',
  },
  // --- GYM 4 -> GYM 5 (Hearthome City · Fantina) ---
  {
    id: 'sinnoh_route_212',
    order: 14,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 212',
    subtitle: 'Bosque Úmido & Mansão Pokémon',
    biome: 'marsh',
    weather: 'rain',
    mapSeed: 4214,
    minLevel: 30,
    maxLevel: 34,
    encounters: [
      { slug: 'wooper', weight: 20, minLevel: 30, maxLevel: 33 },
      { slug: 'croagunk', weight: 24, minLevel: 30, maxLevel: 34 },
      { slug: 'roselia', weight: 22, minLevel: 31, maxLevel: 34 },
      { slug: 'azumarill', weight: 20, minLevel: 31, maxLevel: 34 },
      { slug: 'rotom', weight: 14, minLevel: 31, maxLevel: 34 },
    ],
    challenge: {
      defeatWildCount: 12,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r212_celeste',
        kind: 'route_trainer',
        name: 'Celeste',
        title: 'Aristocrata',
        quote: 'A Mansão Pokémon só recebe treinadores elegantes e poderosos!',
        victoryQuote: 'Que refinamento! O caminho para a misteriosa Lost Tower está aberto.',
        rewardGold: 310,
        routeId: 'sinnoh_route_212',
        team: [
          { speciesSlug: 'roselia', level: 32 },
          { speciesSlug: 'azumarill', level: 33 },
          { speciesSlug: 'toxicroak', level: 33 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_lost_tower',
  },
  {
    id: 'sinnoh_lost_tower',
    order: 15,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Lost Tower',
    subtitle: 'Rota 209 & Torre Espectral',
    biome: 'forest',
    mapSeed: 4215,
    minLevel: 32,
    maxLevel: 36,
    encounters: [
      { slug: 'misdreavus', weight: 26, minLevel: 32, maxLevel: 35 },
      { slug: 'duskull', weight: 26, minLevel: 32, maxLevel: 35 },
      { slug: 'haunter', weight: 22, minLevel: 33, maxLevel: 36 },
      { slug: 'drifblim', weight: 16, minLevel: 33, maxLevel: 36 },
      { slug: 'spiritomb', weight: 10, minLevel: 34, maxLevel: 36 },
    ],
    challenge: {
      defeatWildCount: 12,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_tower_mira',
        kind: 'route_trainer',
        name: 'Helena',
        title: 'Médium',
        quote: 'Os espíritos da Lost Tower sussurram que você deseja desafiar Fantina!',
        victoryQuote: 'As sombras se curvam! O 5º Ginásio de Sinnoh em Hearthome City está liberado!',
        rewardGold: 340,
        routeId: 'sinnoh_lost_tower',
        team: [
          { speciesSlug: 'haunter', level: 34 },
          { speciesSlug: 'misdreavus', level: 35 },
          { speciesSlug: 'spiritomb', level: 35 },
        ],
      },
    },
    unlocksGymId: 'gym_hearthome',
  },
  // --- GYM 5 -> GYM 6 (Canalave City · Byron) ---
  {
    id: 'sinnoh_route_218',
    order: 16,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 218',
    subtitle: 'Canal Marítimo de Canalave',
    biome: 'coast',
    weather: 'rain',
    mapSeed: 4216,
    minLevel: 35,
    maxLevel: 38,
    encounters: [
      { slug: 'floatzel', weight: 24, minLevel: 35, maxLevel: 38 },
      { slug: 'gastrodon', weight: 22, minLevel: 35, maxLevel: 38 },
      { slug: 'wingull', weight: 20, minLevel: 35, maxLevel: 37 },
      { slug: 'magnemite', weight: 18, minLevel: 35, maxLevel: 38 },
      { slug: 'chatot', weight: 16, minLevel: 36, maxLevel: 38 },
    ],
    challenge: {
      defeatWildCount: 12,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r218_marcus',
        kind: 'route_trainer',
        name: 'Marcus',
        title: 'Marinheiro',
        quote: 'As águas do canal oeste testam os melhores treinadores de Sinnoh!',
        victoryQuote: 'Mar calmo para você! O barco para Iron Island está pronto!',
        rewardGold: 380,
        routeId: 'sinnoh_route_218',
        team: [
          { speciesSlug: 'pelipper', level: 36 },
          { speciesSlug: 'gastrodon', level: 37 },
          { speciesSlug: 'magneton', level: 37 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_iron_island',
  },
  {
    id: 'sinnoh_iron_island',
    order: 17,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Iron Island',
    subtitle: 'Minas de Aço & Caverna de Riley',
    biome: 'cave',
    mapSeed: 4217,
    minLevel: 37,
    maxLevel: 40,
    encounters: [
      { slug: 'shieldon', weight: 24, minLevel: 37, maxLevel: 40 },
      { slug: 'magneton', weight: 22, minLevel: 37, maxLevel: 40 },
      { slug: 'steelix', weight: 20, minLevel: 38, maxLevel: 40 },
      { slug: 'graveler', weight: 18, minLevel: 37, maxLevel: 39 },
      { slug: 'riolu', weight: 16, minLevel: 37, maxLevel: 40 },
    ],
    challenge: {
      defeatWildCount: 13,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_iron_riley',
        kind: 'route_trainer',
        name: 'Riley',
        title: 'Guardião da Aura',
        quote: 'Sua aura é forte! Lute comigo nas minas antes de desafiar Byron!',
        victoryQuote: 'Aura pura! O 6º Ginásio de Sinnoh em Canalave City aguarda você!',
        rewardGold: 420,
        routeId: 'sinnoh_iron_island',
        team: [
          { speciesSlug: 'steelix', level: 38 },
          { speciesSlug: 'scizor', level: 39 },
          { speciesSlug: 'lucario', level: 40 },
        ],
      },
    },
    unlocksGymId: 'gym_canalave',
  },
  // --- GYM 6 -> GYM 7 (Snowpoint City · Candice) ---
  {
    id: 'sinnoh_route_216',
    order: 18,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 216',
    subtitle: 'Nevasca da Encosta Norte',
    biome: 'snow',
    weather: 'hail',
    mapSeed: 4218,
    minLevel: 39,
    maxLevel: 43,
    encounters: [
      { slug: 'sneasel', weight: 26, minLevel: 39, maxLevel: 42 },
      { slug: 'snover', weight: 26, minLevel: 39, maxLevel: 43 },
      { slug: 'swinub', weight: 24, minLevel: 39, maxLevel: 42 },
      { slug: 'medicham', weight: 24, minLevel: 40, maxLevel: 43 },
    ],
    challenge: {
      defeatWildCount: 13,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r216_freya',
        kind: 'route_trainer',
        name: 'Freya',
        title: 'Esquiadora',
        quote: 'O frio da Rota 216 congela quem não está preparado!',
        victoryQuote: 'Que calor em batalha! A trilha glacial até Lake Acuity está aberta!',
        rewardGold: 460,
        routeId: 'sinnoh_route_216',
        team: [
          { speciesSlug: 'sneasel', level: 41 },
          { speciesSlug: 'piloswine', level: 41 },
          { speciesSlug: 'abomasnow', level: 42 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_lake_acuity',
  },
  {
    id: 'sinnoh_lake_acuity',
    order: 19,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Lake Acuity',
    subtitle: 'Rota 217 & Trilha Glacial',
    biome: 'snow',
    weather: 'hail',
    mapSeed: 4219,
    minLevel: 41,
    maxLevel: 45,
    encounters: [
      { slug: 'snorunt', weight: 24, minLevel: 41, maxLevel: 44 },
      { slug: 'piloswine', weight: 24, minLevel: 41, maxLevel: 45 },
      { slug: 'sneasel', weight: 22, minLevel: 42, maxLevel: 45 },
      { slug: 'abomasnow', weight: 18, minLevel: 42, maxLevel: 45 },
      { slug: 'froslass', weight: 12, minLevel: 43, maxLevel: 45 },
    ],
    challenge: {
      defeatWildCount: 14,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_acuity_jupiter',
        kind: 'route_trainer',
        name: 'Comandante Jupiter',
        title: 'Equipe Galáctica',
        quote: 'O Lago Acuity está sob nossa guarda! Mostre se tem foco para encarar Candice!',
        victoryQuote: 'Impressionante... O 7º Ginásio de Sinnoh em Snowpoint City está aberto!',
        rewardGold: 520,
        routeId: 'sinnoh_lake_acuity',
        team: [
          { speciesSlug: 'bronzong', level: 43 },
          { speciesSlug: 'drapion', level: 43 },
          { speciesSlug: 'weavile', level: 44 },
        ],
      },
    },
    unlocksGymId: 'gym_snowpoint',
  },
  // --- GYM 7 -> GYM 8 (Sunyshore City · Volkner) ---
  {
    id: 'sinnoh_mt_coronet_summit',
    order: 20,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Mt. Coronet Pico',
    subtitle: 'Caminho das Lanças & Caverna Alta',
    biome: 'cave',
    weather: 'sandstorm',
    mapSeed: 4220,
    minLevel: 44,
    maxLevel: 47,
    encounters: [
      { slug: 'gabite', weight: 24, minLevel: 44, maxLevel: 47 },
      { slug: 'bronzong', weight: 22, minLevel: 44, maxLevel: 47 },
      { slug: 'rhydon', weight: 20, minLevel: 44, maxLevel: 47 },
      { slug: 'abomasnow', weight: 18, minLevel: 44, maxLevel: 47 },
      { slug: 'dusclops', weight: 16, minLevel: 44, maxLevel: 47 },
    ],
    challenge: {
      defeatWildCount: 14,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_summit_cyrus',
        kind: 'route_trainer',
        name: 'Cyrus',
        title: 'Líder Galáctico',
        quote: 'No topo do Mt. Coronet apenas a força absoluta prevalece. Enfrente-me!',
        victoryQuote: 'Você superou até o pico de Sinnoh. A Rota 222 até Sunyshore aguarda!',
        rewardGold: 620,
        routeId: 'sinnoh_mt_coronet_summit',
        team: [
          { speciesSlug: 'houndoom', level: 45 },
          { speciesSlug: 'honchkrow', level: 46 },
          { speciesSlug: 'gyarados', level: 46 },
          { speciesSlug: 'weavile', level: 47 },
        ],
      },
    },
    unlocksRouteId: 'sinnoh_route_222',
  },
  {
    id: 'sinnoh_route_222',
    order: 21,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Rota 222',
    subtitle: 'Costa Solar de Sunyshore',
    biome: 'coast',
    weather: 'sun',
    mapSeed: 4221,
    minLevel: 46,
    maxLevel: 49,
    encounters: [
      { slug: 'electabuzz', weight: 26, minLevel: 46, maxLevel: 49 },
      { slug: 'luxio', weight: 22, minLevel: 46, maxLevel: 48 },
      { slug: 'floatzel', weight: 20, minLevel: 46, maxLevel: 49 },
      { slug: 'pelipper', weight: 18, minLevel: 46, maxLevel: 48 },
      { slug: 'chatot', weight: 14, minLevel: 46, maxLevel: 49 },
    ],
    challenge: {
      defeatWildCount: 15,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_r222_flint',
        kind: 'route_trainer',
        name: 'Alec',
        title: 'Treinador Ás',
        quote: 'Volkner está entediado esperando um rival à altura! Prove que você merece o 8º Ginásio!',
        victoryQuote: 'Eletrizante! O 8º Ginásio de Sinnoh em Sunyshore City está oficialmente aberto!',
        rewardGold: 720,
        routeId: 'sinnoh_route_222',
        team: [
          { speciesSlug: 'rapidash', level: 47 },
          { speciesSlug: 'luxray', level: 48 },
          { speciesSlug: 'electabuzz', level: 48 },
          { speciesSlug: 'garchomp', level: 49 },
        ],
      },
    },
    unlocksGymId: 'gym_sunyshore',
  },
  // --- POST-CHAMPION BONUS ROUTE (Sinnoh Starters Lv. 5 Sanctuary) ---
  {
    id: STARTER_SANCTUARY_ROUTE_ID,
    order: 22,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    name: 'Santuário dos Iniciais',
    subtitle: 'Reserva Secreta de Sinnoh · Iniciais Nv. 5',
    biome: 'floaroma',
    weather: 'none',
    mapSeed: 4222,
    minLevel: 5,
    maxLevel: 5,
    encounters: [
      { slug: 'turtwig', weight: 34, minLevel: 5, maxLevel: 5 },
      { slug: 'chimchar', weight: 33, minLevel: 5, maxLevel: 5 },
      { slug: 'piplup', weight: 33, minLevel: 5, maxLevel: 5 },
    ],
    challenge: {
      defeatWildCount: 0,
      catchWildCount: 0,
      trainer: {
        id: 'trainer_sanctuary_guardian',
        kind: 'route_trainer',
        name: 'Guardião Rowan',
        title: 'Pesquisador',
        quote: 'Bem-vindo ao Santuário dos Iniciais! Aqui Turtwig, Chimchar e Piplup aparecem no Nível 5.',
        victoryQuote: 'Os iniciais de Sinnoh estão sempre à disposição dos Campeões!',
        rewardGold: 500,
        routeId: STARTER_SANCTUARY_ROUTE_ID,
        team: [
          { speciesSlug: 'torterra', level: 55 },
          { speciesSlug: 'infernape', level: 55 },
          { speciesSlug: 'empoleon', level: 55 },
        ],
      },
    },
  },
];

// All 8 Official Sinnoh Gyms (Pokémon Diamond / Pearl / Platinum levels & iconic teams!)
export const SINNOH_GYMS: GymDef[] = [
  {
    id: 'gym_oreburgh',
    order: 1,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Oreburgh City',
    name: 'Ginásio de Oreburgh',
    type: 'rock',
    badgeId: 'coal_badge',
    badgeName: 'Coal Badge',
    requiredRouteId: 'sinnoh_oreburgh_gate',
    unlocksRouteId: 'sinnoh_route_204',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 600,
    },
    leader: {
      id: 'gym_roark',
      kind: 'gym_leader',
      name: 'Roark',
      title: 'Líder de Ginásio',
      quote: 'Sou Roark, o Líder de Oreburgh! Meus Pokémon de Pedra são sólidos como rocha!',
      victoryQuote: 'Que poder incrível! Você merece a Insígnia do Carvão e uma TM de Pedra!',
      rewardGold: 180,
      gymId: 'gym_oreburgh',
      gymType: 'rock',
      badgeId: 'coal_badge',
      badgeName: 'Coal Badge',
      team: [
        { speciesSlug: 'geodude', level: 12, moves: ['rock_throw', 'mud_slap', 'tackle'] },
        { speciesSlug: 'onix', level: 12, moves: ['rock_tomb', 'rock_throw', 'tackle'] },
        { speciesSlug: 'cranidos', level: 14, moves: ['headbutt', 'pursuit', 'rock_tomb'] },
      ],
    },
  },
  {
    id: 'gym_eterna',
    order: 2,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Eterna City',
    name: 'Ginásio de Eterna',
    type: 'grass',
    badgeId: 'forest_badge',
    badgeName: 'Forest Badge',
    requiredRouteId: 'sinnoh_eterna_forest',
    unlocksRouteId: 'sinnoh_route_206',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 1000,
    },
    leader: {
      id: 'gym_gardenia',
      kind: 'gym_leader',
      name: 'Gardenia',
      title: 'Líder de Ginásio',
      quote: 'Adoro Pokémon do tipo Grama! Vamos ver se sua equipe floresce nesta batalha!',
      victoryQuote: 'Espetacular! A Insígnia da Floresta e esta TM de Grama são todas suas!',
      rewardGold: 300,
      gymId: 'gym_eterna',
      gymType: 'grass',
      badgeId: 'forest_badge',
      badgeName: 'Forest Badge',
      team: [
        { speciesSlug: 'cherubi', level: 19, moves: ['magical_leaf', 'grass_knot', 'tackle'] },
        { speciesSlug: 'turtwig', level: 19, moves: ['razor_leaf', 'bite', 'leafage'] },
        { speciesSlug: 'roserade', level: 22, moves: ['grass_knot', 'magical_leaf', 'giga_drain', 'poison_sting'] },
      ],
    },
  },
  {
    id: 'gym_veilstone',
    order: 3,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Veilstone City',
    name: 'Ginásio de Veilstone',
    type: 'fighting',
    badgeId: 'cobble_badge',
    badgeName: 'Cobble Badge',
    requiredRouteId: 'sinnoh_route_215',
    unlocksRouteId: 'sinnoh_route_214',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 1400,
    },
    leader: {
      id: 'gym_maylene',
      kind: 'gym_leader',
      name: 'Maylene',
      title: 'Líder de Ginásio',
      quote: 'Sou Maylene, a Lutadora Descalça de Veilstone! Vamos batalhar com toda nossa alma!',
      victoryQuote: 'Que força admirável! Receba a Cobble Badge e esta TM do tipo Lutador!',
      rewardGold: 460,
      gymId: 'gym_veilstone',
      gymType: 'fighting',
      badgeId: 'cobble_badge',
      badgeName: 'Cobble Badge',
      team: [
        { speciesSlug: 'meditite', level: 28, moves: ['force_palm', 'drain_punch', 'zen_headbutt'] },
        { speciesSlug: 'machoke', level: 29, moves: ['brick_break', 'low_sweep', 'rock_tomb'] },
        { speciesSlug: 'lucario', level: 32, moves: ['drain_punch', 'aura_sphere', 'metal_claw', 'force_palm'] },
      ],
    },
  },
  {
    id: 'gym_pastoria',
    order: 4,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Pastoria City',
    name: 'Ginásio de Pastoria',
    type: 'water',
    badgeId: 'fen_badge',
    badgeName: 'Fen Badge',
    requiredRouteId: 'sinnoh_great_marsh',
    unlocksRouteId: 'sinnoh_route_212',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 1800,
    },
    leader: {
      id: 'gym_wake',
      kind: 'gym_leader',
      name: 'Crasher Wake',
      title: 'Líder de Ginásio',
      quote: 'Hahaha! Prepare-se para a maré tempestuosa do Crasher Wake de Pastoria!',
      victoryQuote: 'Que onda avassaladora! A Fen Badge e esta técnica de Água são suas!',
      rewardGold: 620,
      gymId: 'gym_pastoria',
      gymType: 'water',
      badgeId: 'fen_badge',
      badgeName: 'Fen Badge',
      team: [
        { speciesSlug: 'gyarados', level: 33, moves: ['waterfall', 'brine', 'bite', 'ice_fang'] },
        { speciesSlug: 'quagsire', level: 34, moves: ['mud_bomb', 'scald', 'water_pulse', 'bulldoze'] },
        { speciesSlug: 'floatzel', level: 37, moves: ['brine', 'aqua_jet', 'ice_fang', 'crunch'] },
      ],
    },
  },
  {
    id: 'gym_hearthome',
    order: 5,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Hearthome City',
    name: 'Ginásio de Hearthome',
    type: 'ghost',
    badgeId: 'relic_badge',
    badgeName: 'Relic Badge',
    requiredRouteId: 'sinnoh_lost_tower',
    unlocksRouteId: 'sinnoh_route_218',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 2200,
    },
    leader: {
      id: 'gym_fantina',
      kind: 'gym_leader',
      name: 'Fantina',
      title: 'Líder de Ginásio',
      quote: 'Bonjour! Meus Pokémon Fantasmas dançam com elegância e mistério. En garde!',
      victoryQuote: 'Magnifique! Você conquistou a Relic Badge e uma TM Fantasma digna de mestre!',
      rewardGold: 780,
      gymId: 'gym_hearthome',
      gymType: 'ghost',
      badgeId: 'relic_badge',
      badgeName: 'Relic Badge',
      team: [
        { speciesSlug: 'duskull', level: 35, moves: ['shadow_sneak', 'will_o_wisp', 'hex', 'shadow_ball'] },
        { speciesSlug: 'haunter', level: 36, moves: ['shadow_claw', 'hex', 'sludge_bomb', 'shadow_ball'] },
        { speciesSlug: 'mismagius', level: 38, moves: ['shadow_ball', 'magical_leaf', 'power_gem', 'psybeam'] },
      ],
    },
  },
  {
    id: 'gym_canalave',
    order: 6,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Canalave City',
    name: 'Ginásio de Canalave',
    type: 'steel',
    badgeId: 'mine_badge',
    badgeName: 'Mine Badge',
    requiredRouteId: 'sinnoh_iron_island',
    unlocksRouteId: 'sinnoh_route_216',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 2600,
    },
    leader: {
      id: 'gym_byron',
      kind: 'gym_leader',
      name: 'Byron',
      title: 'Líder de Ginásio',
      quote: 'Sou Byron, pai de Roark e mestre do Aço em Canalave! Quero ver perfurar minha defesa!',
      victoryQuote: 'Gwahaha! Defesa rompida com honra! Leve a Mine Badge e esta TM de Aço!',
      rewardGold: 950,
      gymId: 'gym_canalave',
      gymType: 'steel',
      badgeId: 'mine_badge',
      badgeName: 'Mine Badge',
      team: [
        { speciesSlug: 'magneton', level: 39, moves: ['flash_cannon', 'discharge', 'thunder_wave', 'spark'] },
        { speciesSlug: 'steelix', level: 40, moves: ['iron_tail', 'earthquake', 'ice_fang', 'rock_slide'] },
        { speciesSlug: 'bastiodon', level: 42, moves: ['flash_cannon', 'iron_head', 'stone_edge', 'ancient_power'] },
      ],
    },
  },
  {
    id: 'gym_snowpoint',
    order: 7,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Snowpoint City',
    name: 'Ginásio de Snowpoint',
    type: 'ice',
    badgeId: 'icicle_badge',
    badgeName: 'Icicle Badge',
    requiredRouteId: 'sinnoh_lake_acuity',
    unlocksRouteId: 'sinnoh_mt_coronet_summit',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 3000,
    },
    leader: {
      id: 'gym_candice',
      kind: 'gym_leader',
      name: 'Candice',
      title: 'Líder de Ginásio',
      quote: 'Foco total! Aqui em Snowpoint o gelo é cortante, mas meu espírito é ardente!',
      victoryQuote: 'Uau, você derreteu nossa nevasca! A Icicle Badge e esta TM de Gelo são suas!',
      rewardGold: 1150,
      gymId: 'gym_snowpoint',
      gymType: 'ice',
      badgeId: 'icicle_badge',
      badgeName: 'Icicle Badge',
      team: [
        { speciesSlug: 'sneasel', level: 42, moves: ['ice_shard', 'ice_punch', 'night_slash', 'slash'] },
        { speciesSlug: 'piloswine', level: 43, moves: ['avalanche', 'earthquake', 'ice_shard', 'ancient_power'] },
        { speciesSlug: 'froslass', level: 44, moves: ['ice_beam', 'shadow_ball', 'icy_wind', 'blizzard'] },
        { speciesSlug: 'abomasnow', level: 46, moves: ['avalanche', 'energy_ball', 'ice_shard', 'blizzard'] },
      ],
    },
  },
  {
    id: 'gym_sunyshore',
    order: 8,
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    city: 'Sunyshore City',
    name: 'Ginásio de Sunyshore',
    type: 'electric',
    badgeId: 'beacon_badge',
    badgeName: 'Beacon Badge',
    requiredRouteId: 'sinnoh_route_222',
    rematchRequirement: {
      defeatTypeCount: 200,
      pokegoldCost: 3500,
    },
    leader: {
      id: 'gym_volkner',
      kind: 'gym_leader',
      name: 'Volkner',
      title: 'Líder de Ginásio',
      quote: 'Há tempos espero uma batalha que acenda minha faísca! Mostre tudo o que aprendeu em Sinnoh!',
      victoryQuote: 'Eletrizante! Com a Beacon Badge você conquistou todos os 8 Ginásios de Sinnoh!',
      rewardGold: 1500,
      gymId: 'gym_sunyshore',
      gymType: 'electric',
      badgeId: 'beacon_badge',
      badgeName: 'Beacon Badge',
      team: [
        { speciesSlug: 'raichu', level: 46, moves: ['charge_beam', 'thunderbolt', 'quick_attack', 'iron_tail'] },
        { speciesSlug: 'luxray', level: 48, moves: ['wild_charge', 'crunch', 'ice_fang', 'discharge'] },
        { speciesSlug: 'rotom', level: 48, moves: ['volt_switch', 'shadow_ball', 'discharge', 'thunder_wave'] },
        { speciesSlug: 'electivire', level: 50, moves: ['thunder_punch', 'wild_charge', 'brick_break', 'thunder'] },
      ],
    },
  },
];

// Sinnoh Champion Cynthia (Unlocked after earning all 8 Sinnoh Gym Badges!)
export const SINNOH_CHAMPION: GymDef = {
  id: 'gym_champion_cynthia',
  order: 9,
  regionId: 'sinnoh',
  regionName: 'Sinnoh',
  city: 'Liga Pokémon',
  name: 'Liga Pokémon · Campeã Cynthia',
  type: 'dragon',
  badgeId: 'champion_trophy',
  badgeName: 'Troféu de Campeão',
  isChampion: true,
  requiredRouteId: 'sinnoh_route_222',
  requiredGymIds: SINNOH_GYMS.map((g) => g.id),
  unlocksRouteId: STARTER_SANCTUARY_ROUTE_ID,
  rematchRequirement: {
    defeatTypeCount: 250,
    pokegoldCost: 5000,
  },
  leader: {
    id: 'champion_cynthia',
    kind: 'gym_leader',
    isChampion: true,
    name: 'Cynthia',
    title: 'Campeã de Sinnoh',
    quote:
      'Você conquistou todas as 8 Insígnias de Sinnoh! Mostre o vínculo com sua equipe contra a Campeã da Liga Pokémon!',
    victoryQuote:
      'Extraordinário! Você é o novo Campeão de Sinnoh! O Santuário dos Iniciais (Nv. 5) foi liberado no mapa!',
    rewardGold: 3000,
    gymId: 'gym_champion_cynthia',
    gymType: 'dragon',
    badgeId: 'champion_trophy',
    badgeName: 'Troféu de Campeão',
    team: [
      { speciesSlug: 'spiritomb', level: 58, moves: ['shadow_ball', 'dark_pulse', 'psychic', 'will_o_wisp'] },
      { speciesSlug: 'roserade', level: 58, moves: ['energy_ball', 'sludge_bomb', 'giga_drain', 'shadow_ball'] },
      { speciesSlug: 'gastrodon', level: 58, moves: ['earth_power', 'surf', 'ice_beam', 'stone_edge'] },
      { speciesSlug: 'lucario', level: 60, moves: ['aura_sphere', 'flash_cannon', 'close_combat', 'dragon_pulse'] },
      { speciesSlug: 'floatzel', level: 60, moves: ['waterfall', 'ice_fang', 'crunch', 'aqua_jet'] },
      { speciesSlug: 'garchomp', level: 66, moves: ['dragon_claw', 'earthquake', 'stone_edge', 'flamethrower'] },
    ],
  },
};

export const ALL_SINNOH_GYMS: GymDef[] = [...SINNOH_GYMS, SINNOH_CHAMPION];

// Interactive Sinnoh Region Map node coordinates (0..1000 x 0..600 SVG viewBox)
export interface RegionMapNode {
  id: string;
  kind: 'route' | 'city';
  label: string;
  sublabel: string;
  x: number;
  y: number;
  routeId?: string;
  gymId?: string;
}

export const SINNOH_MAP_NODES: RegionMapNode[] = [
  // Southwest (Twinleaf -> Jubilife -> Oreburgh)
  { id: 'city_twinleaf', kind: 'city', label: 'Twinleaf', sublabel: 'Centro Pokémon & Mart', x: 144, y: 534 },
  { id: 'node_r201', kind: 'route', label: 'Rota 201', sublabel: 'Prados de Twinleaf', x: 234, y: 490, routeId: 'sinnoh_route_201' },
  { id: 'node_r202', kind: 'route', label: 'Rota 202', sublabel: 'Caminho de Jubilife', x: 256, y: 392, routeId: 'sinnoh_route_202' },
  { id: 'node_r203', kind: 'route', label: 'Rota 203', sublabel: 'Colinas de Oreburgh', x: 344, y: 416, routeId: 'sinnoh_route_203' },
  { id: 'node_gate', kind: 'route', label: 'Oreburgh Gate', sublabel: 'Caverna Mt. Coronet', x: 422, y: 452, routeId: 'sinnoh_oreburgh_gate' },
  { id: 'city_oreburgh', kind: 'city', label: 'Oreburgh', sublabel: '1º Ginásio · Roark', x: 468, y: 526, gymId: 'gym_oreburgh' },

  // Northwest (Route 204 -> Floaroma -> Windworks -> Eterna Forest -> Eterna City)
  { id: 'node_r204', kind: 'route', label: 'Rota 204', sublabel: 'Trilha Norte', x: 256, y: 300, routeId: 'sinnoh_route_204' },
  { id: 'node_floaroma', kind: 'route', label: 'Floaroma', sublabel: 'Prado das Flores', x: 196, y: 214, routeId: 'sinnoh_floaroma_town' },
  { id: 'node_windworks', kind: 'route', label: 'Windworks', sublabel: 'Usina Eólica', x: 298, y: 204, routeId: 'sinnoh_valley_windworks' },
  { id: 'node_eterna_forest', kind: 'route', label: 'Eterna Forest', sublabel: 'Bosque Ancestral', x: 348, y: 126, routeId: 'sinnoh_eterna_forest' },
  { id: 'city_eterna', kind: 'city', label: 'Eterna', sublabel: '2º Ginásio · Gardenia', x: 448, y: 170, gymId: 'gym_eterna' },

  // Central Corridor (Route 206 -> Mt. Coronet Sul -> Route 215 -> Veilstone City)
  { id: 'node_r206', kind: 'route', label: 'Rota 206', sublabel: 'Ciclovia & Caverna', x: 446, y: 266, routeId: 'sinnoh_route_206' },
  { id: 'node_coronet_s', kind: 'route', label: 'Coronet Sul', sublabel: 'Túnel Central', x: 546, y: 286, routeId: 'sinnoh_mt_coronet_south' },
  { id: 'node_r215', kind: 'route', label: 'Rota 215', sublabel: 'Trilha Chuvosa', x: 672, y: 244, routeId: 'sinnoh_route_215' },
  { id: 'city_veilstone', kind: 'city', label: 'Veilstone', sublabel: '3º Ginásio · Maylene', x: 798, y: 228, gymId: 'gym_veilstone' },

  // Southeast Marsh (Route 214 -> Great Marsh -> Pastoria City)
  { id: 'node_r214', kind: 'route', label: 'Rota 214', sublabel: 'Encosta das Ruínas', x: 804, y: 334, routeId: 'sinnoh_route_214' },
  { id: 'node_great_marsh', kind: 'route', label: 'Great Marsh', sublabel: 'Pântano de Pastoria', x: 778, y: 438, routeId: 'sinnoh_great_marsh' },
  { id: 'city_pastoria', kind: 'city', label: 'Pastoria', sublabel: '4º Ginásio · Wake', x: 694, y: 520, gymId: 'gym_pastoria' },

  // Central-South (Route 212 -> Lost Tower -> Hearthome City)
  { id: 'node_r212', kind: 'route', label: 'Rota 212', sublabel: 'Bosque & Mansão', x: 578, y: 520, routeId: 'sinnoh_route_212' },
  { id: 'node_lost_tower', kind: 'route', label: 'Lost Tower', sublabel: 'Torre Espectral', x: 676, y: 368, routeId: 'sinnoh_lost_tower' },
  { id: 'city_hearthome', kind: 'city', label: 'Hearthome', sublabel: '5º Ginásio · Fantina', x: 554, y: 384, gymId: 'gym_hearthome' },

  // Far West Port & Steel Mines (Route 218 -> Iron Island -> Canalave City)
  { id: 'node_r218', kind: 'route', label: 'Rota 218', sublabel: 'Canal de Canalave', x: 162, y: 378, routeId: 'sinnoh_route_218' },
  { id: 'node_iron_island', kind: 'route', label: 'Iron Island', sublabel: 'Minas de Aço', x: 74, y: 214, routeId: 'sinnoh_iron_island' },
  { id: 'city_canalave', kind: 'city', label: 'Canalave', sublabel: '6º Ginásio · Byron', x: 66, y: 350, gymId: 'gym_canalave' },

  // Far North Snowfields (Route 216 -> Lake Acuity -> Snowpoint City)
  { id: 'node_r216', kind: 'route', label: 'Rota 216', sublabel: 'Nevasca do Norte', x: 530, y: 124, routeId: 'sinnoh_route_216' },
  { id: 'node_lake_acuity', kind: 'route', label: 'Lake Acuity', sublabel: 'Trilha Glacial', x: 530, y: 50, routeId: 'sinnoh_lake_acuity' },
  { id: 'city_snowpoint', kind: 'city', label: 'Snowpoint', sublabel: '7º Ginásio · Candice', x: 656, y: 50, gymId: 'gym_snowpoint' },

  // Coronet Summit & Eastern Coast (Mt. Coronet Pico -> Route 222 -> Sunyshore City)
  { id: 'node_coronet_peak', kind: 'route', label: 'Coronet Pico', sublabel: 'Caminho das Lanças', x: 650, y: 146, routeId: 'sinnoh_mt_coronet_summit' },
  { id: 'node_r222', kind: 'route', label: 'Rota 222', sublabel: 'Costa de Sunyshore', x: 904, y: 412, routeId: 'sinnoh_route_222' },
  { id: 'city_sunyshore', kind: 'city', label: 'Sunyshore', sublabel: '8º Ginásio · Volkner', x: 924, y: 516, gymId: 'gym_sunyshore' },

  // Pokémon League (Champion Cynthia) & Post-Champion Starter Sanctuary
  { id: 'city_pokemon_league', kind: 'city', label: 'Liga Pokémon', sublabel: 'Campeã · Cynthia', x: 936, y: 212, gymId: 'gym_champion_cynthia' },
  { id: 'node_starter_sanctuary', kind: 'route', label: 'Santuário Iniciais', sublabel: 'Iniciais Nv. 5', x: 930, y: 92, routeId: STARTER_SANCTUARY_ROUTE_ID },
];

export const SINNOH_MAP_EDGES: Array<[string, string]> = [
  // Gyms 1–2
  ['city_twinleaf', 'node_r201'],
  ['node_r201', 'node_r202'],
  ['node_r202', 'node_r203'],
  ['node_r203', 'node_gate'],
  ['node_gate', 'city_oreburgh'],
  ['node_r202', 'node_r204'],
  ['node_r204', 'node_floaroma'],
  ['node_floaroma', 'node_windworks'],
  ['node_windworks', 'node_eterna_forest'],
  ['node_eterna_forest', 'city_eterna'],
  // Gym 3 (Veilstone)
  ['city_eterna', 'node_r206'],
  ['node_r206', 'node_coronet_s'],
  ['node_coronet_s', 'node_r215'],
  ['node_r215', 'city_veilstone'],
  // Gym 4 (Pastoria)
  ['city_veilstone', 'node_r214'],
  ['node_r214', 'node_great_marsh'],
  ['node_great_marsh', 'city_pastoria'],
  // Gym 5 (Hearthome)
  ['city_pastoria', 'node_r212'],
  ['node_r212', 'city_hearthome'],
  ['city_hearthome', 'node_lost_tower'],
  ['node_lost_tower', 'node_r215'],
  // Gym 6 (Canalave & Iron Island)
  ['node_r202', 'node_r218'],
  ['node_r218', 'city_canalave'],
  ['city_canalave', 'node_iron_island'],
  // Gym 7 (Snowpoint)
  ['city_eterna', 'node_r216'],
  ['node_r216', 'node_lake_acuity'],
  ['node_lake_acuity', 'city_snowpoint'],
  // Gym 8 (Coronet Summit -> Sunyshore)
  ['city_snowpoint', 'node_coronet_peak'],
  ['node_coronet_peak', 'node_r215'],
  ['node_r214', 'node_r222'],
  ['node_r222', 'city_sunyshore'],
  // Champion League & Starter Sanctuary
  ['city_sunyshore', 'city_pokemon_league'],
  ['city_pokemon_league', 'node_starter_sanctuary'],
];

// Badge Case Catalog organized by Region
export interface BadgeCatalogEntry {
  badgeId: string;
  badgeName: string;
  gymId?: string;
  gymName: string;
  city: string;
  leaderId: string;
  leaderName: string;
  type: PokemonType;
  team: TrainerPokemonSpec[];
  isChampion?: boolean;
}

export interface RegionBadgeGroup {
  regionId: string;
  regionName: string;
  generationLabel: string;
  badges: BadgeCatalogEntry[];
}

export const REGION_BADGE_GROUPS: RegionBadgeGroup[] = [
  {
    regionId: 'sinnoh',
    regionName: 'Sinnoh',
    generationLabel: 'Gen IV',
    badges: ALL_SINNOH_GYMS.map((gym) => ({
      badgeId: gym.badgeId,
      badgeName: gym.badgeName,
      gymId: gym.id,
      gymName: gym.name,
      city: gym.city,
      leaderId: gym.leader.id,
      leaderName: gym.leader.name,
      type: gym.type,
      team: gym.leader.team,
      isChampion: gym.isChampion,
    })),
  },
];

/**
 * Returns only the badge rows for regions the player has actually started/chosen.
 * When the player finishes a region and selects their next region (e.g. Paldea, Alola, Kanto),
 * that region's row will be appended dynamically.
 */
export function getBadgeGroupsForRegions(unlockedRegionIds: string[]): RegionBadgeGroup[] {
  const activeIds =
    unlockedRegionIds && unlockedRegionIds.length > 0 ? unlockedRegionIds : ['sinnoh'];
  const result: RegionBadgeGroup[] = [];
  for (const id of activeIds) {
    const found = REGION_BADGE_GROUPS.find((g) => g.regionId === id);
    if (found) result.push(found);
  }
  return result.length > 0 ? result : REGION_BADGE_GROUPS;
}

/**
 * Computes the global trainer ranking score as the exact sum of points across all Gyms/Badges.
 */
export function getTotalGymPoints(gymPoints: Record<string, number>): number {
  let total = 0;
  for (const val of Object.values(gymPoints)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      total += Math.floor(val);
    }
  }
  return total;
}

export interface MapNodeUnlockHint {
  title: string;
  summary: string;
  steps: Array<{ label: string; done: boolean }>;
}

/**
 * Explains exact requirements to unlock any currently disabled route or city on the Region Map.
 */
export function getMapNodeUnlockHint(params: {
  node: RegionMapNode;
  routeProgress: Record<string, RouteProgressState>;
  defeatedGymIds: string[];
}): MapNodeUnlockHint | null {
  const { node, routeProgress, defeatedGymIds } = params;

  if (node.kind === 'city' && node.gymId) {
    const gym = getGymById(node.gymId);
    if (!gym) return null;
    if (gym.requiredGymIds && gym.requiredGymIds.length > 0) {
      const earnedCount = gym.requiredGymIds.filter((id) => defeatedGymIds.includes(id)).length;
      return {
        title: `Como liberar ${node.label}`,
        summary: `Conquiste todas as ${gym.requiredGymIds.length} Insígnias de Sinnoh para desafiar ${gym.leader.title} ${gym.leader.name}:`,
        steps: [
          {
            label: `Derrotar todos os Líderes de Ginásio de Sinnoh (${earnedCount}/${gym.requiredGymIds.length})`,
            done: earnedCount >= gym.requiredGymIds.length,
          },
        ],
      };
    }
    const reqRoute = getRouteById(gym.requiredRouteId);
    const prog = getRouteProgress(routeProgress, reqRoute.id);
    return {
      title: `Como liberar ${node.label}`,
      summary: `Conclua o desafio da ${reqRoute.name} para acessar ${node.label} e o ${gym.name}:`,
      steps: [
        {
          label: `Derrotar selvagens na ${reqRoute.name} (${Math.min(prog.defeated, reqRoute.challenge.defeatWildCount)}/${reqRoute.challenge.defeatWildCount})`,
          done: prog.defeated >= reqRoute.challenge.defeatWildCount,
        },
        {
          label: `Vencer ${reqRoute.challenge.trainer.title} ${reqRoute.challenge.trainer.name}`,
          done: prog.trainerDefeated,
        },
      ],
    };
  }

  if (node.kind === 'route' && node.routeId) {
    // Check if unlocked by defeating a Gym Leader or the Champion
    const prereqGym = ALL_SINNOH_GYMS.find((g) => g.unlocksRouteId === node.routeId);
    if (prereqGym) {
      const gymBeaten = defeatedGymIds.includes(prereqGym.id);
      const gymUnlocked = isGymUnlocked(prereqGym, routeProgress, defeatedGymIds);
      if (prereqGym.isChampion) {
        const earned = (prereqGym.requiredGymIds ?? []).filter((id) => defeatedGymIds.includes(id)).length;
        return {
          title: `Como liberar ${node.label}`,
          summary: `Torne-se o Campeão de Sinnoh para desbloquear o santuário dos iniciais Nv. 5:`,
          steps: [
            {
              label: `Conquistar as 8 Insígnias de Sinnoh (${earned}/8)`,
              done: gymUnlocked || gymBeaten,
            },
            {
              label: `Derrotar a Campeã ${prereqGym.leader.name} na Liga Pokémon`,
              done: gymBeaten,
            },
          ],
        };
      }
      const reqRoute = getRouteById(prereqGym.requiredRouteId);
      return {
        title: `Como liberar ${node.label}`,
        summary: `Vença o ${prereqGym.name} em ${prereqGym.city} para desbloquear esta rota:`,
        steps: [
          {
            label: `Concluir o desafio da ${reqRoute.name} (libera ${prereqGym.city})`,
            done: gymUnlocked || gymBeaten,
          },
          {
            label: `Derrotar o Líder ${prereqGym.leader.name} e conquistar a ${prereqGym.badgeName}`,
            done: gymBeaten,
          },
        ],
      };
    }

    // Check if unlocked by completing the previous route's challenge
    const prereqRoute = SINNOH_ROUTES.find((r) => r.unlocksRouteId === node.routeId);
    if (prereqRoute) {
      const prog = getRouteProgress(routeProgress, prereqRoute.id);
      return {
        title: `Como liberar ${node.label}`,
        summary: `Conclua o desafio de progressão da ${prereqRoute.name}:`,
        steps: [
          {
            label: `Derrotar selvagens na ${prereqRoute.name} (${Math.min(prog.defeated, prereqRoute.challenge.defeatWildCount)}/${prereqRoute.challenge.defeatWildCount})`,
            done: prog.defeated >= prereqRoute.challenge.defeatWildCount,
          },
          {
            label: `Vencer ${prereqRoute.challenge.trainer.title} ${prereqRoute.challenge.trainer.name}`,
            done: prog.trainerDefeated,
          },
        ],
      };
    }
  }

  return null;
}

export const DEFAULT_ROUTE_ID = SINNOH_ROUTES[0].id;

export function getRouteById(routeId: string): RouteDef {
  if (routeId === POKEMON_CENTER_ROUTE_ID) return POKEMON_CENTER_ROUTE;
  return SINNOH_ROUTES.find((r) => r.id === routeId) ?? SINNOH_ROUTES[0];
}

export function rollRouteEncounter(
  route: RouteDef,
  rng: () => number = Math.random
): { slug: string; level: number } {
  if (!route.encounters || route.encounters.length === 0) {
    return { slug: 'starly', level: route.minLevel };
  }
  const totalWeight = route.encounters.reduce((acc, e) => acc + e.weight, 0);
  let roll = rng() * totalWeight;
  let picked = route.encounters[0];
  for (const entry of route.encounters) {
    roll -= entry.weight;
    if (roll <= 0) {
      picked = entry;
      break;
    }
  }
  const span = Math.max(0, picked.maxLevel - picked.minLevel);
  const level = picked.minLevel + Math.floor(rng() * (span + 1));
  return { slug: picked.slug, level };
}

export function getGymById(gymId: string): GymDef | undefined {
  const normalized =
    gymId === 'sinnoh_gym_1_oreburgh'
      ? 'gym_oreburgh'
      : gymId === 'sinnoh_gym_2_eterna'
        ? 'gym_eterna'
        : gymId;
  return ALL_SINNOH_GYMS.find((g) => g.id === normalized);
}

export function getEncounterRoutesForSpecies(
  speciesSlug: string
): Array<{ route: RouteDef; minLevel: number; maxLevel: number; weight: number }> {
  const out: Array<{ route: RouteDef; minLevel: number; maxLevel: number; weight: number }> = [];
  for (const route of SINNOH_ROUTES) {
    const enc = route.encounters.find((e) => e.slug === speciesSlug);
    if (enc) {
      out.push({
        route,
        minLevel: enc.minLevel,
        maxLevel: enc.maxLevel,
        weight: enc.weight,
      });
    }
  }
  return out;
}

export function getRouteProgress(
  map: Record<string, RouteProgressState>,
  routeId: string
): RouteProgressState {
  return map[routeId] ?? { defeated: 0, caught: 0, trainerDefeated: false };
}

export function isRouteChallengeComplete(route: RouteDef, progress: RouteProgressState): boolean {
  if (route.id === STARTER_SANCTUARY_ROUTE_ID) return true;
  return (
    progress.defeated >= route.challenge.defeatWildCount &&
    progress.trainerDefeated
  );
}

export function isGymUnlocked(
  gym: GymDef,
  routeProgress: Record<string, RouteProgressState>,
  defeatedGymIds: string[] = []
): boolean {
  if (gym.requiredGymIds && gym.requiredGymIds.length > 0) {
    return gym.requiredGymIds.every((id) => defeatedGymIds.includes(id));
  }
  const reqRoute = getRouteById(gym.requiredRouteId);
  const prog = getRouteProgress(routeProgress, reqRoute.id);
  return isRouteChallengeComplete(reqRoute, prog);
}

/**
 * Identifies the exact next available progression node on the Sinnoh Region Map
 * (the next unlocked route whose challenge is incomplete, or the next unlocked undefeated Gym / Champion / Starter Sanctuary).
 */
export function getNextRecommendedMapNodeId(params: {
  unlockedRouteIds: string[];
  routeProgress: Record<string, RouteProgressState>;
  defeatedGymIds: string[];
}): string | null {
  const { unlockedRouteIds, routeProgress, defeatedGymIds } = params;

  // 1. Check standard progression routes in story order for the first unlocked incomplete route
  const storyRoutes = SINNOH_ROUTES.filter((r) => r.id !== STARTER_SANCTUARY_ROUTE_ID).sort(
    (a, b) => a.order - b.order
  );
  for (const route of storyRoutes) {
    if (!unlockedRouteIds.includes(route.id)) continue;
    const prog = getRouteProgress(routeProgress, route.id);
    if (!isRouteChallengeComplete(route, prog)) {
      const node = SINNOH_MAP_NODES.find((n) => n.routeId === route.id);
      if (node) return node.id;
    }
  }

  // 2. Check unlocked undefeated Sinnoh Gyms (1..8)
  for (const gym of SINNOH_GYMS) {
    if (
      !defeatedGymIds.includes(gym.id) &&
      isGymUnlocked(gym, routeProgress, defeatedGymIds)
    ) {
      const node = SINNOH_MAP_NODES.find((n) => n.gymId === gym.id);
      if (node) return node.id;
    }
  }

  // 3. Check Champion Cynthia (Liga Pokémon)
  if (
    !defeatedGymIds.includes(SINNOH_CHAMPION.id) &&
    isGymUnlocked(SINNOH_CHAMPION, routeProgress, defeatedGymIds)
  ) {
    return 'city_pokemon_league';
  }

  // 4. Post-Champion Starter Sanctuary
  if (unlockedRouteIds.includes(STARTER_SANCTUARY_ROUTE_ID)) {
    return 'node_starter_sanctuary';
  }

  return null;
}

export interface GymRematchStatus {
  unlocked: boolean;
  isRematch: boolean;
  defeatsCurrent: number;
  defeatsRequired: number;
  defeatsRemaining: number;
  pokegoldCost: number;
  hasEnoughGold: boolean;
  canChallenge: boolean;
}

/**
 * Evaluates whether a Gym Leader can be challenged for the first time OR rematched.
 * First challenge: free once the preceding route challenge is complete.
 * Rematches: require defeating 200 Pokémon matching the Gym's elemental type + PokéGold fee.
 */
export function getGymRematchStatus(params: {
  gym: GymDef;
  routeProgress: Record<string, RouteProgressState>;
  defeatedGymIds: string[];
  gymRematchDefeats: Record<string, number>;
  pokegold: number;
}): GymRematchStatus {
  const { gym, routeProgress, defeatedGymIds, gymRematchDefeats, pokegold } = params;
  const unlocked = isGymUnlocked(gym, routeProgress, defeatedGymIds);
  const isRematch = defeatedGymIds.includes(gym.id);
  const defeatsRequired = gym.rematchRequirement.defeatTypeCount;
  const defeatsCurrent = gymRematchDefeats[gym.id] ?? 0;

  if (!isRematch) {
    return {
      unlocked,
      isRematch: false,
      defeatsCurrent: 0,
      defeatsRequired,
      defeatsRemaining: 0,
      pokegoldCost: 0,
      hasEnoughGold: true,
      canChallenge: unlocked,
    };
  }

  const defeatsRemaining = Math.max(0, defeatsRequired - defeatsCurrent);
  const pokegoldCost = gym.rematchRequirement.pokegoldCost;
  const hasEnoughGold = pokegold >= pokegoldCost;

  return {
    unlocked,
    isRematch: true,
    defeatsCurrent,
    defeatsRequired,
    defeatsRemaining,
    pokegoldCost,
    hasEnoughGold,
    canChallenge: unlocked && defeatsRemaining === 0 && hasEnoughGold,
  };
}

function getBst(species: PokemonSpecies): number {
  const s = species.baseStats;
  return s.hp + s.atk + s.def + s.spa + s.spd + s.spe;
}

function pickMovesForSpec(species: PokemonSpecies, level: number): string[] {
  const learned = species.learnset
    .filter((entry) => entry.level <= level)
    .map((entry) => entry.moveId);
  const unique: string[] = [];
  for (const m of learned) {
    if (!unique.includes(m)) unique.push(m);
  }
  if (unique.length === 0 && species.learnset[0]) {
    unique.push(species.learnset[0].moveId);
  }
  return unique.slice(-4);
}

/**
 * Resolves the Gym Leader's active TrainerBattleDef using the player's current dynamic rematch team.
 */
export function getEffectiveGymBattleDef(
  gym: GymDef,
  gymDynamicTeams: Record<string, TrainerPokemonSpec[]>,
  gymClears: Record<string, number>
): TrainerBattleDef {
  const storedTeam = gymDynamicTeams[gym.id];
  const clears = gymClears[gym.id] ?? 0;
  if (!storedTeam || storedTeam.length === 0) {
    return gym.leader;
  }
  return {
    ...gym.leader,
    title: clears > 0 ? `Líder de Ginásio (Revanche #${clears})` : gym.leader.title,
    team: storedTeam.map((t) => ({
      speciesSlug: t.speciesSlug,
      level: t.level,
      moves: t.moves ? [...t.moves] : undefined,
    })),
  };
}

/**
 * Official Dynamic Gym Rematch Progression:
 * Every time a Gym Leader is defeated:
 * 1. All their Pokémon gain +5 levels (capped at Lv. 100).
 * 2. If team size < 6: add +1 new Pokémon of the Gym's elemental type from ANY region/generation.
 * 3. If team size === 6: replace the weakest Pokémon (lowest BST/level) with a stronger Pokémon of the Gym's type.
 * 4. Even when the team reaches Lv. 100, ALWAYS swap 1 Pokémon for another of the same type for the next battle.
 */
export function buildNextGymTeam(params: {
  gym: GymDef;
  currentTeam: TrainerPokemonSpec[];
  clearCount: number;
  rng?: RngFn;
}): TrainerPokemonSpec[] {
  const { gym, currentTeam, clearCount, rng = Math.random } = params;
  const baseTeam = (currentTeam.length > 0 ? currentTeam : gym.leader.team).map((t) => ({
    speciesSlug: t.speciesSlug,
    level: Math.min(100, t.level + 5),
    moves: t.moves ? [...t.moves] : undefined,
  }));

  // Pool of ALL Pokémon across ANY region/generation that have the Gym's elemental type
  const typePool = SPECIES_LIST.filter((sp) => sp.types.includes(gym.type)).sort(
    (a, b) => getBst(b) - getBst(a)
  );
  if (typePool.length === 0) return baseTeam;

  const currentSlugs = new Set(baseTeam.map((t) => t.speciesSlug));
  const avgLevel = Math.min(
    100,
    Math.round(baseTeam.reduce((acc, t) => acc + t.level, 0) / Math.max(1, baseTeam.length))
  );

  // Helper to pick a candidate from typePool avoiding duplicates on the current team
  const pickCandidate = (minBst = 0, excludeSlug?: string): PokemonSpecies => {
    const freshStrong = typePool.filter(
      (sp) => !currentSlugs.has(sp.slug) && sp.slug !== excludeSlug && getBst(sp) >= minBst
    );
    if (freshStrong.length > 0) {
      // Pick among top candidates for steady difficulty escalation with variety
      const topWindow = freshStrong.slice(0, Math.min(freshStrong.length, 4));
      return topWindow[Math.floor(rng() * topWindow.length) % topWindow.length];
    }
    const freshAny = typePool.filter((sp) => !currentSlugs.has(sp.slug) && sp.slug !== excludeSlug);
    if (freshAny.length > 0) {
      return freshAny[Math.floor(rng() * freshAny.length) % freshAny.length];
    }
    // Pool exhausted (e.g., few species of that type) -> rotate to a different species than excluded
    const different = typePool.filter((sp) => sp.slug !== excludeSlug);
    const fallbackPool = different.length > 0 ? different : typePool;
    return fallbackPool[(clearCount + Math.floor(rng() * fallbackPool.length)) % fallbackPool.length];
  };

  if (baseTeam.length < 6) {
    // Grow team by +1 Pokémon of the Gym's type (from any region!)
    const added = pickCandidate(0);
    baseTeam.push({
      speciesSlug: added.slug,
      level: avgLevel,
      moves: pickMovesForSpec(added, avgLevel),
    });
  } else {
    // Already 6 Pokémon: find weakest (lowest level, then lowest BST)
    let weakestIdx = 0;
    let weakestScore = Infinity;
    for (let i = 0; i < baseTeam.length; i++) {
      const sp = SPECIES_BY_SLUG[baseTeam[i].speciesSlug];
      const bst = sp ? getBst(sp) : 300;
      const score = baseTeam[i].level * 10 + bst;
      if (score < weakestScore) {
        weakestScore = score;
        weakestIdx = i;
      }
    }

    const weakestSpec = baseTeam[weakestIdx];
    const weakestSpecies = SPECIES_BY_SLUG[weakestSpec.speciesSlug];
    const weakestBst = weakestSpecies ? getBst(weakestSpecies) : 0;

    // If all Lv. 100 and all are already max-tier, rotate slot based on clearCount so 1 Pokémon ALWAYS changes!
    const allMaxLevel = baseTeam.every((t) => t.level >= 100);
    const strongerAvailable = typePool.some(
      (sp) => !currentSlugs.has(sp.slug) && getBst(sp) > weakestBst
    );

    const replaceIdx =
      allMaxLevel && !strongerAvailable ? clearCount % baseTeam.length : weakestIdx;
    const replacedSlug = baseTeam[replaceIdx].speciesSlug;
    const replacement = pickCandidate(
      strongerAvailable ? weakestBst + 1 : 0,
      replacedSlug
    );
    const newLevel = Math.min(100, Math.max(baseTeam[replaceIdx].level, avgLevel));

    baseTeam[replaceIdx] = {
      speciesSlug: replacement.slug,
      level: newLevel,
      moves: pickMovesForSpec(replacement, newLevel),
    };
  }

  // Refresh moves for any leveled-up Pokémon
  return baseTeam.map((t) => {
    const sp = SPECIES_BY_SLUG[t.speciesSlug];
    return {
      speciesSlug: t.speciesSlug,
      level: Math.min(100, t.level),
      moves: sp ? pickMovesForSpec(sp, t.level) : t.moves,
    };
  });
}
