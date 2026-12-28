import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AudioVolumeService } from './audio-volume.service';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';

export type SoundType =
  | 'click'
  | 'click-soft'
  | 'tech-tile'
  | 'atmospheric'
  | 'conflict'
  | 'ping'
  | 'water'
  | 'solari'
  | 'spice'
  | 'aquire-tech'
  | 'dreadnought'
  | 'high-council'
  | 'victory-point'
  | 'swordmaster'
  | 'intrigue'
  | 'troops'
  | 'combat'
  | 'sword'
  | 'fog'
  | 'card-draw'
  | 'card-discard'
  | 'signet'
  | 'location-control'
  | 'tech-agent'
  | 'click-reverse'
  | 'influence'
  | 'focus'
  | 'game-start'
  | 'leader-heal'
  | 'leader-wound'
  | 'leader-lock-in'
  | 'trash-card'
  | 'card-reveal'
  | 'card-buy'
  | 'shield';

export interface Sound {
  url: string;
  volume: number;
}

export interface PlaySoundOptions {
  chorusAmount?: number;
  /** Local sounds (e.g. clicks) aren't played on the other devices of a game session. */
  isLocalOnly?: boolean;
}

interface PlayedSound {
  id: string;
  sound: SoundType;
  chorusAmount: number;
}

const maxStoredPlayedSounds = 30;
const delayBetweenChorusSoundsInMs = 200;
const delayBetweenReceivedSoundsInMs = 150;

@Injectable({
  providedIn: 'root',
})
export class AudioManager {
  private sounds: { [key in SoundType]: Sound } = {
    click: { url: 'assets/audio/sounds/click.mp3', volume: 0.66 },
    'click-soft': { url: 'assets/audio/sounds/click-minor.mp3', volume: 0.33 },
    'tech-tile': { url: 'assets/audio/sounds/flip.mp3', volume: 0.25 },
    atmospheric: { url: 'assets/audio/sounds/intro.mp3', volume: 1.0 },
    conflict: { url: 'assets/audio/sounds/conflict.mp3', volume: 0.33 },
    ping: { url: 'assets/audio/sounds/next-round.mp3', volume: 0.66 },
    solari: { url: 'assets/audio/sounds/solari.mp3', volume: 1.0 },
    spice: { url: 'assets/audio/sounds/spice.mp3', volume: 1.0 },
    water: { url: 'assets/audio/sounds/water.mp3', volume: 0.2 },
    'aquire-tech': { url: 'assets/audio/sounds/aquire-tech.mp3', volume: 0.4 },
    dreadnought: { url: 'assets/audio/sounds/dreadnought.mp3', volume: 0.4 },
    sword: { url: 'assets/audio/sounds/sword.mp3', volume: 0.15 },
    'high-council': { url: 'assets/audio/sounds/high-council.mp3', volume: 1.0 },
    'victory-point': { url: 'assets/audio/sounds/victory-point.mp3', volume: 0.2 },
    swordmaster: { url: 'assets/audio/sounds/swordmaster.mp3', volume: 0.3 },
    intrigue: { url: 'assets/audio/sounds/intrigue.mp3', volume: 0.3 },
    troops: { url: 'assets/audio/sounds/troops.mp3', volume: 0.8 },
    combat: { url: 'assets/audio/sounds/combat.mp3', volume: 0.25 },
    fog: { url: 'assets/audio/sounds/fog.mp3', volume: 1.0 },
    'card-draw': { url: 'assets/audio/sounds/card-draw.mp3', volume: 1.0 },
    'card-discard': { url: 'assets/audio/sounds/card-discard.mp3', volume: 0.66 },
    signet: { url: 'assets/audio/sounds/signet.mp3', volume: 1.0 },
    'location-control': { url: 'assets/audio/sounds/location-control.mp3', volume: 0.33 },
    'tech-agent': { url: 'assets/audio/sounds/tech.mp3', volume: 0.5 },
    'click-reverse': { url: 'assets/audio/sounds/click-reverse.mp3', volume: 1.0 },
    influence: { url: 'assets/audio/sounds/influence.mp3', volume: 0.3 },
    focus: { url: 'assets/audio/sounds/focus.mp3', volume: 0.33 },
    'game-start': { url: 'assets/audio/sounds/game-start.mp3', volume: 0.5 },
    'leader-heal': { url: 'assets/audio/sounds/leader-heal.mp3', volume: 0.5 },
    'leader-wound': { url: 'assets/audio/sounds/leader-wound.mp3', volume: 0.5 },
    'leader-lock-in': { url: 'assets/audio/sounds/leader-lock-in.mp3', volume: 0.3 },
    'trash-card': { url: 'assets/audio/sounds/trash-card.mp3', volume: 0.1 },
    'card-reveal': { url: 'assets/audio/sounds/card-reveal.mp3', volume: 0.25 },
    'card-buy': { url: 'assets/audio/sounds/card-buy.mp3', volume: 0.4 },
    shield: { url: 'assets/audio/sounds/card-buy.mp3', volume: 0.3 },
  };

