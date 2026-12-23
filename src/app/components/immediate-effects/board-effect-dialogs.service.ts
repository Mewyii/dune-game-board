import { Injectable, inject } from '@angular/core';
import { ConflictDeckCard, ConflictsService } from 'src/app/services/conflicts.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { ImmediateEffectOptionsService } from 'src/app/services/immediate-effect-options.service';
import { LocationsService } from 'src/app/services/location-manager.service';
import { PlayerAgentsService } from 'src/app/services/player-agents.service';
import { ActiveFactionType, DuneLocation } from 'src/app/types';
import {
  BoardSpaceSelectorData,
  BoardSpaceSelectorDialogComponent,
} from '../_common/dialogs/board-space-selector-dialog/board-space-selector-dialog.component';
import {
  ConflictSelectorData,
  ConflictsPreviewDialogComponent,
} from '../_common/dialogs/conflicts-preview-dialog/conflicts-preview-dialog.component';
import {
  FactionSelectorData,
  FactionSelectorDialogComponent,
} from '../_common/dialogs/faction-selector-dialog/faction-selector-dialog.component';
import { ImmediateEffectDialog, ImmediateEffectDialogRequest } from './immediate-effect-dialog';

/** Builds the dialogs of immediate effects that choose factions, conflicts or board spaces. */
@Injectable({
  providedIn: 'root',
})
export class BoardEffectDialogsService {
  private gameManager = inject(GameManager);
  private immediateEffectOptionsService = inject(ImmediateEffectOptionsService);
  private playerAgentsService = inject(PlayerAgentsService);
  private conflictsService = inject(ConflictsService);
  private locationsService = inject(LocationsService);

  createBoardEffectDialog(request: ImmediateEffectDialogRequest): ImmediateEffectDialog | undefined {
    const playerId = request.effect.playerId;
    const options = this.immediateEffectOptionsService;
    switch (request.effect.choice) {
      case 'faction-influence-up-choice':
        return this.createFactionDialog(request, options.getIncreasableFactionTypes(playerId), 'positive', (factionType) =>
          this.gameManager.increasePlayerFactionScore(playerId, factionType),
        );
      case 'faction-influence-up-twice-choice':
        return this.createFactionDialog(request, options.getIncreasableFactionTypes(playerId), 'positive', (factionType) => {
          this.gameManager.increasePlayerFactionScore(playerId, factionType);
          this.gameManager.increasePlayerFactionScore(playerId, factionType);
        });
      case 'faction-influence-down-choice':
        return this.createFactionDialog(request, options.getDecreasableFactionTypes(playerId), 'negative', (factionType) =>
          this.gameManager.decreasePlayerFactionScore(playerId, factionType),
        );
      case 'conflict-pick':
        return this.createConflictPickDialog(request);
      case 'location-control-choice':
        return this.createBoardSpaceDialog(request, options.getLocationsWithPlayerAgents(playerId), (location) =>
          this.gameManager.changeLocationOwner(location.actionField.title.en, playerId),
        );
      case 'imperial-fief-choice':
        return this.createBoardSpaceDialog(
          request,
          this.locationsService.getAvailableImperialFiefLocations(playerId),
          (location) => this.gameManager.setImperialFief(playerId, location.actionField.title.en),
        );
      case 'shield-choice':
        return this.createBoardSpaceDialog(request, options.getUnshieldedPlayerLocations(playerId), (location) =>
          this.gameManager.shieldPlayerLocation(playerId, location.actionField.title.en),
        );
      case 'agent-lift':
        return this.createBoardSpaceDialog(request, options.getBoardSpacesWithPlayerAgents(playerId), (location) =>
          this.gameManager.liftPlayerAgentFromField(playerId, location.actionField),
        );
      case 'board-space-block':
        return this.createBoardSpaceBlockDialog(request, options.getBlockableBoardSpaces());
      default:
        return undefined;
    }
  }

  private createConflictPickDialog(request: ImmediateEffectDialogRequest): ImmediateEffectDialog | undefined {
    const playerId = request.effect.playerId;
    const playerFieldIds = this.playerAgentsService.getPlayerAgentsOnFields(playerId).map((agent) => agent.fieldId);
    const isConflictOnPlayerField = (conflict: ConflictDeckCard) => playerFieldIds.includes(conflict.boardSpaceId ?? '');

    const stackConflicts = this.conflictsService.conflictStack.filter(isConflictOnPlayerField);
    const discardedConflicts = this.conflictsService.conflictDiscardPile.filter(isConflictOnPlayerField);
    const isPickingFromDiscardPile = stackConflicts.length < 1;
    const conflicts = isPickingFromDiscardPile ? discardedConflicts : stackConflicts;
    if (conflicts.length < 1) {
      return undefined;
    }

    const data: ConflictSelectorData = { title: request.title, conflicts, mode: request.mode, colorScheme: 'neutral' };
    return {
      component: ConflictsPreviewDialogComponent,
      data,
      applySelection: (conflict) => {
        if (isPickingFromDiscardPile) {
          this.conflictsService.removeConflictsFromDiscardPile(conflicts.map((x) => x.id));
          this.conflictsService.addConflictsToConflictStack(conflicts);
        }
        this.gameManager.pickCurrentConflict(playerId, conflict as ConflictDeckCard);
      },
    };
  }

  private createFactionDialog(
    request: ImmediateEffectDialogRequest,
    factionTypes: ActiveFactionType[],
    colorScheme: FactionSelectorData['colorScheme'],
    applyFactionType: (factionType: ActiveFactionType) => void,
  ): ImmediateEffectDialog | undefined {
    if (factionTypes.length < 1) {
      return undefined;
    }

    const data: FactionSelectorData = {
      title: request.title,
      playerId: request.effect.playerId,
      factionTypes,
      mode: request.mode,
      colorScheme,
    };
    return {
      component: FactionSelectorDialogComponent,
      data,
      applySelection: (factionType) => applyFactionType(factionType as ActiveFactionType),
    };
  }

  private createBoardSpaceDialog(
    request: ImmediateEffectDialogRequest,
    locations: DuneLocation[],
    applyLocation: (location: DuneLocation) => void,
  ): ImmediateEffectDialog | undefined {
    if (locations.length < 1) {
      return undefined;
    }

    const data: BoardSpaceSelectorData = {
      title: request.title,
      playerId: request.effect.playerId,
      locations,
      mode: request.mode,
      colorScheme: 'positive',
    };
    return {
      component: BoardSpaceSelectorDialogComponent,
      data,
      applySelection: (location) => applyLocation(location as DuneLocation),
    };
  }

  /** The player may pick fewer board spaces than the amount, including none. */
  private createBoardSpaceBlockDialog(
    request: ImmediateEffectDialogRequest,
    locations: DuneLocation[],
  ): ImmediateEffectDialog | undefined {
    if (locations.length < 1) {
      return undefined;
    }

    const playerId = request.effect.playerId;
    const data: BoardSpaceSelectorData = {
      title: request.title,
      playerId,
      locations,
      mode: request.mode,
      colorScheme: 'positive',
      minSelected: 0,
      maxSelected: request.effect.amount ?? 1,
    };
    return {
      component: BoardSpaceSelectorDialogComponent,
      data,
      applySelection: (selectedLocations) => {
        const boardSpaceIds = (selectedLocations as DuneLocation[]).map((location) => location.actionField.title.en);
        this.gameManager.blockBoardSpacesForRound(playerId, boardSpaceIds);
      },
    };
  }
}
