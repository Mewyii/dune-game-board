import { Injectable, inject } from '@angular/core';
import { AudioManager } from 'src/app/services/audio-manager.service';
import { BoardSpacesService } from 'src/app/services/board-spaces.service';
import { ConflictDeckCard, ConflictsService } from 'src/app/services/conflicts.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { LocationsService } from 'src/app/services/location-manager.service';
import { PlayerAgentsService } from 'src/app/services/player-agents.service';
import { PlayerScoreManager } from 'src/app/services/player-score-manager.service';
import { SettingsService } from 'src/app/services/settings.service';
import { ActiveFactionType, activeFactionTypes, DuneLocation } from 'src/app/types';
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
  private settingsService = inject(SettingsService);
  private locationsService = inject(LocationsService);
  private boardSpacesService = inject(BoardSpacesService);
  private playerScoreManager = inject(PlayerScoreManager);
  private playerAgentsService = inject(PlayerAgentsService);
  private conflictsService = inject(ConflictsService);
  private audioManager = inject(AudioManager);

  createBoardEffectDialog(request: ImmediateEffectDialogRequest): ImmediateEffectDialog | undefined {
    const playerId = request.effect.playerId;
    switch (request.effect.choice) {
      case 'faction-influence-up-choice':
        return this.createFactionDialog(request, this.getIncreasableFactionTypes(playerId), 'positive', (factionType) =>
          this.gameManager.increasePlayerFactionScore(playerId, factionType),
        );
      case 'faction-influence-up-twice-choice':
        return this.createFactionDialog(request, this.getIncreasableFactionTypes(playerId), 'positive', (factionType) => {
          this.gameManager.increasePlayerFactionScore(playerId, factionType);
          this.gameManager.increasePlayerFactionScore(playerId, factionType);
        });
      case 'faction-influence-down-choice':
        return this.createFactionDialog(request, this.getDecreasableFactionTypes(playerId), 'negative', (factionType) =>
          this.gameManager.decreasePlayerFactionScore(playerId, factionType),
        );
      case 'conflict-pick':
        return this.createConflictPickDialog(request);
      case 'location-control-choice':
        return this.createBoardSpaceDialog(request, this.getLocationsWithPlayerAgents(playerId), (location) =>
          this.gameManager.changeLocationOwner(location.actionField.title.en, playerId),
        );
      case 'shield-choice':
        return this.createBoardSpaceDialog(request, this.getUnshieldedPlayerLocations(playerId), (location) => {
          this.audioManager.playSound('shield');
          this.locationsService.setLocationIsShielded(location.actionField.title.en);
        });
      case 'agent-lift':
        return this.createBoardSpaceDialog(request, this.getBoardSpacesWithPlayerAgents(playerId), (location) =>
          this.gameManager.liftPlayerAgentFromField(playerId, location.actionField),
        );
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

  private getIncreasableFactionTypes(playerId: number): ActiveFactionType[] {
    const playerScores = this.playerScoreManager.getPlayerScore(playerId);
    if (!playerScores) {
      return [];
    }
    const maxFactionInfluence = this.settingsService.getFactionInfluenceMaxScore();
    return activeFactionTypes.filter((factionType) => playerScores[factionType] < maxFactionInfluence);
  }

  private getDecreasableFactionTypes(playerId: number): ActiveFactionType[] {
    const playerScores = this.playerScoreManager.getPlayerScore(playerId);
    if (!playerScores) {
      return [];
    }
    return activeFactionTypes.filter((factionType) => playerScores[factionType] > 0);
  }

  private getLocationsWithPlayerAgents(playerId: number): DuneLocation[] {
    const playerFieldIds = this.playerAgentsService.getPlayerAgentsOnFields(playerId).map((agent) => agent.fieldId);
    return this.locationsService.locations.filter((location) => playerFieldIds.includes(location.actionField.title.en));
  }

  private getUnshieldedPlayerLocations(playerId: number): DuneLocation[] {
    const unshieldedLocationIds = this.locationsService
      .getPlayerLocations(playerId)
      .filter((playerLocation) => !playerLocation.isShielded)
      .map((playerLocation) => playerLocation.locationId);
    return this.locationsService.locations.filter((location) =>
      unshieldedLocationIds.includes(location.actionField.title.en),
    );
  }

  private getBoardSpacesWithPlayerAgents(playerId: number): DuneLocation[] {
    const playerFieldIds = this.playerAgentsService.getPlayerAgentsOnFields(playerId).map((agent) => agent.fieldId);
    return this.boardSpacesService.boardSpaces
      .filter((boardSpace) => playerFieldIds.includes(boardSpace.title.en))
      .map((boardSpace) => ({
        actionField: boardSpace,
        color: this.settingsService.getBoardSpaceColor(boardSpace.actionType) ?? '',
        // The board space selector dialog does not use the board position.
        position: { marginTop: 0, marginLeft: 0 },
      }));
  }
}
