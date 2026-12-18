import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { AnimationService, Effect } from 'src/app/services/effects/animation.service';
import { TranslateService } from 'src/app/services/translate-service';

@Component({
  selector: 'dune-particle-effects',
  templateUrl: './particle-effects.component.html',
  styleUrls: ['./particle-effects.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ParticleEffectsComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  private effectsService = inject(AnimationService);

  combatAnimation: Effect | undefined;
  spiceAnimation: Effect | undefined;
  welcomeAnimation: Effect | undefined;

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    this.subscriptions.push(
      this.effectsService.combatAnimation$.subscribe((combatAnimation) => {
        this.combatAnimation = combatAnimation;
      }),
      this.effectsService.spiceAnimation$.subscribe((spiceAnimation) => {
        this.spiceAnimation = spiceAnimation;
      }),
      this.effectsService.welcomeAnimation$.subscribe((welcomeAnimation) => {
        this.welcomeAnimation = welcomeAnimation;
      }),
    );
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }
}
