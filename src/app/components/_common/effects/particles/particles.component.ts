import { AfterViewInit, ChangeDetectionStrategy, Component, Input, NgZone, OnDestroy, inject } from '@angular/core';
import { Container, ISourceOptions, tsParticles } from '@tsparticles/engine';
import { loadFull } from 'tsparticles';

let particlesEngineLoading: Promise<void> | undefined;
let nextContainerNumber = 0;

function loadParticlesEngineOnce(): Promise<void> {
  if (!particlesEngineLoading) {
    particlesEngineLoading = loadFull(tsParticles);
  }
  return particlesEngineLoading;
}

@Component({
  selector: 'dune-particles',
  standalone: false,
  template: '<div [id]="containerId"></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParticlesComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);

  @Input({ required: true }) options!: ISourceOptions;

  // tsParticles replaces existing containers with the same id, so every instance needs its own
  readonly containerId = `dune-particles-${nextContainerNumber++}`;

  private containerLoading: Promise<Container | undefined> | undefined;
  private isDestroyed = false;

  ngAfterViewInit(): void {
    // The animation frames of the particles should not trigger Angular change detection
    this.containerLoading = this.ngZone.runOutsideAngular(() => this.loadContainer());
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    // Destroying a container while it is still starting leaves its event listeners attached,
    // which keeps the container and its canvas in memory forever. So wait until loading is finished.
    this.containerLoading?.then((container) => container?.destroy());
  }

  private async loadContainer(): Promise<Container | undefined> {
    await loadParticlesEngineOnce();
    if (this.isDestroyed) {
      return undefined;
    }
    return tsParticles.load({ id: this.containerId, options: this.options });
  }
}
