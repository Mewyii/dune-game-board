import { TestBed } from '@angular/core/testing';
import { getCombatUnitsToRetreat } from 'src/app/helpers/ai';
import { GameState, SwordsWithCards } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { PlayerCombatUnits } from '../combat-manager.service';
import { ConflictDeckCard } from '../conflicts.service';
import { OwnedLocation } from '../location-manager.service';
import { PlayerAgentOnField } from '../player-agents.service';
import { AIConflictService } from './ai-conflict.service';
import { AIEffectEvaluationService } from './ai.effect-evaluation.service';

const aiPlayerId = 1;
const enemyPlayerId = 2;
const enemyAgentsPlacedLateInRound: PlayerAgentOnField[] = [
  { playerId: enemyPlayerId, fieldId: 'Arrakeen', state: 'placed' },
  { playerId: enemyPlayerId, fieldId: 'Carthag', state: 'placed' },
];
const secondEnemyPlayerId = 3;
const enemyAgentsPlacedLateInRoundWithTwoEnemies: PlayerAgentOnField[] = [
  ...enemyAgentsPlacedLateInRound,
  { playerId: secondEnemyPlayerId, fieldId: 'Spice Refinery', state: 'placed' },
  { playerId: secondEnemyPlayerId, fieldId: 'Hagga Basin', state: 'placed' },
];
const locationIds = ['Arrakeen', 'Carthag', 'Hagga Basin', 'The Great Flat'];
const ownedArrakeen: OwnedLocation = { locationId: 'Arrakeen', playerId: aiPlayerId, isShielded: false };
const shieldedArrakeen: OwnedLocation = { ...ownedArrakeen, isShielded: true };
const shieldedCarthag: OwnedLocation = { locationId: 'Carthag', playerId: aiPlayerId, isShielded: true };
const shieldedGreatFlat: OwnedLocation = { locationId: 'The Great Flat', playerId: aiPlayerId, isShielded: true };
const spiceFieldsConflict = {
  boardSpaceId: 'The Great Flat',
  rewards: [
    [{ type: 'location-control' }, { type: 'spice' }],
    [{ type: 'faction-influence-up-choice' }, { type: 'spice', amount: 2 }],
    [{ type: 'spice' }],
  ],
};

const victoryPointEvaluation = 8;
const effectEvaluationServiceStub = {
  getRewardEffectEvaluation: () => victoryPointEvaluation,
  getRewardArrayEvaluationForTurnState: (rewards: unknown[]) => rewards.length,
};
const aiAgentOnHaggaBasin: PlayerAgentOnField = { playerId: aiPlayerId, fieldId: 'Hagga Basin', state: 'placed' };
const aiAgentOnArrakeen: PlayerAgentOnField = { playerId: aiPlayerId, fieldId: 'Arrakeen', state: 'placed' };
const arrakeenConflict = { ...spiceFieldsConflict, id: 'arrakeen-conflict', boardSpaceId: 'Arrakeen' };
const haggaBasinConflict = {
  ...spiceFieldsConflict,
  id: 'hagga-basin-conflict',
  boardSpaceId: 'Hagga Basin',
  rewards: [[{ type: 'spice' }]],
};

