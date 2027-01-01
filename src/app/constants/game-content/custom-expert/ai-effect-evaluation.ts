import { cloneDeep } from 'lodash';
import {
  GameProgressCurvePoint,
  getCombatUnitsToRetreat,
  getEstimatedGameProgress,
  getExpectedImperialFiefBonusVictoryPoints,
  getFactionInfluenceChoiceReductionValue,
  getFactionInfluenceReductionValue,
  getOpenConflictLocationValue,
  getParticipateInCombatDesire,
  getPickableConflictLocationIds,
  getValueOnGameProgressCurve,
  getWinCombatDesire,
  isCombatWinLikely,
  noOneHasMoreInfluence,
  playerAllianceIsContested,
  playerCanGetAllianceThisTurn,
  playerHasUncontestedAlliance,
} from 'src/app/helpers/ai';
import { getPlayerCombatStrength, getPlayerdreadnoughtCount } from 'src/app/helpers/combat';
import { sum } from 'src/app/helpers/common';
import { getModifiedLocationTakeoverTroopCosts, getTechTileCostModifier } from 'src/app/helpers/game-modifiers';
import { getRewardArrayAIInfos } from 'src/app/helpers/rewards';
import { TechTileDeckCard } from 'src/app/services/tech-tiles.service';
import { ActionField, EffectRewardType } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { AIRewardEffectGameInterface } from '../../board-settings';

