import { Injectable, inject } from '@angular/core';
import { shuffle, sum } from 'lodash';
import { getExpectedImperialFiefBonusVictoryPoints } from 'src/app/helpers/ai';
import { getModifiedLocationTakeoverTroopCosts } from 'src/app/helpers/game-modifiers';
import { isResourceType } from 'src/app/helpers/resources';
import { ActionField, DuneLocation, EffectReward } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { BoardSpacesService } from '../board-spaces.service';
import { LocationsService } from '../location-manager.service';
import { PlayerResourcesService, Resources } from '../player-resources.service';
import { SettingsService } from '../settings.service';
import { AIPlayersService } from './ai-players.service';
import { AIEffectEvaluationService } from './ai.effect-evaluation.service';

export type AIVariableValues = 'good' | 'okay' | 'bad';

interface BlockPriority {
  boardSpace: ActionField;
  enemiesAbleToPay: number;
  aiResourceShortfall: number;
}

@Injectable({
  providedIn: 'root',
})
export class AIBoardSpacesService {
  private settingsService = inject(SettingsService);
  private boardSpacesService = inject(BoardSpacesService);
  private locationsService = inject(LocationsService);
  private effectEvaluationService = inject(AIEffectEvaluationService);
  private playerResourcesService = inject(PlayerResourcesService);
  private aiPlayersService = inject(AIPlayersService);

  getLocationToControl(player: Player, gameState: GameState) {
    const locationsWithPlayerAgents = this.locationsService.locations.filter((x) =>
      gameState.playerAgentsOnFields.some((y) => y.fieldId === x.actionField.title.en),
    );

    const playerLocations = gameState.playerLocations;
    const enemyLocations = gameState.enemyLocations;

    const freeControllableLocations = locationsWithPlayerAgents.filter(
      (x) =>
        !playerLocations.some((y) => x.actionField.title.en === y.locationId) &&
        !enemyLocations.some((y) => x.actionField.title.en === y.locationId),
    );

    const defendingTroopsDefault = this.settingsService.getOwnedLocationDefendingTroops();
    const defendingTroopsShielded = this.settingsService.getShieldedLocationDefendingTroops();

    const enemyControllableLocations: (DuneLocation & { effectiveTakeOverTroopCosts: number })[] = [];
    for (const locationWithPlayerAgent of locationsWithPlayerAgents) {
      const enemyLocation = enemyLocations.find((y) => locationWithPlayerAgent.actionField.title.en === y.locationId);
      if (enemyLocation) {
        const location = this.boardSpacesService.getBoardSpace(locationWithPlayerAgent.actionField.title.en);
        const troopTakeOverCosts = enemyLocation.isShielded ? defendingTroopsShielded : defendingTroopsDefault;

        enemyControllableLocations.push({
          ...locationWithPlayerAgent,
          effectiveTakeOverTroopCosts: getModifiedLocationTakeoverTroopCosts(
            troopTakeOverCosts,
            location,
            gameState.playerGameModifiers?.locationTakeoverTroopCosts,
          ),
        });
      }
    }

    const playerTroopAmount = gameState.playerCombatUnits.troopsInGarrison;
    const playerCanConquerLocations = enemyControllableLocations.some(
      (x) => playerTroopAmount >= x.effectiveTakeOverTroopCosts,
    );

    let controllableLocations = freeControllableLocations;

    if (playerCanConquerLocations && enemyControllableLocations.length > 0) {
      const conquerDesire = 0.2 * playerTroopAmount + 0.1 * (gameState.currentRound - 1);
      if (freeControllableLocations.length < 1 || conquerDesire > Math.random()) {
        if (gameState.rival) {
          const rivalLocations = gameState.enemyLocations.filter((x) => x.playerId === gameState.rival?.id);
          const controllableRivalLocations = locationsWithPlayerAgents.filter((x) =>
            rivalLocations.some((y) => x.actionField.title.en === y.locationId),
          );

          if (controllableRivalLocations.length > 0) {
            controllableLocations = controllableRivalLocations;
          } else {
            controllableLocations = enemyControllableLocations;
          }
        } else {
          controllableLocations = enemyControllableLocations;
        }
      }
    }

    const desiredLocation = this.getPreferredLocationForPlayer(player, controllableLocations, gameState);
    if (desiredLocation) {
      return desiredLocation;
    }
    return undefined;
  }

