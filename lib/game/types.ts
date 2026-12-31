export type PokemonType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';

export type GrowthGroup =
  | 'erratic'
  | 'fast'
  | 'medium-fast'
  | 'medium-slow'
  | 'slow'
  | 'fluctuating';

export type StatusCondition = 'none' | 'paralysis' | 'burn' | 'poison' | 'sleep' | 'freeze';

export type WeatherType = 'none' | 'sun' | 'rain' | 'sandstorm' | 'hail';

export type BattleStageStatKey = 'atk' | 'def' | 'spa' | 'spd' | 'spe';

export type BattleStatStages = Record<BattleStageStatKey, number>;

export type MoveCategory = 'physical' | 'special' | 'status';

export type BallType = 'pokeball' | 'greatball' | 'ultraball';

export type BattleItemId =
  | 'potion'
  | 'super_potion'
  | 'hyper_potion'
  | 'max_potion'
  | 'full_heal'
  | 'revive';

export type EvolutionStoneId =
  | 'thunder_stone'
  | 'water_stone'
  | 'fire_stone'
  | 'leaf_stone'
  | 'moon_stone'
  | 'shiny_stone'
  | 'dusk_stone'
  | 'ice_stone'
  | 'link_stone';

export type AbilityItemId = 'ability_capsule' | 'ability_patch';

export type BiomeType =
  | 'meadow'
  | 'hills'
  | 'cave'
  | 'floaroma'
  | 'windworks'
  | 'forest'
  | 'marsh'
  | 'snow'
  | 'coast'
  | 'pokecenter';

export interface StatsBlock {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface NatureDef {
  id: string;
  name: string;
  increased: Exclude<StatKey, 'hp'> | null;
  decreased: Exclude<StatKey, 'hp'> | null;
}

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
}

export interface MoveStatChange {
  stat: BattleStageStatKey;
  stages: number;
  target: 'self' | 'opponent';
  chance: number; // 0..1
}

export interface MoveDef {
  id: string;
  name: string;
  type: PokemonType;
  category: MoveCategory;
  power: number;
  accuracy: number;
  pp: number;
  priority?: number;
  drainRatio?: number;
  recoilRatio?: number;
  flinchChance?: number;
  highCrit?: boolean;
  neverMiss?: boolean;
  isContact?: boolean;
  isPunch?: boolean;
  isSound?: boolean;
  isBullet?: boolean;
  statChanges?: MoveStatChange[];
  description: string;
  statusEffect?: {
    condition: Exclude<StatusCondition, 'none'>;
    chance: number;
  };
}

export interface LearnsetEntry {
  level: number;
  moveId: string;
}

export interface EvolutionDef {
  toSlug: string;
  level?: number;
  stone?: EvolutionStoneId;
}