  private audioVolumeService = inject(AudioVolumeService);
  private persistenceService = inject(GameStatePersistenceService);

  /** Synchronized with the game session, so the other devices play the sounds of this device as well. */
  private playedSoundsSubject = new BehaviorSubject<PlayedSound[]>([]);
  private knownPlayedSoundIds = new Set<string>();

  constructor() {
    this.persistenceService.bindSubjectToStorage('playedSounds', this.playedSoundsSubject, { scope: 'game' });
    this.playedSoundsSubject.subscribe((playedSounds) => this.playSoundsReceivedFromOtherDevices(playedSounds));
  }

  playSound(sound: SoundType, options: PlaySoundOptions = {}) {
    const chorusAmount = options.chorusAmount ?? 1;
    if (!options.isLocalOnly) {
      this.recordPlayedSound(sound, chorusAmount);
    }
    this.playWithChorus(sound, chorusAmount);
  }

  private recordPlayedSound(sound: SoundType, chorusAmount: number) {
    const playedSound: PlayedSound = { id: crypto.randomUUID(), sound, chorusAmount };
    this.knownPlayedSoundIds.add(playedSound.id);

    const playedSounds = [...this.playedSoundsSubject.value, playedSound].slice(-maxStoredPlayedSounds);
    this.playedSoundsSubject.next(playedSounds);
  }

  /**
   * Unknown sounds are only played if the list also contains a known sound. Otherwise the list belongs to another game
   * (e.g. after joining a session or restoring the local game after leaving it) and its sounds are long over.
   */
  private playSoundsReceivedFromOtherDevices(playedSounds: PlayedSound[]) {
    const unknownSounds = playedSounds.filter((playedSound) => !this.knownPlayedSoundIds.has(playedSound.id));
    const hasKnownSound = unknownSounds.length < playedSounds.length;

    if (hasKnownSound) {
      unknownSounds.forEach((playedSound, index) => {
        setTimeout(
          () => this.playWithChorus(playedSound.sound, playedSound.chorusAmount),
          index * delayBetweenReceivedSoundsInMs,
        );
      });
    }

    this.knownPlayedSoundIds = new Set(playedSounds.map((playedSound) => playedSound.id));
  }

  private playWithChorus(sound: SoundType, chorusAmount: number) {
    const soundToPlay = this.sounds[sound];
    if (!soundToPlay) {
      return;
    }

    this.play(soundToPlay);
    if (chorusAmount > 1) {
      setTimeout(() => this.playWithChorus(sound, chorusAmount - 1), delayBetweenChorusSoundsInMs);
    }
  }

  private play(sound: Sound) {
    const audio = new Audio(sound.url);
    audio.volume = sound.volume * this.audioVolumeService.soundEffectsVolume;
    audio.play();
  }
}