describe('AIConflictService', () => {
  let service: AIConflictService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: AIEffectEvaluationService, useValue: effectEvaluationServiceStub }],
    });
    service = TestBed.inject(AIConflictService);
  });

  it('does not attribute the own hand card swords to an enemy when leading', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 2, troopsInGarrison: 4 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, { playerHandCardsSwords: 10 });

    const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

    expect(decision).toBe('none');
  });

  it('accounts for the estimated enemy hand card swords when leading', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 2, troopsInGarrison: 4 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
      aiEstimatedEnemySwordsOnCards: { handCards: 6, cards: 0, techTiles: 0 },
    });

    const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

    expect(decision).toBe(3);
  });

  it('stays ahead of the enemy intrigues by a deterring lead when leading', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 2, troopsInGarrison: 4 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, { enemyIntrigueCount: 3 });

    const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

    expect(decision).toBe(3);
  });

  it('takes the lead by a deterring margin when behind', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 1, troopsInGarrison: 6 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 2 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, { playerAgentsAvailable: 2 });

    const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

    expect(decision).toBe(6);
  });

  it('deploys all units early in the round when not much weaker than the strongest enemy', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 4 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1, troopsInGarrison: 3 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, { enemyAgentsOnFields: [] });

    const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

    expect(decision).toBe('all');
  });

  it('does not deploy all units early in the round when much weaker than the strongest enemy', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 1, troopsInGarrison: 4 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInGarrison: 8 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, { enemyAgentsOnFields: [] });

    const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

    expect(decision).not.toBe('all');
  });

  describe('when no conflict has been opened yet', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 1 });
    const unbeatableEnemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 4 });

    it('deploys a single troop to open the conflict away from the own locations', () => {
      const gameState = createGameState(aiCombatUnits, unbeatableEnemyCombatUnits, {
        conflict: undefined,
        playerAgentsOnFields: [aiAgentOnHaggaBasin],
        playerLocations: [ownedArrakeen],
      });

      const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

      expect(decision).toBe(3);
    });

    it('keeps the troops home when there are no own locations to protect', () => {
      const gameState = createGameState(aiCombatUnits, unbeatableEnemyCombatUnits, {
        conflict: undefined,
        playerAgentsOnFields: [aiAgentOnHaggaBasin],
      });

      const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

      expect(decision).toBe('none');
    });

    it('picks a less rewarding conflict instead of risking an own location', () => {
      const aiPlayer = { id: aiPlayerId } as Player;
      const strongAiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 6 });
      const gameState = createGameState(strongAiCombatUnits, createCombatUnits(enemyPlayerId, {}), {
        conflict: undefined,
        playerAgentsOnFields: [aiAgentOnHaggaBasin, aiAgentOnArrakeen],
        playerLocations: [ownedArrakeen],
      });

      const pickedConflict = service.getConflictToPick(
        [arrakeenConflict, haggaBasinConflict] as unknown as ConflictDeckCard[],
        aiPlayer,
        gameState,
      );

      expect(pickedConflict?.id).toBe('hagga-basin-conflict');
    });

    it('prefers attacking a free location over a shielded enemy location', () => {
      const aiPlayer = { id: aiPlayerId } as Player;
      const strongAiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 6 });
      const enemyShieldedArrakeen: OwnedLocation = { ...shieldedArrakeen, playerId: enemyPlayerId };
      const equallyRewardingHaggaBasinConflict = {
        ...arrakeenConflict,
        id: 'hagga-basin-conflict',
        boardSpaceId: 'Hagga Basin',
      };
      const gameState = createGameState(strongAiCombatUnits, createCombatUnits(enemyPlayerId, {}), {
        conflict: undefined,
        playerAgentsOnFields: [aiAgentOnHaggaBasin, aiAgentOnArrakeen],
        enemyLocations: [enemyShieldedArrakeen],
      });

      const pickedConflict = service.getConflictToPick(
        [arrakeenConflict, equallyRewardingHaggaBasinConflict] as unknown as ConflictDeckCard[],
        aiPlayer,
        gameState,
      );

      expect(pickedConflict?.id).toBe('hagga-basin-conflict');
    });
  });

  describe('when the first place is out of reach', () => {
    const unbeatableEnemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 4, troopsInGarrison: 8 });

    it('overtakes the second strongest enemy for the second place', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 3 });
      const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 1 });
      const gameState = createGameState(aiCombatUnits, unbeatableEnemyCombatUnits, {
        otherEnemiesCombatUnits: [secondEnemyCombatUnits],
        enemyAgentsOnFields: enemyAgentsPlacedLateInRoundWithTwoEnemies,
      });

      const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

      expect(decision).toBe(4);
    });

    it('trades a spare troop for the third place', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 3 });
      const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 3 });
      const gameState = createGameState(aiCombatUnits, unbeatableEnemyCombatUnits, {
        otherEnemiesCombatUnits: [secondEnemyCombatUnits],
        enemyAgentsOnFields: enemyAgentsPlacedLateInRoundWithTwoEnemies,
      });

      const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

      expect(decision).toBe(1);
    });

    it('keeps the last troops home instead of fighting for the third place', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInGarrison: 2 });
      const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 3 });
      const gameState = createGameState(aiCombatUnits, unbeatableEnemyCombatUnits, {
        otherEnemiesCombatUnits: [secondEnemyCombatUnits],
        enemyAgentsOnFields: enemyAgentsPlacedLateInRoundWithTwoEnemies,
      });

      const decision = service.getAddAdditionalUnitsToCombatDecision(aiCombatUnits, gameState);

      expect(decision).toBe('none');
    });
  });

  describe('getDreadnoughtsToDeployAmount', () => {
    it('keeps dreadnoughts home when the combat is unlikely to be won', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 2, shipsInGarrison: 1 });
      const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 2, troopsInGarrison: 8 });
      const gameState = createGameState(aiCombatUnits, enemyCombatUnits, { playerLocations: [ownedArrakeen] });

      const dreadnoughtsToDeploy = service.getDreadnoughtsToDeployAmount(aiCombatUnits, 0, 1, gameState);

      expect(dreadnoughtsToDeploy).toBe(0);
    });

    it('deploys all dreadnoughts when they decide a likely win', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 2, shipsInGarrison: 2 });
      const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 2 });
      const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {});

      const dreadnoughtsToDeploy = service.getDreadnoughtsToDeployAmount(aiCombatUnits, 0, 2, gameState);

      expect(dreadnoughtsToDeploy).toBe(2);
    });

    it('deploys only dreadnoughts that can be trashed on unshielded locations when winning without them', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 3, shipsInGarrison: 2 });
      const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
      const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
        playerLocations: [ownedArrakeen, shieldedGreatFlat],
      });

      const dreadnoughtsToDeploy = service.getDreadnoughtsToDeployAmount(aiCombatUnits, 0, 2, gameState);

      expect(dreadnoughtsToDeploy).toBe(1);
    });

    it('keeps dreadnoughts home when winning without them and no location is left to shield', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 3, shipsInGarrison: 2 });
      const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
      const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
        playerLocations: [shieldedArrakeen, shieldedGreatFlat],
      });

      const dreadnoughtsToDeploy = service.getDreadnoughtsToDeployAmount(aiCombatUnits, 0, 2, gameState);

      expect(dreadnoughtsToDeploy).toBe(0);
    });

    it('deploys only one dreadnought when all owned locations are shielded and the conflict wins a new one', () => {
      const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 3, shipsInGarrison: 2 });
      const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
      const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
        playerLocations: [shieldedArrakeen, shieldedCarthag],
      });

      const dreadnoughtsToDeploy = service.getDreadnoughtsToDeployAmount(aiCombatUnits, 0, 2, gameState);

      expect(dreadnoughtsToDeploy).toBe(1);
    });
  });
});

