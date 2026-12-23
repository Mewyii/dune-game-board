// The previous player of the starting player is the last one in turn order.
export function getPreviousPlayerIdInTurnOrder(playerIds: number[], playerId: number) {
  const playerIdsInTurnOrder = getPlayerIdsInTurnOrder(playerIds, playerId);
  return playerIdsInTurnOrder[playerIdsInTurnOrder.length - 1];
}

function getPlayerIdsInTurnOrder(playerIds: number[], startingPlayerId: number) {
  const sortedPlayerIds = [...playerIds].sort((a, b) => a - b);
  const startingPlayerIndex = Math.max(0, sortedPlayerIds.indexOf(startingPlayerId));
  return [...sortedPlayerIds.slice(startingPlayerIndex), ...sortedPlayerIds.slice(0, startingPlayerIndex)];
}
