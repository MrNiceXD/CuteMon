import { getIvStarRank } from './mechanics';
import { SINNOH_CHAMPION, SINNOH_GYMS } from './routes';
import {
  AbilityItemId,
  BallType,
  BattleItemId,
  EvolutionStoneId,
  PokemonInstance,
} from './types';

export type QuestTier = 'iniciante' | 'intermediario' | 'avancado' | 'mestre' | 'campeao';

export interface QuestReward {
  pokegold?: number;
  balls?: Partial<Record<BallType, number>>;
  items?: Partial<Record<BattleItemId, number>>;
  stones?: Partial<Record<EvolutionStoneId, number>>;
  abilityItems?: Partial<Record<AbilityItemId, number>>;
  tmId?: string;
}

export interface QuestProgressContext {
  totalDefeated: number;
  totalCaught: number;
  caughtSpeciesCount: number;
  seenSpeciesCount: number;
  defeatedGymIds: string[];
  evolutionsTriggered: number;
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  claimedQuestIds: string[];
}

export interface QuestDef {
  id: string;
  tier: QuestTier;
  title: string;
  description: string;
  target: number;
  getCurrent: (ctx: QuestProgressContext) => number;
  reward: QuestReward;
}

export interface QuestEvaluation {
  quest: QuestDef;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  canClaim: boolean;
}

export const QUEST_TIER_META: Record<
  QuestTier,
  { label: string; color: string; bg: string }
