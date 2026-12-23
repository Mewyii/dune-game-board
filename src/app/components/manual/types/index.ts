import { LanguageString } from 'src/app/types';

export type ManualExampleType =
  | 'leader'
  | 'board-space'
  | 'alliance-token'
  | 'location'
  | 'imperium-card'
  | 'intrigue'
  | 'tech-tile'
  | 'tech-replacement'
  | 'conflict';

/** Symbols use the markup of the duneSymbols pipe, e.g. "{resource:solari}" or "{faction:fremen}". */
export interface ManualSymbolEntry {
  symbols: string;
  description: LanguageString;
}

export interface ManualTopic {
  title: LanguageString;
  paragraphs?: LanguageString[];
  bulletPoints?: LanguageString[];
  symbolEntries?: ManualSymbolEntry[];
  example?: ManualExampleType;
}

export interface ManualChapter {
  title: LanguageString;
  topics: ManualTopic[];
}

export interface ManualGameValues {
  finaleTriggers: LanguageString;
  cardsDrawnPerRound: number;
  startingAgents: number;
  troopStrength: number;
  dreadnoughtStrength: number;
  maxDreadnoughts: number;
  maxIntrigues?: number;
  maxDeployableUnits: number;
  ownedLocationDefendingTroops: number;
  shieldedLocationDefendingTroops: number;
  locationVictoryPoints: number;
  imperialFiefLocations: string;
  imperialFiefBonusVictoryPoints: number;
  allianceThreshold: number;
  maxInfluence: number;
  imperiumRowCards: number;
  recruitmentCardAmount: number;
  victoryPointBonusScores: string;
  useTechTiles: boolean;
  useDreadnoughts: boolean;
  eventsEnabled: boolean;
}