export function getRewardEffectEvaluation(
  rewardType: EffectRewardType,
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
): number {
  switch (rewardType) {
    case 'water':
      return (
        3.2 +
        0.025 * sum(gameState.accumulatedSpiceOnBoardSpaces.map((x) => x.amount)) +
        0.025 * gameState.playerTechTilesConversionCosts.water +
        0.015 * gameState.playerIntriguesConversionCosts.water -
        (player.hasMentat ? 0.05 : 0) -
        (player.hasCouncilSeat ? 0.05 : 0) -
        0.025 * getPlayerdreadnoughtCount(gameState.playerCombatUnits) -
        0.02 * (gameState.currentRound - 1) -
        0.02 * gameState.playerCardsRewards.water -
        0.02 * gameState.playerTechTilesRewards.water
      );
    case 'spice':
      return (
        2.4 +
        0.02 * gameState.playerTechTilesConversionCosts.spice +
        0.01 * gameState.playerIntriguesConversionCosts.spice -
        (player.hasMentat ? 0.1 : 0) -
        (player.hasCouncilSeat ? 0.1 : 0) -
        0.05 * getPlayerdreadnoughtCount(gameState.playerCombatUnits) -
        0.02 * (gameState.currentRound - 1) -
        0.015 * gameState.playerCardsRewards.spice -
        0.015 * gameState.playerTechTilesRewards.spice
      );
    case 'solari':
      return (
        1.2 +
        0.01 * gameState.playerTechTilesConversionCosts.solari +
        0.05 * gameState.playerIntriguesConversionCosts.solari -
        (player.hasMentat ? 0.15 : 0) -
        0.1 * getPlayerdreadnoughtCount(gameState.playerCombatUnits) -
        0.03 * (gameState.currentRound - 1) -
        0.01 * gameState.playerCardsRewards.solari -
        0.01 * gameState.playerTechTilesRewards.solari
      );
    case 'tech':
    case 'tech-or-solari':
      return (
        1.8 +
        0.025 * (gameState.currentRound - 1) -
        0.05 * gameState.playerCardsRewards.tech -
        0.05 * gameState.playerTechTilesRewards.tech
      );
    case 'troop':
      return (
        1.5 +
        0.015 * gameState.playerTechTilesConversionCosts['troop-trash'] +
        0.0075 * gameState.playerIntriguesConversionCosts['troop-trash'] -
        0.015 * gameState.playerCardsRewards.troop
      );
    case 'dreadnought':
      const maxDreadnoughts = game.settings.maxPlayerDreadnoughtCount;
      return getPlayerdreadnoughtCount(gameState.playerCombatUnits) < maxDreadnoughts
        ? 10 + 0.25 * (gameState.currentRound - 1)
        : 0;
    case 'card-draw':
      return (
        1.8 +
        0.1 * gameState.playerAgentsAvailable -
        0.075 * gameState.playerCardsBought +
        0.05 * gameState.playerCardsTrashed +
        0.033 * (7 - gameState.playerCardsFieldAccess.length) -
        0.01 * gameState.playerCardsRewards['card-draw']
      );
    case 'card-discard':
      return (
        -1.5 -
        0.05 * gameState.playerCardsBought -
        0.075 * gameState.playerCardsTrashed +
        0.01 * gameState.playerCardsRewards['card-draw']
      );
    case 'card-trash':
    case 'card-trash-from-hand':
    case 'card-trash-in-play':
    case 'focus':
      return (
        1.6 +
        0.2 * gameState.playerCardsBought -
        0.3 * gameState.playerCardsTrashed -
        0.02 * gameState.playerCardsRewards.focus -
        (gameState.isFinale ? 0.5 : 0)
      );
    case 'card-draw-or-destroy':
      return 2 + 0.05 * gameState.playerCardsBought + 0.05 * gameState.playerCardsTrashed;
    case 'intrigue':
      return 2 + 0.05 * (gameState.currentRound - 1) - 0.01 * gameState.playerCardsRewards.intrigue;
    case 'persuasion':
      return (
        2.3 -
        0.05 * (gameState.currentRound - 1) -
        (gameState.isFinale ? 0.5 : 0) -
        0.01 * gameState.playerCardsRewards['card-draw']
      );
    case 'foldspace':
      return (
        2.0 +
        0.15 * (7 - gameState.playerCardsFieldAccess.length) -
        0.05 * gameState.playerCardsBought -
        0.025 * gameState.playerCardsTrashed
      );
    case 'council-seat-small':
    case 'council-seat-large':
      if (player.hasCouncilSeat) {
        return 0;
      }

      const councilSeatValueCurve: GameProgressCurvePoint[] = [
        { progress: 0, value: 4.5 },
        { progress: 0.45, value: 7 },
        { progress: 1, value: 5 },
      ];

      return (
        getValueOnGameProgressCurve(getEstimatedGameProgress(gameState), councilSeatValueCurve) +
        getRewardEffectEvaluation('faction-influence-up-choice', player, gameState, game)
      );
    case 'agent':
      if (player.hasMentat) {
        return 0;
      }

      const swordmasterValueCurve: GameProgressCurvePoint[] = [
        { progress: 0, value: 20 },
        { progress: 0.75, value: 17 },
        { progress: 1, value: 8 },
      ];

      return getValueOnGameProgressCurve(getEstimatedGameProgress(gameState), swordmasterValueCurve);
    case 'spice-accumulation':
      return 0;
    case 'victory-point':
      return 7.5 + 1.75 * (gameState.currentRound - 1);
    case 'sword':
      return 1 + 0.05 * (gameState.currentRound - 1);
    case 'combat':
      return 1.5 + 0.125 * (gameState.currentRound - 1);
    case 'intrigue-trash':
      return -1.2;
    case 'intrigue-draw':
      return 0.25;
    case 'shipping':
      return 2.7 - 0.1 * gameState.playerResources.water - 0.1 * gameState.playerResources.spice;
    case 'faction-influence-up-choice':
      return 3.5 + 0.1 * (gameState.currentRound - 1);
    case 'faction-influence-up-emperor':
      const weHaveEmperorAllianceSecured = gameState.playerScore.emperor >= gameState.gameSettings.factionInfluenceMaxScore;
      if (weHaveEmperorAllianceSecured) {
        return 0;
      }

      const enemyHasEmperorAllianceSecured = gameState.enemyScore.some(
        (x) => x.emperor >= gameState.gameSettings.factionInfluenceMaxScore,
      );
      const ownEmperorScoreIsAboveAllianceTreshold =
        gameState.playerScore.emperor >= gameState.gameSettings.factionInfluenceAllianceTreshold;
      if (enemyHasEmperorAllianceSecured && ownEmperorScoreIsAboveAllianceTreshold) {
        return 0;
      }

      return (
        2.7 +
        0.05 * (gameState.currentRound - 1) -
        0.1 * gameState.playerScore.emperor -
        (playerHasUncontestedAlliance(gameState, 'emperor') ? 2 : 0)
      );
    case 'faction-influence-up-guild':
      const weHaveGuildAllianceSecured = gameState.playerScore.guild >= gameState.gameSettings.factionInfluenceMaxScore;
      if (weHaveGuildAllianceSecured) {
        return 0;
      }

      const enemyHasGuildAllianceSecured = gameState.enemyScore.some(
        (x) => x.guild >= gameState.gameSettings.factionInfluenceMaxScore,
      );
      const ownGuildScoreIsAboveAllianceTreshold =
        gameState.playerScore.guild >= gameState.gameSettings.factionInfluenceAllianceTreshold;
      if (enemyHasGuildAllianceSecured && ownGuildScoreIsAboveAllianceTreshold) {
        return 0;
      }

      return gameState.playerScore.guild < gameState.gameSettings.factionInfluenceMaxScore
        ? 2.7 +
            0.05 * (gameState.currentRound - 1) -
            0.1 * gameState.playerScore.guild -
            (playerHasUncontestedAlliance(gameState, 'guild') ? 2 : 0)
        : 0;
    case 'faction-influence-up-bene':
      const weHaveBeneAllianceSecured = gameState.playerScore.bene >= gameState.gameSettings.factionInfluenceMaxScore;
      if (weHaveBeneAllianceSecured) {
        return 0;
      }

      const enemyHasBeneAllianceSecured = gameState.enemyScore.some(
        (x) => x.bene >= gameState.gameSettings.factionInfluenceMaxScore,
      );
      const ownBeneScoreIsAboveAllianceTreshold =
        gameState.playerScore.bene >= gameState.gameSettings.factionInfluenceAllianceTreshold;
      if (enemyHasBeneAllianceSecured && ownBeneScoreIsAboveAllianceTreshold) {
        return 0;
      }

      return gameState.playerScore.bene < gameState.gameSettings.factionInfluenceMaxScore
        ? 2.7 +
            0.05 * (gameState.currentRound - 1) -
            0.1 * gameState.playerScore.bene -
            (playerHasUncontestedAlliance(gameState, 'bene') ? 2 : 0)
        : 0;
    case 'faction-influence-up-fremen':
      const weHaveFremenAllianceSecured = gameState.playerScore.fremen >= gameState.gameSettings.factionInfluenceMaxScore;
      if (weHaveFremenAllianceSecured) {
        return 0;
      }

      const enemyHasFremenAllianceSecured = gameState.enemyScore.some(
        (x) => x.fremen >= gameState.gameSettings.factionInfluenceMaxScore,
      );
      const ownFremenScoreIsAboveAllianceTreshold =
        gameState.playerScore.fremen >= gameState.gameSettings.factionInfluenceAllianceTreshold;
      if (enemyHasFremenAllianceSecured && ownFremenScoreIsAboveAllianceTreshold) {
        return 0;
      }

      return gameState.playerScore.fremen < gameState.gameSettings.factionInfluenceMaxScore
        ? 2.7 +
            0.05 * (gameState.currentRound - 1) -
            0.1 * gameState.playerScore.fremen -
            (playerHasUncontestedAlliance(gameState, 'fremen') ? 2 : 0)
        : 0;
    case 'faction-influence-up-twice-choice':
      return 7 + 0.2 * (gameState.currentRound - 1);
    case 'faction-influence-down-choice':
    case 'faction-influence-down-emperor':
    case 'faction-influence-down-guild':
    case 'faction-influence-down-bene':
    case 'faction-influence-down-fremen':
      return -2.5;
    case 'agent-lift':
      return 2.5 + 0.25 * (gameState.currentRound - 1);
    case 'signet':
      return gameState.playerLeader && gameState.playerLeader.signetTokenOrFieldMarkerValue
        ? gameState.playerLeader.signetTokenOrFieldMarkerValue(player, gameState)
        : 0.75;
    case 'signet-ring':
      if (gameState.playerLeader) {
        if (gameState.playerLeader.signetRingValue) {
          return gameState.playerLeader.signetRingValue(player, gameState);
        } else if (gameState.playerLeader.structuredSignetEffects) {
          return game.getStructuredEffectsEvaluation(gameState.playerLeader.structuredSignetEffects, player, gameState);
        }
      }
      return 3;
    case 'location-control':
      return 9 + 0.25 * (gameState.currentRound - 1);
    case 'location-control-choice':
      return 9 + 0.25 * (gameState.currentRound - 1);
    case 'shield-choice':
      return 3.5 - 0.1 * (gameState.currentRound - 1);
    case 'troop-trash':
      return -1.6 + 0.1 * (gameState.currentRound - 1);
    case 'trash-self':
      return -1.25;
    case 'troop-insert':
    case 'troop-insert-or-retreat':
    case 'troop-retreat':
      return 1.0 + 0.125 * (gameState.currentRound - 1);
    case 'dreadnought-insert':
    case 'dreadnought-insert-or-retreat':
      return getPlayerdreadnoughtCount(gameState.playerCombatUnits) > 0 ? 2 : 1;
    case 'dreadnought-retreat':
      return getPlayerdreadnoughtCount(gameState.playerCombatUnits) > 0 ? -1 : -2;
    case 'card-return-to-hand':
      return (
        2 +
        0.075 * gameState.playerCardsBought +
        0.05 * gameState.playerCardsTrashed +
        0.025 * (7 - gameState.playerCardsFieldAccess.length)
      );
    case 'tech-tile-trash':
      return -5 + (gameState.isFinale ? 1.0 : 0);
    case 'leader-health':
      return (
        2 -
        0.1 * (gameState.currentRound - 1) +
        0.05 * gameState.playerTechTilesConversionCosts['leader-health'] +
        0.05 * gameState.playerIntriguesConversionCosts['leader-health'] -
        0.1 * gameState.playerCardsRewards['leader-health'] -
        0.1 * gameState.playerTechTilesRewards['leader-health']
      );
    case 'leader-wound':
      return (
        -2 +
        0.1 * (gameState.currentRound - 1) +
        0.025 * gameState.playerCardsRewards['leader-health'] +
        0.025 * gameState.playerTechTilesRewards['leader-health']
      );
    default:
      return 0;
  }
}