describe('getCombatUnitsToRetreat', () => {
  const thirdEnemyPlayerId = 4;
  const conflictWithoutThirdPlaceReward = {
    ...spiceFieldsConflict,
    rewards: spiceFieldsConflict.rewards.slice(0, 2),
  };
  const strongestEnemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 6 });

  it('retreats all units when no rewarded place is in reach', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 1, shipsInCombat: 1 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 4 });
    const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 3 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
      otherEnemiesCombatUnits: [secondEnemyCombatUnits],
      conflict: conflictWithoutThirdPlaceReward,
      playerAgentsAvailable: 0,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 2, 1, gameState);

    expect(unitsToRetreat).toEqual({ troops: 1, dreadnoughts: 1 });
  });

  it('keeps the units when the own combat intrigues reach a rewarded place', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 1, shipsInCombat: 1 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 4 });
    const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 3 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
      otherEnemiesCombatUnits: [secondEnemyCombatUnits],
      conflict: conflictWithoutThirdPlaceReward,
      playerAgentsAvailable: 0,
      playerCombatIntrigueCount: 2,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 2, 1, gameState);

    expect(unitsToRetreat).toEqual({ troops: 0, dreadnoughts: 0 });
  });

  it('keeps a single troop for the third place and retreats the others', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 4 });
    const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 5 });
    const gameState = createGameState(aiCombatUnits, strongestEnemyCombatUnits, {
      otherEnemiesCombatUnits: [secondEnemyCombatUnits],
      playerAgentsAvailable: 0,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 4, 0, gameState);

    expect(unitsToRetreat).toEqual({ troops: 3, dreadnoughts: 0 });
  });

  it('retreats all units when holding the third place needs many of them', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 4 });
    const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 5 });
    const thirdEnemyCombatUnits = createCombatUnits(thirdEnemyPlayerId, { troopsInCombat: 3 });
    const gameState = createGameState(aiCombatUnits, strongestEnemyCombatUnits, {
      otherEnemiesCombatUnits: [secondEnemyCombatUnits, thirdEnemyCombatUnits],
      playerAgentsAvailable: 0,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 4, 0, gameState);

    expect(unitsToRetreat).toEqual({ troops: 4, dreadnoughts: 0 });
  });

  it('retreats dreadnoughts that are not needed for the second place', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 3, shipsInCombat: 1 });
    const secondEnemyCombatUnits = createCombatUnits(secondEnemyPlayerId, { troopsInCombat: 1 });
    const gameState = createGameState(aiCombatUnits, strongestEnemyCombatUnits, {
      otherEnemiesCombatUnits: [secondEnemyCombatUnits],
      playerAgentsAvailable: 0,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 3, 1, gameState);

    expect(unitsToRetreat).toEqual({ troops: 0, dreadnoughts: 1 });
  });

  it('keeps dreadnoughts in a won combat that can be trashed for victory points', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 3, shipsInCombat: 1 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
      playerLocations: [ownedArrakeen],
      playerAgentsAvailable: 0,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 0, 1, gameState);

    expect(unitsToRetreat).toEqual({ troops: 0, dreadnoughts: 0 });
  });

  it('retreats dreadnoughts in a won combat that neither decide the win nor can be trashed', () => {
    const aiCombatUnits = createCombatUnits(aiPlayerId, { troopsInCombat: 3, shipsInCombat: 1 });
    const enemyCombatUnits = createCombatUnits(enemyPlayerId, { troopsInCombat: 1 });
    const gameState = createGameState(aiCombatUnits, enemyCombatUnits, {
      playerLocations: [shieldedArrakeen, shieldedGreatFlat],
      playerAgentsAvailable: 0,
    });

    const unitsToRetreat = getCombatUnitsToRetreat(aiCombatUnits, 0, 1, gameState);

    expect(unitsToRetreat).toEqual({ troops: 0, dreadnoughts: 1 });
  });
});

