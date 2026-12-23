import { Injectable, inject } from '@angular/core';
import { AI } from 'src/app/constants/board-settings';
import { getAccumulatedSpice, splitFieldByRewardChoices } from 'src/app/helpers/ai';
import { getCardsFieldAccess } from 'src/app/helpers/cards';
import { randomizeArray } from 'src/app/helpers/common';
import { isFactionScoreType } from 'src/app/helpers/faction-score';
import { getModifiedCostsForField, getModifiedRewardsForField } from 'src/app/helpers/game-modifiers';
import { isResourceType } from 'src/app/helpers/resources';
import { getFlattenedEffectRewardArray, isRewardEffect, playerCanPayCosts } from 'src/app/helpers/rewards';
import { ActionField, ActionType, FactionInfluence } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { BoardSpacesService } from '../board-spaces.service';
import { LeaderDeckCard } from '../leaders.service';
import { Resources } from '../player-resources.service';
import { SettingsService } from '../settings.service';
import { AIPlayer } from './ai-players.service';
import { AIEffectEvaluationService } from './ai.effect-evaluation.service';

interface FieldEvaluation {
  fieldId: string;
  value: number;
}

export interface ViableField {
  fieldId: string;
  value: number;
  actionType: ActionType;
  requiresInfluence?: FactionInfluence;
  accessTrough?: 'influence' | 'game-modifiers' | undefined;
  requiresInfiltration: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class AIFieldEvaluationService {
  private settingsService = inject(SettingsService);
  private boardSpacesService = inject(BoardSpacesService);
  private aiEffectEvaluationService = inject(AIEffectEvaluationService);

  ai: AI | undefined;

  constructor() {
    this.settingsService.AI$.subscribe((x) => {
      this.ai = x;
    });
  }

  getPreferredFieldsForAIPlayer(
    player: Player,
    gameState: GameState,
    playerLeader: LeaderDeckCard,
    aiPlayer: AIPlayer,
    aiDifficulty: 'easy' | 'medium' | 'hard',
  ) {
    const boardFields = this.getFieldsWithAdjustedRewardsAndCosts(
      gameState,
      this.getFieldsSplitByRewardChoices(
        this.boardSpacesService.boardSpaces.filter((x) =>
          x.activeForPlayerCount ? gameState.playersCount >= x.activeForPlayerCount : true,
        ),
      ),
    );

    const getLeaderModifiedBoardSpaceValue = playerLeader?.aiAdjustments?.fieldEvaluationModifier;

    const fieldEvaluations = this.getEvaluatedBoardSpaces(player, gameState, boardFields, getLeaderModifiedBoardSpaceValue);

    const accessibleFields = this.getAccessibleFields(
      boardFields,
      fieldEvaluations,
      gameState,
      aiPlayer,
      gameState.playerResources,
    );

    accessibleFields.sort((a, b) => b.value - a.value);

    const randomFactor = gameState.isOpeningTurn
      ? 0.2
      : aiDifficulty === 'hard'
        ? 0.02
        : aiDifficulty === 'medium'
          ? 0.05
          : 0.1;
    const slightlyRandomizedFields = randomizeArray(accessibleFields, randomFactor);

    return { preferredFields: slightlyRandomizedFields };
  }

  private getEvaluatedBoardSpaces(
    player: Player,
    gameState: GameState,
    boardSpaces: ActionField[],
    getLeaderModifiedBoardSpaceValue?: (player: Player, gameState: GameState, field: ActionField) => number,
  ) {
    const fieldEvaluations: FieldEvaluation[] = [];

    if (!this.ai) {
      return fieldEvaluations;
    }

    for (const boardSpace of boardSpaces) {
      // Board spaces might have a reward indicator behind them
      const fieldEvaluationID = boardSpace.title.en;
      const boardSpaceId = fieldEvaluationID.split('(')[0].trim();

      let boardSpaceEvaluation = 0;
      for (const reward of boardSpace.rewards) {
        if (isRewardEffect(reward)) {
          const rewardAmount = reward.amount ?? 1;

          const rewardEvaluation =
            this.aiEffectEvaluationService.getRewardEffectEvaluationForTurnState(
              reward.type,
              rewardAmount,
              player,
              gameState,
              { ...boardSpace, title: { ...boardSpace.title, en: boardSpaceId } },
            ) * rewardAmount;

          boardSpaceEvaluation += rewardEvaluation;
        }
      }
      const isLocation = !!boardSpace.ownerReward;
      if (isLocation) {
        const playerOwnsLocation = gameState.playerLocations.some((pl) => pl.locationId === boardSpaceId);
        if (!gameState.conflict) {
          if (playerOwnsLocation) {
            boardSpaceEvaluation *= 0.9;
          } else {
            boardSpaceEvaluation *= 1.0 + 0.04 * gameState.currentRound;
          }
        } else {
          if (!playerOwnsLocation) {
            const intrigueLocationRewards = gameState.playerIntriguesRewards['location-control-choice'];
            const handCardLocationRewards = gameState.playerHandCardsRewards['location-control-choice'];

            boardSpaceEvaluation *=
              1.0 + 0.04 * gameState.currentRound * (intrigueLocationRewards + handCardLocationRewards);
          } else {
            boardSpaceEvaluation *= 1.0 + 0.01 * gameState.currentRound;
          }
        }
      }
      if (boardSpace.costs) {
        if (playerCanPayCosts(boardSpace.costs, player, gameState)) {
          for (const cost of boardSpace.costs) {
            const costAmount = cost.amount ?? 1;

            const rewardEvaluation =
              this.aiEffectEvaluationService.getRewardEffectEvaluationForTurnState(
                cost.type,
                costAmount,
                player,
                gameState,
                boardSpace,
                'cost',
              ) * costAmount;

            boardSpaceEvaluation -= rewardEvaluation;
          }
        } else {
          boardSpaceEvaluation = 0;
        }
      }

      boardSpaceEvaluation = Math.round(boardSpaceEvaluation * 100) / 100;

      if (getLeaderModifiedBoardSpaceValue) {
        boardSpaceEvaluation *= getLeaderModifiedBoardSpaceValue(player, gameState, boardSpace);
      }

      if (boardSpaceEvaluation > 0) {
        const fieldEvaluation = fieldEvaluations.find((x) => x.fieldId === boardSpaceId);
        if (fieldEvaluation) {
          if (fieldEvaluation.value < boardSpaceEvaluation) {
            fieldEvaluation.value = boardSpaceEvaluation;
          }
        } else {
          fieldEvaluations.push({ fieldId: fieldEvaluationID, value: boardSpaceEvaluation });
        }
      }
    }

    return fieldEvaluations;
  }

  private getAccessibleFields(
    boardFields: ActionField[],
    fieldEvaluations: FieldEvaluation[],
    gameState: GameState,
    aiPlayer: AIPlayer,
    playerResources: Resources,
  ) {
    const fieldAccessFromCards = getCardsFieldAccess(gameState.playerHandCards);

    const accessibleFields = boardFields
      .map((x) => {
        const isBlockedField =
          gameState.blockedFieldsForActionTypes.some((y) => y === x.actionType) ||
          gameState.blockedFieldsForIds.some((y) => x.title.en.includes(y));

        if (isBlockedField) {
          return undefined;
        }

        if (x.costs) {
          let canPayCosts = true;
          for (const cost of getFlattenedEffectRewardArray(x.costs)) {
            if (isResourceType(cost.type)) {
              const costAmount = cost.amount ?? 1;
              const playerResourceAmount = playerResources[cost.type] ?? 0;
              if (playerResourceAmount < costAmount) {
                canPayCosts = false;
                break;
              }
            }
          }
          if (!canPayCosts) {
            return undefined;
          }
        }

        const hasOwnAgentOnField = gameState.agentsOnFields.some(
          (y) => x.title.en.includes(y.fieldId) && y.playerId === aiPlayer.playerId,
        );
        const hasEnemyAgentOnField = gameState.agentsOnFields.some(
          (y) => x.title.en.includes(y.fieldId) && y.playerId !== aiPlayer.playerId,
        );

        const hasEnemyAcessTroughGameModidifers = gameState.playerEnemyFieldTypeAcessTroughGameModifiers.some(
          (y) => y === x.actionType,
        );
        const hasEnemyAcessTroughInfiltration = gameState.playerEnemyFieldTypeAcessTroughCards.some(
          (y) => y === x.actionType,
        );

        if (
          hasOwnAgentOnField ||
          (hasEnemyAgentOnField && !hasEnemyAcessTroughGameModidifers && !hasEnemyAcessTroughInfiltration)
        ) {
          return undefined;
        }

        const requiresInfiltration = hasEnemyAgentOnField && hasEnemyAcessTroughInfiltration;

        const fieldEvaluation = fieldEvaluations.find((y) => y.fieldId === x.title.en);
        if (fieldEvaluation) {
          let accessTrough: 'influence' | 'game-modifiers' | undefined;
          const hasCardActionType = fieldAccessFromCards.some((actionType) => x.actionType === actionType);

          if (x.requiresInfluence) {
            const hasEnoughFactionInfluence = gameState.playerFactionFriendships.some(
              (y) => y === x.requiresInfluence!.type,
            );

            if (hasEnoughFactionInfluence) {
              accessTrough = 'influence';
            } else {
              const hasOtherAccess =
                gameState.playerFieldUnlocksForFactions.some((y) => y === x.requiresInfluence!.type) ||
                gameState.playerFieldUnlocksForIds.some((y) => x.title.en.includes(y));

              if (hasOtherAccess) {
                accessTrough = 'game-modifiers';
              }
            }

            if (hasCardActionType && accessTrough) {
              return {
                ...fieldEvaluation,
                actionType: x.actionType,
                requiresInfluence: x.requiresInfluence,
                requiresInfiltration,
                accessTrough,
              };
            }
          } else if (hasCardActionType) {
            return {
              ...fieldEvaluation,
              actionType: x.actionType,
              requiresInfluence: x.requiresInfluence,
              requiresInfiltration,
            };
          }
        }
        return undefined;
      })
      .filter((x) => !!x) as ViableField[];

    return accessibleFields;
  }

  getFieldsSplitByRewardChoices(fields: ActionField[]) {
    const result: ActionField[] = [];
    for (const field of fields) {
      result.push(...splitFieldByRewardChoices(field));
    }
    return result;
  }

  getFieldsWithAdjustedRewardsAndCosts(gameState: GameState, fields: ActionField[]): ActionField[] {
    return fields.map((field) => {
      return this.getFieldWithAdjustedRewardsAndCosts(gameState, field);
    });
  }

  getFieldWithAdjustedRewardsAndCosts(gameState: GameState, field: ActionField): ActionField {
    // Game Modifier Reward Adjustments
    const fieldRewards = getModifiedRewardsForField(field, gameState.playerGameModifiers?.fieldReward);

    // Field Marker Adjustments
    const playerFieldMarker = gameState.playerGameModifiers?.fieldMarkers?.find(
      (marker) => field.title.en.includes(marker.fieldId) && marker.amount > 0,
    );
    if (playerFieldMarker) {
      fieldRewards.push({ type: 'signet', amount: playerFieldMarker.amount });
    }

    // Faction Reward Adjustments
    if (isFactionScoreType(field.actionType)) {
      fieldRewards.push({ type: `faction-influence-up-${field.actionType}` });

      const factionInfluenceRewards = this.settingsService.factionInfluenceRewards.find(
        (x) => x.factionId === field.actionType,
      )?.rewards;
      if (factionInfluenceRewards) {
        const nextFactionScore = gameState.playerScore[field.actionType] + 1;
        const nextFactionInfluenceRewards = factionInfluenceRewards[nextFactionScore];
        if (nextFactionInfluenceRewards) {
          for (const reward of nextFactionInfluenceRewards) {
            fieldRewards.push(reward);
          }
        }
      }
    }

    // Spice Reward Adjustments
    if (fieldRewards.some((x) => x.type === 'spice-accumulation')) {
      const accumulatedSpice = getAccumulatedSpice(gameState, field.title.en);
      if (accumulatedSpice > 0) {
        const spiceIndex = fieldRewards.findIndex((x) => x.type === 'spice');
        if (spiceIndex > -1) {
          const spiceAmount = fieldRewards[spiceIndex].amount ?? 1;
          fieldRewards[spiceIndex].amount = spiceAmount + accumulatedSpice;
        } else {
          fieldRewards.push({ type: 'spice', amount: accumulatedSpice });
        }
      }
    }

    // Combat Reward Adjustments
    const combatRewardIndex = fieldRewards.findIndex((x) => x.type === 'combat');

    if (combatRewardIndex > -1) {
      let modifier = 0.3;

      const playerGarrisonUnits = gameState.playerCombatUnits.troopsInGarrison + gameState.playerCombatUnits.shipsInGarrison;

      const troopRewards = fieldRewards.find((x) => x.type === 'troop')?.amount ?? 0;
      const dreadnoughtRewards = fieldRewards.find((x) => x.type === 'dreadnought')?.amount ?? 0;

      const deployableUnits = playerGarrisonUnits + troopRewards + dreadnoughtRewards;
      const limitedDeployableUnits =
        deployableUnits > gameState.gameSettings.combatMaxDeployableUnits
          ? gameState.gameSettings.combatMaxDeployableUnits
          : deployableUnits;

      modifier = modifier + 0.1 * limitedDeployableUnits;

      const intrigueRewards = fieldRewards.find((x) => x.type === 'intrigue');
      if (intrigueRewards) {
        modifier = modifier + 0.05 * (intrigueRewards.amount ?? 1);
      }

      fieldRewards[combatRewardIndex].amount = modifier;
    }
    // Game Modifier Cost Adjustments
    const fieldCosts = getModifiedCostsForField(field, gameState.playerGameModifiers?.fieldCost);

    return { ...field, rewards: fieldRewards, costs: fieldCosts };
  }
}
