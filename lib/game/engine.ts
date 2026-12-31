import {
  applyAbilityCapsule,
  applyAbilityPatch,
  getOverworldAbilityEffects,
  resolvePokemonAbility,
  WEATHER_META_PT,
} from './abilities';
import { soundEngine } from './audio';
import { MOVES, SPECIES_BY_SLUG, TYPE_COLORS, TYPE_LABELS_PT } from './data';
import {
  attemptCapture,
  calculateDamage,
  canInflictStatus,
  getInstanceStats,
  getIvPercent,
  getIvStarRank,
  getIvTotal,
  getStatusEndOfTurnDamage,
  STATUS_META_PT,
} from './mechanics';
import { evaluateQuestStatus, QUEST_BY_ID } from './quests';
import {
  addCaughtPokemon,
  applyBlackoutPenalty,
  applyDamageWithPiedade,
  applyOverworldItemToPokemon,
  awardExpAndEvs,
  createDefaultBallConfig,
  createInitialSaveState,
  createPokemonInstance,
  evolvePokemonWithStone,
  findFirstHealthyPartyIndex,
  healEntireParty,
  movePartyToPc,
  movePcToParty,
  partyHasFalseSwipe,
  persistSaveState,
  releaseFromPc,
  resolveAutoReturnRouteId,
  rollPokegoldDrop,
  selectBestMove,
  setPartyLeader,
  shouldAutoCatchWild,
  shouldAutoReturnFromPokeCenter,
  shouldUsePiedadeForTarget,
  updatePokemonActiveMoves,
} from './simulation';
import {
  ALL_SINNOH_GYMS,
  buildNextGymTeam,
  DEFAULT_ROUTE_ID,
  getGymById,
  getGymRematchStatus,
  getRouteById,
  getRouteProgress,
  getTotalGymPoints,
  isRouteChallengeComplete,
  POKEMON_CENTER_ROUTE_ID,
  rollRouteEncounter,
} from './routes';
import {
  BATTLE_ITEMS,
  EVOLUTION_STONES,
  rollEvolutionStoneDrop,
  teachTmMoveToPokemon,
  TM_BY_ID,
} from './tms';
import {
  drawTrainer,
  getBallCanvas,
  getPokeGoldCoinCanvas,
  getPokemonCanvas,
} from './sprites';
import {
  AbilityItemId,
  BALL_COSTS,
  BALL_LABELS,
  BallConfig,
  BallType,
  BattleItemId,
  CombatLogEntry,
  EvolutionEvent,
  EvolutionStoneId,
  HudSnapshot,
  PersistentSaveState,
  PiedadeConfig,
  PokemonInstance,
  RouteDef,
  TM_SHOP_PRICE,
  TrainerBattleDef,
  WILD_TARGET_COUNT,
} from './types';
import {
  findNearestWalkableTile,
  findPath,
  generateWorldMap,
  getTile,
  gridToIso,
  isCircleWalkable,
  isTileWalkable,
  isoToGrid,
  MapTile,
  POKECENTER_LANDMARKS,
  TILE_H,
  TILE_W,
  WorldMap,
} from './world';

interface WildEntity {
  instance: PokemonInstance;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  wanderTimer: number;
  walkPhase: number;
  facingX: number;
  hitFlash: number;
  lungeTimer: number;
  lungeDirX: number;
  lungeDirY: number;
  koTimer: number; // > 0 when playing KO dissolve
  attackCooldown: number;
  statusTickTimer: number;
  piedadeProtected: boolean;
  inCatchAnimation: boolean;
  scaleX: number;
  scaleY: number;
  autoCatchRetryCooldown: number;
  caughtFlag: boolean;
}

interface GoldDrop {
  id: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  amount: number;
  age: number;
  collected: boolean;
}

interface BallThrowAnim {
  ball: BallType;
  targetUid: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  flightDuration: number;
  phase: 'flying' | 'wobble' | 'success' | 'fail';
  wobbleDuration: number;
  shakesPlanned: number;
  caughtResult: boolean;
  criticalCapture: boolean;
  resolved: boolean;
  lastShakePlayed: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  text: string;
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

interface ClickMarker {
  x: number;
  y: number;
  life: number;
}

const MAX_PARTICLES = 240;

export class PokeRealmEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapTerrainCanvas: HTMLCanvasElement | null = null;
  private groundCanvas: HTMLCanvasElement | null = null;
  private tallGrassSprite: HTMLCanvasElement | null = null;
  private propSpriteCache = new Map<string, HTMLCanvasElement>();
  private groundOriginX = 0;
  private groundOriginY = 0;
  private minimapTimer = 0;
  private titleRenderTimer = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onWorldInteract?: (kind: 'mart' | 'pc' | 'quests') => void;
  private onEvolution?: (evt: EvolutionEvent) => void;

  private currentRoute: RouteDef;
  private map: WorldMap;
  private save: PersistentSaveState;
  private phase: 'title' | 'playing' | 'paused' = 'title';
  private battlePaused = false;
  private speedMultiplier: 1 | 2 = 1;
  private autoBattle = true;
  private pokeCenterAutoReturnTimer = 0;
  private autoReturnPending = false;

  // Trainer & follower state
  private trainerX = 25;
  private trainerY = 25;
  private trainerFacingX = 1;
  private trainerWalkPhase = 0;
  private trainerMoving = false;
  private moveGoal: { x: number; y: number } | null = null;
  private movePath: Array<{ x: number; y: number }> = [];
  private pathGoalKey = '';
  private repathTimer = 0;
  private stuckTimer = 0;
  private lastStuckCheckX = 25;
  private lastStuckCheckY = 25;
  private unreachableWilds = new Map<string, number>();

  private followerX = 24;
  private followerY = 25;
  private followerFacingX = 1;
  private followerWalkPhase = 0;
  private followerMoving = false;
  private followerHitFlash = 0;
  private followerLunge = 0;
  private followerLungeDirX = 0;
  private followerLungeDirY = 0;
  private followerAttackCooldown = 0.7;

  // Entities
  private wilds: WildEntity[] = [];
  private drops: GoldDrop[] = [];
  private dropIdCounter = 1;
  private activeTargetUid: string | null = null;
  private activeBallAnim: BallThrowAnim | null = null;
  private spawnTimer = 0;

  // Pooled FX
  private particles: Particle[] = [];
  private particleCursor = 0;
  private floatingTexts: FloatingText[] = [];
  private clickMarker: ClickMarker | null = null;

  // Camera
  private camX = 0;
  private camY = 0;
  private zoom = 1.08;
  private trauma = 0;
  private hitstopTimer = 0;
  private worldTime = 0;

  // Logs & UI sync
  private logs: CombatLogEntry[] = [];
  private logIdCounter = 1;
  private hudEmitTimer = 0;
  private saveTimer = 0;

  // Input state
  private keys = new Set<string>();
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    initialSave?: PersistentSaveState | null,
    onWorldInteract?: (kind: 'mart' | 'pc' | 'quests') => void,
    onEvolution?: (evt: EvolutionEvent) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onHudUpdate = onHudUpdate;
    this.onWorldInteract = onWorldInteract;
    this.onEvolution = onEvolution;