export function getRewardEffectEvaluationForTurnState(
  rewardType: EffectRewardType,
  rewardAmount: number,
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
  targetBoardSpace?: ActionField,
  type: 'cost' | 'reward' = 'reward',
) {
  const hasPlacedAgents = gameState.playerAgentsOnFields.length > 0;
  const hasAgentsLeftToPlace = gameState.playerAgentsAvailable > 0;

  const value = getRewardEffectEvaluation(rewardType, player, gameState, game);

  switch (rewardType) {
    case 'water':
      const defaultWaterCosts = [3];

      const maxDefaultWaterCosts = Math.max(...defaultWaterCosts);
      const excessWater = gameState.playerResources.water - maxDefaultWaterCosts;
      if (excessWater > 0) {
        return value / (1 + excessWater);
      }

      return (
        value -
        0.2 * gameState.playerResources.water +
        0.25 * gameState.playerIntriguesConversionCosts.water +
        0.25 * gameState.playerTechTilesConversionCosts.water
      );
    case 'spice':
      const highCouncilSeatCosts = 5;

      const defaultSpiceCosts = [4];
      const targetSpiceCosts: number[] = [];

      if (!player.hasCouncilSeat) {
        targetSpiceCosts.push(highCouncilSeatCosts);
      }

      const maxSpiceCosts = Math.max(...defaultSpiceCosts, ...targetSpiceCosts);
      const currentSpice = gameState.playerResources.spice;
      const excessSpice = gameState.playerResources.spice - maxSpiceCosts;
      if (excessSpice > 0) {
        return value / (1 + excessSpice);
      }

      let spiceRewardModifier = 1;
      const maxTargetSpiceCosts = Math.max(...targetSpiceCosts);
      if (
        type !== 'cost' &&
        maxTargetSpiceCosts > 0 &&
        currentSpice < maxTargetSpiceCosts &&
        currentSpice + rewardAmount >= maxTargetSpiceCosts
      ) {
        const excessSpice = currentSpice + rewardAmount - maxTargetSpiceCosts;
        spiceRewardModifier += 0.5 / (1 + excessSpice * 0.1);
      }

      return (
        value * spiceRewardModifier -
        0.1 * gameState.playerResources.spice +
        0.25 * gameState.playerIntriguesConversionCosts.spice +
        0.25 * gameState.playerTechTilesConversionCosts.spice
      );
    case 'solari':
      return getSolariEvaluationForTurnState(player, gameState, game, value, rewardAmount, type);
    case 'tech':
      return getTechTileEvaluationForTurnState(player, gameState, game, value);
    case 'tech-or-solari':
      const techEvaluation = getTechTileEvaluationForTurnState(player, gameState, game, value);
      const solariValue = getRewardEffectEvaluation('solari', player, gameState, game);
      const solariEvaluation = getSolariEvaluationForTurnState(player, gameState, game, solariValue, rewardAmount, type);
      return Math.max(techEvaluation, solariEvaluation);
    case 'troop':
      const combatBoardSpace = targetBoardSpace?.rewards.some((x) => x.type === 'combat');
      return (
        (combatBoardSpace ? 1.125 : 1.0) * value +
        0.2 * (3 - gameState.playerCombatUnits.troopsInGarrison) +
        0.25 * gameState.playerIntriguesConversionCosts['troop-trash'] +
        0.25 * gameState.playerTechTilesConversionCosts['troop-trash']
      );
    case 'dreadnought':
      const combatField = targetBoardSpace?.rewards.some((x) => x.type === 'combat');
      const maxDreadnoughts = game.settings.maxPlayerDreadnoughtCount;

      const playerDreadnoughtCount = getPlayerdreadnoughtCount(gameState.playerCombatUnits);

      return playerDreadnoughtCount < maxDreadnoughts
        ? (combatField ? 1.5 : 1.0) * value +
            0.15 * gameState.playerCombatUnits.troopsInGarrison -
            0.5 * playerDreadnoughtCount
        : 0;
    case 'card-draw':
      if (player.turnState === 'reveal') {
        return -3;
      } else {
        const drawableCards =
          rewardAmount <= gameState.playerDeckCards.length ? rewardAmount : gameState.playerDeckCards.length;
        const efficiency = drawableCards / rewardAmount;

        const imperiumRowEvaluationModifier = gameState.aiPlayer?.gameStateEvaluations?.imperiumRowEvaluation ?? 0.5;

        const unaffordableImperiumRowBonus = canAffordAnyImperiumRowCard(gameState) ? 0 : 0.5;

        return (value * 2 * (0.4 + imperiumRowEvaluationModifier / 5) + unaffordableImperiumRowBonus) * efficiency;
      }
    case 'card-discard':
      return value + 0.025 * gameState.playerHandCards.length;
    case 'card-trash':
    case 'card-trash-from-hand':
    case 'card-trash-in-play':
    case 'focus':
      return gameState.playerDeckSizeTotal > 7 ? value : 0;
    case 'card-draw-or-destroy':
      return gameState.playerDeckCards.length > 0 || gameState.playerDeckSizeTotal > 7 ? value : 0;
    case 'intrigue':
      const maxIntrigues = game.settings.maxPlayerIntrigueCount;
      if (maxIntrigues && gameState.playerIntrigueCount >= maxIntrigues) {
        return 0.5;
      }

      return value - 0.25 * gameState.playerIntrigueCount;
    case 'persuasion':
      const imperiumRowEvaluationModifier = gameState.aiPlayer?.gameStateEvaluations?.imperiumRowEvaluation ?? 0.5;
      const unaffordableImperiumRowBonus = canAffordAnyImperiumRowCard(gameState) ? 0 : 1;

      return value * 2 * (0.25 + imperiumRowEvaluationModifier / 2) + unaffordableImperiumRowBonus;
    case 'foldspace':
      let importantFieldAccessValue = 0;
      if (!player.hasMentat) {
        if (gameState.playerResources.solari > 9 && !gameState.playerHandCardsFieldAccess.some((x) => x === 'landsraad')) {
          importantFieldAccessValue += 5;
        }
      }
      if (!player.hasCouncilSeat) {
        if (gameState.playerResources.spice > 5 && !gameState.playerHandCardsFieldAccess.some((x) => x === 'landsraad')) {
          importantFieldAccessValue += 5;
        }
      }

      return (
        (hasAgentsLeftToPlace ? value : 0.1 * value) +
        0.15 * (7 - gameState.playerHandCardsFieldAccess.length) +
        importantFieldAccessValue -
        0.075 * gameState.playerHandCards.length
      );
    case 'council-seat-small':
    case 'council-seat-large':
      return value;
    case 'agent':
      return value;
    case 'spice-accumulation':
      return value;
    case 'victory-point':
      return value;
    case 'sword':
      const playerCombatStrength = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);
      const playerCanSurpassEnemy = gameState.enemyCombatUnits
        .map((x) => getPlayerCombatStrength(x, gameState))
        .some(
          (enemyCombatStrength) =>
            enemyCombatStrength >= playerCombatStrength && enemyCombatStrength < playerCombatStrength + rewardAmount,
        );
      const playerIsInCombat =
        gameState.playerCombatUnits.troopsInCombat > 0 || gameState.playerCombatUnits.shipsInCombat > 0;

      if (gameState.currentRoundPhase !== 'combat') {
        return playerIsInCombat
          ? playerCanSurpassEnemy
            ? 1.25 * value
            : value
          : gameState.playerAgentsAvailable * 0.33 * value;
      } else {
        return playerIsInCombat ? (playerCanSurpassEnemy ? 1.5 * value : 0.5 * value) : 0;
      }
    case 'combat':
      if (gameState.playerTurnInfos?.canEnterCombat) {
        return -3;
      }
      const targetLocationId = targetBoardSpace?.ownerReward ? targetBoardSpace.title.en : undefined;
      const canUseCombat =
        !!gameState.conflict?.boardSpaceId || getPickableConflictLocationIds(gameState, targetLocationId).length > 0;
      if (!canUseCombat) {
        return -3;
      }

      const participateDesire = getParticipateInCombatDesire(gameState);
      const winDesire = getWinCombatDesire(gameState);
      const pickConflictBonus = !gameState.conflict ? 0.75 + 0.05 * (gameState.currentRound - 1) : 0;
      // Opening the conflict needs at least one deployable troop, but no chance to win.
      const openConflictLocationBonus =
        gameState.playerCombatUnits.troopsInGarrison > 0 ? getOpenConflictLocationValue(gameState, targetLocationId) : 0;
      const burnTroopsBonus =
        gameState.playerCombatUnits.troopsInGarrison > 7 ? gameState.playerCombatUnits.troopsInGarrison - 7 : 0;
      const conflictEvaluation = gameState.aiPlayer?.gameStateEvaluations?.conflictEvaluation ?? 1;
      return (
        2 * (2 * (winDesire > participateDesire ? winDesire : participateDesire)) * (2 * (0.25 + conflictEvaluation / 2)) +
        pickConflictBonus +
        openConflictLocationBonus +
        burnTroopsBonus
      );
    case 'intrigue-trash':
      return value;
    case 'intrigue-draw':
      return value + 2 * gameState.playerIntrigueStealAmount;
    case 'shipping':
      return value;
    case 'faction-influence-up-choice':
      return value;
    case 'faction-influence-up-emperor':
      if (value === 0) {
        return value;
      }

      return (
        value +
        0.15 * gameState.playerScore.emperor +
        (noOneHasMoreInfluence(player, gameState, 'emperor') ? 0.05 * gameState.currentRound : 0) +
        (playerCanGetAllianceThisTurn(player, gameState, 'emperor') ? 2 : 0) +
        (playerAllianceIsContested(gameState, 'emperor') ? 1 : 0) -
        (gameState.enemyScore.some((x) => x.emperor >= gameState.gameSettings.factionInfluenceMaxScore) ? 3 : 0)
      );
    case 'faction-influence-up-guild':
      if (value === 0) {
        return value;
      }

      return (
        value +
        0.15 * gameState.playerScore.guild +
        (noOneHasMoreInfluence(player, gameState, 'guild') ? 0.05 * gameState.currentRound : 0) +
        (playerCanGetAllianceThisTurn(player, gameState, 'guild') ? 1 : 0) +
        (playerAllianceIsContested(gameState, 'guild') ? 1 : 0) -
        (gameState.enemyScore.some((x) => x.guild >= gameState.gameSettings.factionInfluenceMaxScore) ? 3 : 0)
      );
    case 'faction-influence-up-bene':
      if (value === 0) {
        return value;
      }

      return (
        value +
        0.15 * gameState.playerScore.bene +
        (noOneHasMoreInfluence(player, gameState, 'bene') ? 0.05 * gameState.currentRound : 0) +
        (playerCanGetAllianceThisTurn(player, gameState, 'bene') ? 1 : 0) +
        (playerAllianceIsContested(gameState, 'bene') ? 1 : 0) -
        (gameState.enemyScore.some((x) => x.bene >= gameState.gameSettings.factionInfluenceMaxScore) ? 3 : 0)
      );
    case 'faction-influence-up-fremen':
      if (value === 0) {
        return value;
      }

      return (
        value +
        0.15 * gameState.playerScore.fremen +
        (noOneHasMoreInfluence(player, gameState, 'fremen') ? 0.05 * gameState.currentRound : 0) +
        (playerCanGetAllianceThisTurn(player, gameState, 'fremen') ? 1 : 0) +
        (playerAllianceIsContested(gameState, 'fremen') ? 1 : 0) -
        (gameState.enemyScore.some((x) => x.fremen >= gameState.gameSettings.factionInfluenceMaxScore) ? 3 : 0)
      );
    case 'faction-influence-up-twice-choice':
      return value;
    case 'faction-influence-down-choice':
      return getFactionInfluenceChoiceReductionValue(player, gameState);
    case 'faction-influence-down-emperor':
      return getFactionInfluenceReductionValue(player, gameState, 'emperor');
    case 'faction-influence-down-guild':
      return getFactionInfluenceReductionValue(player, gameState, 'guild');
    case 'faction-influence-down-bene':
      return getFactionInfluenceReductionValue(player, gameState, 'bene');
    case 'faction-influence-down-fremen':
      return getFactionInfluenceReductionValue(player, gameState, 'fremen');
    case 'agent-lift':
      if (player.turnState !== 'agent-placement') {
        return -3;
      } else if (!hasPlacedAgents) {
        return targetBoardSpace ? value * 0.5 : -3;
      } else {
        return value;
      }
    case 'signet':
      return gameState.playerLeader && gameState.playerLeader.signetTokenOrFieldMarkerValue
        ? gameState.playerLeader.signetTokenOrFieldMarkerValue(player, gameState, targetBoardSpace)
        : 0.75;
    case 'signet-ring':
      if (gameState.playerLeader?.isFlipped) {
        return 0;
      }
      if (gameState.playerLeader) {
        if (gameState.playerLeader.signetRingValue) {
          return gameState.playerLeader.signetRingValue(player, gameState, targetBoardSpace);
        } else if (gameState.playerLeader.structuredSignetEffects) {
          return game.getStructuredEffectsEvaluationForTurnState(
            gameState.playerLeader.structuredSignetEffects,
            player,
            gameState,
            'agent-placement',
            false,
            targetBoardSpace,
          );
        }
      }
      return value;
    case 'location-control-choice':
      const playerAgentsOnFields = cloneDeep(gameState.playerAgentsOnFields);
      if (targetBoardSpace?.ownerReward) {
        playerAgentsOnFields.push({ playerId: player.id, fieldId: targetBoardSpace.title.en, state: 'placed' });
      }

      const controllableFreeLocations = playerAgentsOnFields.filter((x) =>
        gameState.freeLocations.some((y) => x.fieldId === y),
      );
      const controllableEnemyLocations = playerAgentsOnFields.filter((x) => {
        const enemyLocation = gameState.enemyLocations.find((y) => x.fieldId === y.locationId);
        if (!enemyLocation) {
          return false;
        }

        const effectiveTroopTakeOverCosts = getModifiedLocationTakeoverTroopCosts(
          enemyLocation.isShielded
            ? game.settings.shieldedLocationDefendingTroops
            : game.settings.ownedLocationDefendingTroops,
          game.settings.getBoardSpace(x.fieldId),
          gameState.playerGameModifiers?.locationTakeoverTroopCosts,
        );

        return gameState.playerCombatUnits.troopsInGarrison >= effectiveTroopTakeOverCosts;
      });

      const canOnlyControlConflictLocation = [...controllableFreeLocations, ...controllableEnemyLocations].every(
        (x) => x.fieldId === gameState.conflict?.boardSpaceId,
      );

      if (canOnlyControlConflictLocation) {
        return -3;
      }

      const canControlImperialFief = [...controllableFreeLocations, ...controllableEnemyLocations].some(
        (x) => x.fieldId === gameState.imperialFiefLocationId,
      );
      if (canControlImperialFief) {
        const imperialFiefBonusValue =
          getExpectedImperialFiefBonusVictoryPoints(gameState) *
          game.getRewardEffectEvaluation('victory-point', player, gameState);
        return value + imperialFiefBonusValue;
      }

      return controllableFreeLocations.length > 0 ? value : controllableEnemyLocations.length > 0 ? value * 0.9 : -3;
    case 'shield-choice':
      const shieldablePlayerLocations = gameState.playerLocations.filter((x) => !x.isShielded);

      return shieldablePlayerLocations.length > 0 ? value : 0;
    case 'troop-trash':
      return value + 0.33 * gameState.playerCombatUnits.troopsInGarrison;
    case 'trash-self':
      return value;
    case 'troop-insert':
      return getTroopInsertEvaluation(gameState, value);
    case 'troop-insert-or-retreat':
      return Math.max(
        getTroopInsertEvaluation(gameState, value),
        getUsefulRetreatEvaluation(gameState, value, rewardAmount, 'troop'),
      );
    case 'troop-retreat':
      return getUsefulRetreatEvaluation(gameState, value, rewardAmount, 'troop');
    case 'dreadnought-insert':
      return getDreadnoughtInsertEvaluation(gameState, value, rewardAmount);
    case 'dreadnought-insert-or-retreat':
      return Math.max(
        getDreadnoughtInsertEvaluation(gameState, value, rewardAmount),
        getUsefulRetreatEvaluation(gameState, value, rewardAmount, 'dreadnought'),
      );
    case 'dreadnought-retreat':
      // Mostly paid as a cost, which is cheap if the dreadnought would only sit out a round without winning anything.
      const shipsInCombat = gameState.playerCombatUnits.shipsInCombat;
      const isDreadnoughtRetreatUseful =
        getCombatUnitsToRetreat(gameState.playerCombatUnits, 0, rewardAmount, gameState).dreadnoughts > 0;
      if (shipsInCombat < 1 || isDreadnoughtRetreatUseful) {
        return 0;
      }

      const unitsInCombat = gameState.playerCombatUnits.shipsInCombat + gameState.playerCombatUnits.troopsInCombat;
      return value * (4 - gameState.playerAgentsAvailable / 2) - (unitsInCombat < 2 ? 2 : 0);
    case 'card-return-to-hand':
      const playerDiscardPileCount = gameState.playerDiscardPileCards?.length ?? 0;
      return playerDiscardPileCount > 0 ? value : -3;
    case 'tech-tile-trash':
      if (gameState.playerTechTiles.length > 0) {
        const techValue = getRewardEffectEvaluation('tech', player, gameState, game);
        const sortedTechTiles = cloneDeep(gameState.playerTechTiles).sort((a, b) => a.costs - b.costs);
        return -(sortedTechTiles[0].costs * techValue * (1.25 - 0.075 * gameState.currentRound));
      } else {
        return 0;
      }
    case 'leader-health':
      const defaultHealthCosts = [3];

      const maxDefaultHealthCosts = Math.max(...defaultHealthCosts);
      const excessHealth = gameState.playerResources['leader-health'] - maxDefaultHealthCosts;
      if (excessHealth > 0) {
        return value / (1 + excessHealth);
      }

      const leaderHealth = gameState.playerResources['leader-health'];
      const leaderWoundedModifier = gameState.playerLeader?.isFlipped ? 2 : 0;
      const leaderHealthReserveShortfall = getLeaderHealthReserveShortfall(gameState);

      return (
        value * 0.35 * (4 + leaderWoundedModifier - leaderHealth) * (1 + leaderHealthReserveShortfall) +
        0.2 * gameState.playerIntriguesConversionCosts['leader-health'] +
        0.2 * gameState.playerTechTilesConversionCosts['leader-health']
      );
    case 'leader-wound':
      if (gameState.playerLeader?.isFlipped) {
        return 0;
      }

      return value * (1 + 0.5 * getLeaderHealthReserveShortfall(gameState));
    default:
      return value;
  }
}

