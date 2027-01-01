import { inject, Injectable } from '@angular/core';
import { ActionField, ActiveFactionType, activeFactionTypes, DuneLocation, EffectType } from 'src/app/types';
import { IntrigueDeckCard } from 'src/app/types/intrigue';
import { BoardSpacesService } from './board-spaces.service';
import { CardsService, ImperiumDeckCard } from './cards.service';
import { GameModifiersService } from './game-modifier.service';
import { IntriguesService } from './intrigues.service';
import { LocationsService } from './location-manager.service';
import { PlayerAgentsService } from './player-agents.service';
import { PlayerScoreManager } from './player-score-manager.service';
import { SettingsService } from './settings.service';

/** Determines what a player can choose from when resolving an immediate effect. */
@Injectable({
  providedIn: 'root',
})
export class ImmediateEffectOptionsService {
  private settingsService = inject(SettingsService);
  private playerScoreManager = inject(PlayerScoreManager);
  private playerAgentsService = inject(PlayerAgentsService);
  private locationsService = inject(LocationsService);
  private boardSpacesService = inject(BoardSpacesService);
  private cardsService = inject(CardsService);
  private intriguesService = inject(IntriguesService);
  private gameModifiersService = inject(GameModifiersService);

  /** Effect types without known options are treated as resolvable. */
  hasImmediateEffectOptions(playerId: number, effectType: EffectType) {
    const options = this.getImmediateEffectOptions(playerId, effectType);
    if (!options) {
      return true;
    }
    return options.length > 0;
  }

  getIncreasableFactionTypes(playerId: number): ActiveFactionType[] {
    const playerScores = this.playerScoreManager.getPlayerScore(playerId);
    if (!playerScores) {
      return [];
    }
    const maxFactionInfluence = this.settingsService.getFactionInfluenceMaxScore();
    return activeFactionTypes.filter((factionType) => playerScores[factionType] < maxFactionInfluence);
  }

  getDecreasableFactionTypes(playerId: number): ActiveFactionType[] {
    const playerScores = this.playerScoreManager.getPlayerScore(playerId);
    if (!playerScores) {
      return [];
    }
    return activeFactionTypes.filter((factionType) => playerScores[factionType] > 0);
  }

  getLocationsWithPlayerAgents(playerId: number): DuneLocation[] {
    const playerFieldIds = this.getFieldIdsWithPlayerAgents(playerId);
    return this.locationsService.locations.filter((location) => playerFieldIds.includes(location.actionField.title.en));
  }

  getUnshieldedPlayerLocations(playerId: number): DuneLocation[] {
    const unshieldedLocationIds = this.locationsService
      .getPlayerLocations(playerId)
      .filter((playerLocation) => !playerLocation.isShielded)
      .map((playerLocation) => playerLocation.locationId);
    return this.locationsService.locations.filter((location) =>
      unshieldedLocationIds.includes(location.actionField.title.en),
    );
  }

  getBoardSpacesWithPlayerAgents(playerId: number): DuneLocation[] {
    const playerFieldIds = this.getFieldIdsWithPlayerAgents(playerId);
    const playerBoardSpaces = this.boardSpacesService.boardSpaces.filter((boardSpace) =>
      playerFieldIds.includes(boardSpace.title.en),
    );
    return this.convertBoardSpacesToLocations(playerBoardSpaces);
  }

  getBlockableBoardSpaces(): DuneLocation[] {
    const occupiedFieldIds = this.playerAgentsService.getPlayersAgentsOnFields().map((agent) => agent.fieldId);
    const blockableBoardSpaces = this.boardSpacesService.boardSpaces.filter(
      (boardSpace) => !occupiedFieldIds.includes(boardSpace.title.en),
    );
    return this.convertBoardSpacesToLocations(blockableBoardSpaces);
  }

  getDiscardableHandCards(playerId: number): ImperiumDeckCard[] {
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards ?? [];
    const playedCards = this.cardsService.playedPlayerCards;
    return playerHandCards.filter((card) => !playedCards.some((playedCard) => card.id === playedCard.cardId));
  }

  getDiscardPileCards(playerId: number): ImperiumDeckCard[] {
    return this.cardsService.getPlayerDiscardPile(playerId)?.cards ?? [];
  }

  getTrashableHandCards(playerId: number): ImperiumDeckCard[] {
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards ?? [];
    return this.filterTrashableCards(playerId, playerHandCards);
  }

  getTrashableDiscardPileCards(playerId: number): ImperiumDeckCard[] {
    return this.filterTrashableCards(playerId, this.getDiscardPileCards(playerId));
  }

  filterTrashableCards(playerId: number, cards: ImperiumDeckCard[]): ImperiumDeckCard[] {
    return cards.filter((card) => !this.gameModifiersService.isPlayerCardTrashBlocked(playerId, card.id));
  }

  getTrashableIntrigues(playerId: number): IntrigueDeckCard[] {
    return this.intriguesService.getPlayerIntrigues(playerId) ?? [];
  }

  private getImmediateEffectOptions(playerId: number, effectType: EffectType): unknown[] | undefined {
    switch (effectType) {
      case 'faction-influence-up-choice':
      case 'faction-influence-up-twice-choice':
        return this.getIncreasableFactionTypes(playerId);
      case 'faction-influence-down-choice':
        return this.getDecreasableFactionTypes(playerId);
      case 'location-control-choice':
        return this.getLocationsWithPlayerAgents(playerId);
      case 'shield-choice':
        return this.getUnshieldedPlayerLocations(playerId);
      case 'imperial-fief-choice':
        return this.locationsService.getAvailableImperialFiefLocations(playerId);
      case 'agent-lift':
        return this.getBoardSpacesWithPlayerAgents(playerId);
      case 'board-space-block':
        return this.getBlockableBoardSpaces();
      case 'card-discard':
        return this.getDiscardableHandCards(playerId);
      case 'card-return-to-hand':
        return this.getDiscardPileCards(playerId);
      case 'intrigue-trash':
        return this.getTrashableIntrigues(playerId);
      default:
        return undefined;
    }
  }

  private getFieldIdsWithPlayerAgents(playerId: number) {
    return this.playerAgentsService.getPlayerAgentsOnFields(playerId).map((agent) => agent.fieldId);
  }

  private convertBoardSpacesToLocations(boardSpaces: ActionField[]): DuneLocation[] {
    return boardSpaces.map((boardSpace) => ({
      actionField: boardSpace,
      color: this.settingsService.getBoardSpaceColor(boardSpace.actionType) ?? '',
      // The board space selector dialog does not use the board position.
      position: { marginTop: 0, marginLeft: 0 },
    }));
  }
}
