import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'dune-marker',
  templateUrl: './marker.component.html',
  styleUrl: './marker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MarkerComponent {
  // SVG ids must be unique in the document, but the marker is rendered many times on the board.
  private static instanceCount = 0;

  @Input({ required: true }) type!: 'ornithopter';

  private readonly instanceId = MarkerComponent.instanceCount++;
  readonly shapeId = `marker-shape-${this.instanceId}`;
  readonly shadingId = `marker-shading-${this.instanceId}`;
}