export function getTechTileBuyEvaluation(
  techTile: TechTileDeckCard,
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
) {
  const techCostEvaluation = game.getRewardEffectEvaluation('solari', player, gameState) * techTile.costs;
  const playerSolariAmount = gameState.playerResources.solari;

  let evaluationValue = -techCostEvaluation + playerSolariAmount * 0.5;

  if (techTile.buyEffects) {
    const { hasRewardChoice: hasRewardOptions, hasRewardConversion } = getRewardArrayAIInfos(techTile.buyEffects);
    if (!hasRewardOptions && !hasRewardConversion) {
      evaluationValue += game.getRewardArrayEvaluation(techTile.buyEffects, player, gameState);
    }
  }
  if (techTile.structuredEffects) {
    const differentTechTileActivations = techTile.effects?.filter((x) => x.type === 'tech-tile-flip').length ?? 0;
    const differentTechTileActivationsFactor = differentTechTileActivations > 0 ? differentTechTileActivations * 0.66 : 1;
    const value = game.getStructuredEffectsEvaluation(techTile.structuredEffects, player, gameState);
    const trashesItselfAfterUse = techTile.effects?.some((x) => x.type === 'trash-self') ?? false;
    const effectTimesEstimation = trashesItselfAfterUse ? 1 : (10 - gameState.currentRound) / 1.66;
    evaluationValue += (value / differentTechTileActivationsFactor) * effectTimesEstimation;
  }
  if (techTile.customEffect?.en) {
    if (techTile.aiEvaluation) {
      evaluationValue += techTile.aiEvaluation(player, gameState);
    } else {
      evaluationValue += 0.25 * techTile.costs;
    }
  }

  return evaluationValue;
}

