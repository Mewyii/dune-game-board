import { TestBed } from '@angular/core/testing';
import { AudioManager } from './audio-manager.service';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { GAME_STATE_STORAGE, GameStateStorage } from './persistence/game-state-storage';

const spiceSoundUrl = 'assets/audio/sounds/spice.mp3';
const conflictSoundUrl = 'assets/audio/sounds/conflict.mp3';

describe('AudioManager', () => {
  let playedSoundUrls: string[];
  let audioManager: AudioManager;
  let persistenceService: GameStatePersistenceService;

  beforeEach(() => {
    vi.useFakeTimers();
    playedSoundUrls = [];
    vi.stubGlobal('Audio', createFakeAudioClass(playedSoundUrls));
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_STATE_STORAGE, useValue: createInMemoryStorage() }],
    });
    audioManager = TestBed.inject(AudioManager);
    persistenceService = TestBed.inject(GameStatePersistenceService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('plays the sounds another device of the session added', () => {
    audioManager.playSound('troops');
    const knownSounds = persistenceService.exportValues(['playedSounds'])['playedSounds'] as unknown[];
    playedSoundUrls.length = 0;

    persistenceService.applySnapshot({
      playedSounds: [
        ...knownSounds,
        { id: 'remote-spice', sound: 'spice', chorusAmount: 2 },
        { id: 'remote-conflict', sound: 'conflict', chorusAmount: 1 },
      ],
    });
    vi.runAllTimers();

    expect(playedSoundUrls.sort()).toEqual([conflictSoundUrl, spiceSoundUrl, spiceSoundUrl]);
  });

  it('does not replay the sound history of a joined session', () => {
    audioManager.playSound('troops');
    playedSoundUrls.length = 0;

    persistenceService.applySnapshot({ playedSounds: [{ id: 'old-spice', sound: 'spice', chorusAmount: 1 }] });
    vi.runAllTimers();

    expect(playedSoundUrls).toEqual([]);
  });

  it('keeps local only sounds out of the synchronized sounds', () => {
    audioManager.playSound('click', { isLocalOnly: true });

    expect(playedSoundUrls).toEqual(['assets/audio/sounds/click.mp3']);
    expect(persistenceService.exportValues(['playedSounds'])).toEqual({ playedSounds: [] });
  });
});

function createFakeAudioClass(playedSoundUrls: string[]) {
  return class {
    volume = 1;

    constructor(private url: string) {}

    play() {
      playedSoundUrls.push(this.url);
      return Promise.resolve();
    }
  };
}

function createInMemoryStorage(): GameStateStorage {
  const storedItems = new Map<string, string>();
  return {
    readItem: (key) => storedItems.get(key) ?? null,
    writeItem: (key, serializedValue) => storedItems.set(key, serializedValue),
    removeItem: (key) => storedItems.delete(key),
  };
}
