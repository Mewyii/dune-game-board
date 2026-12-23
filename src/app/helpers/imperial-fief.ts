export function getPlayerIdsInTurnOrder(playerIds: number[], startingPlayerId: number) {
  const sortedPlayerIds = [...playerIds].sort((a, b) => a - b);
  const startingPlayerIndex = Math.max(0, sortedPlayerIds.indexOf(startingPlayerId));
  return [...sortedPlayerIds.slice(startingPlayerIndex), ...sortedPlayerIds.slice(0, startingPlayerIndex)];
}