function getTechTileEvaluationForTurnState(
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
  value: number,
) {
  if (gameState.playerTurnInfos?.canBuyTech) {
    return 0;
  }

  const costModifiers = gameState.playerGameModifiers?.techTiles;

  const buyableTechTiles = gameState.availableTechTiles;
  const availablePlayerSolari = gameState.playerResources.solari;
  const affordableTechTiles = buyableTechTiles.filter(
    (x) => x.costs + getTechTileCostModifier(x, costModifiers) <= availablePlayerSolari,
  );

  if (affordableTechTiles.length < 1) {
    return 0;
  }

  const highestAffordableEvaluation = getHighestTechTileBuyEvaluation(affordableTechTiles, player, gameState, game);
  const highestEvaluation = getHighestTechTileBuyEvaluation(buyableTechTiles, player, gameState, game);

  // A triggered tech effect is always used, so a clearly better but unaffordable tile is a reason to wait.
  const unaffordableTechTilePenaltyFactor = 0.75;
  const missedEvaluation = highestEvaluation - highestAffordableEvaluation;
  const adjustedEvaluation = Math.max(0, highestAffordableEvaluation - unaffordableTechTilePenaltyFactor * missedEvaluation);

  return value * 0.175 * adjustedEvaluation;
}

function getHighestTechTileBuyEvaluation(
  techTiles: TechTileDeckCard[],
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
) {
  return Math.max(0, ...techTiles.map((techTile) => getTechTileBuyEvaluation(techTile, player, gameState, game)));
}

