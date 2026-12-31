'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { PokeRealmEngine } from '@/lib/game/engine';
import { getClaimableQuestCount, QuestProgressContext } from '@/lib/game/quests';
import { getRouteById } from '@/lib/game/routes';
import { clearSaveState, loadSaveState, partyHasFalseSwipe } from '@/lib/game/simulation';
import {
  AbilityItemId,
  BallConfig,
  BallType,
  BattleItemId,
  EvolutionEvent,
  EvolutionStoneId,
  HudSnapshot,
  PersistentSaveState,
  PiedadeConfig,
  PokemonInstance,
  TrainerBattleDef,
} from '@/lib/game/types';
import { BagAndTmModal } from './BagAndTmModal';
import { BallConfigModal } from './BallConfigModal';
import { EvolutionModal } from './EvolutionModal';
import { HudOverlay } from './HudOverlay';
import { PiedadeConfigModal } from './PiedadeConfigModal';
import { PokedexModal } from './PokedexModal';
import { PokeMartModal } from './PokeMartModal';
import { QuestsModal } from './QuestsModal';
import { RoutesModal } from './RoutesModal';
import { StarterSelect } from './StarterSelect';
import { TeamAndPcModal } from './TeamAndPcModal';
import { TurnBattleModal } from './TurnBattleModal';

