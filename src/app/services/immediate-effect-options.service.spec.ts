import { TestBed } from '@angular/core/testing';
import { BoardSpacesService } from './board-spaces.service';
import { CardsService } from './cards.service';
import { ImmediateEffectOptionsService } from './immediate-effect-options.service';
import { IntriguesService } from './intrigues.service';
import { LocationsService } from './location-manager.service';
import { PlayerAgentsService } from './player-agents.service';
import { PlayerScore, PlayerScoreManager } from './player-score-manager.service';
import { SettingsService } from './settings.service';

describe('ImmediateEffectOptionsService', () => {
  const playerId = 2;

  it('has no options to lower faction influence for a player without any influence', () => {
    const optionsService = createOptionsService(createPlayerScore({ emperor: 0, guild: 0, bene: 0, fremen: 0 }));

    expect(optionsService.hasImmediateEffectOptions(playerId, 'faction-influence-down-choice')).toBe(false);
  });

  it('has options to lower faction influence for a player with influence at the Bene Gesserit', () => {
    const optionsService = createOptionsService(createPlayerScore({ emperor: 0, guild: 0, bene: 1, fremen: 0 }));

    expect(optionsService.hasImmediateEffectOptions(playerId, 'faction-influence-down-choice')).toBe(true);
  });

  it('has no options to raise faction influence when every faction is at the maximum', () => {
    const optionsService = createOptionsService(createPlayerScore({ emperor: 6, guild: 6, bene: 6, fremen: 6 }));

    expect(optionsService.hasImmediateEffectOptions(playerId, 'faction-influence-up-choice')).toBe(false);
  });

  function createPlayerScore(factionScores: Pick<PlayerScore, 'emperor' | 'guild' | 'bene' | 'fremen'>): PlayerScore {
    return { playerId, victoryPoints: 1, ...factionScores };
  }

  function createOptionsService(playerScore: PlayerScore) {
    TestBed.configureTestingModule({
      providers: [
        { provide: PlayerScoreManager, useValue: { getPlayerScore: () => playerScore } },
        { provide: SettingsService, useValue: { getFactionInfluenceMaxScore: () => 6 } },
        { provide: PlayerAgentsService, useValue: {} },
        { provide: LocationsService, useValue: {} },
        { provide: BoardSpacesService, useValue: {} },
        { provide: CardsService, useValue: {} },
        { provide: IntriguesService, useValue: {} },
      ],
    });
    return TestBed.inject(ImmediateEffectOptionsService);
  }
});
