import { Effect, EffectRewardType, Resource, ResourceType, resourceTypes } from 'src/app/types';

export function isResourceArray(rewards: Effect[]): rewards is Resource[] {
  for (const reward of rewards) {
    if (resourceTypes.some((x) => x === reward.type)) {
      return false;
    }
  }
  return true;
}

export function isResourceType(rewardType: EffectRewardType): rewardType is ResourceType {
  if (resourceTypes.some((x) => x === rewardType)) {
    return true;
  }
  return false;
}

export function isNonStackableResourceType(rewardType: EffectRewardType): rewardType is ResourceType {
  if (rewardType === 'water') {
    return true;
  }
  return false;
}
