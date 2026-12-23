import { GameContent } from '../../board-settings';
import { conflictsCustomExpert } from './conflicts';
import { customCardsCustomExpert } from './custom-cards';
import { factionsCustomExpert } from './factions';
import { locations } from './locations';

export const gameContentCustomExpert: GameContent = {
  name: 'Sands of Arrakis',
  factions: factionsCustomExpert,
  locations: locations,
  conflicts: conflictsCustomExpert,
  useTechTiles: true,
  useDreadnoughts: true,
  finaleTrigger: [
    { playerCount: 0, trigger: 9 },
    { playerCount: 3, trigger: 8 },
    { playerCount: 5, trigger: 7 },
  ],
  victoryPointBoni: [
    { score: 2, reward: { type: 'persuasion', amount: 1 } },
    { score: 5, reward: { type: 'persuasion', amount: 1 } },
    { score: 8, reward: { type: 'persuasion', amount: 1 } },
  ],
  troopCombatStrength: 3,
  dreadnoughtCombatStrength: 5,
  maxPlayerDreadnoughtCount: 2,
  maxPlayerIntrigueCount: 3,
  startingResources: [],
  customCards: customCardsCustomExpert,
  recruitmentCardAmount: 6,
  ownedLocationDefendingTroops: 1,
  shieldedLocationDefendingTroops: 3,
  locationControlVictoryPoints: 1,
  imperialFiefLocationIds: ['Arrakeen', 'Carthag'],
  imperialFiefBonusVictoryPoints: 1,
  combatMaxDeployableUnits: 4,
  factionInfluenceMaxScore: 6,
  factionInfluenceAllianceTreshold: 4,
  imperiumRowCards: 8,
  aiName: 'custom-expert',
  maxPlayers: 6,
  cardAcquiringRules: {
    imperiumRow: 'below-deck',
    limited: 'below-deck',
    unlimited: 'below-deck',
    foldspace: 'hand',
  },
  churnRowCards: true,
  conflictsMode: 'pick',
  conflictCardsPerLevel: [24],
};
