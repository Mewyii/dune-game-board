import { PlayerFactionScoreType, PlayerScore } from 'src/app/services/player-score-manager.service';
import { ActiveFactionType, activeFactionTypes } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { playerAllianceIsContested, playerCanGetAllianceThisTurn } from './ai-goals';

export function getMostDesiredFactionScoreType(
  playerId: number,
  playerScores: PlayerScore[],
  influenceGainAmount: number,
  factionAllianceTreshold: number,
  maxFactionInfluence: number,
  exclusions?: PlayerFactionScoreType[],
): PlayerFactionScoreType | undefined {
  const playerScore = playerScores.find((x) => x.playerId === playerId);
  if (!playerScore) {
    return;
  }

  const enemyScores = playerScores.filter((x) => x.playerId !== playerId);

  const factionDesires = {
    emperor: 0,
    guild: 0,
    bene: 0,
    fremen: 0,
  };

  for (const factionType of activeFactionTypes) {
    if (!exclusions?.includes(factionType)) {
      const playerFactionScore = playerScore[factionType];
      if (playerFactionScore < maxFactionInfluence) {
        factionDesires[factionType] += 1;

        if (playerFactionScore >= factionAllianceTreshold) {
          if (
            enemyScores.some(
              (x) =>
                x[factionType] > playerFactionScore &&
                x[factionType] < maxFactionInfluence &&
                playerFactionScore + influenceGainAmount === x[factionType],
            )
          ) {
            factionDesires[factionType] += 5;
          }
          if (
            enemyScores.some(
              (x) =>
                x[factionType] >= playerFactionScore &&
                x[factionType] < maxFactionInfluence &&
                playerFactionScore + influenceGainAmount > x[factionType],
            )
          ) {
            factionDesires[factionType] += 10;
          }
        } else if (playerFactionScore < factionAllianceTreshold) {
          factionDesires[factionType] += 1 + playerFactionScore + influenceGainAmount;

          if (enemyScores.some((x) => x[factionType] >= factionAllianceTreshold)) {
            factionDesires[factionType] -= 1;
          }
          if (playerFactionScore + influenceGainAmount > factionAllianceTreshold) {
            factionDesires[factionType] += 5;
          }
        }
      }
    }
  }

  let mostDesiredFaction: PlayerFactionScoreType | undefined = undefined;
  let highestFactionValue = -1;
  for (const [faction, value] of Object.entries(factionDesires)) {
    if (value > highestFactionValue || (value === highestFactionValue && Math.random() > 0.66)) {
      highestFactionValue = value;
      mostDesiredFaction = faction as ActiveFactionType;
    }
  }

  return mostDesiredFaction;
}

export function getCheapestFactionInfluenceReduction(
  player: Player,
  gameState: GameState,
): PlayerFactionScoreType | undefined {
  const reducibleFactions = activeFactionTypes.filter((faction) => gameState.playerScore[faction] > 0);

  return [...reducibleFactions].sort(
    (first, second) =>
      getFactionInfluenceReductionValue(player, gameState, second) -
        getFactionInfluenceReductionValue(player, gameState, first) ||
      gameState.playerScore[first] - gameState.playerScore[second],
  )[0];
}

export function getFactionInfluenceChoiceReductionValue(player: Player, gameState: GameState): number {
  const cheapestFaction = getCheapestFactionInfluenceReduction(player, gameState);

  return cheapestFaction ? getFactionInfluenceReductionValue(player, gameState, cheapestFaction) : 0;
}

export function getFactionInfluenceReductionValue(
  player: Player,
  gameState: GameState,
  faction: PlayerFactionScoreType,
): number {
  const influence = gameState.playerScore[faction];
  if (influence <= 0) {
    return 0;
  }

  const allianceThreshold = gameState.gameSettings.factionInfluenceAllianceTreshold;
  const maxInfluence = gameState.gameSettings.factionInfluenceMaxScore;
  const enemyCanReachAlliance = gameState.enemyScore.some((enemy) => enemy[faction] >= allianceThreshold);
  if (influence >= maxInfluence && !enemyCanReachAlliance) {
    return 0;
  }

  const isFarFromAlliance = influence < allianceThreshold - 1;
  if (isFarFromAlliance) {
    return -1;
  }

  const isAllianceContested =
    playerAllianceIsContested(gameState, faction) || playerCanGetAllianceThisTurn(player, gameState, faction);
  return isAllianceContested ? -4 : -3;
}
