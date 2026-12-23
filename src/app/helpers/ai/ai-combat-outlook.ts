import { GameState } from 'src/app/types/ai';
import { PlayerCombatUnits } from '../../services/combat-manager.service';
import { getPlayerCombatStrength, getTrashableDreadnoughtsAfterCombatWin } from '../combat';
import { getPlayerCombatStrengthPotential } from './ai-effects';

export interface CombatUnitsToRetreat {
  troops: number;
  dreadnoughts: number;
}

// Enemies rarely commit everything they could, so only a share of their potential is expected to reach the combat.
const EXPECTED_ENEMY_POTENTIAL_SHARE = 0.75;
const FIRST_PLACE_INDEX = 0;
const THIRD_PLACE_INDEX = 2;
const THIRD_PLACE_MAX_KEPT_UNITS = 2;
const NO_COMBAT_PLACE_INDEX = Number.POSITIVE_INFINITY;

export function hasConflictRewardForPlace(placeIndex: number, gameState: GameState) {
  const placeRewards = gameState.conflict?.rewards[placeIndex];
  return !!placeRewards && placeRewards.length > 0;
}

export function isCombatWinLikely(
  playerCombatUnits: PlayerCombatUnits,
  addedTroops: number,
  addedDreadnoughts: number,
  gameState: GameState,
) {
  const projectedCombatUnits: PlayerCombatUnits = {
    ...playerCombatUnits,
    troopsInCombat: playerCombatUnits.troopsInCombat + addedTroops,
    troopsInGarrison: playerCombatUnits.troopsInGarrison - addedTroops,
    shipsInCombat: playerCombatUnits.shipsInCombat + addedDreadnoughts,
    shipsInGarrison: playerCombatUnits.shipsInGarrison - addedDreadnoughts,
  };
  const projectedCombatStrength = getPlayerCombatStrength(projectedCombatUnits, gameState);

  return gameState.enemyCombatUnits.every(
    (enemy) => projectedCombatStrength > getExpectedEnemyFinalCombatStrength(enemy, gameState),
  );
}

export function getExpectedEnemyFinalCombatStrength(enemyCombatUnits: PlayerCombatUnits, gameState: GameState) {
  const enemyAgentsAvailable = gameState.enemyAgentsAvailable.filter((x) => x.playerId === enemyCombatUnits.playerId).length;
  const enemyIntrigueCount =
    gameState.enemyIntrigueCounts.find((x) => x.playerId === enemyCombatUnits.playerId)?.intrigueCount ?? 0;
  const enemyCombatStrengthPotential = getPlayerCombatStrengthPotential(
    enemyCombatUnits,
    enemyAgentsAvailable,
    enemyIntrigueCount,
    gameState,
  );

  return (
    getPlayerCombatStrength(enemyCombatUnits, gameState) + EXPECTED_ENEMY_POTENTIAL_SHARE * enemyCombatStrengthPotential
  );
}

