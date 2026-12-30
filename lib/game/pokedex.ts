import { PokemonSpecies, PokemonType } from './types';

export type PokedexDiscoveryStatus = 'unseen' | 'seen' | 'caught';

export interface PokedexFilterOptions {
  search: string;
  genFilter: number;
  typeFilter: PokemonType | 'all';
  statusFilter: 'all' | 'caught' | 'seen' | 'unseen';
  seenSet: ReadonlySet<string>;
  caughtSet: ReadonlySet<string>;
}

/**
 * Determines how much of a species' Pokédex entry is unlocked:
 * - 'unseen': only '?' icon and no information available
 * - 'seen': seen or defeated (wild or trainer) -> icon unlocked, full info locked
 * - 'caught': captured (or evolved into) -> full Pokédex information unlocked
 */
export function getPokedexDiscoveryStatus(
  slug: string,
  seenSet: ReadonlySet<string>,
  caughtSet: ReadonlySet<string>
): PokedexDiscoveryStatus {
  if (caughtSet.has(slug)) return 'caught';
  if (seenSet.has(slug)) return 'seen';
  return 'unseen';
}

export function filterPokedexSpecies(
  speciesList: readonly PokemonSpecies[],
  opts: PokedexFilterOptions
): PokemonSpecies[] {
  const q = opts.search.trim().toLowerCase();
  const numericQuery = q.replace(/^#/, '');

  return speciesList.filter((sp) => {
    const status = getPokedexDiscoveryStatus(sp.slug, opts.seenSet, opts.caughtSet);

    if (opts.genFilter !== 0 && sp.generation !== opts.genFilter) return false;

    // Prevent type filter from leaking types of uncaught Pokémon
    if (opts.typeFilter !== 'all') {
      if (status !== 'caught' || !sp.types.includes(opts.typeFilter)) return false;
    }

    if (opts.statusFilter === 'caught' && status !== 'caught') return false;
    if (opts.statusFilter === 'seen' && status === 'unseen') return false;
    if (opts.statusFilter === 'unseen' && status !== 'unseen') return false;

    if (q) {
      const idStr = String(sp.id);
      const paddedId = idStr.padStart(3, '0');
      const matchId =
        numericQuery.length > 0 && (idStr.includes(numericQuery) || paddedId.includes(numericQuery));

      if (status === 'unseen') {
        if (!matchId) return false;
      } else if (status === 'seen') {
        const matchName = sp.name.toLowerCase().includes(q);
        if (!matchId && !matchName) return false;
      } else {
        const matchName = sp.name.toLowerCase().includes(q);
        const matchRegion = sp.region.toLowerCase().includes(q);
        if (!matchId && !matchName && !matchRegion) return false;
      }
    }

    return true;
  });
}

export function getPokedexCounts(
  speciesList: readonly PokemonSpecies[],
  seenSet: ReadonlySet<string>,
  caughtSet: ReadonlySet<string>
): { total: number; seen: number; caught: number } {
  let seen = 0;
  let caught = 0;
  for (const sp of speciesList) {
    const status = getPokedexDiscoveryStatus(sp.slug, seenSet, caughtSet);
    if (status === 'caught') {
      caught += 1;
      seen += 1;
    } else if (status === 'seen') {
      seen += 1;
    }
  }
  return { total: speciesList.length, seen, caught };
}