function getSolariEvaluationForTurnState(
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
  value: number,
  rewardAmount: number,
  type: 'cost' | 'reward',
) {
  const swordMasterCosts = 10;
  const dreadnoughtCosts = 8;

  const defaultSolariCosts = [6];
  const targetSolariCosts: number[] = [];

  if (gameState.availableTechTiles.length > 0) {
    const techTileEvaluationTreshold = 10;

    for (const techTile of gameState.availableTechTiles) {
      const evaluation = getTechTileBuyEvaluation(techTile, player, gameState, game);
      if (evaluation > techTileEvaluationTreshold) {
        targetSolariCosts.push(techTile.costs);
      }
    }
  }
  if (!player.hasMentat) {
    targetSolariCosts.push(swordMasterCosts);
  } else if (gameState.playerDreadnoughtCount < 1) {
    targetSolariCosts.push(dreadnoughtCosts);
  }

  const maxSolariCosts = Math.max(...defaultSolariCosts, ...targetSolariCosts);
  const currentSolari = gameState.playerResources.solari;
  const excessSolari = gameState.playerResources.solari - maxSolariCosts;
  if (excessSolari > 0) {
    return value / (1 + excessSolari);
  }

  let solariRewardModifier = 1;
  const maxTargetSolariCosts = Math.max(...targetSolariCosts);
  if (
    type !== 'cost' &&
    maxTargetSolariCosts > 0 &&
    currentSolari < maxTargetSolariCosts &&
    currentSolari + rewardAmount >= maxTargetSolariCosts
  ) {
    const excessSolari = currentSolari + rewardAmount - maxTargetSolariCosts;
    solariRewardModifier += 0.75 / (0.75 + excessSolari * 0.1);
  }

  return (
    value * solariRewardModifier -
    0.05 * gameState.playerResources.solari +
    0.25 * gameState.playerIntriguesConversionCosts.solari +
    0.25 * gameState.playerTechTilesConversionCosts.solari
  );
}