> = {
  iniciante: { label: 'Iniciante', color: '#4ade80', bg: 'rgba(34, 197, 94, 0.16)' },
  intermediario: { label: 'Intermediário', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
  avancado: { label: 'Avançado', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)' },
  mestre: { label: 'Mestre', color: '#c084fc', bg: 'rgba(192, 132, 252, 0.16)' },
  campeao: { label: 'Campeão', color: '#fb7185', bg: 'rgba(251, 113, 133, 0.16)' },
};

function allOwnedPokemon(ctx: QuestProgressContext): PokemonInstance[] {
  return [...ctx.party, ...ctx.pcBox];
}

function countStandardGyms(defeatedGymIds: string[]): number {
  const stdIds = new Set(SINNOH_GYMS.map((g) => g.id));
  return defeatedGymIds.filter((id) => stdIds.has(id)).length;
}

export const PROF_QUESTS: QuestDef[] = [
  {
    id: 'quest_first_field_research',
    tier: 'iniciante',
    title: 'Estudo de Campo em Sinnoh',
    description: 'Derrote 25 Pokémon selvagens para registrar padrões de combate.',
    target: 25,
    getCurrent: (ctx) => ctx.totalDefeated,
    reward: {
      pokegold: 350,
      balls: { pokeball: 10, greatball: 3 },
      items: { potion: 5 },
    },
  },
  {
    id: 'quest_dex_collector_1',
    tier: 'iniciante',
    title: 'Pesquisador da Pokédex I',
    description: 'Capture 10 espécies diferentes para expandir os registros do Prof. Quests.',
    target: 10,
    getCurrent: (ctx) => ctx.caughtSpeciesCount,
    reward: {
      pokegold: 500,
      balls: { greatball: 6 },
      items: { super_potion: 4 },
    },
  },
  {
    id: 'quest_evolution_spark',
    tier: 'iniciante',
    title: 'Despertar Evolutivo',
    description: 'Realize 3 evoluções em sua equipe (por nível ou Pedra de Evolução).',
    target: 3,
    getCurrent: (ctx) => ctx.evolutionsTriggered,
    reward: {
      pokegold: 650,
      stones: { link_stone: 1 },
      items: { super_potion: 5 },
    },
  },
  {
    id: 'quest_two_badges',
    tier: 'intermediario',
    title: 'Rumo ao Centro de Sinnoh',
    description: 'Conquiste 2 Insígnias de Ginásio de Sinnoh (Oreburgh e Eterna).',
    target: 2,
    getCurrent: (ctx) => countStandardGyms(ctx.defeatedGymIds),
    reward: {
      pokegold: 900,
      balls: { greatball: 8, ultraball: 2 },
      stones: { leaf_stone: 1, thunder_stone: 1 },
    },
  },
  {
    id: 'quest_veteran_hunters',
    tier: 'intermediario',
    title: 'Treinamento Intensivo',
    description: 'Derrote 150 Pokémon selvagens explorando as rotas de Sinnoh.',
    target: 150,
    getCurrent: (ctx) => ctx.totalDefeated,
    reward: {
      pokegold: 1200,
      items: { hyper_potion: 3, revive: 2 },
      tmId: 'tm35_flamethrower',
    },
  },
  {
    id: 'quest_dex_collector_2',
    tier: 'intermediario',
    title: 'Pesquisador da Pokédex II',
    description: 'Capture 25 espécies distintas para o catálogo científico de Sinnoh.',
    target: 25,
    getCurrent: (ctx) => ctx.caughtSpeciesCount,
    reward: {
      pokegold: 1500,
      balls: { ultraball: 8 },
      abilityItems: { ability_capsule: 1 },
    },
  },
  {
    id: 'quest_four_badges',
    tier: 'avancado',
    title: 'Metade da Jornada',
    description: 'Conquiste 4 Insígnias de Ginásio de Sinnoh.',
    target: 4,
    getCurrent: (ctx) => countStandardGyms(ctx.defeatedGymIds),
    reward: {
      pokegold: 2000,
      stones: { water_stone: 1, fire_stone: 1 },
      tmId: 'tm29_psychic',
    },
  },
  {
    id: 'quest_elite_genetics',
    tier: 'avancado',
    title: 'Genética de Elite (4★+)',
    description: 'Possua 3 Pokémon com classificação de IVs de 4★ ou 5★ na equipe ou PC.',
    target: 3,
    getCurrent: (ctx) =>
      allOwnedPokemon(ctx).filter((p) => getIvStarRank(p.ivs) >= 4).length,
    reward: {
      pokegold: 2400,
      abilityItems: { ability_capsule: 1, ability_patch: 1 },
      balls: { ultraball: 10 },
    },
  },
  {
    id: 'quest_dex_collector_3',
    tier: 'avancado',
    title: 'Enciclopédia Viva',
    description: 'Capture 45 espécies diferentes em Sinnoh.',
    target: 45,
    getCurrent: (ctx) => ctx.caughtSpeciesCount,
    reward: {
      pokegold: 3000,
      stones: { dusk_stone: 1, shiny_stone: 1, moon_stone: 1 },
      tmId: 'tm36_sludge_bomb',
    },
  },
  {
    id: 'quest_all_eight_badges',
    tier: 'mestre',
    title: 'Desafiante da Liga Pokémon',
    description: 'Conquiste todas as 8 Insígnias oficiais de Sinnoh.',
    target: 8,
    getCurrent: (ctx) => countStandardGyms(ctx.defeatedGymIds),
    reward: {
      pokegold: 4500,
      items: { max_potion: 4, revive: 3 },
      tmId: 'tm26_earthquake',
    },
  },
  {
    id: 'quest_level_sixty_squad',
    tier: 'mestre',
    title: 'Esquadrão de Alto Nível',
    description: 'Eleve 3 Pokémon ao Nível 60 ou superior para enfrentar a Liga.',
    target: 3,
    getCurrent: (ctx) => allOwnedPokemon(ctx).filter((p) => p.level >= 60).length,
    reward: {
      pokegold: 4000,
      abilityItems: { ability_patch: 1 },
      stones: { ice_stone: 1, link_stone: 1 },
    },
  },
  {
    id: 'quest_sinnoh_champion',
    tier: 'campeao',
    title: 'Coroa de Sinnoh',
    description: 'Derrote a Campeã Cynthia na Liga Pokémon e libere o Santuário dos Iniciais.',
    target: 1,
    getCurrent: (ctx) => (ctx.defeatedGymIds.includes(SINNOH_CHAMPION.id) ? 1 : 0),
    reward: {
      pokegold: 8000,
      balls: { ultraball: 25 },
      abilityItems: { ability_patch: 2 },
      items: { max_potion: 5, revive: 5 },
    },
  },
];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(
  PROF_QUESTS.map((q) => [q.id, q])
);

export function evaluateQuestStatus(
  quest: QuestDef,
  ctx: QuestProgressContext
): QuestEvaluation {
  const raw = Math.max(0, Math.floor(quest.getCurrent(ctx)));
  const current = Math.min(quest.target, raw);
  const completed = raw >= quest.target;
  const claimed = ctx.claimedQuestIds.includes(quest.id);
  return {
    quest,
    current,
    target: quest.target,
    completed,
    claimed,
    canClaim: completed && !claimed,
  };
}

export function evaluateAllQuests(ctx: QuestProgressContext): QuestEvaluation[] {
  return PROF_QUESTS.map((q) => evaluateQuestStatus(q, ctx));
}

export function getClaimableQuestCount(ctx: QuestProgressContext): number {
  let count = 0;
  for (const q of PROF_QUESTS) {
    if (evaluateQuestStatus(q, ctx).canClaim) count += 1;
  }
  return count;
}
