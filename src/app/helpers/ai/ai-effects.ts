import { clamp } from 'lodash';
import { GameState, SwordsWithCards } from 'src/app/types/ai';
import { PlayerCombatUnits } from '../../services/combat-manager.service';
import { getPlayerCombatStrength, getPlayerGarrisonStrength } from '../combat';

export function getParticipateInCombatDesire(gameState: GameState) {
  let desire = 0.0;
  if (getPlayerCombatStrength(gameState.playerCombatUnits, gameState) > 0) {
    desire += 0.05 * gameState.playerCombatUnits.troopsInGarrison;
    return desire;
  } else {
    if (gameState.playerCombatUnits.troopsInGarrison > 0) {
      desire += 0.2;
    }
    desire += 0.066 * gameState.playerCombatUnits.troopsInGarrison;
    desire += 0.1 * (1 - gameState.playerAgentsAvailable);
    desire += 0.025 * gameState.playerHandCardsRewards.sword;
    desire += 0.005 * gameState.playerCardsRewards.sword;
    desire += 0.04 * gameState.playerTechTilesRewards.sword;
    desire += 0.01 * gameState.playerCombatIntrigueCount;

    for (const enemy of gameState.enemyCombatUnits) {
      const enemyCombatStrength = getPlayerCombatStrength(enemy, gameState);
      if (enemyCombatStrength > 0) {
        desire -= 0.15 + 0.01 * getPlayerCombatStrength(enemy, gameState);
      } else {
        const enemyAgentCount = gameState.enemyAgentsAvailable.filter((x) => x.playerId === enemy.playerId).length;
        desire += 0.15 * (2 - enemyAgentCount);
      }
    }
  }

  return clamp(desire, 0.0, 1.0);
}

export function getWinCombatDesire(gameState: GameState) {
  let desire = 0.1;

  desire +=
    (0.1 / gameState.gameSettings.troopCombatStrength) * getPlayerGarrisonStrength(gameState.playerCombatUnits, gameState);
  desire += 0.05 * gameState.playerAgentsAvailable;
  desire += 0.015 * gameState.playerHandCardsRewards.sword;
  desire += 0.0025 * gameState.playerCardsRewards.sword;
  desire += 0.02 * gameState.playerTechTilesRewards.sword;
  desire += 0.03 * gameState.playerCombatIntrigueCount;

  const playerCombatScore = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);
  const enemyCombatScores = gameState.enemyCombatUnits.map((x) => ({
    ...x,
    combatStrength: getPlayerCombatStrength(x, gameState),
  }));
  enemyCombatScores.sort((a, b) => b.combatStrength - a.combatStrength);
  const highestEnemyCombatScore = enemyCombatScores[0];

  if (playerCombatScore > highestEnemyCombatScore.combatStrength) {
    const enemyAgentsAvailable = gameState.enemyAgentsAvailable.filter(
      (x) => x.playerId === highestEnemyCombatScore.playerId,
    ).length;
    const enemyIntrigueCount =
      gameState.enemyIntrigueCounts.find((x) => x.playerId === highestEnemyCombatScore.playerId)?.intrigueCount ?? 0;

    if (
      getEnemyCombatStrengthPotentialAgainstPlayer(
        gameState.playerCombatUnits,
        highestEnemyCombatScore,
        enemyAgentsAvailable,
        enemyIntrigueCount,
        gameState,
      ) > 1
    ) {
      desire += 0.3;
    } else {
      desire -= 0.3;
    }
  } else {
    let unbeatableEnemyCount = 0;
    for (const enemyCombatScore of enemyCombatScores) {
      desire += (0.04 / gameState.gameSettings.troopCombatStrength) * enemyCombatScore.combatStrength;

      const enemyAgentsAvailable = gameState.enemyAgentsAvailable.filter(
        (x) => x.playerId === enemyCombatScore.playerId,
      ).length;

      if (
        getPlayerCombatStrengthPotentialAgainstEnemy(
          gameState.playerCombatUnits,
          gameState.playerAgentsAvailable,
          gameState.playerIntrigueCount,
          enemyCombatScore,
          gameState,
        ) < 1
      ) {
        unbeatableEnemyCount++;
      } else {
        desire += 0.05 * (2.5 - enemyAgentsAvailable);
        desire -=
          (0.01 / gameState.gameSettings.troopCombatStrength) * getPlayerGarrisonStrength(enemyCombatScore, gameState);
      }
    }

    const unbeabatleEnemiesWinDesirePenalty = 0.5;
    // Normalized to the enemy count, as a single unbeatable enemy still leaves the second place open in larger games.
    desire -= (unbeabatleEnemiesWinDesirePenalty * unbeatableEnemyCount) / enemyCombatScores.length;
  }

  return clamp(desire, 0.0, 1.0);
}

