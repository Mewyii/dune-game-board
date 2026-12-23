import { ActionField, EffectRewardType } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { AIRewardEffectGameInterface } from '../../board-settings';
import {
  getRewardEffectEvaluation as getCustomExpertRewardEffectEvaluation,
  getRewardEffectEvaluationForTurnState as getCustomExpertRewardEffectEvaluationForTurnState,
} from '../custom-expert/ai-effect-evaluation';
import { gameContentCustomBeginner } from './content';

const techReplacementConversions = gameContentCustomBeginner.techReplacementConversion
  ? [gameContentCustomBeginner.techReplacementConversion]
  : [];

export function getRewardEffectEvaluation(
  rewardType: EffectRewardType,
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
): number {
  switch (rewardType) {
    case 'tech':
    case 'tech-or-solari':
      return Math.max(0, game.getStructuredEffectsEvaluation(techReplacementConversions, player, gameState));
    default:
      return getCustomExpertRewardEffectEvaluation(rewardType, player, gameState, game);
  }
}

export function getRewardEffectEvaluationForTurnState(
  rewardType: EffectRewardType,
  rewardAmount: number,
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
  targetBoardSpace?: ActionField,
  type: 'cost' | 'reward' = 'reward',
): number {
  switch (rewardType) {
    case 'tech':
      return getTechReplacementEvaluationForTurnState(player, gameState, game, targetBoardSpace);
    case 'tech-or-solari':
      const techReplacementEvaluation = getTechReplacementEvaluationForTurnState(player, gameState, game, targetBoardSpace);
      const solariEvaluation = getCustomExpertRewardEffectEvaluationForTurnState(
        'solari',
        rewardAmount,
        player,
        gameState,
        game,
        targetBoardSpace,
        type,
      );
      return Math.max(techReplacementEvaluation, solariEvaluation);
    default:
      return getCustomExpertRewardEffectEvaluationForTurnState(
        rewardType,
        rewardAmount,
        player,
        gameState,
        game,
        targetBoardSpace,
        type,
      );
  }
}

function getTechReplacementEvaluationForTurnState(
  player: Player,
  gameState: GameState,
  game: AIRewardEffectGameInterface,
  targetBoardSpace?: ActionField,
) {
  const evaluation = game.getStructuredEffectsEvaluationForTurnState(
    techReplacementConversions,
    player,
    gameState,
    undefined,
    false,
    targetBoardSpace,
  );
  return Math.max(0, evaluation);
}
