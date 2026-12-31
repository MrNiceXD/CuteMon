import { BiomeType, MAP_SIZE } from './types';

export type TileKind =
  | 'grass'
  | 'tall_grass'
  | 'path'
  | 'water'
  | 'sand'
  | 'flower'
  | 'center_floor'
  | 'carpet'
  | 'mart_carpet'
  | 'medallion_red'
  | 'medallion_white'
  | 'medallion_band';

export type PropKind =
  | 'none'
  | 'tree'
  | 'pine'
  | 'rock'
  | 'bush'
  | 'fence'
  | 'sign'
  | 'lantern'
  | 'windmill'
  | 'crystal'
  | 'flower_arch'
  | 'mushroom'
  | 'heal_counter'
  | 'mart_counter'
  | 'pc_terminal'
  | 'quest_professor'
  | 'bench'
  | 'potted_plant'
  | 'wall_pillar';

export const POKECENTER_LANDMARKS = {
  healCounter: { x: 25, y: 20 },
  martCounter: { x: 31, y: 24 },
  pcTerminal: { x: 29, y: 20 },
  questProfessor: { x: 20, y: 24 },
} as const;

export interface MapTile {
  x: number;
  y: number;
  kind: TileKind;
  prop: PropKind;
  elevation: number; // 0 for water, 1 for land
  variant: number; // deterministic 0..3
  walkable: boolean;
}

export interface WorldMap {
  size: number;
  biome: BiomeType;
  tiles: MapTile[]; // flat array y * size + x
  spawnPoints: Array<{ x: number; y: number }>;
  playerSpawn: { x: number; y: number };
}

// Isometric diamond tile dimensions (classic 2:1 Ragnarok Online ratio)
export const TILE_W = 64;
export const TILE_H = 32;

function hash2D(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
}

export function gridToIso(gx: number, gy: number): { sx: number; sy: number } {
  return {
    sx: (gx - gy) * (TILE_W / 2),
    sy: (gx + gy) * (TILE_H / 2),
  };
}

export function isoToGrid(sx: number, sy: number): { gx: number; gy: number } {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  return {
    gx: (sx / halfW + sy / halfH) / 2,
    gy: (sy / halfH - sx / halfW) / 2,
  };
}

export function getTile(map: WorldMap, x: number, y: number): MapTile | null {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= map.size || iy >= map.size) return null;
  return map.tiles[iy * map.size + ix];
}

export function isTileWalkable(map: WorldMap, x: number, y: number): boolean {
  const tile = getTile(map, x, y);
  return tile !== null && tile.walkable;
}

/**
 * Checks walkability with a small entity body margin so characters glide cleanly
 * around prop corners instead of snagging.
 */
export function isCircleWalkable(map: WorldMap, x: number, y: number, radius = 0.22): boolean {
  return (
    isTileWalkable(map, x, y) &&
    isTileWalkable(map, x - radius, y) &&
    isTileWalkable(map, x + radius, y) &&
    isTileWalkable(map, x, y - radius) &&
    isTileWalkable(map, x, y + radius)
  );
}

/**
 * Find the nearest walkable tile center around (tx, ty).
 */
