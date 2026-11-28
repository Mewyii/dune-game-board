import { Injectable, inject } from '@angular/core';
import { CardsService, ImperiumDeckCard } from 'src/app/services/cards.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { IntriguesService } from 'src/app/services/intrigues.service';
import { IntrigueDeckCard } from 'src/app/types/intrigue';
import {
  ImperiumCardSelectorData,
  ImperiumCardsPreviewDialogComponent,
} from '../_common/dialogs/imperium-cards-preview-dialog/imperium-cards-preview-dialog.component';
import {
  IntrigueSelectorData,
  IntriguesPreviewDialogComponent,
} from '../_common/dialogs/intrigues-preview-dialog/intrigues-preview-dialog.component';
import { ImmediateEffectDialog, ImmediateEffectDialogRequest } from './immediate-effect-dialog';

/** Builds the dialogs of immediate effects that choose imperium cards or intrigues. */
@Injectable({
  providedIn: 'root',
})
export class CardEffectDialogsService {
  private gameManager = inject(GameManager);
  private cardsService = inject(CardsService);
  private intriguesService = inject(IntriguesService);

  createCardEffectDialog(request: ImmediateEffectDialogRequest): ImmediateEffectDialog | undefined {
    switch (request.effect.choice) {
      case 'card-discard':
        return this.createCardDiscardDialog(request);
      case 'card-return-to-hand':
        return this.createCardReturnToHandDialog(request);
      case 'card-trash':
        return this.createCardTrashDialog(request);
      case 'card-trash-from-hand':
        return this.createCardTrashFromHandDialog(request);
      case 'card-trash-in-play':
        return this.createCardTrashInPlayDialog(request);
      case 'intrigue-trash':
        return this.createIntrigueTrashDialog(request);
      default:
        return undefined;
    }
  }

  private createCardDiscardDialog(request: ImmediateEffectDialogRequest) {
    const playerId = request.effect.playerId;
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards ?? [];
    const playedCards = this.cardsService.playedPlayerCards;
    const discardableCards = playerHandCards.filter(
      (card) => !playedCards.some((playedCard) => card.id === playedCard.cardId),
    );

    return this.createImperiumCardsDialog(request, discardableCards, 'negative', (card) =>
      this.gameManager.discardImperiumCardFromHand(playerId, card),
    );
  }

  private createCardReturnToHandDialog(request: ImmediateEffectDialogRequest) {
    const playerId = request.effect.playerId;
    const discardPileCards = this.cardsService.getPlayerDiscardPile(playerId)?.cards ?? [];

    return this.createImperiumCardsDialog(request, discardPileCards, 'positive', (card) =>
      this.gameManager.returnDiscardedPlayerCardToHand(playerId, card),
    );
  }

  private createCardTrashDialog(request: ImmediateEffectDialogRequest) {
    const playerId = request.effect.playerId;
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards ?? [];
    const discardPileCards = this.cardsService.getPlayerDiscardPile(playerId)?.cards ?? [];

    return this.createImperiumCardsDialog(request, [...playerHandCards, ...discardPileCards], 'positive', (card) => {
      const isHandCard = playerHandCards.some((handCard) => handCard.id === card.id);
      this.gameManager.trashImperiumCard(playerId, card, isHandCard ? 'hand' : 'discard-pile');
    });
  }

  private createCardTrashFromHandDialog(request: ImmediateEffectDialogRequest) {
    const playerId = request.effect.playerId;
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards ?? [];

    return this.createImperiumCardsDialog(request, playerHandCards, 'positive', (card) =>
      this.gameManager.trashImperiumCard(playerId, card, 'hand'),
    );
  }

  private createCardTrashInPlayDialog(request: ImmediateEffectDialogRequest) {
    const playerId = request.effect.playerId;
    const discardPileCards = this.cardsService.getPlayerDiscardPile(playerId)?.cards ?? [];

    return this.createImperiumCardsDialog(request, discardPileCards, 'positive', (card) =>
      this.gameManager.trashImperiumCard(playerId, card, 'discard-pile'),
    );
  }

  private createIntrigueTrashDialog(request: ImmediateEffectDialogRequest): ImmediateEffectDialog | undefined {
    const playerId = request.effect.playerId;
    const playerIntrigues = this.intriguesService.getPlayerIntrigues(playerId) ?? [];
    if (playerIntrigues.length < 1) {
      return undefined;
    }

    const data: IntrigueSelectorData = {
      title: request.title,
      playerId,
      intrigues: playerIntrigues,
      mode: request.mode,
      colorScheme: 'negative',
    };
    return {
      component: IntriguesPreviewDialogComponent,
      data,
      applySelection: (intrigue) => this.gameManager.trashPlayerIntrigue(playerId, intrigue as IntrigueDeckCard),
    };
  }

  private createImperiumCardsDialog(
    request: ImmediateEffectDialogRequest,
    imperiumCards: ImperiumDeckCard[],
    colorScheme: ImperiumCardSelectorData['colorScheme'],
    applyCard: (card: ImperiumDeckCard) => void,
  ): ImmediateEffectDialog | undefined {
    if (imperiumCards.length < 1) {
      return undefined;
    }

    const data: ImperiumCardSelectorData = {
      title: request.title,
      playerId: request.effect.playerId,
      imperiumCards,
      mode: request.mode,
      colorScheme,
    };
    return {
      component: ImperiumCardsPreviewDialogComponent,
      data,
      applySelection: (card) => applyCard(card as ImperiumDeckCard),
    };
  }
}
