import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { BehaviorSubject, combineLatest, Subscription } from 'rxjs';

import { AIManager } from 'src/app/services/ai/ai.manager';
import { AudioManager } from 'src/app/services/audio-manager.service';
import { CardsService, ImperiumDeckCard, PlayerCardStack, PlayerPlotStack } from 'src/app/services/cards.service';
import { EffectsService } from 'src/app/services/game-effects.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { IntriguesService } from 'src/app/services/intrigues.service';
import { LoggingService } from 'src/app/services/log.service';
import { GameSessionService } from 'src/app/services/persistence/game-session.service';
import { PlayerResourcesService } from 'src/app/services/player-resources.service';
import { PlayersService } from 'src/app/services/players.service';
import { RoundService } from 'src/app/services/round.service';
import { SettingsService } from 'src/app/services/settings.service';
import { TranslateService } from 'src/app/services/translate-service';
import { IntrigueDeckCard } from 'src/app/types/intrigue';
import { Player } from 'src/app/types/player';
import { ImperiumCardsPreviewDialogComponent } from '../_common/dialogs/imperium-cards-preview-dialog/imperium-cards-preview-dialog.component';
import { canSwitchHandView, getShownHandPlayerId, HandView } from './shown-hand-player';

@Component({
  selector: 'dune-player-hand',
  templateUrl: './player-hand.component.html',
  styleUrls: ['./player-hand.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class PlayerHandComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  private gameManager = inject(GameManager);
  private cardsService = inject(CardsService);
  private intriguesService = inject(IntriguesService);
  private audioManager = inject(AudioManager);
  private settingsService = inject(SettingsService);
  private dialog = inject(MatDialog);
  private logService = inject(LoggingService);
  private playerresourcesService = inject(PlayerResourcesService);
  private roundService = inject(RoundService);
  private effectsService = inject(EffectsService);
  private aiManager = inject(AIManager);
  private gameSessionService = inject(GameSessionService);
  private playersService = inject(PlayersService);

  subscriptions: Subscription[] = [];

  shownPlayer: Player | undefined;
  shownPlayerId: number = 0;

  playerHandCards: PlayerCardStack | undefined;
  playerDiscardPiles: PlayerCardStack | undefined;
  activeCardId = '';
  hoveredCardId = '';
  playedPlayerCardId: string | undefined;

  playerPlots: PlayerPlotStack | undefined;

  playerIntrigues: IntrigueDeckCard[] | undefined;
  activeIntrigueId = '';

  showCards = false;
  cardsShown: 'hand' | 'discard' | 'deck' = 'hand';

  revealPlots = false;

  playerIsSessionHost = true;

  private handViewSubject = new BehaviorSubject<HandView>('own');
  handView: HandView = 'own';
  isShownPlayerActive = true;
  isHandViewSwitchable = false;

  /** Hands of players decided on other devices are shown face down, like the hands of AI players. */
  areShownCardsHidden = false;
  canManageShownCards = true;

  get canControlShownAIPlayer() {
    return !!this.shownPlayer?.isAI && this.playerIsSessionHost;
  }

  playerDeckCardsCount = 0;

  ngOnInit(): void {
    const shownPlayerSub = combineLatest([
      this.gameManager.activePlayerId$,
      this.playersService.players$,
      this.gameSessionService.playerIdsControlledByThisDevice$,
      this.handViewSubject,
    ]).subscribe(([activePlayerId, players, playerIdsOnThisDevice, handView]) => {
      const shownPlayerId = getShownHandPlayerId(activePlayerId, playerIdsOnThisDevice, handView);
      if (!this.shownPlayer || shownPlayerId !== this.shownPlayerId) {
        this.shownPlayerId = shownPlayerId;
        this.loadShownPlayerCards();
      }
      this.shownPlayer = players.find((player) => player.id === shownPlayerId);
      this.isShownPlayerActive = shownPlayerId === activePlayerId;
      this.handView = handView;
      this.isHandViewSwitchable = canSwitchHandView(activePlayerId, playerIdsOnThisDevice);

      this.canManageShownCards = this.gameSessionService.isPlayerDecidedOnThisDevice(shownPlayerId);
      this.areShownCardsHidden = !!this.shownPlayer?.isAI || !this.canManageShownCards;
    });

    const currentRoundPhaseSub = this.roundService.currentRoundPhase$.subscribe((roundPhase) => {
      this.revealPlots = roundPhase === 'combat-resolvement' && this.roundService.isFinale;
    });

    const playerHandsSub = this.cardsService.playerHands$.subscribe((playerHandCards) => {
      this.playerHandCards = playerHandCards.find((x) => x.playerId === this.shownPlayerId);
    });

    const playerDiscardPilesSub = this.cardsService.playerDiscardPiles$.subscribe((playerDiscardPiles) => {
      this.playerDiscardPiles = playerDiscardPiles.find((x) => x.playerId === this.shownPlayerId);
    });

    const playerDecksSub = this.cardsService.playerDecks$.subscribe((playerDecks) => {
      this.playerDeckCardsCount = playerDecks.find((x) => x.playerId === this.shownPlayerId)?.cards.length ?? 0;
    });

    const playerPlotsSub = this.cardsService.playerPlots$.subscribe((playerPlots) => {
      this.playerPlots = playerPlots.find((x) => x.playerId === this.shownPlayerId);
    });

    const playedPlayerCardsSub = this.cardsService.playedPlayerCards$.subscribe((playedPlayerCards) => {
      this.playedPlayerCardId = playedPlayerCards.find((x) => x.playerId === this.shownPlayerId)?.cardId;
    });

    const playersIntriguesSub = this.intriguesService.playersIntrigues$.subscribe((playerIntrigues) => {
      this.playerIntrigues = this.intriguesService.getPlayerIntrigues(this.shownPlayerId);
    });

    const isHostSub = this.gameSessionService.isHost$.subscribe((isHost) => {
      this.playerIsSessionHost = isHost;
    });

    this.subscriptions.push(
      shownPlayerSub,
      currentRoundPhaseSub,
      playerHandsSub,
      playerDiscardPilesSub,
      playerPlotsSub,
      playedPlayerCardsSub,
      playersIntriguesSub,
      playerDecksSub,
      isHostSub,
    );
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  onHandViewToggled(showActivePlayerHand: boolean) {
    this.handViewSubject.next(showActivePlayerHand ? 'active' : 'own');
  }

  onToggleShowCardsClicked() {
    this.activeCardId = '';
    this.showCards = !this.showCards;
  }

  onDrawCardClicked() {
    if (!this.shownPlayer) {
      return;
    }

    this.audioManager.playSound('card-draw');
    this.cardsService.drawPlayerCardsFromDeck(this.shownPlayerId, 1);

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onAddFoldspaceToHandClicked() {
    if (!this.shownPlayer) {
      return;
    }

    const foldspaceCard = this.settingsService.getCustomCards()?.find((x) => x.type === 'foldspace');
    if (foldspaceCard) {
      this.effectsService.addRewardToPlayer(this.shownPlayerId, {
        type: 'foldspace',
      });
    }

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onShowHandClicked() {
    this.cardsShown = 'hand';
  }

  onShowDiscardPileClicked() {
    this.cardsShown = 'discard';
  }

  onShowDeckClicked() {
    this.cardsShown = 'deck';
  }

  onPlayCardClicked(card: ImperiumDeckCard) {
    this.cardsService.setPlayedPlayerCard(this.shownPlayerId, card.id);
    this.logService.logPlayerPlayedCard(this.shownPlayerId, this.t.translateLS(card.name));
  }

  onUnPlayCardClicked(cardId: string) {
    this.cardsService.unsetPlayedPlayerCard(this.shownPlayerId, cardId);
  }

  onDiscardCardClicked(card: ImperiumDeckCard) {
    this.gameManager.discardImperiumCardFromHand(this.shownPlayerId, card);
    this.activeCardId = '';
  }

  onTrashHandCardClicked(card: ImperiumDeckCard) {
    this.gameManager.trashImperiumCard(this.shownPlayerId, card, 'hand');
    this.activeCardId = '';
  }

  onAIDiscardCardClicked() {
    if (!this.shownPlayer) {
      return;
    }

    this.audioManager.playSound('card-discard');
    this.gameManager.aiDiscardHandCard(this.shownPlayerId);

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onAITrashCardFromHandClicked() {
    if (!this.shownPlayer) {
      return;
    }

    this.audioManager.playSound('card-discard');
    this.aiManager.aiTrashCardFromHand(this.shownPlayerId);

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onAITrashCardFromDiscardPileClicked() {
    if (!this.shownPlayer) {
      return;
    }

    this.audioManager.playSound('card-discard');
    this.aiManager.aiTrashCardFromDiscardPile(this.shownPlayerId);

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onAIAddCardToHandFromDiscardPileClicked() {
    if (!this.shownPlayer) {
      return;
    }

    this.audioManager.playSound('card-discard');
    this.aiManager.getCardToReturnToHandFromDiscardPile(this.shownPlayerId);

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onAITrashIntrigueClicked() {
    if (!this.shownPlayer) {
      return;
    }

    this.aiManager.aiTrashIntrigue(this.shownPlayerId);

    this.aiManager.setPreferredFieldsForAIPlayer(this.shownPlayerId);
  }

  onReturnDiscardedCardToHandClicked(card: ImperiumDeckCard) {
    if (this.shownPlayer) {
      this.cardsService.returnDiscardedPlayerCardToHand(this.shownPlayerId, card);
      this.activeCardId = '';
    }
  }

  onTrashDiscardedCardClicked(card: ImperiumDeckCard) {
    if (this.shownPlayer) {
      this.gameManager.trashImperiumCard(this.shownPlayerId, card, 'discard-pile');
      this.activeCardId = '';
    }
  }

  onShuffleDiscardPileUnderDeckClicked() {
    if (this.shownPlayer) {
      this.cardsService.shufflePlayerDiscardPileUnderDeck(this.shownPlayerId);
    }
  }

  onShowTopCardClicked() {
    if (this.shownPlayer) {
      const deck = this.cardsService.getPlayerDeck(this.shownPlayer.id)?.cards;
      if (deck && deck.length > 0) {
        const topCard = deck[0];

        const dialogRef = this.dialog.open(ImperiumCardsPreviewDialogComponent, {
          data: {
            title: 'Top Deck Card',
            imperiumCards: [topCard],
          },
        });
      }
    }
  }

  onShuffleDeckClicked() {
    if (this.shownPlayer) {
      this.cardsService.shufflePlayerDeck(this.shownPlayerId);
    }
  }

  onPlayIntrigueClicked(intrigue: IntrigueDeckCard) {
    this.gameManager.playPlayerIntrigue(this.shownPlayerId, intrigue);
  }

  onTrashIntrigueClicked(intrigue: IntrigueDeckCard) {
    this.gameManager.trashPlayerIntrigue(this.shownPlayerId, intrigue);
  }

  setCardActive(cardId: string) {
    if (this.activeCardId !== cardId) {
      this.activeCardId = cardId;
    } else {
      this.activeCardId = '';
    }
  }

  setCardHover(cardId: string) {
    if (this.hoveredCardId !== cardId) {
      this.hoveredCardId = cardId;
    } else {
      this.hoveredCardId = '';
    }
  }

  setIntrigueActive(cardId: string) {
    if (this.activeIntrigueId !== cardId) {
      this.activeIntrigueId = cardId;
    } else {
      this.activeIntrigueId = '';
    }
  }

  public trackCount(index: number, card: any) {
    return index + card.id;
  }

  private loadShownPlayerCards() {
    this.playerHandCards = this.cardsService.playerHands.find((x) => x.playerId === this.shownPlayerId);
    this.playerDiscardPiles = this.cardsService.playerDiscardPiles.find((x) => x.playerId === this.shownPlayerId);
    this.playerDeckCardsCount = this.cardsService.getPlayerDeck(this.shownPlayerId)?.cards.length ?? 0;
    this.playedPlayerCardId = this.cardsService.playedPlayerCards.find((x) => x.playerId === this.shownPlayerId)?.cardId;

    this.playerPlots = this.cardsService.playerPlots.find((x) => x.playerId === this.shownPlayerId);

    this.playerIntrigues = this.intriguesService.getPlayerIntrigues(this.shownPlayerId);
    this.showCards = false;
    this.cardsShown = 'hand';
    this.activeCardId = '';
    this.activeIntrigueId = '';
  }
}
