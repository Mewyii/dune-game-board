import { TimedFunction } from 'src/app/types/ai';
import { CombatUnitType } from 'src/app/types/combat-unit';
import { TurnInfo } from 'src/app/types/turn-info';

export function playerCanEnterCombat(turnInfo?: TurnInfo) {
  if (!turnInfo) {
    return false;
  } else {
    return (
      turnInfo.canEnterCombat ||
      turnInfo.deployableUnits > turnInfo.deployedUnits ||
      getDeployableUnitsOfTypeAmount(turnInfo, 'troop') > 0 ||
      getDeployableUnitsOfTypeAmount(turnInfo, 'dreadnought') > 0
    );
  }
}

// Per turn, units of a type are either deployed or retreated. Deployed units are final.
export function getDeployableUnitsOfTypeAmount(turnInfo: TurnInfo, unitType: CombatUnitType) {
  if (turnInfo.unitTypesRetreatedThisTurn.includes(unitType)) {
    return 0;
  }

  if (unitType === 'troop') {
    return turnInfo.deployableTroops - turnInfo.deployedTroops + turnInfo.insertableOrRetreatableTroops;
  }
  return turnInfo.deployableDreadnoughts - turnInfo.deployedDreadnoughts + turnInfo.insertableOrRetreatableDreadnoughts;
}

export function isLeaderFunctionUsedThisTurn(timedFunction: TimedFunction, turnInfo?: TurnInfo) {
  if (timedFunction.isRepeatable || !turnInfo) {
    return false;
  }
  return turnInfo.leaderFunctionTimingsUsedThisTurn.includes(timedFunction.timing);
}

export function getRetreatableUnitsOfTypeAmount(turnInfo: TurnInfo, unitType: CombatUnitType) {
  if (turnInfo.unitTypesDeployedThisTurn.includes(unitType)) {
    return 0;
  }

  if (unitType === 'troop') {
    return turnInfo.retreatableTroops + turnInfo.insertableOrRetreatableTroops;
  }
  return turnInfo.retreatableDreadnoughts + turnInfo.insertableOrRetreatableDreadnoughts;
}
