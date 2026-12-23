import { OwnedLocation } from 'src/app/services/location-manager.service';
import { GameState } from 'src/app/types/ai';

type ConflictLocationGameState = Pick<
  GameState,
  | 'conflict'
  | 'locations'
  | 'playerAgentsOnFields'
  | 'enemyAgentsOnFields'
  | 'playerLocations'
  | 'enemyLocations'
  | 'imperialFiefLocationId'
  | 'isFinale'
  | 'currentRound'
  | 'gameSettings'
>;

// The first player deploying units picks the conflict at a location where they placed an agent.
export function getPickableConflictLocationIds(gameState: ConflictLocationGameState, additionalFieldId?: string) {
  const playerFieldIds = gameState.playerAgentsOnFields.map((x) => x.fieldId);
  if (additionalFieldId) {
    playerFieldIds.push(additionalFieldId);
  }

  const locationIds = gameState.locations.map((x) => x.actionField.title.en);
  return [...new Set(playerFieldIds)].filter((fieldId) => locationIds.includes(fieldId));
}

// Opening the conflict elsewhere keeps the own locations out of reach for this round and may attack another location.
export function getOpenConflictLocationValue(gameState: ConflictLocationGameState, additionalFieldId?: string) {
  return getBestOpenConflictValue(gameState, additionalFieldId, (locationId) =>
    getConflictLocationPickValue(locationId, gameState),
  );
}

// Attacking only pays off with a chance to win, but protecting the own locations already works with a single troop.
export function getOwnLocationsProtectionValue(gameState: ConflictLocationGameState, additionalFieldId?: string) {
  return getBestOpenConflictValue(gameState, additionalFieldId, (locationId) =>
    Math.min(0, getConflictLocationPickValue(locationId, gameState)),
  );
}

// Free locations are the easiest target, followed by unshielded and shielded enemy locations with their defending troops.
export function getConflictLocationPickValue(locationId: string, gameState: ConflictLocationGameState) {
  const victoryPoints = getExpectedLocationVictoryPoints(locationId, gameState);
  const ownLocation = gameState.playerLocations.find((x) => x.locationId === locationId);
  if (ownLocation) {
    return -victoryPoints * getOwnLocationLossRisk(ownLocation, gameState);
  }

  const enemyLocation = gameState.enemyLocations.find((x) => x.locationId === locationId);
  const defendingTroops = enemyLocation ? getLocationDefendingTroops(enemyLocation, gameState) : 0;
  const locationAttackValueShare = 0.5;
  return victoryPoints * locationAttackValueShare * getLocationTakeoverEase(defendingTroops);
}

// Holding the fief until the game end gets more likely the later it is, so its bonus is weighted by the game round.
export function getExpectedImperialFiefBonusVictoryPoints(
  gameState: Pick<GameState, 'isFinale' | 'currentRound' | 'gameSettings'>,
) {
  const startingHoldChance = 0.25;
  const holdChanceIncreasePerRound = 0.075;
  const holdChance = gameState.isFinale
    ? 1
    : Math.min(1, startingHoldChance + holdChanceIncreasePerRound * (gameState.currentRound - 1));

  return holdChance * gameState.gameSettings.imperialFiefBonusVictoryPoints;
}

function getExpectedLocationVictoryPoints(locationId: string, gameState: ConflictLocationGameState) {
  const locationControlVictoryPoints = gameState.gameSettings.locationControlVictoryPoints;
  if (locationId === gameState.imperialFiefLocationId) {
    return locationControlVictoryPoints + getExpectedImperialFiefBonusVictoryPoints(gameState);
  }
  return locationControlVictoryPoints;
}

function getBestOpenConflictValue(
  gameState: ConflictLocationGameState,
  additionalFieldId: string | undefined,
  getPickValue: (locationId: string) => number,
) {
  if (gameState.conflict) {
    return 0;
  }

  const pickableLocationIds = getPickableConflictLocationIds(gameState, additionalFieldId);
  if (pickableLocationIds.length < 1) {
    return 0;
  }

  const protectedLocationsValue = gameState.playerLocations.reduce(
    (sum, location) => sum + getOwnLocationThreat(location, gameState),
    0,
  );
  const openConflictValues = pickableLocationIds.map((locationId) => protectedLocationsValue + getPickValue(locationId));

  return Math.max(0, ...openConflictValues);
}

function getOwnLocationThreat(location: OwnedLocation, gameState: ConflictLocationGameState) {
  const isEnemyAgentOnLocation = gameState.enemyAgentsOnFields.some((x) => x.fieldId === location.locationId);

  const ownLocationThreatWithoutEnemyAgentShare = 0.5;

  const threatShare = isEnemyAgentOnLocation ? 1 : ownLocationThreatWithoutEnemyAgentShare;
  const victoryPoints = getExpectedLocationVictoryPoints(location.locationId, gameState);
  return threatShare * victoryPoints * getOwnLocationLossRisk(location, gameState);
}

// Relative to an unshielded location, so shielded ones count less depending on their additional defending troops.
function getOwnLocationLossRisk(location: OwnedLocation, gameState: ConflictLocationGameState) {
  const unshieldedTakeoverEase = getLocationTakeoverEase(gameState.gameSettings.ownedLocationDefendingTroops);
  return getLocationTakeoverEase(getLocationDefendingTroops(location, gameState)) / unshieldedTakeoverEase;
}

function getLocationDefendingTroops(location: OwnedLocation, gameState: ConflictLocationGameState) {
  return location.isShielded
    ? gameState.gameSettings.shieldedLocationDefendingTroops
    : gameState.gameSettings.ownedLocationDefendingTroops;
}

function getLocationTakeoverEase(defendingTroops: number) {
  return 1 / (1 + defendingTroops);
}