export interface PokemonSpecies {
  id: number;
  slug: string;
  name: string;
  generation: number;
  region: string;
  isStarter: boolean;
  types: PokemonType[];
  baseStats: StatsBlock;
  baseExp: number;
  catchRate: number;
  growthGroup: GrowthGroup;
  evYield: Partial<StatsBlock>;
  femaleRatio: number; // 0..1 or -1 for genderless
  heightM: number;
  weightKg: number;
  learnset: LearnsetEntry[];
  evolution?: EvolutionDef;
  evolvesFrom?: string;
  stage?: 1 | 2 | 3;
  family?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface PokemonInstance {
  uid: string;
  speciesSlug: string;
  nickname: string;
  level: number;
  exp: number;
  ivs: StatsBlock;
  evs: StatsBlock;
  natureId: string;
  gender: 'M' | 'F' | 'N';
  isShiny: boolean;
  currentHp: number;
  maxHp: number;
  status: StatusCondition;
  sleepTurns?: number;
  moves: string[];
  rememberedMoves?: string[];
  abilityId?: string;
  isHiddenAbility?: boolean;
  caughtBall: BallType;
  caughtAt: number;
}

export interface SpeciesBallRule {
  ball: BallType;
  autoCatch: boolean;
  /** Which IV Star Ranks (0..5) to auto-catch. Empty or omitted = all stars (0..5). */
  allowedStars?: number[];
  /** Always auto-catch Shiny specimens of this species even if star rank doesn't match. */
  alwaysCatchShiny?: boolean;
  /** Restrict auto-catch strictly to Shiny specimens of this species. */
  onlyShiny?: boolean;
}

export interface BallConfig {
  fallbackBall: BallType;
  rules: Record<string, SpeciesBallRule>;
}

export interface PiedadeConfig {
  applyToAll: boolean;
  species: Record<string, boolean>;
}

export interface RouteEncounterEntry {
  slug: string;
  weight: number;
  minLevel: number;
  maxLevel: number;
}

export type RouteEncounterDef = RouteEncounterEntry;

export interface TrainerPokemonSpec {
  speciesSlug: string;
  level: number;
  moves?: string[];
}

export interface TrainerBattleDef {
  id: string;
  kind: 'route_trainer' | 'gym_leader';
  name: string;
  title: string;
  quote?: string;
  victoryQuote?: string;
  rewardGold: number;
  routeId?: string;
  gymId?: string;
  gymType?: PokemonType;
  badgeId?: string;
  badgeName?: string;
  isChampion?: boolean;
  team: TrainerPokemonSpec[];
}

export interface RouteChallengeDef {
  defeatWildCount: number;
  catchWildCount: number;
  trainer: TrainerBattleDef;
}

export interface RouteDef {
  id: string;
  order: number;
  regionId: string;
  regionName: string;
  name: string;
  subtitle: string;
  biome: BiomeType;
  weather?: WeatherType;
  mapSeed: number;
  minLevel: number;
  maxLevel: number;
  isSafeZone?: boolean;
  encounters: RouteEncounterEntry[];
  challenge: RouteChallengeDef;
  unlocksRouteId?: string;
  unlocksGymId?: string;
}

export interface GymRematchRequirement {
  defeatTypeCount: number;
  pokegoldCost: number;
}

export interface GymDef {
  id: string;
  order: number;
  regionId: string;
  regionName: string;
  city: string;
  name: string;
  type: PokemonType;
  badgeId: string;
  badgeName: string;
  requiredRouteId: string;
  requiredGymIds?: string[];
  isChampion?: boolean;
  unlocksRouteId?: string;
  rematchRequirement: GymRematchRequirement;
  leader: TrainerBattleDef;
}

export interface RouteProgressState {
  defeated: number;
  caught: number;
  trainerDefeated: boolean;
}

export interface TmDef {
  id: string;
  code: string;
  moveId: string;
  type: PokemonType;
  generation: number;
  genLabel: string;
  isHm?: boolean;
  gymRewardTypes?: PokemonType[];
}

export interface BattleItemDef {
  id: BattleItemId;
  name: string;
  cost: number;
  description: string;
  healAmount?: number;
  fullHealHp?: boolean;
  cureStatus?: boolean;
  reviveRatio?: number;
}

export interface EvolutionStoneDef {
  id: EvolutionStoneId;
  name: string;
  description: string;
  dropTypes: PokemonType[];
  color: string;
}

export interface AbilityItemDef {
  id: AbilityItemId;
  name: string;
  description: string;
  color: string;
}

export interface GameStats {
  defeated: number;
  caught: number;
  ballsThrown: number;
  pokegoldDropped: number;
  pokegoldSpent: number;
  piedadeTriggers: number;
  shiniesSeen: number;
}

export interface PersistentSaveState {
  version: number;
  starterSlug: string;
  pokegold: number;
  piedadeActive: boolean;
  piedadeConfig: PiedadeConfig;
  autoReturnFromCenter: boolean;
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  ballConfig: BallConfig;
  seenSpecies: string[];
  caughtSpecies: string[];
  speciesDefeatedCounts?: Record<string, number>;
  speciesCaughtCounts?: Record<string, number>;
  claimedQuestIds?: string[];
  evolutionsTriggered?: number;
  currentRouteId: string;
  lastAdventureRouteId: string;
  unlockedRouteIds: string[];
  visitedRouteIds: string[];
  routeProgress: Record<string, RouteProgressState>;
  defeatedGymIds: string[];
  gymClears: Record<string, number>;
  gymPoints: Record<string, number>;
  gymDynamicTeams: Record<string, TrainerPokemonSpec[]>;
  gymRematchDefeats: Record<string, number>;
  defeatedByType: Partial<Record<PokemonType, number>>;
  trainerPoints: number;
  unlockedRegionIds: string[];
  badges: string[];
  bagBalls: Record<BallType, number>;
  bagItems: Record<BattleItemId, number>;
  ownedTms: Record<string, number>;
  unlockedShopTms: string[];
  evolutionStones: Record<EvolutionStoneId, number>;
  abilityItems: Record<AbilityItemId, number>;
  stats: GameStats;
  trainerPos?: { x: number; y: number };
  savedAt: number;
}

export interface BattleLogEntry {
  id: number;
  timestamp?: number;
  text: string;
  tone: 'neutral' | 'damage' | 'gold' | 'catch' | 'piedade' | 'levelup' | 'warn';
}

export type CombatLogEntry = BattleLogEntry;

export interface ActiveWildSnapshot {
  uid: string;
  speciesSlug: string;
  name: string;
  level: number;
  types: PokemonType[];
  currentHp: number;
  maxHp: number;
  status: StatusCondition;
  isShiny: boolean;
  ivTotal: number;
  ivPercent: number;
  ivStars: number;
  inCatchAnimation: boolean;
  catchRate: number;
  piedadeProtected: boolean;
}

export type GamePhase = 'title' | 'playing' | 'paused';

export interface HudSnapshot {
  phase: GamePhase;
  pokegold: number;
  piedadeActive: boolean;
  piedadeConfig: PiedadeConfig;
  speedMultiplier: 1 | 2;
  muted: boolean;
  autoBattle: boolean;
  autoReturnFromCenter: boolean;
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  ballConfig: BallConfig;
  seenSpecies: string[];
  caughtSpecies: string[];
  speciesDefeatedCounts: Record<string, number>;
  speciesCaughtCounts: Record<string, number>;
  claimedQuestIds: string[];
  evolutionsTriggered: number;
  currentWeather: WeatherType;
  currentRouteId: string;
  lastAdventureRouteId: string;
  unlockedRouteIds: string[];
  visitedRouteIds: string[];
  routeProgress: Record<string, RouteProgressState>;
  defeatedGymIds: string[];
  gymClears: Record<string, number>;
  gymPoints: Record<string, number>;
  gymDynamicTeams: Record<string, TrainerPokemonSpec[]>;
  gymRematchDefeats: Record<string, number>;
  defeatedByType: Partial<Record<PokemonType, number>>;
  trainerPoints: number;
  unlockedRegionIds: string[];
  badges: string[];
  bagBalls: Record<BallType, number>;
  bagItems: Record<BattleItemId, number>;
  ownedTms: Record<string, number>;
  unlockedShopTms: string[];
  evolutionStones: Record<EvolutionStoneId, number>;
  abilityItems: Record<AbilityItemId, number>;
  stats: GameStats;
  activeTarget: ActiveWildSnapshot | null;
  wildCount: number;
  wildBySpecies: Record<string, number>;
  logs: BattleLogEntry[];
  trainerPos: { x: number; y: number };
  regionLabel: string;
}

export const BALL_COSTS: Record<BallType, number> = {
  pokeball: 10,
  greatball: 50,
  ultraball: 200,
};

export const BALL_BONUS: Record<BallType, number> = {
  pokeball: 1.0,
  greatball: 1.5,
  ultraball: 2.0,
};

export const BALL_LABELS: Record<BallType, string> = {
  pokeball: 'Poké Ball',
  greatball: 'Great Ball',
  ultraball: 'Ultra Ball',
};

export interface EvolutionEvent {
  oldSlug: string;
  oldName: string;
  newSlug: string;
  newName: string;
  isShiny: boolean;
  level: number;
}

export const PIEDADE_COST = 0;
export const TM_SHOP_PRICE = 1000;
export const WILD_TARGET_COUNT = 18;
export const MAP_SIZE = 50;
export const MAX_PARTY_SIZE = 6;
export const WILD_MIN_LEVEL = 2;
export const WILD_MAX_LEVEL = 10;