function getTroopInsertEvaluation(gameState: GameState, value: number) {
  const combatBoardSpaces = gameState.boardSpaces.filter((x) => x.rewards.some((y) => y.type === 'combat'));
  const hasAgentOnCombatBoardSpace = gameState.playerAgentsOnFields.some((x) =>
    combatBoardSpaces.some((y) => x.fieldId === y.title.en),
  );
  return hasAgentOnCombatBoardSpace && gameState.playerCombatUnits.troopsInGarrison > 0 ? value : -1;
}

// Dreadnoughts sit out a round after combat, which only pays off if they help winning it.
function getDreadnoughtInsertEvaluation(gameState: GameState, value: number, rewardAmount: number) {
  const insertableDreadnoughts = Math.min(rewardAmount, gameState.playerCombatUnits.shipsInGarrison);
  if (insertableDreadnoughts < 1) {
    return 0;
  }
  return isCombatWinLikely(gameState.playerCombatUnits, 0, insertableDreadnoughts, gameState) ? value : 0;
}

// A retreat is only worth something for units that would not hold a rewarded place anyway.
function getUsefulRetreatEvaluation(
  gameState: GameState,
  value: number,
  rewardAmount: number,
  unitType: 'troop' | 'dreadnought',
) {
  const isTroop = unitType === 'troop';
  const unitsToRetreat = getCombatUnitsToRetreat(
    gameState.playerCombatUnits,
    isTroop ? rewardAmount : 0,
    isTroop ? 0 : rewardAmount,
    gameState,
  );
  const usefulRetreats = isTroop ? unitsToRetreat.troops : unitsToRetreat.dreadnoughts;
  return (value * usefulRetreats) / rewardAmount;
}

function canAffordAnyImperiumRowCard(gameState: GameState) {
  const expectedPersuasion =
    gameState.playerResources.persuasion +
    gameState.playerHandCardsRewards.persuasion -
    0.5 * gameState.playerAgentsAvailable;
  return gameState.imperiumRowCards.some((card) => (card.persuasionCosts ?? 0) <= expectedPersuasion);
}

function getLeaderHealthReserveShortfall(gameState: GameState) {
  const leaderHealthReserveAtGameStart = 2.5;
  const leaderHealthReserveDecreasePerRound = 0.25;

  const desiredLeaderHealthReserve = Math.max(
    0,
    leaderHealthReserveAtGameStart - leaderHealthReserveDecreasePerRound * gameState.currentRound,
  );
  // Losing the next leader health is measured, so the current health counts as one less.
  const leaderHealthAfterPayment = gameState.playerResources['leader-health'] - 1;
  return Math.max(0, desiredLeaderHealthReserve - leaderHealthAfterPayment);
}
