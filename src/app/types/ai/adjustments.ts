import { GameElement } from 'src/app/services/game-manager.service';
import { ActionField, EffectRewardType, EffectTimingType, Resource } from 'src/app/types';
import { Player } from 'src/app/types/player';
import { CardGameAdjustmentsGameInterface } from './game-commands';
import { GameState } from './game-state';

export interface RewardModifier {
  type: EffectRewardType;
  modifier: number;
}

export interface AIAdjustments {
  fieldAccessModifier?: Resource[];
  fieldEvaluationModifier?: (player: Player, gameState: GameState, field: ActionField) => number;
}

export type CustomEffectFunction = (
  player: Player,
  gameState: GameState,
  services: CardGameAdjustmentsGameInterface,
) => void;
export type CustomEffectFunctionWithGameElement = (
  player: Player,
  gameState: GameState,
  services: CardGameAdjustmentsGameInterface,
  gameElement: GameElement,
) => void;

export interface CustomEffectFunctionWithId {
  id: string;
  function: CustomEffectFunction;
}

export interface TimedFunction {
  timing: EffectTimingType;
  function: CustomEffectFunction;
  isRepeatable?: boolean;
}

export interface TimedFunctionWithGameElement {
  timing: EffectTimingType;
  function: CustomEffectFunctionWithGameElement;
}
