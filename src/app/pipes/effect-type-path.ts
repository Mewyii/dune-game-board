import { Pipe, PipeTransform } from '@angular/core';
import { EffectType } from 'src/app/types';
import { EFFECT_TYPE_PATHS } from '../helpers/reward-types';

@Pipe({
  name: 'effectTypePath',
  standalone: false,
  pure: true,
})
export class EffectTypePathPipe implements PipeTransform {
  transform(type: EffectType): string {
    return EFFECT_TYPE_PATHS[type] ?? '';
  }
}
