import { cloneDeep } from 'lodash';
import { ActionField, EffectReward } from 'src/app/types';
import { getRewardArrayAIInfos } from '../rewards';

export function splitFieldByRewardChoices(field: ActionField) {
  const result: ActionField[] = [];
  if (field.rewards.some((x) => x.type === 'card-draw-or-destroy')) {
    const cardDrawOption = {
      ...field,
      title: { ...field.title, en: field.title.en + ' (card-draw)' },
      rewards: field.rewards.map((x) => ({ ...x, type: x.type === 'card-draw-or-destroy' ? 'card-draw' : x.type })),
    } as ActionField;

    const cardDestroyOption = {
      ...field,
      title: { ...field.title, en: field.title.en + ' (card-trash)' },
      rewards: field.rewards.map((x) => ({ ...x, type: x.type === 'card-draw-or-destroy' ? 'card-trash' : x.type })),
    } as ActionField;

    result.push(cardDrawOption);
    result.push(cardDestroyOption);
  }
  if (field.rewards.some((x) => x.type === 'tech-or-solari')) {
    const techOption = {
      ...field,
      title: { ...field.title, en: field.title.en + ' (tech)' },
      rewards: field.rewards.map((x) => ({ ...x, type: x.type === 'tech-or-solari' ? 'tech' : x.type })),
    } as ActionField;

    const solariOption = {
      ...field,
      title: { ...field.title, en: field.title.en + ' (solari)' },
      rewards: field.rewards.map((x) => ({ ...x, type: x.type === 'tech-or-solari' ? 'solari' : x.type })),
    } as ActionField;

    result.push(techOption);
    result.push(solariOption);
  }
  if (field.rewards.some((x) => x.type === 'helper-or' || x.type === 'helper-or-horizontal')) {
    const separatorIndex = field.rewards.findIndex((x) => x.type === 'helper-or' || x.type === 'helper-or-horizontal');

    const leftOptionRewardType = field.rewards[separatorIndex - 1].type.toLocaleLowerCase();
    const leftOptionField = {
      ...field,
      title: { ...field.title, en: field.title.en + ' (' + leftOptionRewardType + ')' },
      rewards: field.rewards.filter((x, index) => index !== separatorIndex && index !== separatorIndex + 1),
    };

    const rightOptionRewardType = field.rewards[separatorIndex + 1].type.toLocaleLowerCase();
    const rightOptionField = {
      ...field,
      title: { ...field.title, en: field.title.en + ' (' + rightOptionRewardType + ')' },
      rewards: field.rewards.filter((x, index) => index !== separatorIndex && index !== separatorIndex - 1),
    };

    result.push(cloneDeep(leftOptionField));
    result.push(cloneDeep(rightOptionField));
  } else if (field.conversionOptions) {
    for (const conversionOption of field.conversionOptions) {
      const { hasRewardConversion, rewardConversionIndex } = getRewardArrayAIInfos(conversionOption);
      if (hasRewardConversion) {
        const costs = conversionOption.slice(0, rewardConversionIndex);
        const rewards = conversionOption.slice(rewardConversionIndex + 1);

        const conversionField = {
          ...field,
          title: { ...field.title, en: field.title.en + ' (' + costs[0].amount + ')' },
          costs: costs as EffectReward[],
          rewards: rewards,
        };
        result.push(cloneDeep(conversionField));
      }
    }
  } else {
    result.push(cloneDeep(field));
  }
  return result;
}