    // Pre-allocate particle pool
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#ffffff',
      });
    }

    // Use saved state or temporary preview state for title tour
    if (initialSave) {
      this.save = initialSave;
    } else {
      this.save = createInitialSaveState('chimchar');
    }

    this.currentRoute = getRouteById(this.save.currentRouteId);
    this.map = generateWorldMap(50, this.currentRoute.biome, this.currentRoute.mapSeed);

    if (initialSave) {
      this.trainerX = initialSave.trainerPos?.x ?? this.map.playerSpawn.x;
      this.trainerY = initialSave.trainerPos?.y ?? this.map.playerSpawn.y;
      if (!isTileWalkable(this.map, this.trainerX, this.trainerY)) {
        this.trainerX = this.map.playerSpawn.x;
        this.trainerY = this.map.playerSpawn.y;
      }
    } else {
      this.trainerX = this.map.playerSpawn.x;
      this.trainerY = this.map.playerSpawn.y;
    }

    this.followerX = this.trainerX - 1.1;
    this.followerY = this.trainerY + 0.5;
    const initIso = gridToIso(this.trainerX, this.trainerY);
    this.camX = initIso.sx;
    this.camY = initIso.sy;

    // Populate initial wild Pokémon for adventure routes (never in safe zones like Centro Pokémon)
    if (!this.currentRoute.isSafeZone) {
      this.spawnInitialRouteWilds();
    }

    this.setupListeners();
    this.updateCanvasSize();
    this.emitHud();
    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  public setMinimapCanvas(el: HTMLCanvasElement | null): void {
    this.minimapCanvas = el;
  }

  private setupListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.updateCanvasSize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.resizeObserver?.disconnect();
  }

  private updateCanvasSize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.viewW = Math.max(320, Math.floor(rect.width));
    this.viewH = Math.max(240, Math.floor(rect.height));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      if (this.phase === 'playing') {
        e.preventDefault();
      }
    }
    this.keys.add(k);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private handleBlur = (): void => {
    this.keys.clear();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keys.clear();
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    this.zoom = Math.max(0.72, Math.min(1.55, this.zoom + delta));
  };

  private screenToWorldIso(clientX: number, clientY: number): { sx: number; sy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    return {
      sx: (cx - this.viewW / 2) / this.zoom + this.camX,
      sy: (cy - this.viewH / 2) / this.zoom + this.camY,
    };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    const iso = this.screenToWorldIso(e.clientX, e.clientY);

    // Interactive Pokémon Center counters (Nurse Joy, Poké Mart, PC Terminal)
    if (this.currentRoute.isSafeZone && this.map.biome === 'pokecenter') {
      const healPos = gridToIso(POKECENTER_LANDMARKS.healCounter.x, POKECENTER_LANDMARKS.healCounter.y);
      if (Math.hypot(iso.sx - healPos.sx, iso.sy - (healPos.sy - 20)) < 46) {
        this.healPartyAtCenter();
        return;
      }
      const martPos = gridToIso(POKECENTER_LANDMARKS.martCounter.x, POKECENTER_LANDMARKS.martCounter.y);
      if (Math.hypot(iso.sx - martPos.sx, iso.sy - (martPos.sy - 20)) < 46) {
        soundEngine.playUiClick();
        this.onWorldInteract?.('mart');
        return;
      }
      const pcPos = gridToIso(POKECENTER_LANDMARKS.pcTerminal.x, POKECENTER_LANDMARKS.pcTerminal.y);
      if (Math.hypot(iso.sx - pcPos.sx, iso.sy - (pcPos.sy - 20)) < 38) {
        soundEngine.playUiClick();
        this.onWorldInteract?.('pc');
        return;
      }
      const profPos = gridToIso(
        POKECENTER_LANDMARKS.questProfessor.x,
        POKECENTER_LANDMARKS.questProfessor.y
      );
      if (Math.hypot(iso.sx - profPos.sx, iso.sy - (profPos.sy - 20)) < 44) {
        soundEngine.playUiClick();
        this.onWorldInteract?.('quests');
        return;
      }
    }

    // Check if player clicked a wild Pokémon to prioritize targeting
    let clickedWild: WildEntity | null = null;
    let bestDist = 36;
    for (const w of this.wilds) {
      if (w.koTimer > 0 || w.caughtFlag) continue;
      const wp = gridToIso(w.x, w.y);
      const d = Math.hypot(iso.sx - wp.sx, iso.sy - (wp.sy - 18));
      if (d < bestDist) {
        bestDist = d;
        clickedWild = w;
      }
    }

    if (clickedWild) {
      this.activeTargetUid = clickedWild.instance.uid;
      this.markSeen(clickedWild.instance.speciesSlug);
      this.moveGoal = null;
      this.movePath = [];
      this.pathGoalKey = '';
      this.repathTimer = 0;
      this.stuckTimer = 0;
      this.lastStuckCheckX = this.trainerX;
      this.lastStuckCheckY = this.trainerY;
      this.unreachableWilds.clear();
      this.movePath = findPath(this.map, this.trainerX, this.trainerY, clickedWild.x, clickedWild.y);
      this.pathGoalKey = clickedWild.instance.uid;
      this.repathTimer = 0.55;
      this.unreachableWilds.delete(clickedWild.instance.uid);
      this.clickMarker = { x: clickedWild.x, y: clickedWild.y, life: 0.45 };
      this.pushLog(`Alvo selecionado: ${clickedWild.instance.nickname} Lv.${clickedWild.instance.level}`, 'neutral');
      soundEngine.playUiClick();
      this.emitHud();
      return;
    }

    // Otherwise walk toward clicked ground tile using A* pathfinding
    const grid = isoToGrid(iso.sx, iso.sy);
    const nearest = findNearestWalkableTile(this.map, grid.gx, grid.gy, 4);
    if (nearest) {
      const destX = Math.max(2.5, Math.min(this.map.size - 2.5, nearest.x + 0.5));
      const destY = Math.max(2.5, Math.min(this.map.size - 2.5, nearest.y + 0.5));
      this.moveGoal = { x: destX, y: destY };
      this.movePath = findPath(this.map, this.trainerX, this.trainerY, destX, destY);
      this.pathGoalKey = 'manual';
      this.clickMarker = { x: destX, y: destY, life: 0.55 };
    }
  };

  // --- PUBLIC ACTIONS ---

  public startNewJourney(starterSlug: string): void {
    this.save = createInitialSaveState(starterSlug);
    this.phase = 'playing';
    this.battlePaused = false;
    this.logs = [];
    this.keys.clear();
    this.loadRouteWorld(this.save.currentRouteId, false);

    const lead = this.save.party[0];
    this.pushLog(
      `Jornada em Sinnoh iniciada com ${lead.nickname} (Lv.${lead.level}) na ${this.currentRoute.name}!`,
      'levelup'
    );
    this.persist();
    document.body.dataset.state = 'playing';
    soundEngine.playLevelUp();
    this.emitHud();
  }

  private loadRouteWorld(routeId: string, logTravel = true): void {
    const route = getRouteById(routeId);
    this.currentRoute = route;
    this.save.currentRouteId = route.id;
    if (!this.save.visitedRouteIds.includes(route.id)) {
      this.save.visitedRouteIds.push(route.id);
    }
    if (!route.isSafeZone) {
      this.save.lastAdventureRouteId = route.id;
    }
    this.map = generateWorldMap(50, route.biome, route.mapSeed);

    // Clear biome-dependent offscreen render caches
    this.groundCanvas = null;
    this.minimapTerrainCanvas = null;
    this.tallGrassSprite = null;
    this.propSpriteCache.clear();

    this.trainerX = this.map.playerSpawn.x;
    this.trainerY = this.map.playerSpawn.y;
    this.followerX = this.trainerX - 1.1;
    this.followerY = this.trainerY + 0.5;
    const iso = gridToIso(this.trainerX, this.trainerY);
    this.camX = iso.sx;
    this.camY = iso.sy;

    this.activeTargetUid = null;
    this.activeBallAnim = null;
    this.drops = [];
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
    this.floatingTexts = [];
    this.clickMarker = null;
    this.moveGoal = null;
    this.movePath = [];
    this.pathGoalKey = '';
    this.unreachableWilds.clear();

    this.wilds = [];
    if (!route.isSafeZone) {
      this.spawnInitialRouteWilds();
    }

    if (logTravel) {
      if (route.isSafeZone) {
        this.pushLog(
          'Entrou no Centro Pokémon — Zona Segura! Cure sua equipe sem custo, visite o Poké Mart ou fale com o Prof. Quests.',
          'levelup'
        );
      } else {
        const wNote =
          route.weather && route.weather !== 'none'
            ? ` · Clima: ${WEATHER_META_PT[route.weather].name}`
            : '';
        this.pushLog(
          `Viajou para ${route.name} — ${route.subtitle} (Nv. ${route.minLevel}–${route.maxLevel})${wNote}.`,
          'levelup'
        );
      }
      soundEngine.playUiClick();
    }
  }

  private scheduleAutoReturnFromPokeCenter(delaySeconds = 1.8): void {
    if (
      !shouldAutoReturnFromPokeCenter({
        autoBattle: this.autoBattle,
        autoReturnFromCenter: this.save.autoReturnFromCenter,
        currentRouteId: this.currentRoute.id,
      })
    ) {
      this.autoReturnPending = false;
      this.pokeCenterAutoReturnTimer = 0;
      return;
    }
    const targetId = resolveAutoReturnRouteId(
      this.save.lastAdventureRouteId,
      this.save.unlockedRouteIds
    );
    const targetRoute = getRouteById(targetId);
    this.autoReturnPending = true;
    this.pokeCenterAutoReturnTimer = delaySeconds;
    this.pushLog(
      `Retorno automático ativo: voltando para ${targetRoute.name} após a cura...`,
      'levelup'
    );
  }

  public travelToRoute(routeId: string): boolean {
    if (routeId !== POKEMON_CENTER_ROUTE_ID && !this.save.unlockedRouteIds.includes(routeId)) {
      return false;
    }
    if (routeId === this.currentRoute.id) return true;
    this.autoReturnPending = false;
    this.pokeCenterAutoReturnTimer = 0;
    this.loadRouteWorld(routeId, true);
    if (routeId === POKEMON_CENTER_ROUTE_ID) {
      const needsHeal = this.save.party.some((p) => p.currentHp < p.maxHp || p.status !== 'none');
      if (this.autoBattle && needsHeal) {
        this.save.party = healEntireParty(this.save.party);
        soundEngine.playPokeCenterHeal();
      }
      this.scheduleAutoReturnFromPokeCenter(1.8);
    }
    this.persist();
    this.emitHud();
    return true;
  }

  public travelToPokemonCenter(): void {
    if (this.currentRoute.id === POKEMON_CENTER_ROUTE_ID) return;
    this.loadRouteWorld(POKEMON_CENTER_ROUTE_ID, true);
    if (this.autoBattle) {
      const needsHeal = this.save.party.some((p) => p.currentHp < p.maxHp || p.status !== 'none');
      if (needsHeal) {
        this.save.party = healEntireParty(this.save.party);
        soundEngine.playPokeCenterHeal();
        this.spawnBurst(this.trainerX, this.trainerY, 20, '#f472b6', 20);
        this.pushLog('Enfermeira Joy curou toda a sua equipe automaticamente!', 'catch');
      }
      this.scheduleAutoReturnFromPokeCenter(1.8);
    }
    this.persist();
    this.emitHud();
  }

  public returnFromPokemonCenter(): void {
    this.autoReturnPending = false;
    this.pokeCenterAutoReturnTimer = 0;
    const targetId = resolveAutoReturnRouteId(
      this.save.lastAdventureRouteId,
      this.save.unlockedRouteIds
    );
    this.loadRouteWorld(targetId, true);
    this.persist();
    this.emitHud();
  }

  public healPartyAtCenter(): void {
    if (this.currentRoute.id !== POKEMON_CENTER_ROUTE_ID) {
      this.loadRouteWorld(POKEMON_CENTER_ROUTE_ID, false);
    }
    this.save.party = healEntireParty(this.save.party);
    soundEngine.playPokeCenterHeal();
    this.spawnBurst(this.trainerX, this.trainerY, 22, '#f472b6', 20);
    this.spawnBurst(
      POKECENTER_LANDMARKS.healCounter.x,
      POKECENTER_LANDMARKS.healCounter.y,
      26,
      '#4ade80',
      22
    );
    this.addFloatingText('Equipe 100% Curada!', this.trainerX, this.trainerY, 62, '#4ade80', 1.15);
    this.pushLog('Enfermeira Joy curou toda a sua equipe gratuitamente no Centro Pokémon!', 'catch');
    this.scheduleAutoReturnFromPokeCenter(1.4);
    this.persist();
    this.emitHud();
  }

  public pauseForBattle(paused: boolean): void {
    this.battlePaused = paused;
    if (paused) {
      this.keys.clear();
    }
  }

  public tryStartTrainerBattle(battleDef: TrainerBattleDef): { ok: boolean; reason?: string } {
    if (findFirstHealthyPartyIndex(this.save.party) === -1) {
      const reason = 'Todos os seus Pokémon estão desmaiados! Cure sua equipe no Centro Pokémon antes de batalhar.';
      this.pushLog(reason, 'warn');
      this.emitHud();
      return { ok: false, reason };
    }

    if (battleDef.kind === 'gym_leader' && battleDef.gymId) {
      const gym = getGymById(battleDef.gymId);
      if (gym) {
        const status = getGymRematchStatus({
          gym,
          routeProgress: this.save.routeProgress,
          defeatedGymIds: this.save.defeatedGymIds,
          gymRematchDefeats: this.save.gymRematchDefeats,
          pokegold: this.save.pokegold,
        });

        if (!status.canChallenge) {
          let reason: string;
          if (!status.unlocked) {
            reason = `Conclua a rota anterior para liberar o ${gym.name}.`;
          } else {
            const parts: string[] = [];
            if (status.defeatsRemaining > 0) {
              parts.push(
                `derrote mais ${status.defeatsRemaining} Pokémon do tipo ${TYPE_LABELS_PT[gym.type]} (${status.defeatsCurrent}/${status.defeatsRequired})`
              );
            }
            if (!status.hasEnoughGold) {
              parts.push(`tenha ${status.pokegoldCost}₽ de PokéGold`);
            }
            reason = `Revanche bloqueada no ${gym.name}: ${parts.join(' e ')}.`;
          }
          this.pushLog(reason, 'warn');
          this.emitHud();
          return { ok: false, reason };
        }

        if (status.isRematch && status.pokegoldCost > 0) {
          this.save.pokegold -= status.pokegoldCost;
          this.save.stats.pokegoldSpent += status.pokegoldCost;
          soundEngine.playCoinPickup();
          this.pushLog(
            `Taxa de revanche do ${gym.name}: -${status.pokegoldCost}₽.`,
            'gold'
          );
          this.persist();
        }
      }
    }

    this.pauseForBattle(true);
    this.emitHud();
    return { ok: true };
  }

  public buyBall(ball: BallType, qty = 1): boolean {
    const safeQty = Math.max(1, Math.floor(qty));
    const unitCost = BALL_COSTS[ball];
    const totalCost = unitCost * safeQty;
    if (this.save.pokegold < totalCost) {
      this.pushLog(
        `PokéGold insuficiente para ${safeQty}× ${BALL_LABELS[ball]} (${totalCost}₽).`,
        'warn'
      );
      this.emitHud();
      return false;
    }
    this.save.pokegold -= totalCost;
    this.save.stats.pokegoldSpent += totalCost;
    this.save.bagBalls[ball] = (this.save.bagBalls[ball] ?? 0) + safeQty;
    soundEngine.playCoinPickup();
    this.pushLog(`Comprou ${safeQty}× ${BALL_LABELS[ball]} por ${totalCost}₽ no Poké Mart.`, 'gold');
    this.persist();
    this.emitHud();
    return true;
  }

  public buyBattleItem(itemId: BattleItemId, qty = 1): boolean {
    const item = BATTLE_ITEMS[itemId];
    if (!item) return false;
    const safeQty = Math.max(1, Math.floor(qty));
    const totalCost = item.cost * safeQty;
    if (this.save.pokegold < totalCost) {
      this.pushLog(
        `PokéGold insuficiente para ${safeQty}× ${item.name} (${totalCost}₽).`,
        'warn'
      );
      this.emitHud();
      return false;
    }
    this.save.pokegold -= totalCost;
    this.save.stats.pokegoldSpent += totalCost;
    this.save.bagItems[itemId] = (this.save.bagItems[itemId] ?? 0) + safeQty;
    soundEngine.playCoinPickup();
    this.pushLog(`Comprou ${safeQty}× ${item.name} por p$ ${totalCost} no Poké Mart.`, 'gold');
    this.persist();
    this.emitHud();
    return true;
  }

  public buyTm(tmId: string, qty = 1): boolean {
    const tm = TM_BY_ID[tmId];
    if (!tm) return false;
    if (!this.save.unlockedShopTms.includes(tmId)) {
      this.pushLog('Esta TM ainda não foi desbloqueada no Poké Mart.', 'warn');
      this.emitHud();
      return false;
    }
    const safeQty = Math.max(1, Math.floor(qty));
    const totalCost = TM_SHOP_PRICE * safeQty;
    const moveName = MOVES[tm.moveId]?.name ?? tm.moveId;
    if (this.save.pokegold < totalCost) {
      this.pushLog(
        `PokéGold insuficiente para ${safeQty}× ${tm.code} ${moveName} (p$ ${totalCost}).`,
        'warn'
      );
      this.emitHud();
      return false;
    }
    this.save.pokegold -= totalCost;
    this.save.stats.pokegoldSpent += totalCost;
    this.save.ownedTms[tmId] = (this.save.ownedTms[tmId] ?? 0) + safeQty;
    soundEngine.playCoinPickup();
    this.pushLog(
      `Comprou ${safeQty}× ${tm.code} (${moveName}) por p$ ${totalCost} no Poké Mart.`,
      'gold'
    );
    this.persist();
    this.emitHud();
    return true;
  }

  public useBagItemOnParty(
    itemId: BattleItemId,
    uid: string
  ): { ok: boolean; message: string } {
    if ((this.save.bagItems[itemId] ?? 0) <= 0) {
      return { ok: false, message: 'Você não tem esse item na mochila.' };
    }
    const idx = this.save.party.findIndex((p) => p.uid === uid);
    if (idx === -1) {
      return { ok: false, message: 'Pokémon não encontrado na equipe.' };
    }
    const res = applyOverworldItemToPokemon(this.save.party[idx], itemId);
    if (!res.ok) {
      return { ok: false, message: res.message };
    }
    this.save.party[idx] = res.updated;
    this.save.bagItems[itemId] = Math.max(0, (this.save.bagItems[itemId] ?? 1) - 1);
    soundEngine.playHeal();
    this.spawnBurst(this.followerX, this.followerY, 18, '#4ade80', 14);
    this.pushLog(res.message, 'catch');
    this.persist();
    this.emitHud();
    return { ok: true, message: res.message };
  }

  public teachTmToPartyPokemon(
    uid: string,
    tmId: string,
    replaceSlotIndex?: number
  ): { ok: boolean; reason?: string; moveName?: string } {
    const stock = this.save.ownedTms[tmId] ?? 0;
    if (stock <= 0) {
      return { ok: false, reason: 'Você ainda não possui esta TM/HM.' };
    }
    const idx = this.save.party.findIndex((p) => p.uid === uid);
    if (idx === -1) {
      return { ok: false, reason: 'Pokémon não encontrado na equipe.' };
    }
    const res = teachTmMoveToPokemon(this.save.party[idx], tmId, replaceSlotIndex);
    if (!res.ok) {
      return { ok: false, reason: res.reason };
    }
    this.save.party[idx] = res.updated;
    const tm = TM_BY_ID[tmId];
    const isHm = Boolean(tm?.isHm);
    const moveName = tm ? MOVES[tm.moveId]?.name ?? tm.moveId : tmId;
    // Official rule: HMs are infinite / non-consumable; regular TMs are consumed (-1) on use!
    if (!isHm) {
      const remaining = Math.max(0, stock - 1);
      if (remaining === 0) {
        delete this.save.ownedTms[tmId];
      } else {
        this.save.ownedTms[tmId] = remaining;
      }
      this.pushLog(
        `${res.updated.nickname} aprendeu ${moveName} via ${tm?.code ?? tmId} (consumida, restam ${remaining})!`,
        'levelup'
      );
    } else {
      this.pushLog(
        `${res.updated.nickname} aprendeu ${moveName} via ${tm?.code ?? tmId} (HM mantida na mochila — uso ilimitado)!`,
        'levelup'
      );
    }
    soundEngine.playLevelUp();
    this.persist();
    this.emitHud();
    return { ok: true, moveName };
  }

  public useEvolutionStone(
    stoneId: EvolutionStoneId,
    uid: string
  ): { ok: boolean; message: string } {
    const stock = this.save.evolutionStones[stoneId] ?? 0;
    if (stock <= 0) {
      return { ok: false, message: 'Você não possui esta pedra de evolução na mochila.' };
    }
    const idx = this.save.party.findIndex((p) => p.uid === uid);
    if (idx === -1) {
      return { ok: false, message: 'Pokémon não encontrado na equipe.' };
    }
    const res = evolvePokemonWithStone(this.save.party[idx], stoneId);
    if (!res.ok) {
      return { ok: false, message: res.message };
    }
    this.save.party[idx] = res.updated;
    this.save.evolutionStones[stoneId] = Math.max(0, stock - 1);
    this.save.evolutionsTriggered = (this.save.evolutionsTriggered ?? 0) + 1;
    if (res.evolvedTo) {
      this.markSeen(res.evolvedTo.slug);
      this.markCaught(res.evolvedTo.slug);
    }
    soundEngine.playLevelUp();
    this.spawnBurst(this.followerX, this.followerY, 28, '#facc15', 24);
    this.addFloatingText(
      res.evolvedTo ? `EVOLUIU PARA ${res.evolvedTo.name.toUpperCase()}!` : 'EVOLUIU!',
      this.followerX,
      this.followerY,
      78,
      '#fde047',
      1.2
    );
    this.pushLog(res.message, 'levelup');
    this.persist();
    this.emitHud();
    if (res.evolvedFrom && res.evolvedTo) {
      this.onEvolution?.({
        oldSlug: res.evolvedFrom.slug,
        oldName: res.evolvedFrom.name,
        newSlug: res.evolvedTo.slug,
        newName: res.evolvedTo.name,
        isShiny: res.updated.isShiny,
        level: res.updated.level,
      });
    }
    return { ok: true, message: res.message };
  }

  public useAbilityItem(
    itemId: AbilityItemId,
    uid: string
  ): { ok: boolean; message: string } {
    const stock = this.save.abilityItems[itemId] ?? 0;
    if (stock <= 0) {
      return { ok: false, message: 'Você não possui este item na mochila.' };
    }
    const idx = this.save.party.findIndex((p) => p.uid === uid);
    if (idx === -1) {
      return { ok: false, message: 'Pokémon não encontrado na equipe.' };
    }
    const res =
      itemId === 'ability_capsule'
        ? applyAbilityCapsule(this.save.party[idx])
        : applyAbilityPatch(this.save.party[idx]);
    if (!res.ok) {
      return { ok: false, message: res.message };
    }
    this.save.party[idx] = res.updated;
    this.save.abilityItems[itemId] = Math.max(0, stock - 1);
    soundEngine.playLevelUp();
    this.spawnBurst(this.followerX, this.followerY, 22, '#a855f7', 18);
    this.pushLog(res.message, 'levelup');
    this.persist();
    this.emitHud();
    return { ok: true, message: res.message };
  }

  public setPokemonMoves(
    uid: string,
    nextMoves: string[]
  ): { ok: boolean; reason?: string } {
    const partyIdx = this.save.party.findIndex((p) => p.uid === uid);
    if (partyIdx !== -1) {
      const res = updatePokemonActiveMoves(this.save.party[partyIdx], nextMoves);
      if (!res.ok) return { ok: false, reason: res.reason };
      this.save.party[partyIdx] = res.updated;
      this.syncFalseSwipeAvailability();
      soundEngine.playUiClick();
      this.pushLog(`Golpes de ${res.updated.nickname} atualizados!`, 'levelup');
      this.persist();
      this.emitHud();
      return { ok: true };
    }
    const pcIdx = this.save.pcBox.findIndex((p) => p.uid === uid);
    if (pcIdx !== -1) {
      const res = updatePokemonActiveMoves(this.save.pcBox[pcIdx], nextMoves);
      if (!res.ok) return { ok: false, reason: res.reason };
      this.save.pcBox[pcIdx] = res.updated;
      soundEngine.playUiClick();
      this.pushLog(`Golpes de ${res.updated.nickname} atualizados!`, 'levelup');
      this.persist();
      this.emitHud();
      return { ok: true };
    }
    return { ok: false, reason: 'Pokémon não encontrado.' };
  }

  public claimQuestReward(questId: string): { ok: boolean; message: string } {
    const quest = QUEST_BY_ID[questId];
    if (!quest) {
      return { ok: false, message: 'Quest não encontrada.' };
    }
    const evalRes = evaluateQuestStatus(quest, {
      totalDefeated: this.save.stats.defeated,
      totalCaught: this.save.stats.caught,
      caughtSpeciesCount: this.save.caughtSpecies.length,
      seenSpeciesCount: this.save.seenSpecies.length,
      defeatedGymIds: this.save.defeatedGymIds,
      evolutionsTriggered: this.save.evolutionsTriggered ?? 0,
      party: this.save.party,
      pcBox: this.save.pcBox,
      claimedQuestIds: this.save.claimedQuestIds ?? [],
    });
    if (evalRes.claimed) {
      return { ok: false, message: 'Recompensa já resgatada.' };
    }
    if (!evalRes.canClaim) {
      return {
        ok: false,
        message: `Progresso insuficiente (${evalRes.current}/${evalRes.target}).`,
      };
    }

    if (!this.save.claimedQuestIds) {
      this.save.claimedQuestIds = [];
    }
    if (!this.save.claimedQuestIds.includes(questId)) {
      this.save.claimedQuestIds.push(questId);
    }

    const r = quest.reward;
    const rewardParts: string[] = [];
    if (r.pokegold && r.pokegold > 0) {
      this.save.pokegold += r.pokegold;
      rewardParts.push(`+p$ ${r.pokegold}`);
    }
    if (r.balls) {
      for (const [b, qty] of Object.entries(r.balls) as Array<[BallType, number]>) {
        if (!qty) continue;
        this.save.bagBalls[b] = (this.save.bagBalls[b] ?? 0) + qty;
        rewardParts.push(`+${qty} ${BALL_LABELS[b]}`);
      }
    }
    if (r.items) {
      for (const [itemId, qty] of Object.entries(r.items) as Array<[BattleItemId, number]>) {
        if (!qty) continue;
        this.save.bagItems[itemId] = (this.save.bagItems[itemId] ?? 0) + qty;
        rewardParts.push(`+${qty} ${BATTLE_ITEMS[itemId]?.name ?? itemId}`);
      }
    }
    if (r.stones) {
      for (const [stId, qty] of Object.entries(r.stones) as Array<[EvolutionStoneId, number]>) {
        if (!qty) continue;
        this.save.evolutionStones[stId] = (this.save.evolutionStones[stId] ?? 0) + qty;
        rewardParts.push(`+${qty} ${EVOLUTION_STONES[stId]?.name ?? stId}`);
      }
    }
    if (r.abilityItems) {
      for (const [abId, qty] of Object.entries(r.abilityItems) as Array<[AbilityItemId, number]>) {
        if (!qty) continue;
        this.save.abilityItems[abId] = (this.save.abilityItems[abId] ?? 0) + qty;
        rewardParts.push(`+${qty} ${abId === 'ability_patch' ? 'Ability Patch' : 'Ability Capsule'}`);
      }
    }
    if (r.tmId && TM_BY_ID[r.tmId]) {
      this.save.ownedTms[r.tmId] = (this.save.ownedTms[r.tmId] ?? 0) + 1;
      if (!this.save.unlockedShopTms.includes(r.tmId)) {
        this.save.unlockedShopTms.push(r.tmId);
      }
      const tm = TM_BY_ID[r.tmId];
      const moveName = MOVES[tm.moveId]?.name ?? tm.moveId;
      rewardParts.push(`${tm.code} (${moveName})`);
    }

    const msg = `Quest "${quest.title}" concluída! Recompensas: ${rewardParts.join(', ')}.`;
    soundEngine.playLevelUp();
    this.spawnBurst(this.trainerX, this.trainerY, 24, '#facc15', 22);
    this.pushLog(msg, 'gold');
    this.persist();
    this.emitHud();
    return { ok: true, message: msg };
  }

  public applyBattleResult(params: {
    outcome: 'victory' | 'defeat' | 'forfeit';
    battleDef: TrainerBattleDef;
    updatedParty: PokemonInstance[];
    updatedBagItems: Record<BattleItemId, number>;
    seenEnemySlugs: string[];
    defeatedEnemySlugs?: string[];
    evolvedSlugs: string[];
    rewardTmId?: string;
  }): void {
    const {
      outcome,
      battleDef,
      updatedParty,
      updatedBagItems,
      seenEnemySlugs,
      defeatedEnemySlugs = [],
      evolvedSlugs,
      rewardTmId,
    } = params;

    // Register all opponent Pokémon as seen in Pokédex & count defeated species
    for (const slug of seenEnemySlugs) {
      this.markSeen(slug);
    }
    if (!this.save.speciesDefeatedCounts) {
      this.save.speciesDefeatedCounts = {};
    }
    for (const slug of defeatedEnemySlugs) {
      this.save.stats.defeated += 1;
      this.save.speciesDefeatedCounts[slug] = (this.save.speciesDefeatedCounts[slug] ?? 0) + 1;
    }
    if (evolvedSlugs.length > 0) {
      this.save.evolutionsTriggered = (this.save.evolutionsTriggered ?? 0) + evolvedSlugs.length;
    }
    for (const slug of evolvedSlugs) {
      this.markCaught(slug);
    }

    // Sync earned EXP, levels, EVs, moves, rememberedMoves, evolutions, AND real post-battle HP/status
    this.save.party = updatedParty.map((pk) => ({
      ...pk,
      ivs: { ...pk.ivs },
      evs: { ...pk.evs },
      moves: [...pk.moves],
      rememberedMoves: [...(pk.rememberedMoves ?? pk.moves)],
    }));
    this.syncFalseSwipeAvailability();
    this.save.bagItems = { ...updatedBagItems };

    if (outcome === 'victory') {
      this.save.pokegold += battleDef.rewardGold;
      soundEngine.playLevelUp();

      if (battleDef.kind === 'route_trainer' && battleDef.routeId) {
        const route = getRouteById(battleDef.routeId);
        const prev = getRouteProgress(this.save.routeProgress, route.id);
        this.save.routeProgress[route.id] = {
          ...prev,
          trainerDefeated: true,
        };
        this.pushLog(
          `Vitória contra ${battleDef.title} ${battleDef.name}! (+${battleDef.rewardGold}₽)`,
          'levelup'
        );
        this.checkAndUnlockFromRoute(route);
      } else if (battleDef.kind === 'gym_leader' && battleDef.gymId) {
        const gym = getGymById(battleDef.gymId);
        if (gym) {
          const wasAlreadyDefeated = this.save.defeatedGymIds.includes(gym.id);
          if (!wasAlreadyDefeated) {
            this.save.defeatedGymIds.push(gym.id);
          } else {
            const prevCount = this.save.gymRematchDefeats[gym.id] ?? 0;
            this.save.gymRematchDefeats[gym.id] = Math.max(
              0,
              prevCount - gym.rematchRequirement.defeatTypeCount
            );
          }
          if (!this.save.badges.includes(gym.badgeId)) {
            this.save.badges.push(gym.badgeId);
          }
          if (rewardTmId) {
            this.save.ownedTms[rewardTmId] = (this.save.ownedTms[rewardTmId] ?? 0) + 1;
            // Unlock this TM permanently in Poké Mart once acquired from any source!
            if (!this.save.unlockedShopTms.includes(rewardTmId)) {
              this.save.unlockedShopTms.push(rewardTmId);
            }
          }
          // Per-Badge Trainer Points (+1 on Gym win, +3 on Champion win) + Global Sum + Dynamic Rematch Scaling!
          const ptsGain = gym.isChampion ? 3 : 1;
          const nextBadgePts = (this.save.gymPoints[gym.id] ?? 0) + ptsGain;
          this.save.gymPoints[gym.id] = nextBadgePts;
          this.save.trainerPoints = getTotalGymPoints(this.save.gymPoints);
          const nextClearCount = (this.save.gymClears[gym.id] ?? 0) + 1;
          this.save.gymClears[gym.id] = nextClearCount;
          this.save.gymDynamicTeams[gym.id] = buildNextGymTeam({
            gym,
            currentTeam: battleDef.team,
            clearCount: nextClearCount,
          });

          if (gym.unlocksRouteId && !this.save.unlockedRouteIds.includes(gym.unlocksRouteId)) {
            this.save.unlockedRouteIds.push(gym.unlocksRouteId);
            const unlocked = getRouteById(gym.unlocksRouteId);
            this.pushLog(`Nova rota liberada: ${unlocked.name}!`, 'levelup');
          }
          const tm = rewardTmId ? TM_BY_ID[rewardTmId] : undefined;
          const tmMove = tm ? MOVES[tm.moveId]?.name ?? tm.moveId : '';
          this.pushLog(
            `${gym.isChampion ? 'Campeã derrotada!' : wasAlreadyDefeated ? 'Revanche vencida!' : 'Ginásio vencido!'} +${ptsGain} pt em ${gym.badgeName} (${nextBadgePts} pts · Total: ${this.save.trainerPoints} pts), +p$ ${battleDef.rewardGold}${tm ? ` e ${tm.code} (${tmMove})` : ''}! ${gym.leader.name} fortaleceu sua equipe (+5 Nv.) para o próximo desafio.`,
            'levelup'
          );
        }
      }
      // Ensure Slot 1 leader is conscious if lead fainted during battle
      if (this.save.party[0] && this.save.party[0].currentHp <= 0) {
        const nextHealthyIdx = findFirstHealthyPartyIndex(this.save.party);
        if (nextHealthyIdx > 0) {
          this.save.party = setPartyLeader(this.save.party, this.save.party[nextHealthyIdx].uid);
        }
      }
    } else if (outcome === 'defeat') {
      if (battleDef.kind === 'gym_leader') {
        const gym = battleDef.gymId ? getGymById(battleDef.gymId) : undefined;
        if (gym) {
          const nextBadgePts = Math.max(0, (this.save.gymPoints[gym.id] ?? 0) - 1);
          this.save.gymPoints[gym.id] = nextBadgePts;
          this.save.trainerPoints = getTotalGymPoints(this.save.gymPoints);
          this.pushLog(
            `Derrota contra ${battleDef.name}: -1 pt em ${gym.badgeName} (${nextBadgePts} pts · Total: ${this.save.trainerPoints} pts).`,
            'warn'
          );
        } else {
          this.save.trainerPoints = Math.max(0, this.save.trainerPoints - 1);
          this.pushLog(
            `Derrota no Ginásio contra ${battleDef.name}: -1 Ponto de Treinador (Total: ${this.save.trainerPoints} pts).`,
            'warn'
          );
        }
      }
      this.battlePaused = false;
      this.triggerBlackout(battleDef.name);
      return;
    } else {
      if (this.save.party[0] && this.save.party[0].currentHp <= 0) {
        const nextHealthyIdx = findFirstHealthyPartyIndex(this.save.party);
        if (nextHealthyIdx > 0) {
          this.save.party = setPartyLeader(this.save.party, this.save.party[nextHealthyIdx].uid);
        }
      }
      this.pushLog(`Você saiu da batalha contra ${battleDef.name}.`, 'neutral');
    }

    this.battlePaused = false;
    this.persist();
    this.emitHud();
  }

  private checkAndUnlockFromRoute(route: RouteDef): void {
    const progress = getRouteProgress(this.save.routeProgress, route.id);
    if (!isRouteChallengeComplete(route, progress)) return;
    if (route.unlocksRouteId && !this.save.unlockedRouteIds.includes(route.unlocksRouteId)) {
      this.save.unlockedRouteIds.push(route.unlocksRouteId);
      const nextRoute = getRouteById(route.unlocksRouteId);
      this.pushLog(`Desafio da ${route.name} concluído! ${nextRoute.name} foi liberada!`, 'levelup');
      this.addFloatingText(`${nextRoute.name} LIBERADA!`, this.trainerX, this.trainerY, 72, '#fde047', 1.15);
    }
    if (route.unlocksGymId) {
      const gym = getGymById(route.unlocksGymId);
      if (gym) {
        this.pushLog(`Desafio da ${route.name} concluído! ${gym.name} está liberado para desafio!`, 'levelup');
        this.addFloatingText(`${gym.name.toUpperCase()}!`, this.trainerX, this.trainerY, 72, '#fde047', 1.15);
      }
    }
  }

  public resumeSavedJourney(): void {
    this.phase = 'playing';
    this.keys.clear();
    this.moveGoal = null;
    const lead = this.save.party[0];
    this.pushLog(`Bem-vindo de volta! ${lead.nickname} Lv.${lead.level} está pronto.`, 'neutral');
    const spawnedShiny = this.wilds.find((w) => !w.caughtFlag && w.instance.isShiny);
    if (spawnedShiny) {
      const sp = SPECIES_BY_SLUG[spawnedShiny.instance.speciesSlug];
      this.pushLog(
        `✨ Um ${sp?.name ?? spawnedShiny.instance.nickname} Shiny (Nv.${spawnedShiny.instance.level}) apareceu na rota!`,
        'gold'
      );
    }
    document.body.dataset.state = 'playing';
    soundEngine.playUiClick();
    this.emitHud();
  }

  public setPhase(phase: 'title' | 'playing' | 'paused'): void {
    this.phase = phase;
    document.body.dataset.state = phase;
    if (phase !== 'playing') {
      this.keys.clear();
    }
    this.emitHud();
  }

  private syncFalseSwipeAvailability(): void {
    if (this.save.piedadeActive && !partyHasFalseSwipe(this.save.party)) {
      this.save.piedadeActive = false;
      this.pushLog(
        'False Swipe desativado: nenhum Pokémon da equipe conhece o golpe False Swipe.',
        'warn'
      );
    }
  }

  public togglePiedade(): void {
    if (!partyHasFalseSwipe(this.save.party)) {
      if (this.save.piedadeActive) {
        this.save.piedadeActive = false;
        this.persist();
      }
      soundEngine.playUiClick();
      this.pushLog(
        'False Swipe bloqueado: ensine a TM54 (False Swipe · p$ 1000 no Poké Mart) a um Pokémon da equipe!',
        'warn'
      );
      this.emitHud();
      return;
    }

    this.save.piedadeActive = !this.save.piedadeActive;
    soundEngine.playUiClick();
    this.pushLog(
      this.save.piedadeActive
        ? 'False Swipe ATIVADO (grátis — deixa Pokémon selvagens com 1 HP).'
        : 'False Swipe desativado.',
      'piedade'
    );
    this.persist();
    this.emitHud();
  }

  public toggleAutoReturnFromCenter(): void {
    this.save.autoReturnFromCenter = !this.save.autoReturnFromCenter;
    soundEngine.playUiClick();
    if (this.save.autoReturnFromCenter) {
      this.pushLog(
        'Retorno automático do Centro Pokémon ATIVADO.',
        'levelup'
      );
      if (this.autoBattle && this.currentRoute.id === POKEMON_CENTER_ROUTE_ID) {
        this.scheduleAutoReturnFromPokeCenter(1.4);
      }
    } else {
      this.autoReturnPending = false;
      this.pokeCenterAutoReturnTimer = 0;
      this.pushLog(
        'Retorno automático do Centro Pokémon DESATIVADO (você permanecerá no Centro).',
        'neutral'
      );
    }
    this.persist();
    this.emitHud();
  }

  public updateBallConfig(config: BallConfig): void {
    this.save.ballConfig = config;
    soundEngine.playUiClick();
    this.pushLog('Configuração de Pokébolas atualizada.', 'neutral');
    this.persist();
    this.emitHud();
  }

  public updatePiedadeConfig(config: PiedadeConfig): void {
    this.save.piedadeConfig = {
      applyToAll: config.applyToAll,
      species: { ...config.species },
    };
    soundEngine.playUiClick();
    if (config.applyToAll) {
      this.pushLog('False Swipe configurado para todos os Pokémon selvagens.', 'piedade');
    } else {
      const enabledCount = Object.values(config.species).filter(Boolean).length;
      this.pushLog(
        enabledCount > 0
          ? `False Swipe configurado para ${enabledCount} espécie(s) selecionada(s).`
          : 'False Swipe configurado: nenhuma espécie marcada no momento.',
        'piedade'
      );
    }
    this.persist();
    this.emitHud();
  }

  public toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    soundEngine.playUiClick();
    this.emitHud();
  }

  public toggleMute(): void {
    soundEngine.toggleMute();
    this.emitHud();
  }

  public toggleAutoBattle(): void {
    this.autoBattle = !this.autoBattle;
    soundEngine.playUiClick();
    this.pushLog(
      this.autoBattle ? 'Combate automático retomado.' : 'Combate automático pausado (modo exploração).',
      'neutral'
    );
    if (
      this.autoBattle &&
      this.save.autoReturnFromCenter &&
      this.currentRoute.id === POKEMON_CENTER_ROUTE_ID
    ) {
      this.scheduleAutoReturnFromPokeCenter(1.2);
    } else if (!this.autoBattle) {
      this.autoReturnPending = false;
      this.pokeCenterAutoReturnTimer = 0;
    }
    this.emitHud();
  }

  public setLeader(uid: string): void {
    const next = setPartyLeader(this.save.party, uid);
    if (next !== this.save.party) {
      this.save.party = next;
      const lead = this.save.party[0];
      this.spawnBurst(this.followerX, this.followerY, 10, '#facc15', 14);
      this.addFloatingText(`${lead.nickname}!`, this.followerX, this.followerY, 46, '#fef08a', 1.05);
      this.pushLog(`${lead.nickname} agora lidera a equipe e acompanha você!`, 'neutral');
      soundEngine.playUiClick();
      this.persist();
      this.emitHud();
    }
  }

  public sendToPc(uid: string): void {
    const res = movePartyToPc(this.save.party, this.save.pcBox, uid);
    if (res.ok) {
      this.save.party = res.party;
      this.save.pcBox = res.pcBox;
      this.syncFalseSwipeAvailability();
      soundEngine.playUiClick();
      this.pushLog('Pokémon transferido para o Box do PC.', 'neutral');
      this.persist();
      this.emitHud();
    } else {
      this.pushLog('A equipe precisa manter pelo menos 1 Pokémon.', 'warn');
      this.emitHud();
    }
  }

  public bringFromPc(uid: string): void {
    const res = movePcToParty(this.save.party, this.save.pcBox, uid);
    if (res.ok) {
      this.save.party = res.party;
      this.save.pcBox = res.pcBox;
      soundEngine.playUiClick();
      this.pushLog('Pokémon adicionado à equipe!', 'catch');
      this.persist();
      this.emitHud();
    } else {
      this.pushLog('Equipe cheia (máximo 6 Pokémon).', 'warn');
      this.emitHud();
    }
  }

  public releasePokemonFromPc(uid: string): void {
    const target = this.save.pcBox.find((p) => p.uid === uid);
    if (!target) return;
    this.save.pcBox = releaseFromPc(this.save.pcBox, uid);
    soundEngine.playUiClick();
    this.pushLog(`${target.nickname} foi solto na natureza.`, 'neutral');
    this.persist();
    this.emitHud();
  }

  public throwBallAtTarget(ball: BallType, isAuto = false): boolean {
    if (this.phase !== 'playing') return false;
    if (this.activeBallAnim) return false;

    const target = this.getActiveTargetEntity();
    if (!target || target.koTimer > 0 || target.caughtFlag) {
      if (!isAuto) {
        this.pushLog('Nenhum Pokémon selvagem em combate para capturar.', 'warn');
        this.emitHud();
      }
      return false;
    }

    const stock = this.save.bagBalls[ball] ?? 0;
    if (stock <= 0) {
      if (!isAuto) {
        this.pushLog(
          `Sem ${BALL_LABELS[ball]} na mochila! Compre mais no Poké Mart (${BALL_COSTS[ball]}₽).`,
          'warn'
        );
        this.emitHud();
      }
      return false;
    }

    this.save.bagBalls[ball] = Math.max(0, stock - 1);
    this.save.stats.ballsThrown += 1;

    const species = SPECIES_BY_SLUG[target.instance.speciesSlug];
    const roll = attemptCapture({
      maxHp: target.instance.maxHp,
      currentHp: target.instance.currentHp,
      speciesCatchRate: species.catchRate,
      ball,
      status: target.instance.status,
      pokedexCaughtCount: this.save.caughtSpecies.length,
    });

    target.inCatchAnimation = true;
    this.activeBallAnim = {
      ball,
      targetUid: target.instance.uid,
      startX: this.trainerX,
      startY: this.trainerY,
      targetX: target.x,
      targetY: target.y,
      elapsed: 0,
      flightDuration: 0.42,
      phase: 'flying',
      wobbleDuration: roll.criticalCapture ? 0.65 : 1.05,
      shakesPlanned: roll.shakes,
      caughtResult: roll.caught,
      criticalCapture: roll.criticalCapture,
      resolved: false,
      lastShakePlayed: 0,
    };

    soundEngine.playBallThrow();
    this.pushLog(
      `${isAuto ? '[Auto] ' : ''}Arremessou ${BALL_LABELS[ball]} em ${target.instance.nickname} (${target.instance.currentHp}/${target.instance.maxHp} HP) [restam ${this.save.bagBalls[ball]}].`,
      'neutral'
    );
    this.persist();
    this.emitHud();
    return true;
  }

  public resetAllProgress(starterSlug: string): void {
    this.startNewJourney(starterSlug);
  }

  public getSaveSnapshot(): PersistentSaveState {
    return this.save;
  }

  // --- INTERNAL SIMULATION ---

  private persist(): void {
    this.save.trainerPos = {
      x: Math.round(this.trainerX * 100) / 100,
      y: Math.round(this.trainerY * 100) / 100,
    };
    persistSaveState(this.save);
  }

  private pushLog(text: string, tone: CombatLogEntry['tone']): void {
    this.logs.unshift({
      id: this.logIdCounter++,
      timestamp: Date.now(),
      text,
      tone,
    });
    if (this.logs.length > 24) {
      this.logs.length = 24;
    }
  }

  private getActiveTargetEntity(): WildEntity | null {
    if (!this.activeTargetUid) return null;
    const found = this.wilds.find(
      (w) => w.instance.uid === this.activeTargetUid && w.koTimer <= 0 && !w.caughtFlag
    );
    return found ?? null;
  }

  private markSeen(slug: string): boolean {
    if (!this.save.seenSpecies.includes(slug)) {
      this.save.seenSpecies.push(slug);
      this.persist();
      return true;
    }
    return false;
  }

  private markCaught(slug: string): boolean {
    let changed = this.markSeen(slug);
    if (!this.save.caughtSpecies.includes(slug)) {
      this.save.caughtSpecies.push(slug);
      this.persist();
      changed = true;
    }
    return changed;
  }

  /**
   * Populates a route with completely natural wild Pokémon (no forced Shinies or forced Perfect IVs).
   */
  private spawnInitialRouteWilds(): void {
    for (let i = 0; i < WILD_TARGET_COUNT; i++) {
      this.spawnWild(i < 7);
    }
  }

  private spawnWild(nearCenter = false): void {
    const lead = this.save.party[0];
    const ovFx = getOverworldAbilityEffects(lead);

    // Official out-of-battle type attraction (Magnet Pull, Static, Lightning Rod, Flash Fire, Storm Drain: 50% chance)
    let rolled = rollRouteEncounter(this.currentRoute);
    if (ovFx.pullType && Math.random() < 0.5) {
      const matchingEntries = this.currentRoute.encounters.filter((enc) => {
        const sp = SPECIES_BY_SLUG[enc.slug];
        return sp ? sp.types.includes(ovFx.pullType!) : false;
      });
      if (matchingEntries.length > 0) {
        const totalW = matchingEntries.reduce((acc, e) => acc + e.weight, 0);
        let r = Math.random() * totalW;
        let picked = matchingEntries[0];
        for (const entry of matchingEntries) {
          r -= entry.weight;
          if (r <= 0) {
            picked = entry;
            break;
          }
        }
        const span = Math.max(0, picked.maxLevel - picked.minLevel);
        rolled = {
          slug: picked.slug,
          level: picked.minLevel + Math.floor(Math.random() * (span + 1)),
        };
      }
    }

    const encEntry = this.currentRoute.encounters.find((e) => e.slug === rolled.slug);
    let level = rolled.level;
    if (encEntry) {
      // Official Vital Spirit / Hustle / Pressure: 50% chance for wild Pokémon to appear at max level
      if (ovFx.maxLevelChance > 0 && Math.random() < ovFx.maxLevelChance) {
        level = encEntry.maxLevel;
      } else if (
        ovFx.avoidLowestLevel &&
        encEntry.maxLevel > encEntry.minLevel &&
        level === encEntry.minLevel &&
        Math.random() < 0.5
      ) {
        // Official Keen Eye / Intimidate: avoid lowest-level wilds
        level = Math.min(encEntry.maxLevel, encEntry.minLevel + 1);
      }
    }

    // Official Synchronize: 50% chance to match lead Pokémon's Nature
    const forcedNatureId =
      ovFx.synchronizeNatureId && Math.random() < 0.5 ? ovFx.synchronizeNatureId : undefined;

    const species = SPECIES_BY_SLUG[rolled.slug] ?? SPECIES_BY_SLUG.starly;
    const instance = createPokemonInstance({
      species,
      level,
      caughtBall: 'pokeball',
      forcedNatureId,
    });

    let sx = this.map.playerSpawn.x + 5;
    let sy = this.map.playerSpawn.y + 4;

    for (let tries = 0; tries < 25; tries++) {
      let cand: { x: number; y: number };
      if (nearCenter) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 3.0 + Math.random() * 4.2;
        cand = {
          x: Math.floor(this.trainerX + Math.cos(angle) * dist),
          y: Math.floor(this.trainerY + Math.sin(angle) * dist),
        };
      } else {
        cand = this.map.spawnPoints[Math.floor(Math.random() * this.map.spawnPoints.length)];
      }
      if (!isTileWalkable(this.map, cand.x, cand.y)) continue;
      const distPlayer = Math.hypot(cand.x - this.trainerX, cand.y - this.trainerY);
      if (distPlayer < (nearCenter ? 2.4 : 4.5)) continue;
      const tooClose = this.wilds.some(
        (w) => !w.caughtFlag && Math.hypot(w.x - cand.x, w.y - cand.y) < 1.8
      );
      if (!tooClose) {
        sx = cand.x + 0.5;
        sy = cand.y + 0.5;
        break;
      }
    }

    this.wilds.push({
      instance,
      x: sx,
      y: sy,
      homeX: sx,
      homeY: sy,
      vx: 0,
      vy: 0,
      wanderTimer: 0.6 + Math.random() * 2.5,
      walkPhase: Math.random() * 10,
      facingX: Math.random() < 0.5 ? -1 : 1,
      hitFlash: 0,
      lungeTimer: 0,
      lungeDirX: 0,
      lungeDirY: 0,
      koTimer: 0,
      attackCooldown: 1.0 + Math.random() * 0.6,
      statusTickTimer: 1.8,
      piedadeProtected: false,
      inCatchAnimation: false,
      scaleX: 1,
      scaleY: 1,
      autoCatchRetryCooldown: 0,
      caughtFlag: false,
    });

    if (instance.isShiny && this.phase === 'playing') {
      this.save.stats.shiniesSeen += 1;
      this.pushLog(`✨ Um ${species.name} Shiny (Nv.${level}) apareceu na rota!`, 'gold');
    }
  }

  private spawnBurst(gx: number, gy: number, gz: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.2;
      p.active = true;
      p.x = gx;
      p.y = gy;
      p.z = gz;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.vz = 18 + Math.random() * 44;
      p.size = 2.4 + Math.random() * 2.8;
      p.life = 0;
      p.maxLife = 0.32 + Math.random() * 0.36;
      p.color = color;
    }
  }

  private addFloatingText(
    text: string,
    x: number,
    y: number,
    z: number,
    color: string,
    scale = 1
  ): void {
    this.floatingTexts.push({
      text,
      x,
      y,
      z,
      vy: 30,
      life: 0,
      maxLife: 1.05,
      color,
      scale,
    });
    if (this.floatingTexts.length > 35) {
      this.floatingTexts.shift();
    }
  }

  private loop = (now: number): void => {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.worldTime += rawDt;

    if (this.phase === 'title') {
      this.updateTitleTour(rawDt);
    } else if (this.phase === 'playing' && !this.battlePaused) {
      // Hitstop freezes sim physics while shake/flash/particles remain smooth
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
        this.trauma = Math.max(0, this.trauma - rawDt * 1.8);
      } else {
        const simDt = rawDt * this.speedMultiplier;
        this.updatePlaying(simDt);
      }
      this.trauma = Math.max(0, this.trauma - rawDt * 2.2);
    }

    this.updateEffects(rawDt);
    if (this.phase === 'title') {
      this.titleRenderTimer += rawDt;
      if (this.titleRenderTimer >= 0.08) {
        this.titleRenderTimer = 0;
        this.render();
      }
    } else {
      this.render();
      this.minimapTimer += rawDt;
      if (this.minimapTimer >= 0.14) {
        this.minimapTimer = 0;
        this.renderMinimap();
      }
      this.hudEmitTimer += rawDt;
      if (this.hudEmitTimer >= 0.18) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
    }

    this.saveTimer += rawDt;
    if (this.phase === 'playing' && this.saveTimer >= 8) {
      this.saveTimer = 0;
      this.persist();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateTitleTour(dt: number): void {
    // Gentle scenic camera drift around the sunlit meadow during starter selection
    const angle = this.worldTime * 0.14;
    const focusX = this.map.playerSpawn.x + Math.cos(angle) * 3.8;
    const focusY = this.map.playerSpawn.y + Math.sin(angle * 0.85) * 3.2;
    const iso = gridToIso(focusX, focusY);
    this.camX += (iso.sx - this.camX) * Math.min(1, dt * 1.5);
    this.camY += (iso.sy - this.camY) * Math.min(1, dt * 1.5);
    this.updateWildWander(dt, false);
  }

  private updatePlaying(dt: number): void {
    const isSafeZone = Boolean(this.currentRoute.isSafeZone);

    // Auto-farm return from Pokémon Center back to the last adventure route
    if (isSafeZone && this.autoBattle && this.autoReturnPending && !this.battlePaused) {
      this.pokeCenterAutoReturnTimer -= dt;
      if (this.pokeCenterAutoReturnTimer <= 0) {
        this.returnFromPokemonCenter();
        return;
      }
    }

    // Respawn pool (disabled inside safe zones like Centro Pokémon; Swarm boosts encounter rate by +30%)
    if (!isSafeZone) {
      const ovFx = getOverworldAbilityEffects(this.save.party[0]);
      const respawnInterval = 1.2 / Math.max(1, ovFx.spawnSpeedMultiplier);
      this.spawnTimer += dt;
      if (this.spawnTimer >= respawnInterval) {
        this.spawnTimer = 0;
        const aliveCount = this.wilds.filter((w) => !w.caughtFlag && w.koTimer <= 0).length;
        if (aliveCount < WILD_TARGET_COUNT) {
          this.spawnWild(false);
        }
      }
    }

    // 1. Player Manual Movement (WASD / Arrows -> isometric directions)
    let inputX = 0;
    let inputY = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) {
      inputX -= 1;
      inputY -= 1;
    }
    if (this.keys.has('s') || this.keys.has('arrowdown')) {
      inputX += 1;
      inputY += 1;
    }
    if (this.keys.has('a') || this.keys.has('arrowleft')) {
      inputX -= 1;
      inputY += 1;
    }
    if (this.keys.has('d') || this.keys.has('arrowright')) {
      inputX += 1;
      inputY -= 1;
    }

    // Expire temporary unreachable target blacklists
    for (const [uid, expiry] of this.unreachableWilds.entries()) {
      if (this.worldTime >= expiry) this.unreachableWilds.delete(uid);
    }

    const trainerSpeed = 4.6;
    let movedManually = false;

    if (inputX !== 0 || inputY !== 0) {
      const len = Math.hypot(inputX, inputY);
      const nx = inputX / len;
      const ny = inputY / len;
      this.tryMoveTrainer(nx * trainerSpeed * dt, ny * trainerSpeed * dt, true);
      this.moveGoal = null;
      this.movePath = [];
      this.pathGoalKey = '';
      movedManually = true;
    } else if (this.moveGoal) {
      const arrived = this.followCurrentPath(trainerSpeed * dt);
      if (arrived) {
        this.moveGoal = null;
        this.movePath = [];
        this.pathGoalKey = '';
      } else {
        movedManually = true;
      }
    }

    // 2. Active Target Acquisition & A* Auto-Navigation
    let target = isSafeZone ? null : this.getActiveTargetEntity();
    if (target && this.unreachableWilds.has(target.instance.uid)) {
      target = null;
      this.activeTargetUid = null;
    }

    if (!isSafeZone && !target && this.autoBattle && !this.activeBallAnim) {
      let bestDist = Infinity;
      let nearest: WildEntity | null = null;
      for (const w of this.wilds) {
        if (w.koTimer > 0 || w.caughtFlag) continue;
        if (this.unreachableWilds.has(w.instance.uid)) continue;
        const d = Math.hypot(w.x - this.trainerX, w.y - this.trainerY);
        if (d < bestDist) {
          bestDist = d;
          nearest = w;
        }
      }
      if (nearest) {
        target = nearest;
        this.activeTargetUid = nearest.instance.uid;
        this.markSeen(nearest.instance.speciesSlug);
        this.movePath = findPath(this.map, this.trainerX, this.trainerY, nearest.x, nearest.y);
        this.pathGoalKey = nearest.instance.uid;
        this.repathTimer = 0.55;
        this.stuckTimer = 0;
        this.lastStuckCheckX = this.trainerX;
        this.lastStuckCheckY = this.trainerY;
      }
    }

    if (target && !movedManually && this.autoBattle && !this.activeBallAnim) {
      const dx = target.x - this.trainerX;
      const dy = target.y - this.trainerY;
      const dist = Math.hypot(dx, dy);
      const engageDist = 2.45;
      if (dist > engageDist) {
        this.repathTimer -= dt;
        if (
          this.pathGoalKey !== target.instance.uid ||
          this.repathTimer <= 0 ||
          this.movePath.length === 0
        ) {
          this.movePath = findPath(this.map, this.trainerX, this.trainerY, target.x, target.y);
          this.pathGoalKey = target.instance.uid;
          this.repathTimer = 0.55;
        }

        const stepDist = trainerSpeed * 0.94 * dt;
        if (this.movePath.length > 0) {
          this.followCurrentPath(stepDist);
        } else {
          // If no path returned, blacklist briefly and pick another reachable Pokémon
          this.unreachableWilds.set(target.instance.uid, this.worldTime + 6);
          this.activeTargetUid = null;
          this.trainerMoving = false;
        }

        // Stuck detection & automatic recovery
        this.stuckTimer += dt;
        if (this.stuckTimer >= 0.55) {
          const movedDist = Math.hypot(
            this.trainerX - this.lastStuckCheckX,
            this.trainerY - this.lastStuckCheckY
          );
          if (movedDist < 0.14) {
            // Re-center gently onto nearest safe walkable tile and reroute
            const safe = findNearestWalkableTile(this.map, this.trainerX, this.trainerY, 3);
            if (safe) {
              this.trainerX += (safe.x + 0.5 - this.trainerX) * 0.45;
              this.trainerY += (safe.y + 0.5 - this.trainerY) * 0.45;
            }
            const fresh = findPath(this.map, this.trainerX, this.trainerY, target.x, target.y);
            if (fresh.length === 0) {
              this.unreachableWilds.set(target.instance.uid, this.worldTime + 6);
              this.activeTargetUid = null;
            } else {
              this.movePath = fresh;
            }
          }
          this.stuckTimer = 0;
          this.lastStuckCheckX = this.trainerX;
          this.lastStuckCheckY = this.trainerY;
        }
      } else {
        this.trainerMoving = false;
        this.stuckTimer = 0;
        this.movePath = [];
        this.trainerFacingX = dx - dy >= 0 ? 1 : -1;
      }
    } else if (!movedManually) {
      this.trainerMoving = false;
      this.stuckTimer = 0;
    }

    if (this.trainerMoving) {
      this.trainerWalkPhase += dt;
    }

    // 3. Follower (Slot 1 Party Pokémon) follows trainer smoothly or closes to combat target
    const lead = this.save.party[0];
    if (lead) {
      let desiredX = this.trainerX - this.trainerFacingX * 0.85;
      let desiredY = this.trainerY + 0.65;
      if (target && Math.hypot(target.x - this.trainerX, target.y - this.trainerY) <= 4.2 && this.autoBattle) {
        const dx = this.trainerX - target.x;
        const dy = this.trainerY - target.y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        desiredX = target.x + (dx / d) * 1.45;
        desiredY = target.y + (dy / d) * 1.45;
      }
      const fdx = desiredX - this.followerX;
      const fdy = desiredY - this.followerY;
      const fdist = Math.hypot(fdx, fdy);
      if (fdist > 6.5) {
        // Gentle catch-up if separated by a wall/pond
        this.followerX = desiredX;
        this.followerY = desiredY;
        this.followerMoving = false;
      } else if (fdist > 0.25) {
        const fSpeed = fdist > 4.2 ? 9.5 : 5.4;
        const step = Math.min(fdist, fSpeed * dt);
        this.followerX += (fdx / fdist) * step;
        this.followerY += (fdy / fdist) * step;
        this.followerFacingX = fdx - fdy >= 0 ? 1 : -1;
        this.followerMoving = true;
        this.followerWalkPhase += dt;
      } else {
        this.followerMoving = false;
        if (target) {
          this.followerFacingX = target.x - this.followerX - (target.y - this.followerY) >= 0 ? 1 : -1;
        }
      }
    }

    this.followerHitFlash = Math.max(0, this.followerHitFlash - dt * 5);
    this.followerLunge = Math.max(0, this.followerLunge - dt * 4.5);

    // 4. Camera smoothly tracks trainer
    const targetIso = gridToIso(this.trainerX, this.trainerY);
    this.camX += (targetIso.sx - this.camX) * Math.min(1, dt * 6);
    this.camY += (targetIso.sy - this.camY) * Math.min(1, dt * 6);

    // 5. Wild wander & KO dissolve
    this.updateWildWander(dt, true);

    // 6. Auto-combat & Auto-capture
    if (!isSafeZone) {
      if (lead && lead.currentHp <= 0) {
        this.handleLeadFainted();
      } else if (this.activeBallAnim) {
        this.updateBallAnimation(dt);
      } else if (target && lead && this.autoBattle) {
        this.updateCombat(dt, lead, target);
      }
    }

    // 7. PokéGold Coin Drops
    this.updateDrops(dt);
  }

  private followCurrentPath(maxStep: number): boolean {
    if (this.movePath.length === 0) return true;
    const wp = this.movePath[0];
    const dx = wp.x - this.trainerX;
    const dy = wp.y - this.trainerY;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.22) {
      this.movePath.shift();
      return this.movePath.length === 0;
    }
    const step = Math.min(dist, maxStep);
    this.tryMoveTrainer((dx / dist) * step, (dy / dist) * step, false);
    return false;
  }

  private tryMoveTrainer(dx: number, dy: number, allowCornerNudge: boolean): void {
    const radius = 0.22;
    const nextX = this.trainerX + dx;
    const nextY = this.trainerY + dy;
    let moved = false;

    if (isCircleWalkable(this.map, nextX, this.trainerY, radius)) {
      this.trainerX = nextX;
      moved = true;
    } else if (isTileWalkable(this.map, nextX, this.trainerY)) {
      this.trainerX = nextX;
      moved = true;
    }

    if (isCircleWalkable(this.map, this.trainerX, nextY, radius)) {
      this.trainerY = nextY;
      moved = true;
    } else if (isTileWalkable(this.map, this.trainerX, nextY)) {
      this.trainerY = nextY;
      moved = true;
    }

    // Smooth corner-assist nudge so manual WASD/Arrows slide off tree/rock edges
    if (!moved && allowCornerNudge) {
      const step = Math.hypot(dx, dy);
      if (Math.abs(dx) >= Math.abs(dy)) {
        if (isTileWalkable(this.map, nextX, this.trainerY + 0.35)) {
          this.trainerY += step * 0.7;
          moved = true;
        } else if (isTileWalkable(this.map, nextX, this.trainerY - 0.35)) {
          this.trainerY -= step * 0.7;
          moved = true;
        }
      } else {
        if (isTileWalkable(this.map, this.trainerX + 0.35, nextY)) {
          this.trainerX += step * 0.7;
          moved = true;
        } else if (isTileWalkable(this.map, this.trainerX - 0.35, nextY)) {
          this.trainerX -= step * 0.7;
          moved = true;
        }
      }
    }

    if (moved) {
      this.trainerMoving = true;
      const isoDx = dx - dy;
      if (Math.abs(isoDx) > 0.001) {
        this.trainerFacingX = isoDx >= 0 ? 1 : -1;
      }
    } else {
      this.trainerMoving = false;
    }
  }

  private updateWildWander(dt: number, allowCombatCleanup: boolean): void {
    for (let i = this.wilds.length - 1; i >= 0; i--) {
      const w = this.wilds[i];
      w.hitFlash = Math.max(0, w.hitFlash - dt * 5);
      w.lungeTimer = Math.max(0, w.lungeTimer - dt * 4.5);
      w.autoCatchRetryCooldown = Math.max(0, w.autoCatchRetryCooldown - dt);
      w.scaleX += (1 - w.scaleX) * Math.min(1, dt * 10);
      w.scaleY += (1 - w.scaleY) * Math.min(1, dt * 10);

      if (w.caughtFlag) {
        if (allowCombatCleanup) this.wilds.splice(i, 1);
        continue;
      }

      if (w.koTimer > 0) {
        w.koTimer -= dt;
        if (w.koTimer <= 0 && allowCombatCleanup) {
          this.wilds.splice(i, 1);
        }
        continue;
      }

      if (w.inCatchAnimation) continue;

      // Stay put when actively targeted nearby
      const isEngaged =
        this.phase === 'playing' &&
        w.instance.uid === this.activeTargetUid &&
        Math.hypot(w.x - this.trainerX, w.y - this.trainerY) < 4.5;

      if (!isEngaged) {
        w.wanderTimer -= dt;
        if (w.wanderTimer <= 0) {
          w.wanderTimer = 1.6 + Math.random() * 2.8;
          if (Math.random() < 0.65) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 0.75 + Math.random() * 0.55;
            w.vx = Math.cos(angle) * speed;
            w.vy = Math.sin(angle) * speed;
          } else {
            w.vx = 0;
            w.vy = 0;
          }
        }
        if (w.vx !== 0 || w.vy !== 0) {
          const nx = w.x + w.vx * dt;
          const ny = w.y + w.vy * dt;
          if (
            isTileWalkable(this.map, nx, ny) &&
            Math.hypot(nx - w.homeX, ny - w.homeY) < 6.5
          ) {
            w.x = nx;
            w.y = ny;
            w.walkPhase += dt;
            const isoDx = w.vx - w.vy;
            if (Math.abs(isoDx) > 0.05) w.facingX = isoDx >= 0 ? 1 : -1;
          } else {
            w.vx = -w.vx;
            w.vy = -w.vy;
          }
        }
      }
    }
  }

  private updateCombat(dt: number, lead: PokemonInstance, target: WildEntity): void {
    const dist = Math.hypot(target.x - this.followerX, target.y - this.followerY);
    if (dist > 2.65) return;

    this.markSeen(target.instance.speciesSlug);

    // Check auto-capture config BEFORE attacking again (Star Rank + Shiny filters)!
    const rule = this.save.ballConfig.rules[target.instance.speciesSlug];
    if (rule?.autoCatch && target.autoCatchRetryCooldown <= 0) {
      const targetStars = getIvStarRank(target.instance.ivs);
      if (shouldAutoCatchWild(rule, targetStars, target.instance.isShiny)) {
        const thrown = this.throwBallAtTarget(rule.ball, true);
        if (thrown) return;
        target.autoCatchRetryCooldown = 2.0;
      }
    }

    // If wild is already at 1 HP protected by Piedade and autoCatch didn't throw, wait briefly or attack again
    const leadSpecies = SPECIES_BY_SLUG[lead.speciesSlug];
    const wildSpecies = SPECIES_BY_SLUG[target.instance.speciesSlug];
    if (!leadSpecies || !wildSpecies) return;
    const routeWeather = this.currentRoute.weather ?? 'none';

    this.followerAttackCooldown -= dt;
    target.attackCooldown -= dt;

    const piedadeApplies =
      partyHasFalseSwipe(this.save.party) &&
      shouldUsePiedadeForTarget(
        this.save.piedadeActive,
        this.save.piedadeConfig,
        target.instance.speciesSlug
      );

    // Lead Pokémon attacks!
    if (this.followerAttackCooldown <= 0) {
      this.followerAttackCooldown = 1.05;

      // Hold attack if wild is already at 1 HP & False Swipe applies to this species!
      if (piedadeApplies && target.instance.currentHp <= 1) {
        if (target.autoCatchRetryCooldown <= 0) {
          this.addFloatingText('Aguardando captura (1 HP)', target.x, target.y, 44, '#fde047', 0.85);
          target.autoCatchRetryCooldown = 1.8;
        }
      } else {
        const moveId = selectBestMove(lead, wildSpecies, routeWeather);
        const move = MOVES[moveId] ?? MOVES.tackle;
        const leadStats = getInstanceStats(lead, leadSpecies);
        const wildStats = getInstanceStats(target.instance, wildSpecies);
        const leadAbilityId = resolvePokemonAbility(lead).abilityId;
        const wildAbilityId = resolvePokemonAbility(target.instance).abilityId;

        const dmgRes = calculateDamage({
          attackerLevel: lead.level,
          attackerTypes: leadSpecies.types,
          attackerStats: leadStats,
          attackerStatus: lead.status,
          attackerAbilityId: leadAbilityId,
          attackerHpRatio: lead.currentHp / Math.max(1, lead.maxHp),
          attackerGender: lead.gender,
          defenderTypes: wildSpecies.types,
          defenderStats: wildStats,
          defenderStatus: target.instance.status,
          defenderAbilityId: wildAbilityId,
          defenderHpRatio: target.instance.currentHp / Math.max(1, target.instance.maxHp),
          defenderGender: target.instance.gender,
          move,
          weather: routeWeather,
          isOverworldAuto: true,
        });

        let appliedDmg = dmgRes.damage;
        let sturdyTriggered = false;
        if (
          wildAbilityId === 'sturdy' &&
          target.instance.currentHp === target.instance.maxHp &&
          appliedDmg >= target.instance.currentHp
        ) {
          appliedDmg = Math.max(0, target.instance.currentHp - 1);
          sturdyTriggered = true;
        }

        const piedadeRes = applyDamageWithPiedade({
          currentHp: target.instance.currentHp,
          damage: appliedDmg,
          piedadeActive: piedadeApplies,
          pokegold: this.save.pokegold,
        });

        target.instance.currentHp = piedadeRes.newHp;
        target.hitFlash = 1;
        target.scaleX = 1.24;
        target.scaleY = 0.78;
        this.followerLunge = 1;
        this.followerLungeDirX = target.x - this.followerX;
        this.followerLungeDirY = target.y - this.followerY;

        if (sturdyTriggered) {
          this.addFloatingText('Sturdy! 1 HP', target.x, target.y, 62, '#fde047', 0.9);
        }

        // Fire-type move thaws a frozen wild target (official rule)
        if (
          target.instance.status === 'freeze' &&
          move.type === 'fire' &&
          target.instance.currentHp > 0
        ) {
          target.instance.status = 'none';
          this.addFloatingText('Descongelou!', target.x, target.y, 56, '#7dd3fc', 0.85);
        }

        // Official status infliction with elemental type & Ability immunities
        if (
          move.statusEffect &&
          target.instance.currentHp > 0 &&
          canInflictStatus(
            move.statusEffect.condition,
            wildSpecies.types,
            target.instance.status,
            wildAbilityId,
            routeWeather
          ).ok &&
          !(move.id === 'thunder_wave' && wildSpecies.types.includes('ground')) &&
          !(
            (move.id === 'sleep_powder' || move.id === 'poison_powder') &&
            wildSpecies.types.includes('grass')
          ) &&
          Math.random() < move.statusEffect.chance
        ) {
          target.instance.status = move.statusEffect.condition;
          if (move.statusEffect.condition === 'sleep') {
            target.instance.sleepTurns = 1 + Math.floor(Math.random() * 3);
          }
          target.statusTickTimer = 1.8;
          const stMeta = STATUS_META_PT[move.statusEffect.condition];
          soundEngine.playStatus(move.statusEffect.condition);
          this.addFloatingText(
            stMeta.code,
            target.x,
            target.y,
            56,
            stMeta.color,
            0.9
          );
        }

        const fxColor = TYPE_COLORS[move.type] ?? '#facc15';
        this.spawnBurst(target.x, target.y, 18, fxColor, dmgRes.isCritical ? 18 : 10);

        if (piedadeRes.piedadeTriggered) {
          this.save.pokegold = piedadeRes.newPokegold;
          this.save.stats.pokegoldSpent += piedadeRes.pokegoldSpent;
          this.save.stats.piedadeTriggers += 1;
          target.piedadeProtected = true;
          this.addFloatingText(
            'FALSE SWIPE! 1 HP',
            target.x,
            target.y,
            52,
            '#fde047',
            1.1
          );
          this.spawnBurst(target.x, target.y, 20, '#fef08a', 18);
          soundEngine.playPiedadeSave();
          this.pushLog(
            `False Swipe manteve ${target.instance.nickname} com 1 HP!`,
            'piedade'
          );
          this.persist();
        } else {

          const dmgColor = dmgRes.isCritical
            ? '#facc15'
            : dmgRes.effectiveness >= 2
              ? '#fb923c'
              : dmgRes.effectiveness <= 0.5
                ? '#cbd5e1'
                : '#ffffff';

          this.addFloatingText(
            `${dmgRes.damage}${dmgRes.isCritical ? '!' : ''}`,
            target.x,
            target.y,
            40,
            dmgColor,
            dmgRes.isCritical ? 1.25 : 1.0
          );

          if (dmgRes.effectiveness >= 2) {
            this.addFloatingText('Super efetivo!', target.x, target.y, 58, '#fdba74', 0.85);
          } else if (dmgRes.effectiveness > 0 && dmgRes.effectiveness <= 0.5) {
            this.addFloatingText('Pouco efetivo', target.x, target.y, 58, '#94a3b8', 0.8);
          }

          soundEngine.playHit(dmgRes.effectiveness, dmgRes.isCritical);
          if (dmgRes.isCritical || dmgRes.effectiveness >= 2) {
            this.hitstopTimer = 0.035;
            this.trauma = Math.min(1, this.trauma + 0.25);
          }
        }

        // Defeated!
        if (target.instance.currentHp <= 0) {
          this.handleWildDefeated(lead, target);
          return;
        }
      }
    }

    // Periodic Burn (1/16 max HP) and Poison (1/8 max HP) ticks on afflicted wild Pokémon
    if (
      (target.instance.status === 'burn' || target.instance.status === 'poison') &&
      target.koTimer <= 0 &&
      !target.inCatchAnimation &&
      target.instance.currentHp > 0
    ) {
      target.statusTickTimer -= dt;
      if (target.statusTickTimer <= 0) {
        target.statusTickTimer = 1.8;
        if (!(piedadeApplies && target.instance.currentHp <= 1)) {
          const wildAbilityId = resolvePokemonAbility(target.instance).abilityId;
          const tickDmg = getStatusEndOfTurnDamage(
            target.instance.status,
            target.instance.maxHp,
            wildAbilityId
          );
          if (tickDmg <= 0) return;
          const tickRes = applyDamageWithPiedade({
            currentHp: target.instance.currentHp,
            damage: tickDmg,
            piedadeActive: piedadeApplies,
            pokegold: this.save.pokegold,
          });
          target.instance.currentHp = tickRes.newHp;
          if (tickRes.piedadeTriggered) {
            this.save.pokegold = tickRes.newPokegold;
            this.save.stats.pokegoldSpent += tickRes.pokegoldSpent;
            this.save.stats.piedadeTriggers += 1;
            target.piedadeProtected = true;
            this.addFloatingText('FALSE SWIPE! 1 HP', target.x, target.y, 52, '#fde047', 1.0);
            soundEngine.playPiedadeSave();
          } else {
            const stCol = STATUS_META_PT[target.instance.status].color;
            this.addFloatingText(
              `-${tickDmg} ${STATUS_META_PT[target.instance.status].code}`,
              target.x,
              target.y,
              46,
              stCol,
              0.85
            );
            this.spawnBurst(target.x, target.y, 16, stCol, 6);
          }
          if (target.instance.currentHp <= 0) {
            this.handleWildDefeated(lead, target);
            return;
          }
        }
      }
    }

    // Wild Pokémon counterattack (respects Paralysis, Sleep, and Freeze official mechanics)
    if (target.attackCooldown <= 0 && target.koTimer <= 0 && !target.inCatchAnimation) {
      const baseWildCd = target.instance.status === 'paralysis' ? 2.3 : 1.65;
      target.attackCooldown = baseWildCd;

      if (target.instance.status === 'sleep') {
        const rem = (target.instance.sleepTurns ?? 1) - 1;
        if (rem > 0) {
          target.instance.sleepTurns = rem;
          this.addFloatingText('Zzz...', target.x, target.y, 44, '#94a3b8', 0.8);
          return;
        }
        target.instance.status = 'none';
        target.instance.sleepTurns = 0;
        this.addFloatingText('Acordou!', target.x, target.y, 46, '#e2e8f0', 0.85);
      } else if (target.instance.status === 'freeze') {
        if (Math.random() < 0.2) {
          target.instance.status = 'none';
          this.addFloatingText('Descongelou!', target.x, target.y, 46, '#7dd3fc', 0.85);
        } else {
          this.addFloatingText('Congelado!', target.x, target.y, 44, '#38bdf8', 0.85);
          return;
        }
      } else if (target.instance.status === 'paralysis' && Math.random() < 0.25) {
        this.addFloatingText('Paralisado!', target.x, target.y, 44, '#facc15', 0.85);
        return;
      }

      const wildMoveId = target.instance.moves[Math.floor(Math.random() * target.instance.moves.length)] ?? 'tackle';
      const wildMove = MOVES[wildMoveId] ?? MOVES.tackle;
      if (wildMove.power <= 0) return;

      const wildStats = getInstanceStats(target.instance, wildSpecies);
      const leadStats = getInstanceStats(lead, leadSpecies);
      const wildAbilityId = resolvePokemonAbility(target.instance).abilityId;
      const leadAbilityId = resolvePokemonAbility(lead).abilityId;

      const retDmg = calculateDamage({
        attackerLevel: target.instance.level,
        attackerTypes: wildSpecies.types,
        attackerStats: wildStats,
        attackerStatus: target.instance.status,
        attackerAbilityId: wildAbilityId,
        attackerHpRatio: target.instance.currentHp / Math.max(1, target.instance.maxHp),
        attackerGender: target.instance.gender,
        defenderTypes: leadSpecies.types,
        defenderStats: leadStats,
        defenderStatus: lead.status,
        defenderAbilityId: leadAbilityId,
        defenderHpRatio: lead.currentHp / Math.max(1, lead.maxHp),
        defenderGender: lead.gender,
        move: wildMove,
        weather: routeWeather,
        isOverworldAuto: true,
      });

      let applied = retDmg.damage;
      if (
        leadAbilityId === 'sturdy' &&
        lead.currentHp === lead.maxHp &&
        applied >= lead.currentHp
      ) {
        applied = Math.max(0, lead.currentHp - 1);
        this.addFloatingText('Sturdy! 1 HP', this.followerX, this.followerY, 54, '#fde047', 0.9);
      }

      lead.currentHp = Math.max(0, lead.currentHp - applied);
      this.followerHitFlash = 0.9;
      target.lungeTimer = 1;
      target.lungeDirX = this.followerX - target.x;
      target.lungeDirY = this.followerY - target.y;
      this.addFloatingText(
        applied > 0 ? `-${applied}` : 'Imune!',
        this.followerX,
        this.followerY,
        38,
        applied > 0 ? '#fca5a5' : '#94a3b8',
        0.85
      );
      if (applied > 0) {
        this.spawnBurst(this.followerX, this.followerY, 16, '#fca5a5', 5);
      }

      if (lead.currentHp <= 0) {
        this.handleLeadFainted();
        return;
      }
    }
  }

  private handleLeadFainted(): void {
    const fainted = this.save.party[0];
    if (!fainted) return;
    fainted.currentHp = 0;
    soundEngine.playFaint();
    this.hitstopTimer = 0.05;
    this.trauma = Math.min(1, this.trauma + 0.35);
    this.spawnBurst(this.followerX, this.followerY, 16, '#fca5a5', 18);
    this.addFloatingText(`${fainted.nickname} desmaiou!`, this.followerX, this.followerY, 54, '#f87171', 1.05);
    this.pushLog(`${fainted.nickname} desmaiou!`, 'warn');

    const nextHealthyIdx = findFirstHealthyPartyIndex(this.save.party);
    if (nextHealthyIdx !== -1) {
      const nextMon = this.save.party[nextHealthyIdx];
      this.save.party = setPartyLeader(this.save.party, nextMon.uid);
      this.followerAttackCooldown = 0.85;
      this.spawnBurst(this.followerX, this.followerY, 16, '#facc15', 16);
      this.addFloatingText(`Vai, ${nextMon.nickname}!`, this.followerX, this.followerY, 68, '#fef08a', 1.05);
      this.pushLog(`Vai, ${nextMon.nickname} (Nv.${nextMon.level})!`, 'neutral');
      this.persist();
      this.emitHud();
      return;
    }

    // Entire party fainted -> official blackout to Pokémon Center with 10% PokéGold penalty!
    this.triggerBlackout();
  }

  private triggerBlackout(opponentName?: string): void {
    const { newPokegold, lostGold } = applyBlackoutPenalty(this.save.pokegold);
    this.save.pokegold = newPokegold;
    this.save.party = healEntireParty(this.save.party);
    this.loadRouteWorld(POKEMON_CENTER_ROUTE_ID, false);
    soundEngine.playPokeCenterHeal();
    this.spawnBurst(this.trainerX, this.trainerY, 22, '#f472b6', 24);
    this.addFloatingText(
      lostGold > 0 ? `Blackout! -${lostGold}₽ (10%)` : 'Reapareceu no Centro Pokémon!',
      this.trainerX,
      this.trainerY,
      64,
      '#fca5a5',
      1.12
    );
    this.pushLog(
      opponentName
        ? `Toda sua equipe foi derrotada por ${opponentName}! Você reapareceu no Centro Pokémon com a equipe curada e perdeu ${lostGold} PokéGold (10%).`
        : `Todos os seus Pokémon desmaiaram! Você reapareceu no Centro Pokémon com a equipe curada e perdeu ${lostGold} PokéGold (10%).`,
      'warn'
    );
    this.scheduleAutoReturnFromPokeCenter(1.8);
    this.persist();
    this.emitHud();
  }

  private handleWildDefeated(lead: PokemonInstance, target: WildEntity): void {
    const defeatedSpecies = SPECIES_BY_SLUG[target.instance.speciesSlug];
    this.markSeen(target.instance.speciesSlug);
    target.koTimer = 0.42;
    this.activeTargetUid = null;
    this.hitstopTimer = 0.045;
    this.trauma = Math.min(1, this.trauma + 0.32);
    this.spawnBurst(target.x, target.y, 16, '#f8fafc', 16);
    soundEngine.playFaint();

    // Award EXP & EVs (Official Gen VII–IX formula — no free post-kill HP regen!)
    const expRes = awardExpAndEvs({
      pokemon: lead,
      defeatedSpecies,
      defeatedLevel: target.instance.level,
    });
    this.save.party[0] = expRes.updated;
    this.save.stats.defeated += 1;
    if (!this.save.speciesDefeatedCounts) {
      this.save.speciesDefeatedCounts = {};
    }
    this.save.speciesDefeatedCounts[target.instance.speciesSlug] =
      (this.save.speciesDefeatedCounts[target.instance.speciesSlug] ?? 0) + 1;
    // Track defeated Pokémon by elemental type and advance unlocked Gym rematch counters
    for (const t of defeatedSpecies.types) {
      this.save.defeatedByType[t] = (this.save.defeatedByType[t] ?? 0) + 1;
    }
    for (const gym of ALL_SINNOH_GYMS) {
      if (
        this.save.defeatedGymIds.includes(gym.id) &&
        defeatedSpecies.types.includes(gym.type)
      ) {
        this.save.gymRematchDefeats[gym.id] =
          (this.save.gymRematchDefeats[gym.id] ?? 0) + 1;
      }
    }
    // Update active Sinnoh route defeat progress
    const prevProg = getRouteProgress(this.save.routeProgress, this.currentRoute.id);
    this.save.routeProgress[this.currentRoute.id] = {
      ...prevProg,
      defeated: prevProg.defeated + 1,
    };
    this.checkAndUnlockFromRoute(this.currentRoute);

    this.addFloatingText(
      `+${expRes.expGained} EXP`,
      this.followerX,
      this.followerY,
      50,
      '#7dd3fc',
      0.95
    );

    if (expRes.evolvedTo && expRes.evolvedFrom) {
      this.save.evolutionsTriggered = (this.save.evolutionsTriggered ?? 0) + 1;
      soundEngine.playLevelUp();
      this.spawnBurst(this.followerX, this.followerY, 32, '#facc15', 26);
      this.spawnBurst(this.followerX, this.followerY, 20, '#fef08a', 18);
      this.markSeen(expRes.evolvedTo.slug);
      this.markCaught(expRes.evolvedTo.slug);
      this.addFloatingText(
        `EVOLUIU PARA ${expRes.evolvedTo.name.toUpperCase()}!`,
        this.followerX,
        this.followerY,
        82,
        '#fde047',
        1.25
      );
      this.pushLog(
        `✨ ${expRes.evolvedFrom.name} evoluiu para ${expRes.evolvedTo.name} no Nível ${expRes.updated.level}!${
          expRes.newMovesLearned.length > 0
            ? ` Aprendeu ${expRes.newMovesLearned.map((m) => MOVES[m]?.name ?? m).join(', ')}!`
            : ''
        }`,
        'levelup'
      );
      this.persist();
      this.onEvolution?.({
        oldSlug: expRes.evolvedFrom.slug,
        oldName: expRes.evolvedFrom.name,
        newSlug: expRes.evolvedTo.slug,
        newName: expRes.evolvedTo.name,
        isShiny: expRes.updated.isShiny,
        level: expRes.updated.level,
      });
    } else if (expRes.leveledUp) {
      soundEngine.playLevelUp();
      this.spawnBurst(this.followerX, this.followerY, 22, '#38bdf8', 22);
      this.addFloatingText(
        `Subiu para Nv. ${expRes.updated.level}!`,
        this.followerX,
        this.followerY,
        68,
        '#fde047',
        1.15
      );
      this.pushLog(
        `${expRes.updated.nickname} subiu para o Nível ${expRes.updated.level}!${
          expRes.newMovesLearned.length > 0
            ? ` Aprendeu ${expRes.newMovesLearned.map((m) => MOVES[m]?.name ?? m).join(', ')}!`
            : ''
        }`,
        'levelup'
      );
    } else {
      this.pushLog(
        `${target.instance.nickname} Lv.${target.instance.level} derrotado! (+${expRes.expGained} EXP)`,
        'damage'
      );
    }

    // 10% chance to drop 1 PokéGold coin on defeat!
    if (rollPokegoldDrop()) {
      this.drops.push({
        id: this.dropIdCounter++,
        x: target.x + (Math.random() - 0.5) * 0.4,
        y: target.y + (Math.random() - 0.5) * 0.4,
        z: 18,
        vz: 85,
        amount: 1,
        age: 0,
        collected: false,
      });
      this.save.stats.pokegoldDropped += 1;
      this.pushLog('Um PokéGold caiu no chão! (chance 10%)', 'gold');
    }

    // 0.01% (0.0001) ultra-rare drop chance (2x with Compound Eyes / Super Luck lead!)
    const ovEffects = getOverworldAbilityEffects(this.save.party[0]);
    const droppedStone = rollEvolutionStoneDrop(
      defeatedSpecies.types,
      Math.random,
      ovEffects.stoneDropMultiplier
    );
    if (droppedStone) {
      this.save.evolutionStones[droppedStone] =
        (this.save.evolutionStones[droppedStone] ?? 0) + 1;
      const stoneDef = EVOLUTION_STONES[droppedStone];
      soundEngine.playLevelUp();
      this.spawnBurst(target.x, target.y, 26, stoneDef.color, 26);
      this.addFloatingText(
        `DROP RARO: ${stoneDef.name.toUpperCase()}!`,
        target.x,
        target.y,
        66,
        stoneDef.color,
        1.15
      );
      this.pushLog(
        `💎 DROP ULTRA-RARO! ${defeatedSpecies.name} derrubou ${stoneDef.name}!`,
        'gold'
      );
    }

    this.persist();
    this.emitHud();
  }

  private updateBallAnimation(dt: number): void {
    const anim = this.activeBallAnim;
    if (!anim) return;
    anim.elapsed += dt;

    const target = this.wilds.find((w) => w.instance.uid === anim.targetUid);

    if (anim.phase === 'flying') {
      if (anim.elapsed >= anim.flightDuration) {
        anim.phase = 'wobble';
        anim.elapsed = 0;
        if (target) {
          this.spawnBurst(target.x, target.y, 18, '#fef08a', 12);
        }
      }
      return;
    }

    if (anim.phase === 'wobble') {
      const shakeInterval = anim.wobbleDuration / Math.max(1, anim.shakesPlanned + 0.35);
      const shakeIdx = Math.floor(anim.elapsed / shakeInterval);
      if (shakeIdx > anim.lastShakePlayed && shakeIdx <= anim.shakesPlanned) {
        anim.lastShakePlayed = shakeIdx;
        soundEngine.playBallWobble();
      }

      if (anim.elapsed >= anim.wobbleDuration) {
        anim.phase = anim.caughtResult ? 'success' : 'fail';
        anim.elapsed = 0;

        if (target) {
          if (anim.caughtResult) {
            target.caughtFlag = true;
            target.inCatchAnimation = false;
            const caughtInstance: PokemonInstance = {
              ...target.instance,
              caughtBall: anim.ball,
              caughtAt: Date.now(),
            };
            const stored = addCaughtPokemon(this.save.party, this.save.pcBox, caughtInstance);
            this.save.party = stored.party;
            this.save.pcBox = stored.pcBox;
            this.save.stats.caught += 1;
            if (!this.save.speciesCaughtCounts) {
              this.save.speciesCaughtCounts = {};
            }
            this.save.speciesCaughtCounts[caughtInstance.speciesSlug] =
              (this.save.speciesCaughtCounts[caughtInstance.speciesSlug] ?? 0) + 1;
            const prevProg = getRouteProgress(this.save.routeProgress, this.currentRoute.id);
            this.save.routeProgress[this.currentRoute.id] = {
              ...prevProg,
              caught: prevProg.caught + 1,
            };
            this.markCaught(caughtInstance.speciesSlug);
            this.checkAndUnlockFromRoute(this.currentRoute);
            this.activeTargetUid = null;

            const ivPct = getIvPercent(caughtInstance.ivs);
            const ivTot = getIvTotal(caughtInstance.ivs);
            this.spawnBurst(anim.targetX, anim.targetY, 18, '#facc15', 26);
            this.addFloatingText(
              anim.criticalCapture ? 'CAPTURA CRÍTICA!' : 'CAPTURADO!',
              anim.targetX,
              anim.targetY,
              52,
              '#fde047',
              1.18
            );
            soundEngine.playCatchSuccess();
            this.pushLog(
              `${caughtInstance.nickname} Lv.${caughtInstance.level} capturado! IVs ${ivTot}/186 (${ivPct}%) · ${
                stored.sentToPc ? 'Enviado ao Box do PC.' : 'Adicionado à Equipe!'
              }`,
              'catch'
            );
            this.persist();
          } else {
            target.inCatchAnimation = false;
            target.autoCatchRetryCooldown = 2.4;
            this.spawnBurst(anim.targetX, anim.targetY, 18, '#f8fafc', 12);
            this.addFloatingText('Escapou!', anim.targetX, anim.targetY, 48, '#fca5a5', 1.0);
            soundEngine.playCatchFail();
            this.pushLog(`${target.instance.nickname} escapou da ${BALL_LABELS[anim.ball]}!`, 'warn');
          }
          this.emitHud();
        }
      }
      return;
    }

    // Brief celebration/breakout beat
    if (anim.elapsed >= 0.48) {
      this.activeBallAnim = null;
    }
  }

  private updateDrops(dt: number): void {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.z > 0 || d.vz > 0) {
        d.vz -= 290 * dt;
        d.z += d.vz * dt;
        if (d.z <= 0) {
          d.z = 0;
          if (Math.abs(d.vz) > 25) {
            d.vz = -d.vz * 0.42;
          } else {
            d.vz = 0;
          }
        }
      }

      const dist = Math.hypot(d.x - this.trainerX, d.y - this.trainerY);
      // Magnetize toward trainer when close or after 1.6s so drops aren't lost
      if (dist < 2.2 || d.age > 1.6) {
        const pull = 7.5 * dt;
        if (dist > 0.25) {
          d.x += ((this.trainerX - d.x) / dist) * pull;
          d.y += ((this.trainerY - d.y) / dist) * pull;
        } else {
          this.save.pokegold += d.amount;
          this.addFloatingText(`+${d.amount} PokéGold`, this.trainerX, this.trainerY, 54, '#facc15', 1.1);
          this.spawnBurst(this.trainerX, this.trainerY, 16, '#facc15', 12);
          soundEngine.playCoinPickup();
          this.drops.splice(i, 1);
          this.persist();
          this.emitHud();
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p || !p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vz -= 120 * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.z += ft.vy * dt;
      ft.vy *= 0.96;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }

    if (this.clickMarker) {
      this.clickMarker.life -= dt;
      if (this.clickMarker.life <= 0) this.clickMarker = null;
    }
  }

  // --- RENDERING ---

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Biome-specific ambient perimeter background
    const biomeBg: Record<string, string> = {
      meadow: '#203126',
      hills: '#262922',
      cave: '#18181f',
      floaroma: '#243a2b',
      windworks: '#1c2f36',
      forest: '#14241a',
      marsh: '#182b24',
      snow: '#213447',
      coast: '#163547',
      pokecenter: '#1c2a26',
    };
    ctx.fillStyle = biomeBg[this.map.biome] ?? '#203126';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle trauma screen shake
    const shake = this.trauma * this.trauma * 7;
    const shakeX = (Math.random() - 0.5) * 2 * shake;
    const shakeY = (Math.random() - 0.5) * 2 * shake;

    ctx.translate(this.viewW / 2 + shakeX, this.viewH / 2 + shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // Determine visible tile bounds for fast 50x50 isometric culling
    const halfViewW = this.viewW / (2 * this.zoom) + TILE_W * 2;
    const halfViewH = this.viewH / (2 * this.zoom) + TILE_H * 4;
    const corners = [
      isoToGrid(this.camX - halfViewW, this.camY - halfViewH),
      isoToGrid(this.camX + halfViewW, this.camY - halfViewH),
      isoToGrid(this.camX - halfViewW, this.camY + halfViewH),
      isoToGrid(this.camX + halfViewW, this.camY + halfViewH),
    ];
    const minX = Math.max(0, Math.floor(Math.min(...corners.map((c) => c.gx))) - 2);
    const maxX = Math.min(this.map.size - 1, Math.ceil(Math.max(...corners.map((c) => c.gx))) + 2);
    const minY = Math.max(0, Math.floor(Math.min(...corners.map((c) => c.gy))) - 2);
    const maxY = Math.min(this.map.size - 1, Math.ceil(Math.max(...corners.map((c) => c.gy))) + 2);

    // Pass 1: Blit only the visible region of the pre-rendered 50x50 isometric ground layer
    if (!this.groundCanvas) {
      this.bakeGroundCanvas();
    }
    if (this.groundCanvas) {
      const viewWorldW = this.viewW / this.zoom;
      const viewWorldH = this.viewH / this.zoom;
      const srcX = Math.max(0, Math.floor(this.camX - viewWorldW / 2 - this.groundOriginX) - 4);
      const srcY = Math.max(0, Math.floor(this.camY - viewWorldH / 2 - this.groundOriginY) - 4);
      const maxSw = this.groundCanvas.width - srcX;
      const maxSh = this.groundCanvas.height - srcY;
      const srcW = Math.min(maxSw, Math.ceil(viewWorldW) + 8);
      const srcH = Math.min(maxSh, Math.ceil(viewWorldH) + 8);
      if (srcW > 0 && srcH > 0) {
        ctx.drawImage(
          this.groundCanvas,
          srcX,
          srcY,
          srcW,
          srcH,
          this.groundOriginX + srcX,
          this.groundOriginY + srcY,
          srcW,
          srcH
        );
      }
    }

    // Lightweight animated shimmer strictly on visible water tiles
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = getTile(this.map, x, y);
        if (tile && tile.kind === 'water' && tile.variant === 1) {
          const { sx, sy } = gridToIso(tile.x, tile.y);
          const rPhase = (this.worldTime * 0.9 + tile.x * 0.3) % 1;
          ctx.strokeStyle = `rgba(224, 242, 254, ${0.32 * (1 - rPhase)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 5, 4 + rPhase * 12, 2 + rPhase * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Click target ring
    if (this.clickMarker) {
      const cp = gridToIso(this.clickMarker.x, this.clickMarker.y);
      const t = 1 - this.clickMarker.life / 0.55;
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - t)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cp.sx, cp.sy, 10 + t * 18, 5 + t * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pass 2: Depth-sorted draw list (props, trainer, follower, wild Pokémon, gold drops, ball)
    type DrawItem = { depth: number; draw: () => void };
    const drawList: DrawItem[] = [];

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = getTile(this.map, x, y);
        if (!tile) continue;
        if (tile.prop !== 'none') {
          drawList.push({
            depth: x + y + 0.3,
            draw: () => this.drawProp(ctx, tile),
          });
        } else if (tile.kind === 'tall_grass') {
          drawList.push({
            depth: x + y + 0.15,
            draw: () => this.drawTallGrass(ctx, tile),
          });
        }
      }
    }

    // Gold drops
    for (const drop of this.drops) {
      drawList.push({
        depth: drop.x + drop.y,
        draw: () => {
          const pos = gridToIso(drop.x, drop.y);
          const coin = getPokeGoldCoinCanvas();
          const pulse = 1 + Math.sin(this.worldTime * 8) * 0.08;
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(pos.sx, pos.sy, 8, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(pos.sx, pos.sy - 10 - drop.z);
          ctx.scale(pulse, pulse);
          ctx.drawImage(coin, -11, -11, 22, 22);
          ctx.restore();
        },
      });
    }

    // Wild Pokémon
    for (const w of this.wilds) {
      if (w.caughtFlag || w.inCatchAnimation) continue;
      if (w.x < minX - 2 || w.x > maxX + 2 || w.y < minY - 2 || w.y > maxY + 2) continue;
      drawList.push({
        depth: w.x + w.y,
        draw: () => this.drawWildEntity(ctx, w),
      });
    }

    // Trainer & Follower (rendered in playing/paused)
    if (this.phase !== 'title') {
      drawList.push({
        depth: this.trainerX + this.trainerY,
        draw: () => {
          const tp = gridToIso(this.trainerX, this.trainerY);
          drawTrainer(ctx, tp.sx, tp.sy, this.trainerWalkPhase, this.trainerFacingX, this.trainerMoving);
        },
      });

      const lead = this.save.party[0];
      if (lead) {
        drawList.push({
          depth: this.followerX + this.followerY,
          draw: () => this.drawFollowerEntity(ctx, lead),
        });
      }
    }

    // Active Poké Ball throw animation
    if (this.activeBallAnim) {
      const anim = this.activeBallAnim;
      drawList.push({
        depth: anim.targetX + anim.targetY + 0.4,
        draw: () => this.drawBallAnim(ctx, anim),
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) {
      item.draw();
    }

    // Pass 3: Pooled Particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const pos = gridToIso(p.x, p.y);
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pos.sx, pos.sy - p.z, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Interactive world landmark callouts inside Centro Pokémon
    if (this.map.biome === 'pokecenter' && this.phase === 'playing') {
      const landmarks = [
        {
          pos: POKECENTER_LANDMARKS.healCounter,
          label: 'Enfermeira Joy · Curar Grátis',
          color: '#fda4af',
        },
        {
          pos: POKECENTER_LANDMARKS.martCounter,
          label: 'Poké Mart · Loja',
          color: '#7dd3fc',
        },
        {
          pos: POKECENTER_LANDMARKS.pcTerminal,
          label: 'PC Box',
          color: '#fde047',
        },
        {
          pos: POKECENTER_LANDMARKS.questProfessor,
          label: 'Prof. Quests · Missões',
          color: '#fbbf24',
        },
      ];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      const bob = Math.sin(this.worldTime * 3) * 2.2;
      for (const lm of landmarks) {
        const p = gridToIso(lm.pos.x, lm.pos.y);
        const y = p.sy - 62 + bob;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(15, 23, 18, 0.92)';
        ctx.strokeText(lm.label, p.sx, y);
        ctx.fillStyle = lm.color;
        ctx.fillText(lm.label, p.sx, y);
      }
      ctx.restore();
    }

    // Pass 4: Floating combat texts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatingTexts) {
      const pos = gridToIso(ft.x, ft.y);
      const alpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.8));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(14 * ft.scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 18, 0.92)';
      ctx.strokeText(ft.text, pos.sx, pos.sy - ft.z);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, pos.sx, pos.sy - ft.z);
      ctx.restore();
    }

    ctx.restore();

    // Pass 5: Screen-space atmospheric Overworld Weather overlay
    this.drawWeatherOverlay(ctx);
  }

  private drawWeatherOverlay(ctx: CanvasRenderingContext2D): void {
    const weather = this.currentRoute.weather;
    if (!weather || weather === 'none') return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    const w = this.viewW;
    const h = this.viewH;
    const t = this.worldTime;

    if (weather === 'sun') {
      const grad = ctx.createRadialGradient(w * 0.88, h * 0.08, 20, w * 0.82, h * 0.14, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
      grad.addColorStop(0.45, 'rgba(251, 191, 36, 0.11)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(254, 249, 195, 0.35)';
      for (let i = 0; i < 18; i++) {
        const px = ((i * 197 + t * 18) % (w + 60)) - 30;
        const py = ((i * 113 + Math.sin(t * 0.9 + i) * 28) % h + h) % h;
        const r = 1.6 + (i % 3) * 0.9;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weather === 'rain') {
      ctx.fillStyle = 'rgba(14, 42, 74, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 88; i++) {
        const speed = 520 + (i % 5) * 70;
        const rx = ((i * 131 - t * 140) % (w + 120) + (w + 120)) % (w + 120) - 60;
        const ry = ((i * 89 + t * speed) % (h + 80)) - 40;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 20);
      }
      ctx.stroke();
    } else if (weather === 'sandstorm') {
      ctx.fillStyle = 'rgba(161, 98, 7, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(253, 224, 150, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 173 + t * (280 + (i % 4) * 55)) % (w + 160)) - 80;
        const sy = ((i * 97 + Math.sin(t * 2.2 + i) * 18) % h + h) % h;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 28 + (i % 3) * 12, sy + 4);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(254, 240, 180, 0.42)';
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 149 + t * 230) % (w + 40)) - 20;
        const sy = ((i * 71 + t * 35) % h + h) % h;
        ctx.fillRect(sx, sy, 2.2, 2.2);
      }
    } else if (weather === 'hail') {
      ctx.fillStyle = 'rgba(14, 116, 144, 0.11)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(224, 247, 255, 0.72)';
      for (let i = 0; i < 60; i++) {
        const drift = Math.sin(t * 1.8 + i) * 24;
        const sx = ((i * 163 - t * 65 + drift) % (w + 60) + (w + 60)) % (w + 60) - 30;
        const sy = ((i * 97 + t * (135 + (i % 4) * 28)) % (h + 40)) - 20;
        const r = 1.6 + (i % 3) * 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private bakeGroundCanvas(): void {
    const pad = TILE_W * 2;
    const width = this.map.size * TILE_W + pad;
    const height = this.map.size * TILE_H + pad;
    const ox = -(this.map.size * TILE_W) / 2 - pad / 2;
    const oy = -pad / 2;

    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const gctx = c.getContext('2d')!;
    gctx.save();
    gctx.translate(-ox, -oy);

    for (let sum = 0; sum <= (this.map.size - 1) * 2; sum++) {
      const startX = Math.max(0, sum - (this.map.size - 1));
      const endX = Math.min(this.map.size - 1, sum);
      for (let x = startX; x <= endX; x++) {
        const y = sum - x;
        const tile = getTile(this.map, x, y);
        if (tile) this.drawTile(gctx, tile);
      }
    }
    gctx.restore();

    this.groundCanvas = c;
    this.groundOriginX = ox;
    this.groundOriginY = oy;
  }

  private drawTile(ctx: CanvasRenderingContext2D, tile: MapTile): void {
    const { sx, sy } = gridToIso(tile.x, tile.y);
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    const elevOffset = tile.elevation === 0 ? 5 : 0;
    const biome = this.map.biome;

    let topColor = '#66b24e';
    let strokeColor = 'rgba(42, 84, 34, 0.18)';

    if (tile.kind === 'grass') {
      const pal: Record<string, string[]> = {
        meadow: ['#62ac4b', '#6ab552', '#5ea648', '#70ba56'],
        hills: ['#7a9b4e', '#83a454', '#729248', '#89a95a'],
        cave: ['#4d4a59', '#545161', '#464352', '#5a5667'],
        floaroma: ['#6dc459', '#75cc60', '#67bc53', '#7bd366'],
        windworks: ['#58a664', '#60af6c', '#529d5e', '#66b673'],
        forest: ['#356b3c', '#3b7342', '#306337', '#407a47'],
        marsh: ['#3c694a', '#427352', '#355f42', '#477a58'],
        snow: ['#dbeaf5', '#e4f1fa', '#d2e4f2', '#ebf5fc'],
        coast: ['#5db562', '#66bf6b', '#56ad5b', '#6dc772'],
      };
      topColor = (pal[biome] ?? pal.meadow)[tile.variant];
      if (biome === 'cave') strokeColor = 'rgba(22, 20, 30, 0.32)';
      else if (biome === 'snow') strokeColor = 'rgba(120, 160, 195, 0.25)';
    } else if (tile.kind === 'tall_grass') {
      const pal: Record<string, string[]> = {
        meadow: ['#4e963d', '#549f42', '#498f39', '#57a445'],
        hills: ['#5e7d3c', '#668742', '#577536', '#6b8c47'],
        cave: ['#3c3947', '#434050', '#373442', '#494557'],
        floaroma: ['#54ad46', '#5cb64e', '#4fa541', '#62bc54'],
        windworks: ['#448f50', '#4c9858', '#3f874a', '#52a05f'],
        forest: ['#26522d', '#2b5b33', '#224a28', '#306138'],
        marsh: ['#284d37', '#2f5740', '#234430', '#356047'],
        snow: ['#bad8ed', '#c4e0f2', '#b0d1e8', '#cde5f6'],
        coast: ['#469952', '#4ea35a', '#408f4c', '#55ab62'],
      };
      topColor = (pal[biome] ?? pal.meadow)[tile.variant];
    } else if (tile.kind === 'path') {
      const pal: Record<string, string[]> = {
        cave: ['#6c6678', '#645f70', '#736d80', '#5e596a'],
        hills: ['#bfa57e', '#b59a73', '#c6ad86', '#ae926b'],
        forest: ['#8f7b5d', '#867254', '#988364', '#7e6a4e'],
        marsh: ['#75644d', '#6d5c46', '#7d6c54', '#665641'],
        snow: ['#b5c9db', '#adc2d4', '#bed2e3', '#a6bccf'],
        coast: ['#dfd0a4', '#d7c79a', '#e6d8ae', '#cfc091'],
        default: ['#d1ba91', '#c9b187', '#d5c09a', '#c3aa80'],
      };
      topColor = (pal[biome] ?? pal.default)[tile.variant];
      strokeColor = biome === 'cave' ? 'rgba(30, 26, 40, 0.32)' : biome === 'snow' ? 'rgba(100, 130, 160, 0.25)' : 'rgba(110, 88, 56, 0.24)';
    } else if (tile.kind === 'sand') {
      const shades =
        biome === 'cave'
          ? ['#686173', '#605a6b', '#70697b', '#5a5464']
          : biome === 'marsh'
            ? ['#695a46', '#61523f', '#72624d', '#5a4c3a']
            : biome === 'snow'
              ? ['#c2dff2', '#b9d8ed', '#cbe5f5', '#b0d1e8']
              : ['#e0cd95', '#d7c38a', '#e3d19d', '#cfb980'];
      topColor = shades[tile.variant];
      strokeColor = 'rgba(140, 114, 68, 0.18)';
    } else if (tile.kind === 'water') {
      const shimmer = Math.sin(this.worldTime * 2.2 + tile.x * 0.6 + tile.y * 0.7) * 0.5 + 0.5;
      if (biome === 'cave') {
        topColor = shimmer > 0.55 ? '#2d6a9f' : '#245b8a';
      } else if (biome === 'marsh') {
        topColor = shimmer > 0.55 ? '#2d756e' : '#24635d';
      } else if (biome === 'snow') {
        topColor = shimmer > 0.55 ? '#67c3e8' : '#53b4de';
      } else if (biome === 'coast') {
        topColor = shimmer > 0.55 ? '#22b8dc' : '#18a3c7';
      } else if (biome === 'windworks') {
        topColor = shimmer > 0.55 ? '#38bdf8' : '#2ea9e0';
      } else {
        topColor = shimmer > 0.55 ? '#4ca0d6' : '#3e92ca';
      }
      strokeColor = 'rgba(255,255,255,0.12)';
    } else if (tile.kind === 'flower') {
      topColor = biome === 'forest' ? '#3d7844' : biome === 'floaroma' ? '#74cb60' : biome === 'coast' ? '#5db562' : '#6db854';
    } else if (tile.kind === 'center_floor') {
      const shades = ['#ebe4d4', '#e4dcc9', '#efe9dc', '#dfd6c2'];
      topColor = shades[tile.variant];
      strokeColor = 'rgba(148, 134, 108, 0.28)';
    } else if (tile.kind === 'carpet') {
      topColor = tile.variant % 2 === 0 ? '#c94048' : '#bd363e';
      strokeColor = 'rgba(120, 24, 32, 0.28)';
    } else if (tile.kind === 'mart_carpet') {
      topColor = tile.variant % 2 === 0 ? '#2b6cb0' : '#255d99';
      strokeColor = 'rgba(20, 48, 86, 0.28)';
    } else if (tile.kind === 'medallion_red') {
      topColor = '#dc3e46';
      strokeColor = 'rgba(120, 24, 32, 0.32)';
    } else if (tile.kind === 'medallion_white') {
      topColor = '#f8f5ee';
      strokeColor = 'rgba(148, 138, 122, 0.28)';
    } else if (tile.kind === 'medallion_band') {
      topColor = '#2d3748';
      strokeColor = 'rgba(15, 23, 42, 0.4)';
    }

    ctx.beginPath();
    ctx.moveTo(sx, sy - hh + elevOffset);
    ctx.lineTo(sx + hw, sy + elevOffset);
    ctx.lineTo(sx, sy + hh + elevOffset);
    ctx.lineTo(sx - hw, sy + elevOffset);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Subtle cobblestone marks on road tiles
    if (tile.kind === 'path' && tile.variant % 2 === 0) {
      ctx.fillStyle = biome === 'cave' ? 'rgba(216, 210, 235, 0.16)' : 'rgba(255, 248, 224, 0.26)';
      ctx.beginPath();
      ctx.ellipse(sx - 6, sy - 2, 5.5, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + 8, sy + 4, 4.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wildflowers (extra dense colorful petals in Floaroma Town!)
    if (tile.kind === 'flower') {
      const colors =
        biome === 'floaroma'
          ? ['#f472b6', '#facc15', '#fb7185', '#c084fc']
          : ['#fffdf5', '#fde047', '#f9a8d4', '#93c5fd'];
      const c1 = colors[tile.variant];
      const c2 = colors[(tile.variant + 1) % 4];
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(sx - 7, sy - 2, biome === 'floaroma' ? 3.1 : 2.4, 0, Math.PI * 2);
      ctx.arc(sx + 6, sy + 3, biome === 'floaroma' ? 2.8 : 2.1, 0, Math.PI * 2);
      ctx.arc(sx + 2, sy - 5, biome === 'floaroma' ? 2.6 : 1.9, 0, Math.PI * 2);
      ctx.fill();
      if (biome === 'floaroma') {
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(sx - 1, sy + 5, 2.6, 0, Math.PI * 2);
        ctx.arc(sx + 10, sy - 1, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private getTallGrassSprite(): HTMLCanvasElement {
    if (this.tallGrassSprite) return this.tallGrassSprite;
    const c = document.createElement('canvas');
    c.width = 44;
    c.height = 28;
    const g = c.getContext('2d')!;
    g.lineCap = 'round';
    const biome = this.map.biome;

    if (biome === 'cave') {
      // Cavern gravel pebbles & tiny amethyst crystal shards
      g.fillStyle = '#716a82';
      g.strokeStyle = '#2c2936';
      g.lineWidth = 1.4;
      for (const [ox, oy, r] of [
        [13, 20, 4],
        [22, 18, 5],
        [31, 21, 3.8],
      ]) {
        g.beginPath();
        g.ellipse(ox, oy, r, r * 0.65, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#a78bfa';
      g.beginPath();
      g.moveTo(22, 18);
      g.lineTo(25, 9);
      g.lineTo(28, 18);
      g.closePath();
      g.fill();
      this.tallGrassSprite = c;
      return c;
    }

    const baseStroke =
      biome === 'forest' || biome === 'marsh'
        ? '#173d21'
        : biome === 'snow'
          ? '#648cb0'
          : '#2c6b27';
    const tipA =
      biome === 'forest'
        ? '#43a056'
        : biome === 'marsh'
          ? '#4b9e70'
          : biome === 'snow'
            ? '#e2f2fc'
            : '#6fc955';
    const tipB =
      biome === 'forest'
        ? '#2e7d40'
        : biome === 'marsh'
          ? '#327855'
          : biome === 'snow'
            ? '#a9d5f0'
            : '#4fa63e';
    const tufts = [-10, -2, 6, 12];
    for (let i = 0; i < tufts.length; i++) {
      const ox = 22 + tufts[i];
      const oy = 22 + (i % 2 === 0 ? 2 : -2);
      g.strokeStyle = baseStroke;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(ox, oy);
      g.quadraticCurveTo(ox + 1.5, oy - 7, ox + 2.5, oy - 13);
      g.stroke();
      g.strokeStyle = i % 2 === 0 ? tipA : tipB;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(ox, oy);
      g.quadraticCurveTo(ox + 1.5, oy - 6, ox + 2.5, oy - 12);
      g.stroke();
    }
    this.tallGrassSprite = c;
    return c;
  }

  private drawTallGrass(ctx: CanvasRenderingContext2D, tile: MapTile): void {
    const { sx, sy } = gridToIso(tile.x, tile.y);
    const sway =
      this.map.biome === 'cave'
        ? 0
        : Math.sin(this.worldTime * (this.map.biome === 'windworks' ? 3.8 : 2.2) + tile.x * 0.8 + tile.y * 0.5) *
          (this.map.biome === 'windworks' ? 2.6 : 1.8);
    ctx.drawImage(this.getTallGrassSprite(), sx - 22 + sway, sy - 22);
  }

  private getPropSprite(prop: MapTile['prop']): HTMLCanvasElement {
    const cached = this.propSpriteCache.get(prop);
    if (cached) return cached;

    const c = document.createElement('canvas');
    c.width = 76;
    c.height = 92;
    const ctx = c.getContext('2d')!;
    ctx.translate(38, 76);

    if (prop === 'tree' || prop === 'pine') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(2, 4, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#6f4e37';
      ctx.strokeStyle = '#3b281b';
      ctx.lineWidth = 2;
      ctx.fillRect(-6, -24, 12, 26);
      ctx.strokeRect(-6, -24, 12, 26);

      if (prop === 'tree') {
        const isFloaroma = this.map.biome === 'floaroma';
        const isForest = this.map.biome === 'forest';
        ctx.fillStyle = isFloaroma ? '#db2777' : isForest ? '#1b5e2e' : '#2e7d32';
        ctx.beginPath();
        ctx.arc(0, -34, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isFloaroma ? '#f472b6' : isForest ? '#2e7d43' : '#4caf50';
        ctx.beginPath();
        ctx.arc(-5, -40, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isFloaroma ? '#fbcfe8' : isForest ? '#4ca860' : '#73cc58';
        ctx.beginPath();
        ctx.arc(-9, -45, 7.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const isForest = this.map.biome === 'forest';
        const tiers = [
          { y: -18, w: 24, h: 24, c: isForest ? '#14422a' : '#1f5e3b' },
          { y: -34, w: 19, h: 22, c: isForest ? '#1d5939' : '#297a4b' },
          { y: -48, w: 13, h: 19, c: isForest ? '#287349' : '#3a9c5c' },
        ];
        for (const t of tiers) {
          ctx.fillStyle = t.c;
          ctx.beginPath();
          ctx.moveTo(0, t.y - t.h);
          ctx.lineTo(t.w, t.y);
          ctx.lineTo(-t.w, t.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (prop === 'rock') {
      const isCave = this.map.biome === 'cave';
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isCave ? '#655f78' : '#8b9296';
      ctx.strokeStyle = isCave ? '#282534' : '#3e4447';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, 2);
      ctx.lineTo(-9, -12);
      ctx.lineTo(4, -15);
      ctx.lineTo(14, -4);
      ctx.lineTo(11, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isCave ? '#8a83a1' : '#b4bcc0';
      ctx.beginPath();
      ctx.moveTo(-8, -10);
      ctx.lineTo(3, -13);
      ctx.lineTo(6, -5);
      ctx.lineTo(-6, -3);
      ctx.closePath();
      ctx.fill();
    } else if (prop === 'crystal') {
      // Glowing Mt. Coronet / Oreburgh Gate amethyst crystal cluster!
      ctx.fillStyle = 'rgba(139, 92, 246, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#8b5cf6';
      ctx.beginPath();
      ctx.moveTo(-7, 2);
      ctx.lineTo(-2, -26);
      ctx.lineTo(5, -18);
      ctx.lineTo(7, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.lineTo(-9, -14);
      ctx.lineTo(-3, -10);
      ctx.lineTo(-4, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.moveTo(4, 3);
      ctx.lineTo(10, -15);
      ctx.lineTo(14, -8);
      ctx.lineTo(11, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop === 'windmill') {
      // Valley Windworks iconic white wind turbine!
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tower
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 2);
      ctx.lineTo(-3.5, -52);
      ctx.lineTo(3.5, -52);
      ctx.lineTo(7, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Red stripe
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-5, -24, 10, 5);
      // 3 turbine blades
      ctx.save();
      ctx.translate(0, -52);
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 3 - 0.3);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-2.2, 0);
        ctx.lineTo(-1, -22);
        ctx.lineTo(2.4, -20);
        ctx.lineTo(2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (prop === 'flower_arch') {
      // Floaroma Town blossoming floral arch!
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -14, 16, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -14, 16, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-18, -14, 4, 18);
      ctx.fillRect(14, -14, 4, 18);
      const petals = [
        [-14, -21, '#f472b6'],
        [-6, -29, '#facc15'],
        [4, -30, '#fb7185'],
        [13, -22, '#c084fc'],
      ] as const;
      for (const [px, py, col] of petals) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop === 'mushroom') {
      // Eterna Forest glowing woodland mushroom
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#3f2e1f';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-4, -9, 8, 11);
      ctx.strokeRect(-4, -9, 8, 11);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -9, 10, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4, -13, 2, 0, Math.PI * 2);
      ctx.arc(3, -15, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop === 'bush') {
      ctx.fillStyle = this.map.biome === 'forest' ? '#1e5c30' : '#3a8c40';
      ctx.strokeStyle = '#204d23';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-6, -4, 9, 0, Math.PI * 2);
      ctx.arc(6, -3, 8, 0, Math.PI * 2);
      ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop === 'fence') {
      ctx.fillStyle = '#a47148';
      ctx.strokeStyle = '#4a301d';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-14, -14, 5, 16);
      ctx.strokeRect(-14, -14, 5, 16);
      ctx.fillRect(9, -14, 5, 16);
      ctx.strokeRect(9, -14, 5, 16);
      ctx.fillRect(-16, -11, 32, 4);
      ctx.strokeRect(-16, -11, 32, 4);
      ctx.fillRect(-16, -5, 32, 4);
      ctx.strokeRect(-16, -5, 32, 4);
    } else if (prop === 'sign') {
      ctx.fillStyle = '#6f4e37';
      ctx.strokeStyle = '#3a2618';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-3, -16, 6, 18);
      ctx.strokeRect(-3, -16, 6, 18);
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(-13, -28, 26, 15);
      ctx.strokeRect(-13, -28, 26, 15);
      ctx.fillStyle = '#4a301d';
      ctx.fillRect(-9, -23, 18, 2);
      ctx.fillRect(-9, -19, 13, 2);
    } else if (prop === 'lantern') {
      ctx.fillStyle = '#3f3f46';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-2.5, -28, 5, 30);
      ctx.strokeRect(-2.5, -28, 5, 30);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.beginPath();
      ctx.arc(0, -32, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -32, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop === 'heal_counter') {
      // Nurse Joy healing counter + glowing Poké Ball recovery tray
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 32, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Nurse Joy silhouette behind counter
      ctx.fillStyle = '#fbcfe8';
      ctx.strokeStyle = '#4a1d35';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -36, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Pink hair buns
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(-8, -37, 4.5, 0, Math.PI * 2);
      ctx.arc(8, -37, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Nurse cap with red cross
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-7, -48, 14, 6);
      ctx.strokeRect(-7, -48, 14, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-1.2, -47, 2.4, 4.2);
      ctx.fillRect(-2.5, -45.8, 5, 1.8);
      // White coat torso
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -27, 18, 14);
      ctx.strokeRect(-9, -27, 18, 14);
      // Counter body
      ctx.fillStyle = '#f8f5ee';
      ctx.strokeStyle = '#3b2e2a';
      ctx.lineWidth = 2;
      ctx.fillRect(-28, -16, 56, 20);
      ctx.strokeRect(-28, -16, 56, 20);
      // Red top trim
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-30, -21, 60, 7);
      ctx.strokeRect(-30, -21, 60, 7);
      // Glowing Poké Ball healing tray
      ctx.fillStyle = '#fef08a';
      for (const ox of [-10, -4, 4, 10]) {
        ctx.beginPath();
        ctx.arc(ox, -17.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop === 'mart_counter') {
      // Blue Poké Mart counter with clerk
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Clerk behind counter
      ctx.fillStyle = '#fed7aa';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -35, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-9, -45, 18, 6);
      ctx.strokeRect(-9, -45, 18, 6);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(-9, -27, 18, 14);
      ctx.strokeRect(-9, -27, 18, 14);
      // Counter body
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.fillRect(-25, -16, 50, 20);
      ctx.strokeRect(-25, -16, 50, 20);
      // Blue Mart trim
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-27, -21, 54, 7);
      ctx.strokeRect(-27, -21, 54, 7);
      // Display items on counter
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-11, -17.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(10, -17.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop === 'pc_terminal') {
      // Glowing Pokémon Storage PC Station
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-11, -34, 22, 36);
      ctx.strokeRect(-11, -34, 22, 36);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(-8, -30, 16, 13);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-6, -28, 12, 4);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(5, -11, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop === 'quest_professor') {
      // Professor Oak inspired Quest NPC (white lab coat, warm vest, red tie, silver-grey swept hair, research clipboard & quest badge)
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Research stand/pedestal beside the Professor
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#291507';
      ctx.lineWidth = 1.6;
      ctx.fillRect(10, -14, 12, 16);
      ctx.strokeRect(10, -14, 12, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(12, -17, 9, 4);
      ctx.strokeRect(12, -17, 9, 4);

      // Shoes & brown slacks
      ctx.fillStyle = '#3f2e22';
      ctx.fillRect(-6, -2, 5, 5);
      ctx.fillRect(1, -2, 5, 5);
      ctx.fillStyle = '#7c5338';
      ctx.strokeStyle = '#291b12';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-6.5, -13, 5.5, 11);
      ctx.fillRect(1, -13, 5.5, 11);
      ctx.strokeRect(-6.5, -13, 5.5, 11);
      ctx.strokeRect(1, -13, 5.5, 11);

      // White Lab Coat (open front showing beige/tan sweater vest & red tie)
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-11, -30, 22, 22, 3);
      ctx.fill();
      ctx.stroke();

      // Tan vest & crisp shirt collar + classic Professor Oak burgundy/red tie
      ctx.fillStyle = '#d6b485';
      ctx.fillRect(-4.5, -28, 9, 14);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-4, -29);
      ctx.lineTo(0, -25);
      ctx.lineTo(4, -29);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-1.3, -26, 2.6, 9);

      // Lab coat lapels & pockets
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-9, -18, 4, 4);
      ctx.strokeRect(5, -18, 4, 4);

      // Clipboard in left hand
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.fillRect(-15, -23, 7, 9);
      ctx.strokeRect(-15, -23, 7, 9);
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(-14, -21.5, 5, 6);

      // Head (warm skin tone)
      ctx.fillStyle = '#fcd5b5';
      ctx.strokeStyle = '#432818';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -37, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic swept silver-grey Professor Oak hair
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -39.5, 8.6, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(9.5, -36);
      ctx.lineTo(6.5, -34.5);
      ctx.lineTo(0, -39);
      ctx.lineTo(-6.5, -34.5);
      ctx.lineTo(-9.5, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Friendly eyebrows, eyes & warm smile
      ctx.fillStyle = '#475569';
      ctx.fillRect(-4.6, -39.2, 3.2, 1.2);
      ctx.fillRect(1.4, -39.2, 3.2, 1.2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-3.8, -37.2, 1.8, 2);
      ctx.fillRect(2, -37.2, 1.8, 2);
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, -33.8, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Golden Quest '!' floating marker badge above Professor
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -54, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#422006';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -53.5);
    } else if (prop === 'bench') {
      // Cozy lounge bench for players
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-15, -16, 30, 8);
      ctx.strokeRect(-15, -16, 30, 8);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-16, -9, 32, 7);
      ctx.strokeRect(-16, -9, 32, 7);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-13, -2, 3.5, 6);
      ctx.fillRect(9.5, -2, 3.5, 6);
    } else if (prop === 'potted_plant') {
      // Warm ceramic potted plant
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c2410c';
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(-10, -10);
      ctx.lineTo(10, -10);
      ctx.lineTo(8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(-6, -17, 7, 0, Math.PI * 2);
      ctx.arc(6, -17, 7, 0, Math.PI * 2);
      ctx.arc(0, -23, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop === 'wall_pillar') {
      // Clean Pokémon Center architectural perimeter pillar
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-11, -30, 22, 32);
      ctx.strokeRect(-11, -30, 22, 32);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-12, -33, 24, 6);
      ctx.strokeRect(-12, -33, 24, 6);
    }

    this.propSpriteCache.set(prop, c);
    return c;
  }

  private drawProp(ctx: CanvasRenderingContext2D, tile: MapTile): void {
    const { sx, sy } = gridToIso(tile.x, tile.y);
    const sprite = this.getPropSprite(tile.prop);
    ctx.drawImage(sprite, sx - 38, sy - 76);
  }

  private drawFollowerEntity(ctx: CanvasRenderingContext2D, lead: PokemonInstance): void {
    const pos = gridToIso(this.followerX, this.followerY);
    const sprite = getPokemonCanvas(lead.speciesSlug, lead.isShiny);
    const bob = this.followerMoving
      ? Math.abs(Math.sin(this.followerWalkPhase * 10)) * 4.5
      : Math.sin(this.worldTime * 3.5) * 1.6;
    const lungeIso = gridToIso(this.followerLungeDirX, this.followerLungeDirY);
    const lMag = Math.max(0.01, Math.hypot(lungeIso.sx, lungeIso.sy));
    const lx = (lungeIso.sx / lMag) * this.followerLunge * 14;
    const ly = (lungeIso.sy / lMag) * this.followerLunge * 14;

    ctx.save();
    ctx.translate(pos.sx + lx, pos.sy + ly);

    // Emerald ally ring beneath follower
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -bob);
    if (this.followerFacingX < 0) ctx.scale(-1, 1);
    if (this.followerHitFlash > 0.2) {
      ctx.filter = 'brightness(1.8)';
    }
    ctx.drawImage(sprite, -25, -45, 50, 50);
    ctx.restore();

    // Animated Shiny sparkles around Shiny partner Pokémon
    if (lead.isShiny) {
      this.drawShinySparkles(ctx, this.worldTime * 2.6, 20, -24);
    }

    // Tiny overhead name + Lv
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15,23,18,0.85)';
    const label = `${lead.isShiny ? '✨ ' : ''}${lead.nickname} Lv.${lead.level}`;
    ctx.strokeText(label, 0, -52);
    ctx.fillStyle = lead.isShiny ? '#fef08a' : '#a7f3d0';
    ctx.fillText(label, 0, -52);

    ctx.restore();
  }

  private drawShinySparkles(
    ctx: CanvasRenderingContext2D,
    phase: number,
    radius: number,
    centerY: number
  ): void {
    const colors = ['#fef08a', '#ffffff', '#67e8f9'];
    for (let i = 0; i < 3; i++) {
      const ang = phase + (i * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * radius;
      const sy = centerY + Math.sin(ang * 1.3) * 11;
      const pulse = 0.55 + 0.45 * Math.sin(phase * 2.4 + i * 2.1);
      const r = 3.2 * pulse + 1.4;
      ctx.save();
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.6 + 0.4 * pulse;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.32, sy - r * 0.32);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx + r * 0.32, sy + r * 0.32);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.32, sy + r * 0.32);
      ctx.lineTo(sx - r, sy);
      ctx.lineTo(sx - r * 0.32, sy - r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawWildEntity(ctx: CanvasRenderingContext2D, w: WildEntity): void {
    const pos = gridToIso(w.x, w.y);
    const sprite = getPokemonCanvas(w.instance.speciesSlug, w.instance.isShiny);
    const isTarget = w.instance.uid === this.activeTargetUid;
    const isKo = w.koTimer > 0;
    const isFiveStarIv = getIvStarRank(w.instance.ivs) === 5;
    const bob = isKo ? 0 : Math.abs(Math.sin(w.walkPhase * 8 + this.worldTime * 2)) * 2.5;

    ctx.save();
    ctx.translate(pos.sx, pos.sy);

    // Subtle golden ground aura for wild 5-star IV Pokémon
    if (isFiveStarIv && !isKo) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isTarget && !isKo) {
      ctx.strokeStyle = w.instance.currentHp === 1 ? '#fde047' : '#f87171';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (isKo) {
      ctx.globalAlpha = Math.max(0, w.koTimer / 0.42);
      ctx.translate(0, 6);
      ctx.rotate(0.45);
    } else {
      const lungeIso = gridToIso(w.lungeDirX, w.lungeDirY);
      const lMag = Math.max(0.01, Math.hypot(lungeIso.sx, lungeIso.sy));
      ctx.translate((lungeIso.sx / lMag) * w.lungeTimer * 12, -bob + (lungeIso.sy / lMag) * w.lungeTimer * 12);
    }
    ctx.scale(w.facingX < 0 ? -w.scaleX : w.scaleX, w.scaleY);
    if (w.hitFlash > 0.2) {
      ctx.filter = 'brightness(2.2)';
    }
    ctx.drawImage(sprite, -22, -40, 44, 44);
    ctx.restore();

    if (!isKo) {
      // Animated Shiny sparkles around Shiny wild Pokémon
      if (w.instance.isShiny) {
        this.drawShinySparkles(ctx, this.worldTime * 3.0 + w.walkPhase, 18, -22);
      }

      // Overhead HP bar & Level
      const hpRatio = Math.max(0, Math.min(1, w.instance.currentHp / Math.max(1, w.instance.maxHp)));
      const barW = 36;
      const barH = 4.5;
      ctx.fillStyle = 'rgba(15, 23, 18, 0.85)';
      ctx.fillRect(-barW / 2 - 1, -48, barW + 2, barH + 2);
      ctx.fillStyle =
        w.instance.currentHp === 1
          ? '#facc15'
          : hpRatio > 0.5
            ? '#4ade80'
            : hpRatio > 0.25
              ? '#fbbf24'
              : '#ef4444';
      ctx.fillRect(-barW / 2, -47, barW * hpRatio, barH);

      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,23,18,0.85)';
      const label = `${w.instance.isShiny ? '✨ ' : ''}${w.instance.nickname} Lv.${w.instance.level}`;
      ctx.strokeText(label, 0, -54);
      ctx.fillStyle = w.instance.isShiny ? '#fef08a' : '#f8f5ed';
      ctx.fillText(label, 0, -54);

      // 5-Star IV golden stars right above the wild Pokémon's name!
      if (isFiveStarIv) {
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(15, 23, 18, 0.92)';
        ctx.strokeText('★★★★★', 0, -66);
        ctx.fillStyle = '#facc15';
        ctx.fillText('★★★★★', 0, -66);
      }
    }

    ctx.restore();
  }

  private drawBallAnim(ctx: CanvasRenderingContext2D, anim: BallThrowAnim): void {
    const ballImg = getBallCanvas(anim.ball);
    if (anim.phase === 'flying') {
      const t = Math.min(1, anim.elapsed / anim.flightDuration);
      const sx = anim.startX + (anim.targetX - anim.startX) * t;
      const sy = anim.startY + (anim.targetY - anim.startY) * t;
      const pos = gridToIso(sx, sy);
      const arc = Math.sin(t * Math.PI) * 68;
      ctx.save();
      ctx.translate(pos.sx, pos.sy - 18 - arc);
      ctx.rotate(t * Math.PI * 4);
      ctx.drawImage(ballImg, -12, -12, 24, 24);
      ctx.restore();
    } else if (anim.phase === 'wobble') {
      const pos = gridToIso(anim.targetX, anim.targetY);
      const rot = Math.sin(anim.elapsed * 22) * 0.42;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(pos.sx, pos.sy + 2, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(pos.sx, pos.sy - 8);
      ctx.rotate(rot);
      ctx.drawImage(ballImg, -13, -13, 26, 26);
      ctx.restore();
    } else if (anim.phase === 'success') {
      const pos = gridToIso(anim.targetX, anim.targetY);
      ctx.save();
      ctx.translate(pos.sx, pos.sy - 8);
      ctx.drawImage(ballImg, -13, -13, 26, 26);
      ctx.restore();
    }
  }

  private buildMinimapTerrain(size: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const scale = size / this.map.size;
    const biome = this.map.biome;
    ctx.fillStyle = biome === 'cave' ? '#1e1c28' : '#1f3324';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < this.map.size; y++) {
      for (let x = 0; x < this.map.size; x++) {
        const tile = this.map.tiles[y * this.map.size + x];
        if (tile.kind === 'water') ctx.fillStyle = biome === 'cave' ? '#2d6a9f' : '#3b8ec4';
        else if (tile.kind === 'center_floor') ctx.fillStyle = '#e5ddc8';
        else if (tile.kind === 'carpet' || tile.kind === 'medallion_red') ctx.fillStyle = '#dc3e46';
        else if (tile.kind === 'mart_carpet') ctx.fillStyle = '#2563eb';
        else if (tile.kind === 'medallion_white') ctx.fillStyle = '#f8f5ee';
        else if (tile.kind === 'medallion_band') ctx.fillStyle = '#334155';
        else if (tile.kind === 'path') ctx.fillStyle = biome === 'cave' ? '#6c6678' : '#cbb389';
        else if (tile.kind === 'tall_grass') ctx.fillStyle = biome === 'cave' ? '#3c3947' : biome === 'forest' ? '#234a28' : '#407c33';
        else if (tile.kind === 'flower' && biome === 'floaroma') ctx.fillStyle = '#e879a9';
        else if (tile.kind === 'sand') ctx.fillStyle = biome === 'cave' ? '#605a6b' : '#d4c18a';
        else if (tile.prop === 'windmill') ctx.fillStyle = '#f8fafc';
        else if (tile.prop === 'crystal') ctx.fillStyle = '#a78bfa';
        else if (tile.prop === 'heal_counter') ctx.fillStyle = '#f43f5e';
        else if (tile.prop === 'mart_counter') ctx.fillStyle = '#38bdf8';
        else if (tile.prop === 'tree' || tile.prop === 'pine' || tile.prop === 'rock')
          ctx.fillStyle = biome === 'cave' ? '#33303d' : '#244729';
        else
          ctx.fillStyle =
            biome === 'cave'
              ? '#4d4a59'
              : biome === 'forest'
                ? '#356b3c'
                : biome === 'hills'
                  ? '#7a9b4e'
                  : '#5a9c46';
        ctx.fillRect(x * scale, y * scale, Math.ceil(scale), Math.ceil(scale));
      }
    }
    return c;
  }

  private renderMinimap(): void {
    const mc = this.minimapCanvas;
    if (!mc) return;
    const ctx = mc.getContext('2d');
    if (!ctx) return;
    const size = mc.width;
    const scale = size / this.map.size;

    if (!this.minimapTerrainCanvas || this.minimapTerrainCanvas.width !== size) {
      this.minimapTerrainCanvas = this.buildMinimapTerrain(size);
    }
    ctx.drawImage(this.minimapTerrainCanvas, 0, 0);

    // Wild Pokémon dots colored by their primary type
    for (const w of this.wilds) {
      if (w.koTimer > 0 || w.caughtFlag) continue;
      const sp = SPECIES_BY_SLUG[w.instance.speciesSlug];
      ctx.fillStyle = sp ? TYPE_COLORS[sp.types[0]] ?? '#facc15' : '#facc15';
      ctx.fillRect(w.x * scale - 1, w.y * scale - 1, 2.8, 2.8);
    }

    // Player dot
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(this.trainerX * scale, this.trainerY * scale, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  private emitHud(): void {
    const target = this.getActiveTargetEntity();
    const wildBySpecies: Record<string, number> = {};
    for (const enc of this.currentRoute.encounters) {
      wildBySpecies[enc.slug] = 0;
    }
    let wildCount = 0;

    for (const w of this.wilds) {
      if (w.koTimer > 0 || w.caughtFlag) continue;
      wildCount += 1;
      wildBySpecies[w.instance.speciesSlug] = (wildBySpecies[w.instance.speciesSlug] ?? 0) + 1;
    }

    const activeTarget = target
      ? {
          uid: target.instance.uid,
          speciesSlug: target.instance.speciesSlug,
          name: target.instance.nickname,
          level: target.instance.level,
          types: SPECIES_BY_SLUG[target.instance.speciesSlug]?.types ?? ['normal'],
          currentHp: target.instance.currentHp,
          maxHp: target.instance.maxHp,
          status: target.instance.status,
          isShiny: target.instance.isShiny,
          ivTotal: getIvTotal(target.instance.ivs),
          ivPercent: getIvPercent(target.instance.ivs),
          ivStars: getIvStarRank(target.instance.ivs),
          inCatchAnimation: target.inCatchAnimation,
          catchRate: SPECIES_BY_SLUG[target.instance.speciesSlug]?.catchRate ?? 255,
          piedadeProtected: target.piedadeProtected,
        }
      : null;

    const routeProgressCopy: PersistentSaveState['routeProgress'] = {};
    for (const [k, v] of Object.entries(this.save.routeProgress)) {
      routeProgressCopy[k] = { ...v };
    }

    const dynamicTeamsCopy: PersistentSaveState['gymDynamicTeams'] = {};
    for (const [k, v] of Object.entries(this.save.gymDynamicTeams)) {
      dynamicTeamsCopy[k] = v.map((m) => ({ ...m, moves: m.moves ? [...m.moves] : undefined }));
    }

    this.onHudUpdate({
      phase: this.phase,
      pokegold: this.save.pokegold,
      piedadeActive: this.save.piedadeActive,
      piedadeConfig: {
        applyToAll: this.save.piedadeConfig.applyToAll,
        species: { ...this.save.piedadeConfig.species },
      },
      speedMultiplier: this.speedMultiplier,
      muted: soundEngine.isMuted(),
      autoBattle: this.autoBattle,
      autoReturnFromCenter: this.save.autoReturnFromCenter,
      party: this.save.party.map((p) => ({
        ...p,
        ivs: { ...p.ivs },
        evs: { ...p.evs },
        moves: [...p.moves],
        rememberedMoves: [...(p.rememberedMoves ?? p.moves)],
      })),
      pcBox: this.save.pcBox.map((p) => ({
        ...p,
        ivs: { ...p.ivs },
        evs: { ...p.evs },
        moves: [...p.moves],
        rememberedMoves: [...(p.rememberedMoves ?? p.moves)],
      })),
      ballConfig: {
        fallbackBall: this.save.ballConfig.fallbackBall,
        rules: Object.fromEntries(
          Object.entries(this.save.ballConfig.rules).map(([k, v]) => [k, { ...v }])
        ),
      },
      seenSpecies: [...this.save.seenSpecies],
      caughtSpecies: [...this.save.caughtSpecies],
      speciesDefeatedCounts: { ...(this.save.speciesDefeatedCounts ?? {}) },
      speciesCaughtCounts: { ...(this.save.speciesCaughtCounts ?? {}) },
      claimedQuestIds: [...(this.save.claimedQuestIds ?? [])],
      evolutionsTriggered: this.save.evolutionsTriggered ?? 0,
      currentWeather: this.currentRoute.weather ?? 'none',
      currentRouteId: this.currentRoute.id,
      lastAdventureRouteId: this.save.lastAdventureRouteId,
      unlockedRouteIds: [...this.save.unlockedRouteIds],
      visitedRouteIds: [...this.save.visitedRouteIds],
      routeProgress: routeProgressCopy,
      defeatedGymIds: [...this.save.defeatedGymIds],
      gymClears: { ...this.save.gymClears },
      gymPoints: { ...this.save.gymPoints },
      gymDynamicTeams: dynamicTeamsCopy,
      gymRematchDefeats: { ...this.save.gymRematchDefeats },
      defeatedByType: { ...this.save.defeatedByType },
      trainerPoints: this.save.trainerPoints,
      unlockedRegionIds: [...this.save.unlockedRegionIds],
      badges: [...this.save.badges],
      bagBalls: { ...this.save.bagBalls },
      bagItems: { ...this.save.bagItems },
      ownedTms: { ...this.save.ownedTms },
      unlockedShopTms: [...this.save.unlockedShopTms],
      evolutionStones: { ...this.save.evolutionStones },
      abilityItems: { ...this.save.abilityItems },
      stats: { ...this.save.stats },
      activeTarget,
      wildCount,
      wildBySpecies,
      logs: this.logs.slice(0, 4),
      trainerPos: {
        x: Math.floor(this.trainerX),
        y: Math.floor(this.trainerY),
      },
      regionLabel: `${this.currentRoute.regionName} · ${this.currentRoute.name} — ${this.currentRoute.subtitle}`,
    });
  }
}

export { createDefaultBallConfig };
