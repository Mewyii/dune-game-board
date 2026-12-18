import { clamp } from 'lodash';
import { AIDIfficultyTypes } from 'src/app/services/ai/ai-players.service';
import { ImperiumDeckCard } from 'src/app/services/cards.service';
import { StructuredEffect, StructuredRewardEffect } from 'src/app/types';
import { isStructuredConversionEffect, isStructuredRewardEffect } from '../rewards';

// Bought and starting cards are public, so an attentive player can track them. Lower difficulties estimate them less accurately.
export function getEnemySwordEstimationFactor(aiDifficulty: AIDIfficultyTypes, randomValue: number) {
  const enemySwordEstimationAccuracy: Record<AIDIfficultyTypes, number> = {
    easy: 0.7,
    medium: 0.85,
    hard: 0.95,
  };

  const enemySwordEstimationMaxDeviation = 0.1;

  const deviation = (2 * randomValue - 1) * enemySwordEstimationMaxDeviation;
  return clamp(enemySwordEstimationAccuracy[aiDifficulty] + deviation, 0, 1);
}

export function getCardsSwordAmount(cards: ImperiumDeckCard[]) {
  let swordAmount = 0;
  for (const card of cards) {
    swordAmount += getSelfRewardedSwordAmount(card.structuredAgentEffects ?? []);
    swordAmount += getSelfRewardedSwordAmount(card.structuredRevealEffects ?? []);
  }
  return swordAmount;
}

export function getSelfRewardedSwordAmount(structuredEffects: StructuredEffect[]) {
  let swordAmount = 0;
  for (const effect of structuredEffects) {
    if (effect.condition) {
      continue;
    }
    if (isStructuredRewardEffect(effect)) {
      swordAmount += getUntargetedSwordAmount(effect);
    } else if (isStructuredConversionEffect(effect)) {
      swordAmount += getUntargetedSwordAmount(effect.effectConversionRewards);
    }
  }
  return swordAmount;
}

function getUntargetedSwordAmount(rewardEffect: StructuredRewardEffect) {
  if (rewardEffect.target) {
    return 0;
  }
  return rewardEffect.effectRewards
    .filter((reward) => reward.type === 'sword')
    .reduce((sum, reward) => sum + (reward.amount ?? 1), 0);
}