// Retreated troops are back in the garrison for the next rounds and retreated dreadnoughts skip their timeout.
// Units only stay in combat to hold a rewarded place, and the third place is only worth a few of them.
// Dreadnoughts are retreated first, troops only if the third place is the best expected outcome.
export function getCombatUnitsToRetreat(
  playerCombatUnits: PlayerCombatUnits,
  retreatableTroops: number,
  retreatableDreadnoughts: number,
  gameState: GameState,
): CombatUnitsToRetreat {
  const maxRetreatableTroops = Math.max(0, Math.min(retreatableTroops, playerCombatUnits.troopsInCombat));
  const maxRetreatableDreadnoughts = Math.max(0, Math.min(retreatableDreadnoughts, playerCombatUnits.shipsInCombat));
  const hasRetreatableUnits = maxRetreatableTroops > 0 || maxRetreatableDreadnoughts > 0;
  // Units have no use after the last combat, so there is nothing to save by retreating them.
  if (gameState.isFinale || !hasRetreatableUnits) {
    return { troops: 0, dreadnoughts: 0 };
  }

  const getExpectedPlaceIndex = createExpectedCombatPlaceIndexGetter(playerCombatUnits, gameState);
  const expectedPlaceIndex = getExpectedPlaceIndex(0, 0, 0);
  const retreatAllUnits = { troops: maxRetreatableTroops, dreadnoughts: maxRetreatableDreadnoughts };
  if (!hasConflictRewardForPlace(expectedPlaceIndex, gameState)) {
    return retreatAllUnits;
  }

  // Retreating must not cost the expected place, even if enemies commit a troop more than expected.
  const safetyMargin = gameState.gameSettings.troopCombatStrength;
  const isPlaceKept = (troops: number, dreadnoughts: number) =>
    getExpectedPlaceIndex(troops, dreadnoughts, safetyMargin) <= expectedPlaceIndex;

  const minKeptDreadnoughts =
    expectedPlaceIndex === FIRST_PLACE_INDEX
      ? Math.min(playerCombatUnits.shipsInCombat, getTrashableDreadnoughtsAfterCombatWin(gameState))
      : 0;
  let dreadnoughtsToRetreat = 0;
  while (
    dreadnoughtsToRetreat < maxRetreatableDreadnoughts &&
    playerCombatUnits.shipsInCombat - (dreadnoughtsToRetreat + 1) >= minKeptDreadnoughts &&
    isPlaceKept(0, dreadnoughtsToRetreat + 1)
  ) {
    dreadnoughtsToRetreat++;
  }

  const isThirdPlaceExpected = expectedPlaceIndex >= THIRD_PLACE_INDEX;
  if (!isThirdPlaceExpected) {
    return { troops: 0, dreadnoughts: dreadnoughtsToRetreat };
  }

  let troopsToRetreat = 0;
  while (troopsToRetreat < maxRetreatableTroops && isPlaceKept(troopsToRetreat + 1, dreadnoughtsToRetreat)) {
    troopsToRetreat++;
  }

  const unitsInCombat = playerCombatUnits.troopsInCombat + playerCombatUnits.shipsInCombat;
  const keptUnits = unitsInCombat - troopsToRetreat - dreadnoughtsToRetreat;
  if (keptUnits > THIRD_PLACE_MAX_KEPT_UNITS) {
    return retreatAllUnits;
  }
  return { troops: troopsToRetreat, dreadnoughts: dreadnoughtsToRetreat };
}

function createExpectedCombatPlaceIndexGetter(playerCombatUnits: PlayerCombatUnits, gameState: GameState) {
  const expectedEnemyStrengths = gameState.enemyCombatUnits.map((enemy) =>
    getExpectedEnemyFinalCombatStrength(enemy, gameState),
  );
  // Retreated units return to the garrison, but redeploying them is unlikely, so only swords and intrigues count.
  const playerCombatUnitsWithoutGarrison = { ...playerCombatUnits, troopsInGarrison: 0, shipsInGarrison: 0 };
  const playerBonusStrengthPotential = getPlayerCombatStrengthPotential(
    playerCombatUnitsWithoutGarrison,
    gameState.playerAgentsAvailable,
    gameState.playerCombatIntrigueCount,
    gameState,
  );

  return (retreatedTroops: number, retreatedDreadnoughts: number, safetyMargin: number) => {
    const remainingCombatUnits = {
      ...playerCombatUnits,
      troopsInCombat: playerCombatUnits.troopsInCombat - retreatedTroops,
      shipsInCombat: playerCombatUnits.shipsInCombat - retreatedDreadnoughts,
    };
    const hasUnitsInCombat = remainingCombatUnits.troopsInCombat > 0 || remainingCombatUnits.shipsInCombat > 0;
    if (!hasUnitsInCombat) {
      return NO_COMBAT_PLACE_INDEX;
    }

    const expectedPlayerStrength =
      getPlayerCombatStrength(remainingCombatUnits, gameState) + playerBonusStrengthPotential - safetyMargin;
    // Ties drop to the lower place.
    return expectedEnemyStrengths.filter((enemyStrength) => enemyStrength >= expectedPlayerStrength).length;
  };
}
