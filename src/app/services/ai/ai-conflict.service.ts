import { Injectable, inject } from '@angular/core';
import { maxBy } from 'lodash';
import {
  getConflictLocationPickValue,
  getEnemyCombatStrengthPotentialAgainstPlayer,
  getOwnLocationsProtectionValue,
  getPlayerCombatStrengthPotential,
  getPlayerCombatStrengthPotentialAgainstEnemy,
} from 'src/app/helpers/ai';
import {
  getPlayerCombatStrength,
  getPlayerGarrisonStrength,
  getTrashableDreadnoughtsAfterCombatWin,
} from 'src/app/helpers/combat';
import { getFlattenedEffectRewardArray, playerCanPayCosts } from 'src/app/helpers/rewards';
import { EffectReward } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { IntrigueDeckCard } from 'src/app/types/intrigue';
import { Player } from 'src/app/types/player';
import { PlayerCombatUnits } from '../combat-manager.service';
import { ConflictDeckCard } from '../conflicts.service';
import { AIEffectEvaluationService } from './ai.effect-evaluation.service';

@Injectable({
  providedIn: 'root',
})
export class AIConflictService {
  private aiEffectEvaluationService = inject(AIEffectEvaluationService);

  getAddAdditionalUnitsToCombatDecision(
    playerCombatUnits: PlayerCombatUnits,
    gameState: GameState,
  ): 'none' | 'all' | number {
    const decision = this.getAddUnitsDecisionForCombatPlaces(playerCombatUnits, gameState);

    // A single troop is enough to open the conflict at a location of choice and keep the own locations safe.
    const canOpenConflict = !gameState.conflict && playerCombatUnits.troopsInGarrison > 0;
    if (decision === 'none' && canOpenConflict && getOwnLocationsProtectionValue(gameState) > 0) {
      return gameState.gameSettings.troopCombatStrength;
    }
    return decision;
  }

  // Strong players pick the most rewarding conflict, weak ones the least rewarding to make it less attractive for others.
  // Either way they prefer fighting far from their own locations and close to enemy ones.
  getConflictToPick(pickableConflicts: ConflictDeckCard[], player: Player, gameState: GameState) {
    const playerTotalStrength = getPlayerTotalCombatStrength(gameState.playerCombatUnits, gameState);
    const highestEnemyGarrisonStrength = Math.max(
      0,
      ...gameState.enemyCombatUnits.map((x) => getPlayerGarrisonStrength(x, gameState)),
    );
    const isStrongestInCombat = playerTotalStrength >= highestEnemyGarrisonStrength;
    const locationEvaluation = this.aiEffectEvaluationService.getRewardEffectEvaluation('victory-point', player, gameState);

    const getConflictPickScore = (conflict: ConflictDeckCard) => {
      const rewardEvaluation = this.aiEffectEvaluationService.getRewardArrayEvaluationForTurnState(
        conflict.rewards[0],
        player,
        gameState,
      );
      const rewardScore = isStrongestInCombat ? rewardEvaluation : -rewardEvaluation;
      const locationScore = conflict.boardSpaceId
        ? locationEvaluation * getConflictLocationPickValue(conflict.boardSpaceId, gameState)
        : 0;
      return rewardScore + locationScore;
    };

    return maxBy(pickableConflicts, getConflictPickScore);
  }

