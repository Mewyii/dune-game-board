import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { SettingsService } from 'src/app/services/settings.service';

const delayBeforePlayAttemptInMs = 5000;
const maxPlayAttempts = 3;

export interface PlayingSound {
  title: string;
  artist: string;
  url: string;
}

@Component({
  selector: 'dune-soundcloud-player',
  templateUrl: './soundcloud-player.component.html',
  styleUrl: './soundcloud-player.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class SoundcloudPlayerComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
  private settingsService = inject(SettingsService);

  @Input() musicId = 0;
  @Input() type: 'tracks' | 'playlists' = 'tracks';
  @Input() volume = 50;
  @Input() autoplay: boolean = false;
  @Output() soundChanged = new EventEmitter<PlayingSound>();

  public baseUrl = 'https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/';
  public srcSettings =
    '&color=%23e49944&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=true&visual=true&sharing=false&show_playcount=false&single_active=false';

  public playlistLength = 0;
  public widget: Widget | undefined;

  subscriptions: Subscription[] = [];

  private playAttemptTimeoutId: ReturnType<typeof setTimeout> | undefined;
  private remainingPlayAttempts = 0;

  ngOnInit(): void {
    const autoPlaySub = this.settingsService.autoplayMusic$.subscribe((value) => {
      if (value === true) {
        this.startPlayingRandomSound();
      } else {
        clearTimeout(this.playAttemptTimeoutId);
        this.widget?.pause();
      }
    });
    this.subscriptions.push(autoPlaySub);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['volume']) {
      this.widget?.setVolume(this.volume);
    }
  }

  ngAfterViewInit(): void {
    this.widget = SC.Widget(this.musicId + '');
    this.widget.bind('ready', () => {
      this.widget?.setVolume(this.volume);
    });
    this.widget.bind('play', () => {
      this.emitCurrentSound();
    });

    if (this.autoplay && this.widget) {
      this.widget.bind('ready', () => {
        if (this.type === 'playlists') {
          this.widget?.setVolume(0);
          this.widget?.play();
          this.widget?.pause();

          this.widget?.getSounds((sounds) => {
            this.playlistLength = sounds.length;
            this.remainingPlayAttempts = maxPlayAttempts;
            this.schedulePlayAttempt();
          });
        } else {
          this.widget?.play();
          this.widget?.setVolume(this.volume);
        }
      });

      this.widget.bind('finish', () => {
        if (this.type === 'playlists') {
          this.startPlayingRandomSound();
        }
      });
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.playAttemptTimeoutId);
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  private startPlayingRandomSound() {
    this.remainingPlayAttempts = maxPlayAttempts;
    this.playRandomSound();
  }

  private schedulePlayAttempt() {
    clearTimeout(this.playAttemptTimeoutId);
    this.playAttemptTimeoutId = setTimeout(() => {
      this.widget?.setVolume(this.volume);
      this.playRandomSound();
    }, delayBeforePlayAttemptInMs);
  }

  /**
   * Retries a few times, because the sounds of a playlist may not be loaded yet.
   * The attempts are limited, since every skip makes the widget load another track, e.g. while the browser blocks autoplay.
   */
  private playRandomSound() {
    if (!this.widget) {
      return;
    }

    this.remainingPlayAttempts--;
    const randomIndex = Math.floor(Math.random() * this.playlistLength);
    this.widget.skip(randomIndex);

    this.widget.isPaused((isPaused) => {
      if (!isPaused) {
        return;
      }

      if (this.remainingPlayAttempts > 0) {
        this.schedulePlayAttempt();
      }
    });
  }

  private emitCurrentSound() {
    this.widget?.getCurrentSound((sound) => {
      this.soundChanged.emit({
        title: sound.title,
        artist: sound.user.username,
        url: sound.permalink_url,
      });
    });
  }
}
