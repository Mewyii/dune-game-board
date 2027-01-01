import { TurnInfo } from 'src/app/types/turn-info';
import { getDeployableUnitsOfTypeAmount, getRetreatableUnitsOfTypeAmount, isLeaderFunctionUsedThisTurn } from './turn-infos';

describe('insert-or-retreat turn infos', () => {
  it('counts insert-or-retreat rewards as deployable and retreatable', () => {
    const turnInfo = createTurnInfo({ deployableTroops: 1, insertableOrRetreatableTroops: 2 });

    expect(getDeployableUnitsOfTypeAmount(turnInfo, 'troop')).toBe(3);
    expect(getRetreatableUnitsOfTypeAmount(turnInfo, 'troop')).toBe(2);
  });

  it('prevents retreating a unit type that was deployed this turn', () => {
    const turnInfo = createTurnInfo({ insertableOrRetreatableTroops: 2, unitTypesDeployedThisTurn: ['troop'] });

    expect(getRetreatableUnitsOfTypeAmount(turnInfo, 'troop')).toBe(0);
  });

  it('prevents deploying a unit type that was retreated this turn', () => {
    const turnInfo = createTurnInfo({
      insertableOrRetreatableDreadnoughts: 1,
      unitTypesRetreatedThisTurn: ['dreadnought'],
    });

    expect(getDeployableUnitsOfTypeAmount(turnInfo, 'dreadnought')).toBe(0);
  });
});

describe('leader function usage per turn', () => {
  const doNothing = () => undefined;

  it('blocks a leader function whose timing was already used this turn', () => {
    const turnInfo = createTurnInfo({ leaderFunctionTimingsUsedThisTurn: ['timing-round-start'] });

    expect(isLeaderFunctionUsedThisTurn({ timing: 'timing-round-start', function: doNothing }, turnInfo)).toBe(true);
  });

  it('keeps repeatable leader functions usable', () => {
    const turnInfo = createTurnInfo({ leaderFunctionTimingsUsedThisTurn: ['timing-combat'] });

    expect(
      isLeaderFunctionUsedThisTurn({ timing: 'timing-combat', function: doNothing, isRepeatable: true }, turnInfo),
    ).toBe(false);
  });
});

function createTurnInfo(overrides: Partial<TurnInfo>): TurnInfo {
  return {
    playerId: 1,
    agentPlacedOnFieldId: '',
    canBuyTech: false,
    canEnterCombat: false,
    deployableUnits: 0,
    troopsGained: 0,
    dreadnoughtsGained: 0,
    deployableTroops: 0,
    deployableDreadnoughts: 0,
    deployedUnits: 0,
    deployedTroops: 0,
    deployedDreadnoughts: 0,
    retreatableTroops: 0,
    retreatableDreadnoughts: 0,
    insertableOrRetreatableTroops: 0,
    insertableOrRetreatableDreadnoughts: 0,
    unitTypesDeployedThisTurn: [],
    unitTypesRetreatedThisTurn: [],
    factionRecruitment: [],
    cardsPlayedThisTurn: [],
    cardsBoughtThisTurn: [],
    cardsTrashedThisTurn: [],
    intriguesPlayedThisTurn: [],
    techTilesFlippedThisTurn: [],
    techTilesBoughtThisTurn: [],
    fieldsVisitedThisTurn: [],
    boardSpaceMarkersPlacedThisTurn: [],
    hasCopiedSignetRingEffectThisTurn: false,
    leaderFunctionTimingsUsedThisTurn: [],
    aiStatus: 'ready',
    needsToPassTurn: false,
    canRetreatUnits: false,
    resolvingRewardChoices: false,
    ...overrides,
  };
}