  private getAddUnitsDecisionForCombatPlaces(
    playerCombatUnits: PlayerCombatUnits,
    gameState: GameState,
  ): 'none' | 'all' | number {
    if (!playerCombatUnits || !gameState.enemyCombatUnits) {
      return 'none';
    }

    const playerCombatStrength = getPlayerCombatStrength(playerCombatUnits, gameState);
    const playerGarrisonStrength = getPlayerGarrisonStrength(playerCombatUnits, gameState);

    const enemyCombatScores = gameState.enemyCombatUnits.map((x) => ({
      ...x,
      combatStrength: getPlayerCombatStrength(x, gameState),
    }));
    enemyCombatScores.sort((a, b) => b.combatStrength - a.combatStrength);
    const highestEnemyCombatScore = enemyCombatScores[0];

    if (isCombatStatementPromising(playerCombatUnits, gameState)) {
      return 'all';
    }

    const combatPowerSurplus = playerCombatStrength - highestEnemyCombatScore.combatStrength;
    // Leading by at least one troop forces challengers to commit more than a single troop to overtake.
    const deterringLead = gameState.gameSettings.troopCombatStrength;

    if (combatPowerSurplus > 0) {
      const enemyAgentsAvailable = gameState.enemyAgentsAvailable.filter(
        (x) => x.playerId === highestEnemyCombatScore.playerId,
      ).length;
      const enemyIntrigueCount =
        gameState.enemyIntrigueCounts.find((x) => x.playerId === highestEnemyCombatScore.playerId)?.intrigueCount ?? 0;

      const enemyCombatStrengthPotentialAgainstPlayer = getEnemyCombatStrengthPotentialAgainstPlayer(
        playerCombatUnits,
        highestEnemyCombatScore,
        enemyAgentsAvailable,
        enemyIntrigueCount,
        gameState,
      );

      if (enemyCombatStrengthPotentialAgainstPlayer < 0) {
        return 'none';
      }

      const strengthNeededToStayAhead = enemyCombatStrengthPotentialAgainstPlayer + deterringLead;
      if (playerGarrisonStrength >= strengthNeededToStayAhead) {
        return strengthNeededToStayAhead;
      } else {
        return 'all';
      }
    } else {
      const playerCombatStrengthPotentialAgainstEnemy = getPlayerCombatStrengthPotentialAgainstEnemy(
        playerCombatUnits,
        gameState.playerAgentsAvailable + 1,
        gameState.playerIntrigueCount,
        highestEnemyCombatScore,
        gameState,
      );

      const enemyGarrisonStrength = getPlayerGarrisonStrength(highestEnemyCombatScore, gameState);

      if (playerCombatStrengthPotentialAgainstEnemy < 1) {
        return getLowerCombatPlaceDecision(playerCombatUnits, enemyCombatScores, gameState);
      } else if (playerCombatStrengthPotentialAgainstEnemy > enemyGarrisonStrength) {
        const strengthNeededToTakeTheLead = Math.abs(combatPowerSurplus) + deterringLead;
        return strengthNeededToTakeTheLead;
      } else {
        return 'all';
      }
    }
  }

  // Dreadnoughts sit out a round after combat. Only a won combat makes up for that, either by deciding the fight
  // or by trashing them for a victory point on an owned location.
  getDreadnoughtsToDeployAmount(
    playerCombatUnits: PlayerCombatUnits,
    plannedTroops: number,
    addableDreadnoughts: number,
    gameState: GameState,
  ) {
    if (addableDreadnoughts < 1) {
      return 0;
    }

    const isWinLikelyWithDreadnoughts = isCombatWinLikely(playerCombatUnits, plannedTroops, addableDreadnoughts, gameState);
    if (!isWinLikelyWithDreadnoughts) {
      return 0;
    }

    const isWinLikelyWithoutDreadnoughts = isCombatWinLikely(playerCombatUnits, plannedTroops, 0, gameState);
    if (!isWinLikelyWithoutDreadnoughts) {
      return addableDreadnoughts;
    }

    const trashableDreadnoughts = Math.max(
      0,
      getTrashableDreadnoughtsAfterCombatWin(gameState) - playerCombatUnits.shipsInCombat,
    );
    return Math.min(addableDreadnoughts, trashableDreadnoughts);
  }

  getPlayableCombatIntrigues(player: Player, gameState: GameState, playerCombatIntrigues: IntrigueDeckCard[]) {
    const playableIntriguesWithSwords: { intrigue: IntrigueDeckCard; addedScore: number }[] = [];
    const playableIntriguesWithoutSwords: { intrigue: IntrigueDeckCard; subtractedScore: number }[] = [];

    let trackedCosts: EffectReward[] = [];
    for (const intrigue of playerCombatIntrigues) {
      if (intrigue.structuredCombatEffects) {
        const result = this.aiEffectEvaluationService.getStructuredEffectsRewardsAndCosts(
          intrigue.structuredCombatEffects,
          player,
          gameState,
        );

        const combinedCosts = getFlattenedEffectRewardArray([...trackedCosts, ...result.costs]);
        if (playerCanPayCosts(combinedCosts, player, gameState)) {
          const addedSwordAmount = result.rewards.find((x) => x.type === 'sword');
          if (addedSwordAmount) {
            trackedCosts = combinedCosts;
            playableIntriguesWithSwords.push({ intrigue, addedScore: addedSwordAmount.amount ?? 1 });
          } else {
            const subtractedSwordAmount = result.costs.find((x) => x.type === 'sword');
            playableIntriguesWithoutSwords.push({ intrigue, subtractedScore: subtractedSwordAmount?.amount ?? 1 });
          }
        }
      }
    }
    return { playableIntriguesWithSwords, playableIntriguesWithoutSwords };
  }
}

