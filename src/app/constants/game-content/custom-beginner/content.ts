import { GameContent } from '../../board-settings';
import { gameContentCustomExpert } from '../custom-expert/content';

export const gameContentCustomBeginner: GameContent = {
  ...gameContentCustomExpert,
  name: 'New Beginnings',
  useTechTiles: false,
  techReplacementConversion: {
    type: 'helper-trade',
    effectCosts: { type: 'reward', effectRewards: [{ type: 'solari', amount: 4 }] },
    effectConversionRewards: {
      type: 'reward',
      effectRewards: [{ type: 'troop', amount: 2 }, { type: 'faction-influence-up-choice' }],
    },
  },
  aiName: 'custom-beginner',
};