  getLocationToShield(player: Player, gameState: GameState) {
    const unshieldedLocations = gameState.playerLocations.filter((x) => !x.isShielded);
    if (unshieldedLocations.length < 1) {
      return undefined;
    }

    // The imperial fief grants additional victory points, so it is the most valuable location to protect.
    const isImperialFiefUnshielded = unshieldedLocations.some((x) => x.locationId === gameState.imperialFiefLocationId);
    if (isImperialFiefUnshielded) {
      return gameState.imperialFiefLocationId;
    }

    let bestLocationId: string | undefined;
    // Otherwise protect locations with lowest cost because they are most vulnerable
    let lowestLocationCosts = 0;
    for (const location of unshieldedLocations) {
      const boardSpace = this.boardSpacesService.getBoardSpace(location.locationId);
      if (boardSpace) {
        if (bestLocationId) {
          const locationCosts = sum(boardSpace.costs?.map((x) => x.amount ?? 1));
          if (locationCosts < lowestLocationCosts) {
            lowestLocationCosts = locationCosts;
            bestLocationId = location.locationId;
          }
        } else {
          lowestLocationCosts = sum(boardSpace.costs?.map((x) => x.amount ?? 1));
          bestLocationId = location.locationId;
        }
      }
    }
    return bestLocationId;
  }

  getBoardSpaceIdsToBlock(player: Player, gameState: GameState, amount: number): string[] {
    const enemyResources = gameState.enemyPlayers.map((enemy) => this.playerResourcesService.getPlayerResources(enemy.id));
    const occupiedFieldIds = gameState.agentsOnFields.map((agent) => agent.fieldId);
    const blockableBoardSpaces = gameState.boardSpaces.filter(
      (boardSpace) => !occupiedFieldIds.includes(boardSpace.title.en),
    );

    const prioritizedBlocks = blockableBoardSpaces
      .map((boardSpace) => this.getBlockPriority(boardSpace, gameState.playerResources, enemyResources))
      .filter((priority): priority is BlockPriority => priority !== undefined)
      .sort(
        (first, second) =>
          second.enemiesAbleToPay - first.enemiesAbleToPay || second.aiResourceShortfall - first.aiResourceShortfall,
      );
    const prioritizedFieldIds = prioritizedBlocks.map((priority) => priority.boardSpace.title.en);

    const remainingFieldIds = shuffle(
      blockableBoardSpaces
        .map((boardSpace) => boardSpace.title.en)
        .filter((fieldId) => !prioritizedFieldIds.includes(fieldId)),
    );
    return [...prioritizedFieldIds, ...remainingFieldIds].slice(0, amount);
  }

  getFieldDecision(playerId: number, fieldId: string): string {
    const aiPlayer = this.aiPlayersService.aiPlayers.find((x) => x.playerId === playerId);
    if (!aiPlayer) {
      return '';
    }

    const targetFields = aiPlayer.preferredFields.filter((x) => x.fieldId.includes(fieldId));
    if (targetFields[0]) {
      const regex = /\((.*)\)/; // Matches anything within parentheses
      const match = targetFields[0].fieldId.match(regex);
      return match && match[1] ? match[1] : '';
    }
    return '';
  }

  getFieldDrawOrDestroyDecision(playerId: number, fieldId: string): 'draw' | 'destroy' {
    const aiPlayer = this.aiPlayersService.aiPlayers.find((x) => x.playerId === playerId);
    if (!aiPlayer) {
      return 'draw';
    }

    const targetFields = aiPlayer.preferredFields.filter((x) => x.fieldId.includes(fieldId));
    if (targetFields[0] && targetFields[0].fieldId.toLocaleLowerCase().includes('destroy')) {
      return 'destroy';
    }

    return 'draw';
  }

