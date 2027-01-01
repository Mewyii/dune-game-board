import { TestBed } from '@angular/core/testing';
import { GAME_STATE_STORAGE, GameStateStorage } from '../services/persistence/game-state-storage';
import { SettingsService } from '../services/settings.service';
import { PlayerColorPipe } from './player-color';

describe('PlayerColorPipe', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PlayerColorPipe, { provide: GAME_STATE_STORAGE, useValue: createInMemoryStorage() }],
    });
  });

  it('switches to the colorblind palette when the colorblind mode is activated', () => {
    const playerColorPipe = TestBed.inject(PlayerColorPipe);
    const settingsService = TestBed.inject(SettingsService);

    settingsService.setColorblindModeActive(true);

    expect(playerColorPipe.transform(2)).toBe('rgb(86, 180, 233)');
    expect(playerColorPipe.transform(5, 'fontColor')).toBe('#e1e1e1');
  });
});

function createInMemoryStorage(): GameStateStorage {
  const storedItems = new Map<string, string>();
  return {
    readItem: (key) => storedItems.get(key) ?? null,
    writeItem: (key, serializedValue) => storedItems.set(key, serializedValue),
    removeItem: (key) => storedItems.delete(key),
  };
}
