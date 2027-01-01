import { TestBed } from '@angular/core/testing';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { GAME_STATE_STORAGE, GameStateStorage } from './persistence/game-state-storage';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  let storedItems: Map<string, string>;

  beforeEach(() => {
    storedItems = new Map<string, string>();
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_STATE_STORAGE, useValue: createInMemoryStorage(storedItems) }],
    });
  });

  it('keeps the colorblind mode out of the settings shared with multiplayer sessions', () => {
    const settingsService = TestBed.inject(SettingsService);
    const persistenceService = TestBed.inject(GameStatePersistenceService);

    settingsService.setColorblindModeActive(true);

    expect(storedItems.get('isColorblindModeActive')).toBe('true');
    expect(persistenceService.exportSnapshot('host-setup')['isColorblindModeActive']).toBeUndefined();
  });
});

function createInMemoryStorage(storedItems: Map<string, string>): GameStateStorage {
  return {
    readItem: (key) => storedItems.get(key) ?? null,
    writeItem: (key, serializedValue) => storedItems.set(key, serializedValue),
    removeItem: (key) => storedItems.delete(key),
  };
}
