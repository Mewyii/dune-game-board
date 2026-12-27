import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';

const defaultAmbientVolume = 0.9;
const defaultSoundEffectsVolume = 1;

/** Keeps the balance between the two ambient tracks the game has always used (0.3 effects vs. 0.9 music). */
export const ambientEffectsToMusicVolumeRatio = 0.3 / 0.9;

@Injectable({
  providedIn: 'root',
})
export class AudioVolumeService {
  private persistenceService = inject(GameStatePersistenceService);

  private ambientVolumeSubject = new BehaviorSubject<number>(defaultAmbientVolume);
  ambientVolume$ = this.ambientVolumeSubject.asObservable();

  private soundEffectsVolumeSubject = new BehaviorSubject<number>(defaultSoundEffectsVolume);
  soundEffectsVolume$ = this.soundEffectsVolumeSubject.asObservable();

  constructor() {
    this.persistenceService.bindSubjectToStorage('ambientVolume', this.ambientVolumeSubject, { scope: 'local' });
    this.persistenceService.bindSubjectToStorage('soundEffectsVolume', this.soundEffectsVolumeSubject, { scope: 'local' });
  }

  get soundEffectsVolume() {
    return this.soundEffectsVolumeSubject.value;
  }

  setAmbientVolume(volume: number) {
    this.ambientVolumeSubject.next(volume);
  }

  setSoundEffectsVolume(volume: number) {
    this.soundEffectsVolumeSubject.next(volume);
  }
}
