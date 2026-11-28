export type HandView = 'own' | 'active';

/**
 * Without a session (`playerIdsOnThisDevice` is undefined) the hand always follows the active player.
 * In a session, players keep seeing their own hand during the turns of others, unless they switch to the active player.
 */
export function getShownHandPlayerId(
  activePlayerId: number,
  playerIdsOnThisDevice: number[] | undefined,
  handView: HandView,
) {
  if (!playerIdsOnThisDevice || playerIdsOnThisDevice.includes(activePlayerId)) {
    return activePlayerId;
  }

  const ownPlayerId = playerIdsOnThisDevice[0];
  if (handView === 'active' || ownPlayerId === undefined) {
    return activePlayerId;
  }
  return ownPlayerId;
}

export function canSwitchHandView(activePlayerId: number, playerIdsOnThisDevice: number[] | undefined) {
  if (!playerIdsOnThisDevice || playerIdsOnThisDevice.length === 0) {
    return false;
  }
  return !playerIdsOnThisDevice.includes(activePlayerId);
}