const EARLY_ROUND_MAX_PLACED_AGENTS_PER_ENEMY = 1;
const COMBAT_STATEMENT_MIN_STRENGTH_RATIO_TO_STRONGEST_ENEMY = 0.8;
// Enemies rarely commit everything they could, so only a share of their potential is expected to reach the combat.
const EXPECTED_ENEMY_POTENTIAL_SHARE = 0.75;
const SECOND_PLACE_INDEX = 1;
const THIRD_PLACE_INDEX = 2;
const THIRD_PLACE_MAX_TROOPS = 1;
const THIRD_PLACE_MIN_TROOPS_IN_GARRISON = 3;

// Deploying the maximum early in a round signals strength and pushes enemies towards alternative moves.
function isCombatStatementPromising(playerCombatUnits: PlayerCombatUnits, gameState: GameState) {
  const enemyCount = gameState.enemyCombatUnits.length;
  const isEarlyInRound = gameState.enemyAgentsOnFields.length <= enemyCount * EARLY_ROUND_MAX_PLACED_AGENTS_PER_ENEMY;
  const canDeployMaximumTroops = playerCombatUnits.troopsInGarrison >= gameState.gameSettings.combatMaxDeployableUnits;
  if (!isEarlyInRound || !canDeployMaximumTroops) {
    return false;
  }

  const playerTotalStrength = getPlayerTotalCombatStrength(playerCombatUnits, gameState);
  const strongestEnemyTotalStrength = Math.max(
    ...gameState.enemyCombatUnits.map((enemy) => getPlayerTotalCombatStrength(enemy, gameState)),
  );
  return playerTotalStrength >= COMBAT_STATEMENT_MIN_STRENGTH_RATIO_TO_STRONGEST_ENEMY * strongestEnemyTotalStrength;
}

// If the first place is out of reach, the second place is still worth fighting for.
// The third place is a nice trade for a spare troop, but not worth weakening the garrison for.
function getLowerCombatPlaceDecision(
  playerCombatUnits: PlayerCombatUnits,
  enemyCombatScoresDescending: { combatStrength: number }[],
  gameState: GameState,
): 'none' | number {
  const playerCombatStrength = getPlayerCombatStrength(playerCombatUnits, gameState);
  const enemyCombatStrengths = enemyCombatScoresDescending.map((x) => x.combatStrength);
  const troopStrength = gameState.gameSettings.troopCombatStrength;
  const troopGarrisonStrength = playerCombatUnits.troopsInGarrison * troopStrength;

  const strengthNeededForSecondPlace = getStrengthNeededForCombatPlace(
    SECOND_PLACE_INDEX,
    playerCombatStrength,
    enemyCombatStrengths,
  );
  const isSecondPlaceAlreadyHeld = strengthNeededForSecondPlace === 0;
  if (isSecondPlaceAlreadyHeld) {
    return 'none';
  }

  const isSecondPlaceReachable = strengthNeededForSecondPlace <= troopGarrisonStrength;
  if (hasConflictRewardForPlace(SECOND_PLACE_INDEX, gameState) && isSecondPlaceReachable) {
    return strengthNeededForSecondPlace;
  }

  const strengthNeededForThirdPlace = getStrengthNeededForCombatPlace(
    THIRD_PLACE_INDEX,
    playerCombatStrength,
    enemyCombatStrengths,
  );
  const isThirdPlaceCheap =
    strengthNeededForThirdPlace > 0 && strengthNeededForThirdPlace <= THIRD_PLACE_MAX_TROOPS * troopStrength;
  const hasSpareTroops = playerCombatUnits.troopsInGarrison >= THIRD_PLACE_MIN_TROOPS_IN_GARRISON;
  if (hasConflictRewardForPlace(THIRD_PLACE_INDEX, gameState) && isThirdPlaceCheap && hasSpareTroops) {
    return strengthNeededForThirdPlace;
  }

  return 'none';
}

function getStrengthNeededForCombatPlace(
  placeIndex: number,
  playerCombatStrength: number,
  enemyCombatStrengthsDescending: number[],
) {
  // Ties drop to the lower place, so the enemy currently holding the place has to be exceeded.
  const enemyStrengthHoldingPlace = enemyCombatStrengthsDescending[placeIndex] ?? 0;
  return Math.max(0, enemyStrengthHoldingPlace + 1 - playerCombatStrength);
}

function hasConflictRewardForPlace(placeIndex: number, gameState: GameState) {
  const placeRewards = gameState.conflict?.rewards[placeIndex];
  return !!placeRewards && placeRewards.length > 0;
}

function isCombatWinLikely(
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

function getExpectedEnemyFinalCombatStrength(enemyCombatUnits: PlayerCombatUnits, gameState: GameState) {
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

function getPlayerTotalCombatStrength(combatUnits: PlayerCombatUnits, gameState: GameState) {
  return getPlayerCombatStrength(combatUnits, gameState) + getPlayerGarrisonStrength(combatUnits, gameState);
}