export function GameShell() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PokeRealmEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<PersistentSaveState | null>(null);
  const [showBallConfig, setShowBallConfig] = useState(false);
  const [showPiedadeConfig, setShowPiedadeConfig] = useState(false);
  const [showPokedex, setShowPokedex] = useState(false);
  const [showRoutes, setShowRoutes] = useState(false);
  const [showBag, setShowBag] = useState(false);
  const [showPokeMart, setShowPokeMart] = useState(false);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [evolutionQueue, setEvolutionQueue] = useState<EvolutionEvent[]>([]);
  const [activeBattleDef, setActiveBattleDef] = useState<TrainerBattleDef | null>(null);
  const [teamModalState, setTeamModalState] = useState<{
    open: boolean;
    tab: 'team' | 'pc';
  }>({ open: false, tab: 'team' });
  const [showPauseModal, setShowPauseModal] = useState(false);

  // Mount Canvas engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const existing = loadSaveState();
    setSavedSnapshot(existing);

    const engine = new PokeRealmEngine(
      canvas,
      (snapshot) => {
        setHud(snapshot);
      },
      existing,
      (kind) => {
        if (kind === 'mart') {
          setShowPokeMart(true);
        } else if (kind === 'pc') {
          setTeamModalState({ open: true, tab: 'pc' });
        } else if (kind === 'quests') {
          setShowQuestsModal(true);
        }
      },
      (evoEvt) => {
        setEvolutionQueue((prev) => [...prev, evoEvt]);
      }
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      if (existing) {
        engine.resumeSavedJourney();
      } else {
        engine.startNewJourney('bulbasaur');
      }
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts during play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine || !hud) return;

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      const k = e.key.toLowerCase();

      if (activeBattleDef || evolutionQueue.length > 0) return;

      if (k === 'escape') {
        if (showQuestsModal) {
          setShowQuestsModal(false);
        } else if (showPokeMart) {
          setShowPokeMart(false);
        } else if (showPiedadeConfig) {
          setShowPiedadeConfig(false);
        } else if (showBallConfig) {
          setShowBallConfig(false);
        } else if (showPokedex) {
          setShowPokedex(false);
        } else if (showRoutes) {
          setShowRoutes(false);
        } else if (showBag) {
          setShowBag(false);
        } else if (teamModalState.open) {
          setTeamModalState((s) => ({ ...s, open: false }));
        } else if (hud.phase === 'playing') {
          setShowPauseModal(true);
          engine.setPhase('paused');
        } else if (hud.phase === 'paused') {
          setShowPauseModal(false);
          engine.setPhase('playing');
        }
        return;
      }

      if (hud.phase !== 'playing') return;

      if (k === 'f') {
        engine.togglePiedade();
      } else if (k === 'b') {
        setShowBallConfig((prev) => !prev);
      } else if (k === 't') {
        setTeamModalState((prev) => ({ open: !prev.open, tab: 'team' }));
      } else if (k === 'x') {
        setShowPokedex((prev) => !prev);
      } else if (k === 'r') {
        setShowRoutes((prev) => !prev);
      } else if (k === 'i') {
        setShowBag((prev) => !prev);
      } else if (k === 'k') {
        setShowPokeMart((prev) => !prev);
      } else if (k === 'm') {
        engine.toggleMute();
      } else if (k === 'p') {
        setShowPauseModal(true);
        engine.setPhase('paused');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud, showBallConfig, showPiedadeConfig, showPokedex, showRoutes, showBag, showPokeMart, showQuestsModal, activeBattleDef, evolutionQueue.length, teamModalState.open]);

  // Pause overworld simulation cleanly while Evolution animation plays
  const isEvolutionOpen = evolutionQueue.length > 0;
  useEffect(() => {
    if (isEvolutionOpen) {
      engineRef.current?.pauseForBattle(true);
    } else if (!activeBattleDef) {
      engineRef.current?.pauseForBattle(false);
    }
  }, [isEvolutionOpen, activeBattleDef]);

  const handleStartNew = useCallback((starterSlug: string) => {
    engineRef.current?.startNewJourney(starterSlug);
    setSavedSnapshot(engineRef.current?.getSaveSnapshot() ?? null);
    setShowPauseModal(false);
    setShowBallConfig(false);
    setShowPiedadeConfig(false);
    setShowPokeMart(false);
    setTeamModalState({ open: false, tab: 'team' });
  }, []);

  const handleResumeSaved = useCallback(() => {
    engineRef.current?.resumeSavedJourney();
    setShowPauseModal(false);
  }, []);

  const handleAttachMinimap = useCallback((c: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(c);
  }, []);

  const handleTogglePiedade = useCallback(() => {
    engineRef.current?.togglePiedade();
  }, []);

  const handleSaveBallConfig = useCallback((config: BallConfig) => {
    engineRef.current?.updateBallConfig(config);
  }, []);

  const handleSavePiedadeConfig = useCallback((config: PiedadeConfig) => {
    engineRef.current?.updatePiedadeConfig(config);
  }, []);

  const handleSetLeader = useCallback((uid: string) => {
    engineRef.current?.setLeader(uid);
  }, []);

  const handleSendToPc = useCallback((uid: string) => {
    engineRef.current?.sendToPc(uid);
  }, []);

  const handleBringFromPc = useCallback((uid: string) => {
    engineRef.current?.bringFromPc(uid);
  }, []);

  const handleReleaseFromPc = useCallback((uid: string) => {
    engineRef.current?.releasePokemonFromPc(uid);
  }, []);

  const handleBackToStarter = useCallback(() => {
    clearSaveState();
    setSavedSnapshot(null);
    setShowPauseModal(false);
    setShowPokeMart(false);
    setActiveBattleDef(null);
    engineRef.current?.pauseForBattle(false);
    engineRef.current?.setPhase('title');
  }, []);

  const handleTravelRoute = useCallback((routeId: string) => {
    engineRef.current?.travelToRoute(routeId);
  }, []);

  const handleTravelPokemonCenter = useCallback(() => {
    engineRef.current?.travelToPokemonCenter();
  }, []);

  const handleReturnFromCenter = useCallback(() => {
    engineRef.current?.returnFromPokemonCenter();
  }, []);

  const handleHealAtCenter = useCallback(() => {
    engineRef.current?.healPartyAtCenter();
  }, []);

  const handleStartBattle = useCallback((battleDef: TrainerBattleDef) => {
    const res = engineRef.current?.tryStartTrainerBattle(battleDef);
    if (!res?.ok) return;
    setShowRoutes(false);
    setShowBag(false);
    setShowBallConfig(false);
    setShowPiedadeConfig(false);
    setShowPokedex(false);
    setShowPokeMart(false);
    setTeamModalState({ open: false, tab: 'team' });
    setActiveBattleDef(battleDef);
  }, []);

  const handleFinishBattle = useCallback(
    (payload: {
      outcome: 'victory' | 'defeat' | 'forfeit';
      battleDef: TrainerBattleDef;
      updatedParty: PokemonInstance[];
      updatedBagItems: Record<BattleItemId, number>;
      seenEnemySlugs: string[];
      defeatedEnemySlugs: string[];
      evolvedSlugs: string[];
      evolutionEvents: EvolutionEvent[];
      rewardTmId?: string;
    }) => {
      engineRef.current?.applyBattleResult(payload);
      setActiveBattleDef(null);
      if (payload.evolutionEvents && payload.evolutionEvents.length > 0) {
        setEvolutionQueue((prev) => [...prev, ...payload.evolutionEvents]);
      }
    },
    []
  );

  const handleBuyBall = useCallback((ball: BallType, qty = 1) => {
    return engineRef.current?.buyBall(ball, qty) ?? false;
  }, []);

  const handleBuyItem = useCallback((itemId: BattleItemId, qty = 1) => {
    return engineRef.current?.buyBattleItem(itemId, qty) ?? false;
  }, []);

  const handleBuyTm = useCallback((tmId: string, qty = 1) => {
    return engineRef.current?.buyTm(tmId, qty) ?? false;
  }, []);

  const handleUseBagItem = useCallback((itemId: BattleItemId, uid: string) => {
    return (
      engineRef.current?.useBagItemOnParty(itemId, uid) ?? {
        ok: false,
        message: 'Motor não inicializado.',
      }
    );
  }, []);

  const handleTeachTm = useCallback(
    (uid: string, tmId: string, replaceSlotIndex?: number) => {
      return (
        engineRef.current?.teachTmToPartyPokemon(uid, tmId, replaceSlotIndex) ?? {
          ok: false,
          reason: 'Motor não inicializado.',
        }
      );
    },
    []
  );

  const handleUseEvolutionStone = useCallback(
    (stoneId: EvolutionStoneId, uid: string) => {
      return (
        engineRef.current?.useEvolutionStone(stoneId, uid) ?? {
          ok: false,
          message: 'Motor não inicializado.',
        }
      );
    },
    []
  );

  const handleUseAbilityItem = useCallback(
    (itemId: AbilityItemId, uid: string) => {
      return (
        engineRef.current?.useAbilityItem(itemId, uid) ?? {
          ok: false,
          message: 'Motor não inicializado.',
        }
      );
    },
    []
  );

  const handleUpdatePokemonMoves = useCallback(
    (uid: string, nextMoves: string[]) => {
      return (
        engineRef.current?.setPokemonMoves(uid, nextMoves) ?? {
          ok: false,
          reason: 'Motor não inicializado.',
        }
      );
    },
    []
  );

  const handleClaimQuest = useCallback((questId: string) => {
    return (
      engineRef.current?.claimQuestReward(questId) ?? {
        ok: false,
        message: 'Motor não inicializado.',
      }
    );
  }, []);

  const questContext: QuestProgressContext | null = useMemo(() => {
    if (!hud) return null;
    return {
      totalDefeated: hud.stats.defeated,
      totalCaught: hud.stats.caught,
      caughtSpeciesCount: hud.caughtSpecies.length,
      seenSpeciesCount: hud.seenSpecies.length,
      defeatedGymIds: hud.defeatedGymIds,
      evolutionsTriggered: hud.evolutionsTriggered,
      party: hud.party,
      pcBox: hud.pcBox,
      claimedQuestIds: hud.claimedQuestIds,
    };
  }, [hud]);

  const claimableQuestsCount = useMemo(
    () => (questContext ? getClaimableQuestCount(questContext) : 0),
    [questContext]
  );

  const activeRoute = hud ? getRouteById(hud.currentRouteId) : null;
  const configRoute =
    hud && activeRoute
      ? activeRoute.isSafeZone
        ? getRouteById(hud.lastAdventureRouteId)
        : activeRoute
      : null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1b2820]">
      {/* Isolated full-viewport 2D isometric canvas */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full cursor-pointer"
      />

      {/* Title / Starter Select over live animated meadow */}
      {hud?.phase === 'title' && (
        <StarterSelect
          existingSave={savedSnapshot}
          onStartNew={handleStartNew}
          onResume={handleResumeSaved}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.phase !== 'title' && (
        <HudOverlay
          hud={hud}
          claimableQuestsCount={claimableQuestsCount}
          onAttachMinimap={handleAttachMinimap}
          onTogglePiedade={handleTogglePiedade}
          onOpenPiedadeConfig={() => setShowPiedadeConfig(true)}
          onOpenBallConfig={() => setShowBallConfig(true)}
          onOpenTeamPc={(tab = 'team') => setTeamModalState({ open: true, tab })}
          onOpenPokedex={() => setShowPokedex(true)}
          onOpenRoutes={() => setShowRoutes(true)}
          onOpenBag={() => setShowBag(true)}
          onOpenPokeMart={() => setShowPokeMart(true)}
          onTravelPokemonCenter={handleTravelPokemonCenter}
          onReturnFromCenter={handleReturnFromCenter}
          onHealAtCenter={handleHealAtCenter}
          onStartBattle={handleStartBattle}
          onSetLeader={handleSetLeader}
          onToggleSpeed={() => engineRef.current?.toggleSpeed()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleAutoBattle={() => engineRef.current?.toggleAutoBattle()}
          onToggleAutoReturn={() => engineRef.current?.toggleAutoReturnFromCenter()}
          onOpenQuests={() => setShowQuestsModal(true)}
          onOpenMenu={() => {
            setShowPauseModal(true);
            engineRef.current?.setPhase('paused');
          }}
        />
      )}

      {/* Poké Ball Config Modal */}
      {hud && configRoute && showBallConfig && (
        <BallConfigModal
          config={hud.ballConfig}
          routeName={configRoute.name}
          routeEncounters={configRoute.encounters}
          seenSpecies={hud.seenSpecies}
          caughtSpecies={hud.caughtSpecies}
          wildBySpecies={hud.wildBySpecies}
          bagBalls={hud.bagBalls}
          pokegold={hud.pokegold}
          piedadeActive={hud.piedadeActive}
          hasFalseSwipeInParty={partyHasFalseSwipe(hud.party)}
          onSave={handleSaveBallConfig}
          onTogglePiedade={handleTogglePiedade}
          onOpenPokeMart={() => setShowPokeMart(true)}
          onClose={() => setShowBallConfig(false)}
        />
      )}

      {/* False Swipe Config Modal */}
      {hud && configRoute && showPiedadeConfig && (
        <PiedadeConfigModal
          config={hud.piedadeConfig}
          ballConfig={hud.ballConfig}
          routeName={configRoute.name}
          routeEncounters={configRoute.encounters}
          seenSpecies={hud.seenSpecies}
          caughtSpecies={hud.caughtSpecies}
          wildBySpecies={hud.wildBySpecies}
          piedadeActive={hud.piedadeActive}
          hasFalseSwipeInParty={partyHasFalseSwipe(hud.party)}
          onSave={handleSavePiedadeConfig}
          onTogglePiedade={handleTogglePiedade}
          onClose={() => setShowPiedadeConfig(false)}
        />
      )}

      {/* Pokédex Modal */}
      {hud && showPokedex && (
        <PokedexModal
          seenSpecies={hud.seenSpecies}
          caughtSpecies={hud.caughtSpecies}
          totalDefeated={hud.stats.defeated}
          totalCaught={hud.stats.caught}
          speciesDefeatedCounts={hud.speciesDefeatedCounts}
          speciesCaughtCounts={hud.speciesCaughtCounts}
          onClose={() => setShowPokedex(false)}
        />
      )}

      {/* Sinnoh Interactive Region Map Modal */}
      {hud && showRoutes && (
        <RoutesModal
          currentRouteId={hud.currentRouteId}
          unlockedRouteIds={hud.unlockedRouteIds}
          visitedRouteIds={hud.visitedRouteIds}
          routeProgress={hud.routeProgress}
          defeatedGymIds={hud.defeatedGymIds}
          gymClears={hud.gymClears}
          gymDynamicTeams={hud.gymDynamicTeams}
          gymRematchDefeats={hud.gymRematchDefeats}
          trainerPoints={hud.trainerPoints}
          pokegold={hud.pokegold}
          seenSpecies={hud.seenSpecies}
          caughtSpecies={hud.caughtSpecies}
          onTravelRoute={handleTravelRoute}
          onTravelPokemonCenter={handleTravelPokemonCenter}
          onOpenMart={() => setShowPokeMart(true)}
          onStartBattle={handleStartBattle}
          onClose={() => setShowRoutes(false)}
        />
      )}

      {/* Bag, Badge Case, Stones, Abilities & TMs Modal */}
      {hud && showBag && (
        <BagAndTmModal
          pokegold={hud.pokegold}
          badges={hud.badges}
          trainerPoints={hud.trainerPoints}
          gymPoints={hud.gymPoints}
          gymClears={hud.gymClears}
          gymDynamicTeams={hud.gymDynamicTeams}
          unlockedRegionIds={hud.unlockedRegionIds}
          bagBalls={hud.bagBalls}
          bagItems={hud.bagItems}
          ownedTms={hud.ownedTms}
          evolutionStones={hud.evolutionStones}
          abilityItems={hud.abilityItems}
          party={hud.party}
          onUseItemOnPokemon={handleUseBagItem}
          onUseEvolutionStone={handleUseEvolutionStone}
          onUseAbilityItem={handleUseAbilityItem}
          onOpenPokeMart={() => setShowPokeMart(true)}
          onTeachTm={handleTeachTm}
          onClose={() => setShowBag(false)}
        />
      )}

      {/* Poké Mart Modal (Consumíveis, Pokébolas & TMs) */}
      {hud && showPokeMart && (
        <PokeMartModal
          pokegold={hud.pokegold}
          bagBalls={hud.bagBalls}
          bagItems={hud.bagItems}
          ownedTms={hud.ownedTms}
          unlockedShopTms={hud.unlockedShopTms}
          onBuyBall={handleBuyBall}
          onBuyItem={handleBuyItem}
          onBuyTm={handleBuyTm}
          onClose={() => setShowPokeMart(false)}
        />
      )}

      {/* Official Turn-Based Trainer & Gym Battle Modal */}
      {hud && activeBattleDef && (
        <TurnBattleModal
          battleDef={activeBattleDef}
          playerParty={hud.party}
          bagItems={hud.bagItems}
          initialWeather={activeBattleDef.kind === 'route_trainer' ? hud.currentWeather : 'none'}
          onFinish={handleFinishBattle}
        />
      )}

      {/* Team, Pokémon Details & PC Box Modal */}
      {hud && teamModalState.open && (
        <TeamAndPcModal
          party={hud.party}
          pcBox={hud.pcBox}
          initialTab={teamModalState.tab}
          onSetLeader={handleSetLeader}
          onSendToPc={handleSendToPc}
          onBringFromPc={handleBringFromPc}
          onReleaseFromPc={handleReleaseFromPc}
          onUpdatePokemonMoves={handleUpdatePokemonMoves}
          onClose={() => setTeamModalState((s) => ({ ...s, open: false }))}
        />
      )}

      {/* Official-Style Pokémon Evolution Animation Modal */}
      {evolutionQueue.length > 0 && (
        <EvolutionModal
          key={`${evolutionQueue[0].oldSlug}-${evolutionQueue[0].newSlug}-${evolutionQueue.length}`}
          event={evolutionQueue[0]}
          onComplete={() => setEvolutionQueue((prev) => prev.slice(1))}
        />
      )}

      {/* Prof. Quests Modal */}
      {hud && questContext && showQuestsModal && (
        <QuestsModal
          context={questContext}
          onClaimQuest={handleClaimQuest}
          onClose={() => setShowQuestsModal(false)}
        />
      )}

      {/* Pause / Menu Modal */}
      {hud && showPauseModal && hud.phase === 'paused' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label="Menu do jogo"
        >
          <div className="w-full max-w-sm game-panel rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#f6f1e3]">Jogo Pausado</h2>
              <p className="text-xs text-[#aebda8] mt-1">
                {hud.regionLabel}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                <div className="text-lg font-mono font-bold tabular-nums text-[#facc15]">
                  {hud.pokegold}
                </div>
                <div className="text-[10px] text-[#9fb09a]">PokéGold</div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                <div className="text-lg font-mono font-bold tabular-nums text-[#f6f1e3]">
                  {hud.stats.defeated}
                </div>
                <div className="text-[10px] text-[#9fb09a]">Derrotados</div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                <div className="text-lg font-mono font-bold tabular-nums text-[#4ade80]">
                  {hud.party.length + hud.pcBox.length}
                </div>
                <div className="text-[10px] text-[#9fb09a]">Total Pkm</div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowPauseModal(false);
                  engineRef.current?.setPhase('playing');
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#17201a] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4" />
                Continuar Jornada
              </button>
              <button
                type="button"
                onClick={handleBackToStarter}
                className="w-full py-2.5 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-[#f6f1e3] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Recomeçar e Escolher Inicial
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