function createCombatUnits(playerId: number, units: Partial<PlayerCombatUnits>): PlayerCombatUnits {
  return {
    playerId,
    troopsInGarrison: 0,
    troopsInCombat: 0,
    shipsInTimeout: 0,
    shipsInGarrison: 0,
    shipsInCombat: 0,
    additionalCombatPower: 0,
    ...units,
  };
}

function createGameState(
  aiCombatUnits: PlayerCombatUnits,
  enemyCombatUnits: PlayerCombatUnits,
  options: {
    playerHandCardsSwords?: number;
    enemyIntrigueCount?: number;
    playerAgentsAvailable?: number;
    aiEstimatedEnemySwordsOnCards?: SwordsWithCards;
    enemyAgentsOnFields?: PlayerAgentOnField[];
    playerLocations?: OwnedLocation[];
    otherEnemiesCombatUnits?: PlayerCombatUnits[];
    conflict?: typeof spiceFieldsConflict;
    playerAgentsOnFields?: PlayerAgentOnField[];
    enemyLocations?: OwnedLocation[];
    playerCombatIntrigueCount?: number;
  },
): GameState {
  const estimatedEnemySwords = options.aiEstimatedEnemySwordsOnCards ?? { handCards: 0, cards: 0, techTiles: 0 };

  return {
    gameSettings: {
      troopCombatStrength: 3,
      dreadnoughtCombatStrength: 5,
      combatMaxDeployableUnits: 4,
      ownedLocationDefendingTroops: 1,
      shieldedLocationDefendingTroops: 3,
      locationControlVictoryPoints: 1,
      imperialFiefBonusVictoryPoints: 1,
    },
    currentRound: 1,
    playerCombatUnits: aiCombatUnits,
    playerAgentsAvailable: options.playerAgentsAvailable ?? 1,
    playerIntrigueCount: 0,
    playerCombatIntrigueCount: options.playerCombatIntrigueCount ?? 0,
    isFinale: false,
    playerHandCardsRewards: { sword: options.playerHandCardsSwords ?? 0 },
    playerCardsRewards: { sword: 0 },
    playerTechTilesRewards: { sword: 0 },
    enemyCombatUnits: [enemyCombatUnits, ...(options.otherEnemiesCombatUnits ?? [])],
    conflict: 'conflict' in options ? options.conflict : spiceFieldsConflict,
    locations: locationIds.map((locationId) => ({ actionField: { title: { en: locationId } } })),
    playerAgentsOnFields: options.playerAgentsOnFields ?? [],
    enemyLocations: options.enemyLocations ?? [],
    enemyAgentsAvailable: [{ playerId: enemyPlayerId }],
    enemyAgentsOnFields: options.enemyAgentsOnFields ?? enemyAgentsPlacedLateInRound,
    enemyIntrigueCounts: [{ playerId: enemyPlayerId, intrigueCount: options.enemyIntrigueCount ?? 0 }],
    aiEstimatedEnemySwordsOnCards: [{ playerId: enemyPlayerId, ...estimatedEnemySwords }],
    playerLocations: options.playerLocations ?? [],
  } as unknown as GameState;
}