export function findNearestWalkableTile(
  map: WorldMap,
  tx: number,
  ty: number,
  maxRadius = 6
): { x: number; y: number } | null {
  const cx = Math.max(0, Math.min(map.size - 1, Math.floor(tx)));
  const cy = Math.max(0, Math.min(map.size - 1, Math.floor(ty)));
  if (isTileWalkable(map, cx, cy)) {
    return { x: cx, y: cy };
  }
  for (let r = 1; r <= maxRadius; r++) {
    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (isTileWalkable(map, nx, ny)) {
          const d = Math.hypot(dx, dy);
          if (d < bestDist) {
            bestDist = d;
            best = { x: nx, y: ny };
          }
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * Fast A* pathfinding on the 50x50 grid with strict corner-cutting prevention
 * so trainer & auto-combat NEVER get stuck behind trees, rocks, fences, or ponds.
 */
export function findPath(
  map: WorldMap,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  maxExpanded = 900
): Array<{ x: number; y: number }> {
  const sx = Math.max(0, Math.min(map.size - 1, Math.floor(startX)));
  const sy = Math.max(0, Math.min(map.size - 1, Math.floor(startY)));
  const target = findNearestWalkableTile(map, goalX, goalY, 6);
  if (!target) return [];
  const gx = target.x;
  const gy = target.y;

  if (sx === gx && sy === gy) return [{ x: gx + 0.5, y: gy + 0.5 }];

  const size = map.size;
  const key = (x: number, y: number) => y * size + x;
  const startKey = key(sx, sy);
  const goalKey = key(gx, gy);

  const gScore = new Float32Array(size * size);
  gScore.fill(1e9);
  const cameFrom = new Int32Array(size * size);
  cameFrom.fill(-1);
  const closed = new Uint8Array(size * size);

  const open: number[] = [startKey];
  const openSet = new Uint8Array(size * size);
  openSet[startKey] = 1;
  gScore[startKey] = 0;

  const h = (x: number, y: number) => Math.hypot(gx - x, gy - y);

  const dirs: Array<[number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let expanded = 0;
  let bestNode = startKey;
  let bestH = h(sx, sy);

  while (open.length > 0 && expanded < maxExpanded) {
    // Pick lowest f = g + h
    let bestIdx = 0;
    let bestF = 1e9;
    for (let i = 0; i < open.length; i++) {
      const k = open[i];
      const x = k % size;
      const y = (k - x) / size;
      const f = gScore[k] + h(x, y);
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();
    openSet[current] = 0;

    if (current === goalKey) {
      bestNode = current;
      break;
    }

    closed[current] = 1;
    expanded++;

    const cx = current % size;
    const cy = (current - cx) / size;
    const curH = h(cx, cy);
    if (curH < bestH) {
      bestH = curH;
      bestNode = current;
    }

    for (let i = 0; i < dirs.length; i++) {
      const [dx, dy, cost] = dirs[i];
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const nk = key(nx, ny);
      if (closed[nk]) continue;
      if (!map.tiles[nk].walkable) continue;

      // Prevent diagonal corner clipping against blocked neighbors
      if (dx !== 0 && dy !== 0) {
        if (!map.tiles[key(cx + dx, cy)].walkable || !map.tiles[key(cx, cy + dy)].walkable) {
          continue;
        }
      }

      const tentativeG = gScore[current] + cost;
      if (tentativeG < gScore[nk]) {
        cameFrom[nk] = current;
        gScore[nk] = tentativeG;
        if (!openSet[nk]) {
          open.push(nk);
          openSet[nk] = 1;
        }
      }
    }
  }

  // Reconstruct path (tile centers)
  const path: Array<{ x: number; y: number }> = [];
  let node = bestNode;
  while (node !== -1 && node !== startKey) {
    const x = node % size;
    const y = (node - x) / size;
    path.push({ x: x + 0.5, y: y + 0.5 });
    node = cameFrom[node];
  }
  path.reverse();
  return path;
}

/**
 * Deterministic 50x50 isometric Sinnoh route map generator supporting 6 distinct biomes:
 * meadow (Rota 201/202), hills (Rota 203/204), cave (Oreburgh Gate),
 * floaroma (Floaroma Town), windworks (Valley Windworks), forest (Floresta de Eterna).
 */
function generatePokemonCenterMap(size = MAP_SIZE): WorldMap {
  const tiles: MapTile[] = new Array(size * size);
  const center = Math.floor(size / 2); // 25
  const hallMin = center - 8; // 17
  const hallMax = center + 8; // 33

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = hash2D(x, y, 777);
      const variant = (x + y) % 4;
      let kind: TileKind = 'grass';
      let prop: PropKind = 'none';
      let walkable = false;

      const insideHall = x >= hallMin && x <= hallMax && y >= hallMin && y <= hallMax;
      const isHallBorder =
        insideHall && (x === hallMin || x === hallMax || y === hallMin || y === hallMax);

      if (insideHall) {
        kind = 'center_floor';
        walkable = true;

        // Perimeter border pillars around the Pokémon Center sanctuary (with open south entrance)
        if (isHallBorder) {
          const isSouthDoor = y === hallMax && Math.abs(x - center) <= 1;
          if (!isSouthDoor) {
            prop = (x + y) % 4 === 0 ? 'potted_plant' : 'wall_pillar';
            walkable = false;
          } else {
            kind = 'carpet';
            walkable = true;
          }
        } else {
          // Iconic Poké Ball emblem inlaid in the center floor (around 25, 25)
          const dx = x - center;
          const dy = y - center;
          const dist = Math.hypot(dx, dy);
          if (dist <= 2.65) {
            if (Math.abs(dy) === 0) {
              kind = Math.abs(dx) <= 0.6 ? 'medallion_white' : 'medallion_band';
            } else if (dy < 0) {
              kind = 'medallion_red';
            } else {
              kind = 'medallion_white';
            }
          }

          // Red welcome runner from south entrance to healing desk
          if (Math.abs(x - center) <= 1 && y >= center + 3 && y <= hallMax - 1) {
            kind = 'carpet';
          }
          if (Math.abs(x - center) <= 1 && y >= 21 && y <= 22) {
            kind = 'carpet';
          }

          // Blue Poké Mart floor zone on the east wing
          if (x >= 29 && x <= 32 && y >= 22 && y <= 26) {
            kind = 'mart_carpet';
          }
        }
      } else {
        // Lush exterior garden surrounding the Pokémon Center
        const nearHall = x >= hallMin - 3 && x <= hallMax + 3 && y >= hallMin - 3 && y <= hallMax + 3;
        if (y > hallMax && Math.abs(x - center) <= 1 && y <= hallMax + 6) {
          kind = 'path';
          walkable = true;
        } else if (nearHall && h > 0.72) {
          kind = 'flower';
          walkable = false;
        } else {
          kind = 'grass';
          if (h > 0.55) {
            prop = (x + y) % 2 === 0 ? 'tree' : 'pine';
          }
          walkable = false;
        }
      }

      tiles[y * size + x] = {
        x,
        y,
        kind,
        prop,
        elevation: 1,
        variant,
        walkable,
      };
    }
  }

  const placeProp = (x: number, y: number, prop: PropKind, walkable = false) => {
    const t = tiles[y * size + x];
    if (t) {
      t.prop = prop;
      t.walkable = walkable;
    }
  };

  // Interactive Nurse Joy Healing Counter (North-Center)
  placeProp(POKECENTER_LANDMARKS.healCounter.x, POKECENTER_LANDMARKS.healCounter.y, 'heal_counter', false);
  placeProp(22, 20, 'potted_plant', false);
  placeProp(28, 20, 'potted_plant', false);

  // Interactive PC Terminal
  placeProp(POKECENTER_LANDMARKS.pcTerminal.x, POKECENTER_LANDMARKS.pcTerminal.y, 'pc_terminal', false);

  // Interactive Poké Mart Counter (East Wing)
  placeProp(POKECENTER_LANDMARKS.martCounter.x, POKECENTER_LANDMARKS.martCounter.y, 'mart_counter', false);

  // Interactive Quest Professor NPC (West Wing — Professor Oak inspired)
  placeProp(POKECENTER_LANDMARKS.questProfessor.x, POKECENTER_LANDMARKS.questProfessor.y, 'quest_professor', false);

  // West & South Social Lounge benches for future multiplayer trainer gatherings
  placeProp(19, 27, 'bench', false);
  placeProp(21, 30, 'bench', false);
  placeProp(29, 30, 'bench', false);
  placeProp(19, 20, 'potted_plant', false);
  placeProp(31, 20, 'potted_plant', false);
  placeProp(22, 32, 'lantern', false);
  placeProp(28, 32, 'lantern', false);

  // Ensure spawn tile & approaches are completely walkable
  const playerSpawn = { x: center, y: center + 2 };
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tile = tiles[(playerSpawn.y + dy) * size + (playerSpawn.x + dx)];
      if (tile) {
        tile.prop = 'none';
        tile.walkable = true;
      }
    }
  }

  return {
    size,
    biome: 'pokecenter',
    tiles,
    spawnPoints: [],
    playerSpawn,
  };
}

export function generateWorldMap(
  size = MAP_SIZE,
  biome: BiomeType = 'meadow',
  seed = 42
): WorldMap {
  if (biome === 'pokecenter') {
    return generatePokemonCenterMap(size);
  }
  const tiles: MapTile[] = new Array(size * size);
  const center = Math.floor(size / 2); // 25

  const pondCx = biome === 'windworks' ? 37 : biome === 'coast' ? 39 : 36;
  const pondCy = biome === 'cave' ? 14 : biome === 'coast' ? 14 : 15;
  const pondRx = biome === 'forest' ? 4.2 : biome === 'marsh' || biome === 'coast' ? 6.8 : 5.4;
  const pondRy = biome === 'forest' ? 3.4 : biome === 'marsh' || biome === 'coast' ? 5.2 : 4.2;

  const pond2Cx = 12;
  const pond2Cy = 37;
  const pond2Rx = biome === 'windworks' || biome === 'marsh' || biome === 'coast' ? 6.2 : 4.2;
  const pond2Ry = biome === 'windworks' || biome === 'marsh' || biome === 'coast' ? 4.8 : 3.5;

  // Windworks iconic wind turbine coordinates
  const turbineCoords =
    biome === 'windworks'
      ? [
          { x: 14, y: 15 },
          { x: 35, y: 34 },
          { x: 17, y: 31 },
          { x: 32, y: 14 },
        ]
      : [];

  // Floaroma colorful flower arches flanking the crossroads
  const flowerArchCoords =
    biome === 'floaroma'
      ? [
          { x: center - 6, y: center - 3 },
          { x: center + 6, y: center - 3 },
          { x: center - 3, y: center + 6 },
          { x: center + 3, y: center + 6 },
        ]
      : [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = hash2D(x, y, seed);
      const h2 = hash2D(x, y, seed * 23 + 991);
      const variant = Math.floor(h * 4);

      let kind: TileKind = 'grass';
      let prop: PropKind = 'none';
      let elevation = 1;
      let walkable = true;

      // Perimeter wall tailored to each biome
      const edgeDist = Math.min(x, y, size - 1 - x, size - 1 - y);
      if (edgeDist <= 1) {
        if (biome === 'cave') {
          prop = (x + y) % 5 === 0 ? 'crystal' : 'rock';
        } else if (biome === 'hills') {
          prop = (x + y) % 2 === 0 ? 'rock' : 'pine';
        } else if (biome === 'forest') {
          prop = (x + y) % 3 === 0 ? 'tree' : 'pine';
        } else {
          prop = (x + y) % 2 === 0 ? 'pine' : 'tree';
        }
        walkable = false;
      } else if (edgeDist === 2 && h < (biome === 'forest' ? 0.72 : 0.55)) {
        if (biome === 'cave') {
          prop = h2 < 0.25 ? 'crystal' : 'rock';
        } else if (biome === 'hills') {
          prop = h2 < 0.5 ? 'rock' : 'pine';
        } else {
          prop = h2 < 0.5 ? 'tree' : 'pine';
        }
        walkable = false;
      }

      // Main crossroads & central plaza
      const distCenter = Math.hypot(x - center, y - center);
      const onHorizontalRoad = Math.abs(y - center) <= 1 && x >= 3 && x <= size - 4;
      const onVerticalRoad = Math.abs(x - center) <= 1 && y >= 3 && y <= size - 4;
      const onPlaza = distCenter <= 3.6;

      if (onPlaza || onHorizontalRoad || onVerticalRoad) {
        kind = 'path';
        prop = 'none';
        walkable = true;
      }

      // Water / River features
      const dPond1 = Math.hypot((x - pondCx) / pondRx, (y - pondCy) / pondRy);
      const dPond2 = Math.hypot((x - pond2Cx) / pond2Rx, (y - pond2Cy) / pond2Ry);
      const onWindworksCanal =
        biome === 'windworks' &&
        Math.abs(y - 11) <= 1.2 &&
        x >= 6 &&
        x <= size - 7 &&
        Math.abs(x - center) > 2;

      if (dPond1 < 0.92 || dPond2 < 0.92 || onWindworksCanal) {
        kind = 'water';
        prop = 'none';
        elevation = 0;
        walkable = false;
      } else if (dPond1 < 1.18 || dPond2 < 1.18) {
        if (kind !== 'path') {
          kind = 'sand';
          prop = 'none';
          walkable = true;
        }
      }

      // Biome-specific ground patches (tall grass / flowers / rocky ground)
      if (kind === 'grass' && prop === 'none' && edgeDist >= 3) {
        const wave =
          Math.sin(x * 0.34 + y * 0.17 + seed * 0.13) * Math.cos(y * 0.29 - x * 0.15) +
          Math.sin((x + y) * 0.12) * 0.4;

        if (biome === 'floaroma') {
          // Floaroma Town: sweeping vibrant wildflower meadows!
          if (wave > 0.12 && distCenter > 4.2) {
            kind = 'flower';
          } else if (wave < -0.28 && distCenter > 5.5) {
            kind = 'tall_grass';
          } else if (h > 0.65 && distCenter > 4.0) {
            kind = 'flower';
          }
        } else if (biome === 'cave') {
          // Oreburgh Gate: cave gravel patches (tall_grass rendered as cavern rubble/crystals)
          if (wave > 0.32 && distCenter > 5.5) {
            kind = 'tall_grass';
          } else if (h > 0.9 && distCenter > 5.0) {
            kind = 'sand';
          }
        } else if (biome === 'forest') {
          // Floresta de Eterna / Lost Tower / Route 215: lush deep tall grass & glowing forest glades
          if (wave > 0.22 && distCenter > 5.0) {
            kind = 'tall_grass';
          } else if (h > 0.9 && distCenter > 5.0) {
            kind = 'flower';
          }
        } else if (biome === 'marsh') {
          // Great Marsh / Route 212: dense bog tall grass & wet mud/sand banks
          if (wave > 0.18 && distCenter > 4.8) {
            kind = 'tall_grass';
          } else if (h > 0.86 && distCenter > 5.0) {
            kind = 'sand';
          }
        } else if (biome === 'snow') {
          // Route 216 / Lake Acuity: deep frost drifts & crystalline snow clearings
          if (wave > 0.28 && distCenter > 5.0) {
            kind = 'tall_grass';
          } else if (h > 0.92 && distCenter > 5.0) {
            kind = 'sand';
          }
        } else if (biome === 'coast') {
          // Route 218 / Route 222: sunny sandy coast & windswept grass
          if (wave > 0.36 && distCenter > 5.5) {
            kind = 'tall_grass';
          } else if (wave < -0.22 && distCenter > 5.0) {
            kind = 'sand';
          } else if (h > 0.88 && distCenter > 4.5) {
            kind = 'flower';
          }
        } else {
          if (wave > 0.34 && distCenter > 5.5) {
            kind = 'tall_grass';
          } else if (h > (biome === 'windworks' ? 0.84 : 0.88) && distCenter > 4.5) {
            kind = 'flower';
          }
        }
      }

      // Central plaza landmarks
      if (
        (x === center - 3 && y === center - 3) ||
        (x === center + 3 && y === center - 3) ||
        (x === center - 3 && y === center + 3) ||
        (x === center + 3 && y === center + 3)
      ) {
        prop = biome === 'cave' ? 'crystal' : 'lantern';
        walkable = false;
      }
      if (x === center + 2 && y === center - 2) {
        prop = 'sign';
        walkable = false;
      }

      // Dedicated landmarks for Valley Windworks & Floaroma Town
      if (turbineCoords.some((c) => c.x === x && c.y === y)) {
        kind = 'grass';
        prop = 'windmill';
        walkable = false;
      }
      if (flowerArchCoords.some((c) => c.x === x && c.y === y)) {
        kind = 'flower';
        prop = 'flower_arch';
        walkable = false;
      }

      // Scenic scattered biome props (well-spaced so pathfinding flows effortlessly)
      if (kind !== 'path' && kind !== 'water' && kind !== 'sand' && prop === 'none' && edgeDist >= 4) {
        const densityThreshold = biome === 'forest' ? 0.942 : biome === 'cave' ? 0.954 : 0.962;
        if (distCenter > 6.5 && h2 > densityThreshold) {
          if (biome === 'cave') {
            prop = h < 0.68 ? 'rock' : 'crystal';
            walkable = false;
          } else if (biome === 'hills') {
            prop = h < 0.48 ? 'rock' : h < 0.78 ? 'pine' : 'bush';
            walkable = prop === 'bush';
          } else if (biome === 'floaroma') {
            prop = h < 0.42 ? 'tree' : h < 0.76 ? 'bush' : 'lantern';
            walkable = prop === 'bush';
          } else if (biome === 'windworks') {
            prop = h < 0.35 ? 'rock' : h < 0.68 ? 'pine' : 'bush';
            walkable = prop === 'bush';
          } else if (biome === 'forest') {
            prop = h < 0.42 ? 'pine' : h < 0.72 ? 'tree' : h < 0.88 ? 'mushroom' : 'bush';
            walkable = prop === 'bush' || prop === 'mushroom';
          } else if (biome === 'marsh') {
            prop = h < 0.35 ? 'tree' : h < 0.65 ? 'mushroom' : h < 0.85 ? 'bush' : 'rock';
            walkable = prop === 'bush' || prop === 'mushroom';
          } else if (biome === 'snow') {
            prop = h < 0.58 ? 'pine' : h < 0.84 ? 'rock' : 'crystal';
            walkable = false;
          } else if (biome === 'coast') {
            prop = h < 0.42 ? 'tree' : h < 0.72 ? 'rock' : 'bush';
            walkable = prop === 'bush';
          } else {
            prop = h < 0.45 ? 'tree' : h < 0.72 ? 'pine' : h < 0.88 ? 'rock' : 'bush';
            walkable = prop === 'bush';
          }
        } else if (biome !== 'cave' && biome !== 'forest' && biome !== 'snow' && biome !== 'marsh' && y === 20 && x >= 11 && x <= 16) {
          prop = 'fence';
          walkable = false;
        } else if (biome !== 'cave' && biome !== 'forest' && biome !== 'snow' && biome !== 'marsh' && x === 31 && y >= 31 && y <= 35) {
          prop = 'fence';
          walkable = false;
        }
      }

      tiles[y * size + x] = {
        x,
        y,
        kind,
        prop,
        elevation,
        variant,
        walkable,
      };
    }
  }

  // Ensure central spawn area is completely open
  const playerSpawn = { x: center, y: center };
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const tile = tiles[(center + dy) * size + (center + dx)];
      if (tile) {
        tile.prop = 'none';
        tile.walkable = true;
      }
    }
  }

  // Collect valid wild spawn points
  const spawnPoints: Array<{ x: number; y: number }> = [];
  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) {
      const tile = tiles[y * size + x];
      const distCenter = Math.hypot(x - center, y - center);
      if (tile.walkable && distCenter >= 4.5) {
        if (tile.kind === 'tall_grass') {
          spawnPoints.push({ x, y }, { x, y });
        } else if (tile.kind === 'grass' || tile.kind === 'flower' || (biome === 'cave' && tile.kind === 'sand')) {
          spawnPoints.push({ x, y });
        }
      }
    }
  }

  return {
    size,
    biome,
    tiles,
    spawnPoints,
    playerSpawn,
  };
}

