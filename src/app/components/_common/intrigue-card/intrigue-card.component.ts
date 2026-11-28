import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { TranslateService } from 'src/app/services/translate-service';
import { IntrigueCard, IntrigueDeckCard } from 'src/app/types/intrigue';

@Component({
  selector: 'dune-intrigue-card',
  templateUrl: './intrigue-card.component.html',
  styleUrl: './intrigue-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class IntrigueCardComponent {
  t = inject(TranslateService);

  @Input() card!: IntrigueCard | IntrigueDeckCard;
}
