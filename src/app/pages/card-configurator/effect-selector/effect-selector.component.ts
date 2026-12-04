import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { TranslateService } from 'src/app/services/translate-service';
import {
  ActionType,
  effectActionMultipliers,
  effectFactionConditions,
  effectFactionMultipliers,
  EffectType,
  FactionType,
} from 'src/app/types';

export interface SimpleEffect {
  type: EffectType;
  amount?: number;
  faction?: FactionType;
  action?: ActionType;
}

@Component({
  selector: 'dune-effect-selector',
  templateUrl: './effect-selector.component.html',
  styleUrls: ['./effect-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class EffectSelectorComponent {
  t = inject(TranslateService);

  @Input() effects!: SimpleEffect[];
  @Input() effectTypes: EffectType[] = [];
  @Input() factions: FactionType[] = [];
  @Input() actions: ActionType[] = [];
  @Input() title: string = this.t.translate('effectSelectorTitle');

  effectRequiresFaction(type: EffectType) {
    return effectFactionConditions.some((x) => x === type) || effectFactionMultipliers.some((x) => x === type);
  }

  effectRequiresAction(type: EffectType) {
    return type === 'target-enemies-on-field-type' || effectActionMultipliers.some((x) => x === type);
  }

  onTypeChanged(effect: SimpleEffect) {
    if (!this.effectRequiresFaction(effect.type)) {
      delete effect.faction;
    }

    if (!this.effectRequiresAction(effect.type)) {
      delete effect.action;
    }
  }

  onAddEffectClicked() {
    this.effects.push(this.createNewEffect());
  }

  onInsertEffectAboveClicked(index: number) {
    this.effects.splice(index, 0, this.createNewEffect());
  }

  onRemoveEffectClicked(index: number) {
    this.effects.splice(index, 1);
  }

  private createNewEffect(): SimpleEffect {
    const newEffect: SimpleEffect = {
      type: this.effectTypes[0],
      amount: undefined,
    };
    if (this.effectRequiresFaction(newEffect.type)) {
      newEffect.faction = undefined;
    }
    if (this.effectRequiresAction(newEffect.type)) {
      newEffect.action = undefined;
    }
    return newEffect;
  }
}