  getUpgradedreadnoughtOrTechDecision(playerId: number): 'dreadnought' | 'tech' {
    const aiPlayer = this.aiPlayersService.aiPlayers.find((x) => x.playerId === playerId);
    if (!aiPlayer) {
      return 'tech';
    }

    const targetFields = aiPlayer.preferredFields.filter((x) => x.fieldId.includes('upgrade'));
    if (targetFields[0] && targetFields[0].fieldId.toLocaleLowerCase().includes('dreadnought')) {
      return 'dreadnought';
    }

    return 'tech';
  }

  getDesiredSpiceToSell(player: Player, spiceToSolariFunction: (spice: number) => number, maxAmount: number) {
    const aiPlayer = this.aiPlayersService.aiPlayers.find((x) => x.playerId === player.id);
    if (!aiPlayer) {
      return 0;
    }

    const playerSpiceAmount = this.playerResourcesService.getPlayerResourceAmount(player.id, 'spice');
    if (!playerSpiceAmount) {
      return 0;
    }

    const desiredSolariAmount = player.hasMentat ? 9 : 10;
    const playerSolariAmount = this.playerResourcesService.getPlayerResourceAmount(player.id, 'solari');

    for (let spiceCount = 1; spiceCount <= playerSpiceAmount; spiceCount++) {
      if (playerSolariAmount + spiceToSolariFunction(spiceCount) > desiredSolariAmount || spiceCount >= maxAmount) {
        return spiceCount;
      }
    }

    return playerSpiceAmount;
  }

  getPreferredLocationForPlayer(player: Player, controllableLocations: DuneLocation[], gameState: GameState) {
    let preferredLocation = undefined;
    let preferredLocationValue = 0;

    for (const location of controllableLocations) {
      if (location.actionField.ownerReward) {
        const ownerRewardValue = this.effectEvaluationService.getAmountAdjustedRewardEffectEvaluation(
          location.actionField.ownerReward.type,
          location.actionField.ownerReward.amount ?? 1,
          player,
          gameState,
        );
        const isImperialFief = location.actionField.title.en === gameState.imperialFiefLocationId;
        const imperialFiefValue = isImperialFief
          ? getExpectedImperialFiefBonusVictoryPoints(gameState) *
            this.effectEvaluationService.getRewardEffectEvaluation('victory-point', player, gameState)
          : 0;
        const locationValue = ownerRewardValue + imperialFiefValue;
        if (locationValue > preferredLocationValue) {
          preferredLocation = location;
          preferredLocationValue = locationValue;
        }
      }
    }

    return preferredLocation;
  }

  private getBlockPriority(
    boardSpace: ActionField,
    aiResources: Resources,
    enemyResources: Resources[],
  ): BlockPriority | undefined {
    const resourceCosts = getResourceCosts(boardSpace);
    if (resourceCosts.length < 1 || canPayResourceCosts(resourceCosts, aiResources)) {
      return undefined;
    }

    const enemiesAbleToPay = enemyResources.filter((resources) => canPayResourceCosts(resourceCosts, resources)).length;
    if (enemiesAbleToPay < 1) {
      return undefined;
    }

    return {
      boardSpace,
      enemiesAbleToPay,
      aiResourceShortfall: getResourceShortfall(resourceCosts, aiResources),
    };
  }
}

function getResourceCosts(boardSpace: ActionField): EffectReward[] {
  return (boardSpace.costs ?? []).filter((cost) => isResourceType(cost.type));
}

function canPayResourceCosts(costs: EffectReward[], resources: Resources): boolean {
  return costs.every((cost) => isResourceType(cost.type) && resources[cost.type] >= (cost.amount ?? 1));
}

function getResourceShortfall(costs: EffectReward[], resources: Resources): number {
  return sum(costs.map((cost) => (isResourceType(cost.type) ? Math.max(0, (cost.amount ?? 1) - resources[cost.type]) : 0)));
}
