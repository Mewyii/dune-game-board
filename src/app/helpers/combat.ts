import { GameState } from 'src/app/types/ai';
import { PlayerCombatUnits } from '../services/combat-manager.service';

export function getPlayerCombatStrength(player: PlayerCombatUnits, gamestate: Pick<GameState, 'gameSettings'>) {
  if (player.troopsInCombat < 1 && player.shipsInCombat < 1) {
    return 0;
  }
  return (
    player.troopsInCombat * gamestate.gameSettings.troopCombatStrength +
    player.shipsInCombat * gamestate.gameSettings.dreadnoughtCombatStrength +
    player.additionalCombatPower
  );
}

export function getPlayerGarrisonStrength(player: PlayerCombatUnits, gamestate: GameState) {
  return (
    player.troopsInGarrison * gamestate.gameSettings.troopCombatStrength +
    player.shipsInGarrison * gamestate.gameSettings.dreadnoughtCombatStrength
  );
}

export function getPlayerCombatRank(player: PlayerCombatUnits, enemies: PlayerCombatUnits[], gameState: GameState) {
  const playerCombatScore = getPlayerCombatStrength(player, gameState);

  const sortedEnemyCombatScores = enemies.map((x) => getPlayerCombatStrength(x, gameState)).sort((a, b) => b - a);

  const currentCombatRank = sortedEnemyCombatScores.filter((x) => x >= playerCombatScore).length + 1;
  const gapToBetterRank = sortedEnemyCombatScores[currentCombatRank - 2] - playerCombatScore || 0;
  const gapToWorseRank = playerCombatScore - sortedEnemyCombatScores[currentCombatRank - 1] || 0;

  return {
    currentCombatRank,
    isFirst: currentCombatRank === 1,
    isLast: currentCombatRank === sortedEnemyCombatScores.length + 1,
    gapToBetterRank,
    gapToWorseRank,
  };
}

// The combat winner trashes dreadnoughts for a victory point and a shield, so each one needs an unshielded owned location.
// Winning a conflict about a location not yet owned adds such an unshielded location.
export function getTrashableDreadnoughtsAfterCombatWin(gameState: Pick<GameState, 'conflict' | 'playerLocations'>) {
  const unshieldedPlayerLocations = gameState.playerLocations.filter((x) => !x.isShielded).length;

  const conflict = gameState.conflict;
  const isConflictRewardingLocationControl = !!conflict?.rewards[0]?.some((x) => x.type === 'location-control');
  const isConflictLocationOwnedByPlayer = gameState.playerLocations.some((x) => x.locationId === conflict?.boardSpaceId);
  const isWinningNewLocation =
    isConflictRewardingLocationControl && !!conflict?.boardSpaceId && !isConflictLocationOwnedByPlayer;

  return unshieldedPlayerLocations + (isWinningNewLocation ? 1 : 0);
}

export function getPlayerdreadnoughtCount(combatUnits: PlayerCombatUnits) {
  return combatUnits.shipsInGarrison + combatUnits.shipsInCombat + combatUnits.shipsInTimeout;
}
