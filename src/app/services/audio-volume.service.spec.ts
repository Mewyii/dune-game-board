import { TestBed } from '@angular/core/testing';
import { AudioVolumeService } from './audio-volume.service';
import { GAME_STATE_STORAGE, GameStateStorage } from './persistence/game-state-storage';

describe('AudioVolumeService', () => {
  let storedItems: Map<string, string>;

  function createService() {
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_STATE_STORAGE, useValue: createInMemoryStorage(storedItems) }],
    });
    return TestBed.inject(AudioVolumeService);
  }

  beforeEach(() => {
    storedItems = new Map<string, string>();
  });

  it('restores the stored volumes after a reload', () => {
    storedItems.set('ambientVolume', '0.4');
    storedItems.set('soundEffectsVolume', '0.6');

    const audioVolumeService = createService();

    expect(audioVolumeService.soundEffectsVolume).toBe(0.6);
    audioVolumeService.ambientVolume$.subscribe((volume) => expect(volume).toBe(0.4));
  });

  it('persists changed volumes', () => {
    const audioVolumeService = createService();

    audioVolumeService.setAmbientVolume(0.25);
    audioVolumeService.setSoundEffectsVolume(0.5);

    expect(storedItems.get('ambientVolume')).toBe('0.25');
    expect(storedItems.get('soundEffectsVolume')).toBe('0.5');
  });
});

function createInMemoryStorage(storedItems: Map<string, string>): GameStateStorage {
  return {
    readItem: (key) => storedItems.get(key) ?? null,
    writeItem: (key, serializedValue) => storedItems.set(key, serializedValue),
    removeItem: (key) => storedItems.delete(key),
  };
}
