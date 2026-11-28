import { ComponentType } from '@angular/cdk/portal';
import { ImmediateEffect } from 'src/app/services/player-reward-choices.service';

/** 'select' lets the deciding player resolve the effect, 'preview' only shows it to other players. */
export type ImmediateEffectDialogMode = 'select' | 'preview';

export interface ImmediateEffectDialog {
  component: ComponentType<unknown>;
  data: unknown;
  applySelection: (selection: unknown) => void;
}

export interface ImmediateEffectDialogRequest {
  effect: ImmediateEffect;
  title: string;
  mode: ImmediateEffectDialogMode;
}