export function getEnemyCombatStrengthPotentialAgainstPlayer(
  playerCombatUnits: PlayerCombatUnits,
  enemyCombatUnits: PlayerCombatUnits,
  enemyAgentsAvailable: number,
  enemyIntrigueCount: number,
  gameState: GameState,
) {
  const playerCombatPower = getPlayerCombatStrength(playerCombatUnits, gameState);
  const enemyCombatPower = getPlayerCombatStrength(enemyCombatUnits, gameState);

  const enemyCombatStrengthPotential = getPlayerCombatStrengthPotential(
    enemyCombatUnits,
    enemyAgentsAvailable,
    enemyIntrigueCount,
    gameState,
  );

  return enemyCombatPower + enemyCombatStrengthPotential - playerCombatPower;
}

export function getPlayerCombatStrengthPotentialAgainstEnemy(
  player: PlayerCombatUnits,
  playerAgentsAvailable: number,
  playerIntrigueCount: number,
  enemy: PlayerCombatUnits,
  gameState: GameState,
) {
  return getEnemyCombatStrengthPotentialAgainstPlayer(enemy, player, playerAgentsAvailable, playerIntrigueCount, gameState);
}

export function getPlayerCombatStrengthPotential(
  playerCombatUnits: PlayerCombatUnits,
  playerAgentsAvailable: number,
  playerIntrigueCount: number,
  gameState: GameState,
) {
  const playerGarrisonStrength = getPlayerGarrisonStrength(playerCombatUnits, gameState);
  const maxAddableTroopCombatStrengthPerTurn =
    gameState.gameSettings.combatMaxDeployableUnits * gameState.gameSettings.troopCombatStrength;
  const maxAddableTroopCombatStrengthTotal = maxAddableTroopCombatStrengthPerTurn * playerAgentsAvailable;
  const troopCombatStrengthPotential =
    playerGarrisonStrength > maxAddableTroopCombatStrengthTotal
      ? maxAddableTroopCombatStrengthTotal
      : playerGarrisonStrength;

  const expectedUnknownSwordsPerAdditionalAgent = 0.5;

  const knownCardSwordPotential = getCardSwordPotential(getKnownCardSwords(playerCombatUnits.playerId, gameState));
  const unknownCardSwordPotential = expectedUnknownSwordsPerAdditionalAgent * Math.max(0, playerAgentsAvailable - 1);

  return (
    troopCombatStrengthPotential +
    knownCardSwordPotential +
    unknownCardSwordPotential +
    1.0 * playerIntrigueCount +
    0.25 * (gameState.currentRound - 1)
  );
}

export function getAvoidCombatTiesModifier(gameState: GameState) {
  const playerCombatStrength = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);
  if (playerCombatStrength < 1) {
    return 0;
  }

  const playerIsTiedToEnemy = gameState.enemyCombatUnits.some(
    (x) => getPlayerCombatStrength(x, gameState) === playerCombatStrength,
  );
  if (playerIsTiedToEnemy) {
    return 0.5 - 0.2 * gameState.playerAgentsAvailable;
  } else {
    return 0;
  }
}

function getKnownCardSwords(playerId: number, gameState: GameState): SwordsWithCards {
  if (playerId === gameState.playerCombatUnits.playerId) {
    return {
      handCards: gameState.playerHandCardsRewards.sword,
      cards: gameState.playerCardsRewards.sword,
      techTiles: gameState.playerTechTilesRewards.sword,
    };
  }

  const estimatedEnemySwords = gameState.aiEstimatedEnemySwordsOnCards.find((x) => x.playerId === playerId);
  return estimatedEnemySwords ?? { handCards: 0, cards: 0, techTiles: 0 };
}

function getCardSwordPotential(cardSwords: SwordsWithCards) {
  return 0.5 * cardSwords.handCards + 0.025 * cardSwords.cards + 0.3 * cardSwords.techTiles;
}
