import { cloneDeep } from 'lodash';
import { ActionField, EffectReward } from 'src/app/types';
import { getRewardArrayAIInfos } from '../rewards';

export function splitFieldByRewardChoices(field: ActionField) {
  let fieldOptions: ActionField[] = [cloneDeep(field)];
  for (const [fieldIndex, fieldOption] of fieldOptions.entries()) {
    if (fieldOption.rewards.some((x) => x.type === 'card-draw-or-destroy')) {
      const cardDrawOption = {
        ...fieldOption,
        title: { ...fieldOption.title, en: fieldOption.title.en + ' (card-draw)' },
        rewards: fieldOption.rewards.map((x) => ({ ...x, type: x.type === 'card-draw-or-destroy' ? 'card-draw' : x.type })),
      } as ActionField;

      const cardDestroyOption = {
        ...fieldOption,
        title: { ...fieldOption.title, en: fieldOption.title.en + ' (card-trash)' },
        rewards: fieldOption.rewards.map((x) => ({ ...x, type: x.type === 'card-draw-or-destroy' ? 'card-trash' : x.type })),
      } as ActionField;

      fieldOptions = fieldOptions.filter((element, index) => fieldIndex !== index);
      fieldOptions.push(cardDrawOption);
      fieldOptions.push(cardDestroyOption);
    }
  }
  for (const [fieldIndex, fieldOption] of fieldOptions.entries()) {
    if (fieldOption.rewards.some((x) => x.type === 'tech-or-solari')) {
      const techOption = {
        ...fieldOption,
        title: { ...fieldOption.title, en: fieldOption.title.en + ' (tech)' },
        rewards: fieldOption.rewards.map((x) => ({ ...x, type: x.type === 'tech-or-solari' ? 'tech' : x.type })),
      } as ActionField;

      const solariOption = {
        ...fieldOption,
        title: { ...fieldOption.title, en: fieldOption.title.en + ' (solari)' },
        rewards: fieldOption.rewards.map((x) => ({ ...x, type: x.type === 'tech-or-solari' ? 'solari' : x.type })),
      } as ActionField;

      fieldOptions = fieldOptions.filter((element, index) => fieldIndex !== index);
      fieldOptions.push(techOption);
      fieldOptions.push(solariOption);
    }
  }
  for (const [fieldIndex, fieldOption] of fieldOptions.entries()) {
    if (fieldOption.rewards.some((x) => x.type === 'helper-or' || x.type === 'helper-or-horizontal')) {
      const separatorIndex = fieldOption.rewards.findIndex(
        (x) => x.type === 'helper-or' || x.type === 'helper-or-horizontal',
      );

      const leftOptionRewardType = fieldOption.rewards[separatorIndex - 1].type.toLocaleLowerCase();
      const leftOptionField = {
        ...fieldOption,
        title: { ...fieldOption.title, en: fieldOption.title.en + ' (' + leftOptionRewardType + ')' },
        rewards: fieldOption.rewards.filter((x, index) => index !== separatorIndex && index !== separatorIndex + 1),
      };

      const rightOptionRewardType = fieldOption.rewards[separatorIndex + 1].type.toLocaleLowerCase();
      const rightOptionField = {
        ...fieldOption,
        title: { ...fieldOption.title, en: fieldOption.title.en + ' (' + rightOptionRewardType + ')' },
        rewards: fieldOption.rewards.filter((x, index) => index !== separatorIndex && index !== separatorIndex - 1),
      };

      fieldOptions = fieldOptions.filter((element, index) => fieldIndex !== index);
      fieldOptions.push(cloneDeep(leftOptionField));
      fieldOptions.push(cloneDeep(rightOptionField));
    } else if (fieldOption.conversionOptions) {
      for (const conversionOption of fieldOption.conversionOptions) {
        const { hasRewardConversion, rewardConversionIndex } = getRewardArrayAIInfos(conversionOption);
        if (hasRewardConversion) {
          const costs = conversionOption.slice(0, rewardConversionIndex);
          const rewards = conversionOption.slice(rewardConversionIndex + 1);

          const conversionField = {
            ...fieldOption,
            title: { ...fieldOption.title, en: fieldOption.title.en + ' (' + costs[0].amount + ')' },
            costs: costs as EffectReward[],
            rewards: rewards,
          };

          fieldOptions = fieldOptions.filter((element, index) => fieldIndex !== index);
          fieldOptions.push(cloneDeep(conversionField));
        }
      }
    }
  }
  return fieldOptions;
}
