import { TestBed } from '@angular/core/testing';
import { CardsService, ImperiumDeckCard, ImperiumRowCard, PlayerCardStack } from './cards.service';
import { CardConfiguratorService } from './configurators/card-configurator.service';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { PlayersService } from './players.service';
import { SettingsService } from './settings.service';

describe('CardsService', () => {
  const playerId = 1;

  it('moves a card removed from the imperium row to the imperium deck discard pile', () => {
    const removedCard = createImperiumRowCard('feyd-rautha-card');
    const cardsService = createCardsService({
      imperiumRow: [removedCard],
      imperiumDeck: [createImperiumDeckCard('next-card')],
    });

    cardsService.removeCardFromImperiumRow(removedCard);

    expect(cardsService.imperiumDeckDiscardPile.map((card) => card.id)).toEqual(['feyd-rautha-card']);
  });

  it('keeps the discard pile empty when no card can refill the imperium row', () => {
    const removedCard = createImperiumRowCard('feyd-rautha-card');
    const cardsService = createCardsService({ imperiumRow: [removedCard], imperiumDeck: [] });

    cardsService.removeCardFromImperiumRow(removedCard);

    expect(cardsService.imperiumDeckDiscardPile).toEqual([]);
  });

  it('moves a trashed bought card to the imperium deck discard pile and counts it as bought', () => {
    const boughtCard = createImperiumDeckCard('bought-card', { persuasionCosts: 3 });
    const cardsService = createCardsService({ playerHands: [{ playerId, cards: [boughtCard] }] });

    cardsService.trashPlayerHandCard(playerId, boughtCard);

    expect(cardsService.imperiumDeckDiscardPile.map((card) => card.id)).toEqual(['bought-card']);
    expect(cardsService.getPlayerTrashedCards(playerId)).toEqual({
      playerId,
      trashedStartingCards: 0,
      trashedBoughtCards: 1,
    });
  });

  it('counts a trashed starting card without adding it to the imperium deck discard pile', () => {
    const startingCard = createImperiumDeckCard('starting-card');
    const cardsService = createCardsService({ playerHands: [{ playerId, cards: [startingCard] }] });

    cardsService.trashPlayerHandCard(playerId, startingCard);

    expect(cardsService.imperiumDeckDiscardPile).toEqual([]);
    expect(cardsService.getPlayerTrashedCards(playerId)).toEqual({
      playerId,
      trashedStartingCards: 1,
      trashedBoughtCards: 0,
    });
  });

  function createImperiumDeckCard(id: string, adjustments: Partial<ImperiumDeckCard> = {}): ImperiumDeckCard {
    return { id, type: 'imperium-card', name: { en: id, de: id }, ...adjustments } as ImperiumDeckCard;
  }

  function createImperiumRowCard(id: string): ImperiumRowCard {
    return { ...createImperiumDeckCard(id), status: 'present' };
  }

  function createCardsService(storedState: {
    imperiumRow?: ImperiumRowCard[];
    imperiumDeck?: ImperiumDeckCard[];
    playerHands?: PlayerCardStack[];
  }) {
    const persistedSubjects: Record<string, unknown> = {
      imperiumRow: storedState.imperiumRow ?? [],
      imperiumDeck: storedState.imperiumDeck ?? [],
      playerHandCards: storedState.playerHands ?? [],
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: GameStatePersistenceService,
          useValue: {
            bindSubjectToStorage: (key: string, subject: { next: (value: unknown) => void }) => {
              if (key in persistedSubjects) {
                subject.next(persistedSubjects[key]);
              }
            },
          },
        },
        { provide: PlayersService, useValue: {} },
        { provide: CardConfiguratorService, useValue: {} },
        { provide: SettingsService, useValue: {} },
      ],
    });
    return TestBed.inject(CardsService);
  }
});
