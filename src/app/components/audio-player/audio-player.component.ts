import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { PlayingSound } from './soundcloud-player/soundcloud-player.component';
import { AudioVolumeService, ambientEffectsToMusicVolumeRatio } from 'src/app/services/audio-volume.service';
import { SettingsService } from 'src/app/services/settings.service';
import { TranslateService } from 'src/app/services/translate-service';

const soundCloudMaxVolume = 40;

@Component({
  selector: 'dune-audio-player',
  templateUrl: './audio-player.component.html',
  styleUrls: ['./audio-player.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AudioPlayerComponent implements OnInit, OnDestroy {
  private settingsService = inject(SettingsService);
  private audioVolumeService = inject(AudioVolumeService);
  t = inject(TranslateService);

  public showAudioSelection = false;
  public autoplayMusic = false;
  public ambientVolume = 0;
  public soundEffectsVolume = 0;
  public musicPlayerVolume = 0;
  public ambientEffectsPlayerVolume = 0;
  public currentMusic: PlayingSound | undefined;

  subscriptions: Subscription[] = [];

  ngOnInit(): void {
    const autoPlaySub = this.settingsService.autoplayMusic$.subscribe((value) => {
      this.autoplayMusic = value;
    });
    const ambientVolumeSub = this.audioVolumeService.ambientVolume$.subscribe((volume) => {
      this.ambientVolume = volume;
      this.musicPlayerVolume = volume * soundCloudMaxVolume;
      this.ambientEffectsPlayerVolume = volume * ambientEffectsToMusicVolumeRatio * soundCloudMaxVolume;
    });
    const soundEffectsVolumeSub = this.audioVolumeService.soundEffectsVolume$.subscribe((volume) => {
      this.soundEffectsVolume = volume;
    });
    this.subscriptions.push(autoPlaySub, ambientVolumeSub, soundEffectsVolumeSub);
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  onAutoplayMusicClicked() {
    this.settingsService.setAutoplayMusic(!this.autoplayMusic);
  }

  onCurrentMusicChanged(sound: PlayingSound): void {
    this.currentMusic = sound;
  }

  onAmbientVolumeChange(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    this.audioVolumeService.setAmbientVolume(Number(event.target.value));
  }

  onSoundEffectsVolumeChange(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    this.audioVolumeService.setSoundEffectsVolume(Number(event.target.value));
  }
}
