import {
  ActionField,
  DuneLocation,
  EffectPlayerTurnTiming,
  EffectReward,
  EffectRewardType,
  Faction,
  LanguageType,
  StructuredConversionEffect,
  StructuredEffect,
} from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Conflict } from 'src/app/types/conflict';
import { CustomCard } from 'src/app/types/imperium-card';
import { Player } from 'src/app/types/player';
import { TechTileDeckCard } from '../services/tech-tiles.service';
import { gameContentCustomExpert } from './game-content';

export interface VictoryPointReward {
  score: number;
  reward: EffectReward;
}

export interface AI {
  name: string;
  rewardEffectEvaluation: (
    rewardType: EffectRewardType,
    player: Player,
    gameState: GameState,
    game: AIRewardEffectGameInterface,
  ) => number;
  rewardEffectEvaluationForTurnState: (
    rewardType: EffectRewardType,
    rewardAmount: number,
    player: Player,
    gameState: GameState,
    game: AIRewardEffectGameInterface,
    targetBoardSpace?: ActionField,
    type?: 'cost' | 'reward',
  ) => number;
  techTileBuyEvaluation?: (
    techTile: TechTileDeckCard,
    player: Player,
    gameState: GameState,
    game: AIRewardEffectGameInterface,
  ) => number;
}

export interface AIRewardEffectGameInterface {
  settings: {
    ownedLocationDefendingTroops: number;
    shieldedLocationDefendingTroops: number;
    maxPlayerIntrigueCount: number | undefined;
    maxPlayerDreadnoughtCount: number;
    getBoardSpace: (id: string) => ActionField | undefined;
  };
  getStructuredEffectsEvaluation: (
    effects: StructuredEffect[],
    player: Player,
    gameState: GameState,
    timing?: EffectPlayerTurnTiming,
  ) => number;
  getStructuredEffectsEvaluationForTurnState: (
    effects: StructuredEffect[],
    player: Player,
    gameState: GameState,
    timing?: EffectPlayerTurnTiming,
    ignoreConversionCosts?: boolean,
    targetBoardSpace?: ActionField,
  ) => number;
  getRewardArrayEvaluation: (rewards: EffectReward[], player: Player, gameState: GameState) => number;
  getRewardEffectEvaluation: (rewardType: EffectRewardType, player: Player, gameState: GameState) => number;
  getRewardEffectEvaluationForTurnState: (
    rewardType: EffectRewardType,
    rewardAmount: number,
    player: Player,
    gameState: GameState,
    targetBoardSpace?: ActionField,
    type?: 'cost' | 'reward',
  ) => number;
}

export type CardAcquiringPlacementType = 'hand' | 'below-deck' | 'above-deck' | 'discard-pile';

export interface CardAcquiringRules {
  imperiumRow: CardAcquiringPlacementType;
  limited: CardAcquiringPlacementType;
  unlimited: CardAcquiringPlacementType;
  foldspace: CardAcquiringPlacementType;
}

export interface GameContent {
  name: string;
  factions: Faction[];
  locations: DuneLocation[];
  conflicts: Conflict[];
  conflictsMode: 'random' | 'pick';
  useTechTiles: boolean;
  techReplacementConversion?: StructuredConversionEffect;
  useDreadnoughts: boolean;
  victoryPointBoni?: VictoryPointReward[];
  maxVictoryPoints?: number;
  finaleTrigger: { playerCount: number; trigger: number }[];
  troopCombatStrength: number;
  dreadnoughtCombatStrength: number;
  maxPlayerDreadnoughtCount: number;
  maxPlayerIntrigueCount?: number;
  startingResources: EffectReward[];
  customCards?: CustomCard[];
  recruitmentCardAmount: number;
  ownedLocationDefendingTroops?: number;
  shieldedLocationDefendingTroops?: number;
  locationControlVictoryPoints?: number;
  imperialFiefLocationIds?: string[];
  imperialFiefBonusVictoryPoints?: number;
  combatMaxDeployableUnits: number;
  factionInfluenceMaxScore: number;
  factionInfluenceAllianceTreshold: number;
  imperiumRowCards: number;
  aiName: string;
  maxPlayers: number;
  cardAcquiringRules: CardAcquiringRules;
  churnRowCards: boolean;
  conflictCardsPerLevel: number[];
}

export type AppMode = 'board' | 'game';

export interface Settings {
  mode: AppMode;
  language: LanguageType;
  gameContent: GameContent;
  eventsEnabled: boolean;
  autoplayMusic: boolean;
}

export const boardSettings: Settings = {
  mode: 'game',
  language: 'en',
  gameContent: gameContentCustomExpert,
  eventsEnabled: true,
  autoplayMusic: true,
};
