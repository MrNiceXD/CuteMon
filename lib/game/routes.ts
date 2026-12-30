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

// Authentic Sinnoh Journey Progression (Route 201 -> 202 -> 203 -> Oreburgh Gate -> [1º Ginásio: Roark]
// -> Route 204 -> Floaroma Town -> Valley Windworks -> Eterna Forest -> [2º Ginásio: Gardenia])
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
      catchWildCount: 1,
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
];

// Official Sinnoh Gyms 1 & 2 (Pokémon Diamond / Pearl / Platinum levels & iconic teams!)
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
];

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
  { id: 'city_twinleaf', kind: 'city', label: 'Twinleaf Town', sublabel: 'Centro Pokémon & Mart', x: 145, y: 472 },
  { id: 'node_r201', kind: 'route', label: 'Rota 201', sublabel: 'Prados de Twinleaf', x: 255, y: 458, routeId: 'sinnoh_route_201' },
  { id: 'node_r202', kind: 'route', label: 'Rota 202', sublabel: 'Caminho de Jubilife', x: 305, y: 372, routeId: 'sinnoh_route_202' },
  { id: 'node_r203', kind: 'route', label: 'Rota 203', sublabel: 'Colinas de Oreburgh', x: 438, y: 368, routeId: 'sinnoh_route_203' },
  { id: 'node_gate', kind: 'route', label: 'Oreburgh Gate', sublabel: 'Caverna Mt. Coronet', x: 572, y: 374, routeId: 'sinnoh_oreburgh_gate' },
  { id: 'city_oreburgh', kind: 'city', label: 'Oreburgh City', sublabel: '1º Ginásio · Centro · Mart', x: 706, y: 382, gymId: 'gym_oreburgh' },
  { id: 'node_r204', kind: 'route', label: 'Rota 204', sublabel: 'Trilha Norte', x: 305, y: 274, routeId: 'sinnoh_route_204' },
  { id: 'node_floaroma', kind: 'route', label: 'Floaroma Town', sublabel: 'Prado das Flores', x: 245, y: 192, routeId: 'sinnoh_floaroma_town' },
  { id: 'node_windworks', kind: 'route', label: 'Valley Windworks', sublabel: 'Usina Eólica', x: 392, y: 186, routeId: 'sinnoh_valley_windworks' },
  { id: 'node_eterna_forest', kind: 'route', label: 'Eterna Forest', sublabel: 'Bosque Ancestral', x: 530, y: 146, routeId: 'sinnoh_eterna_forest' },
  { id: 'city_eterna', kind: 'city', label: 'Eterna City', sublabel: '2º Ginásio · Centro · Mart', x: 688, y: 146, gymId: 'gym_eterna' },
];

export const SINNOH_MAP_EDGES: Array<[string, string]> = [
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
    badges: SINNOH_GYMS.map((gym) => ({
      badgeId: gym.badgeId,
      badgeName: gym.badgeName,
      gymId: gym.id,
      gymName: gym.name,
      city: gym.city,
      leaderId: gym.leader.id,
      leaderName: gym.leader.name,
      type: gym.type,
      team: gym.leader.team,
    })),
  },
  {
    regionId: 'kanto',
    regionName: 'Kanto',
    generationLabel: 'Gen I (Em breve)',
    badges: [],
  },
  {
    regionId: 'johto',
    regionName: 'Johto',
    generationLabel: 'Gen II (Em breve)',
    badges: [],
  },
];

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
  return SINNOH_GYMS.find((g) => g.id === normalized);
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
  return (
    progress.defeated >= route.challenge.defeatWildCount &&
    progress.caught >= route.challenge.catchWildCount &&
    progress.trainerDefeated
  );
}

export function isGymUnlocked(
  gym: GymDef,
  routeProgress: Record<string, RouteProgressState>
): boolean {
  const reqRoute = getRouteById(gym.requiredRouteId);
  const prog = getRouteProgress(routeProgress, reqRoute.id);
  return isRouteChallengeComplete(reqRoute, prog);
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
  const unlocked = isGymUnlocked(gym, routeProgress);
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
