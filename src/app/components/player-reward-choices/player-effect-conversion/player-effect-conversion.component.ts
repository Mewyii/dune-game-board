import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { StructuredConversionEffectWithGameElement } from 'src/app/types/turn-info';

@Component({
  selector: 'dune-player-effect-conversion',
  templateUrl: './player-effect-conversion.component.html',
  styleUrl: './player-effect-conversion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class PlayerEffectConversionComponent {
  @Input() effectConversion!: StructuredConversionEffectWithGameElement;
}
