import { ImperiumDeckCard } from '../services/cards.service';
import { GameElement } from '../services/game-manager.service';
import { CombatUnitType } from './combat-unit';
import { EffectReward, EffectTimingType, StructuredChoiceEffect, StructuredConversionEffect } from './effect';
import { ActiveFactionType } from './faction';
import { IntrigueDeckCard } from './intrigue';
import { LanguageString } from './language';
import { ActionField } from './location';
import { TechTileCard } from './tech-tile';

export interface StructuredChoiceEffectWithGameElement extends StructuredChoiceEffect {
  exclusiveChoiceOfMultipleEffectsId?: string;
  element?: GameElement;
}

export interface StructuredConversionEffectWithGameElement extends StructuredConversionEffect {
  exclusiveChoiceOfMultipleEffectsId?: string;
  element?: GameElement;
}

export interface CustomConversionChoice {
  effectCosts: EffectReward[];
  rewardDescription: LanguageString;
  customEffectFunctionId: string;
  exclusiveChoiceOfMultipleEffectsId?: string;
  element?: GameElement;
}

export interface TurnInfo {
  playerId: number;
  agentPlacedOnFieldId: string;
  canBuyTech: boolean;
  canEnterCombat: boolean;
  troopsGained: number;
  dreadnoughtsGained: number;
  deployableUnits: number;
  deployableTroops: number;
  deployableDreadnoughts: number;
  deployedUnits: number;
  deployedTroops: number;
  deployedDreadnoughts: number;
  retreatableTroops: number;
  retreatableDreadnoughts: number;
  insertableOrRetreatableTroops: number;
  insertableOrRetreatableDreadnoughts: number;
  unitTypesDeployedThisTurn: CombatUnitType[];
  unitTypesRetreatedThisTurn: CombatUnitType[];
  canRetreatUnits: boolean;
  factionRecruitment: ActiveFactionType[];
  cardsPlayedThisTurn: ImperiumDeckCard[];
  cardsBoughtThisTurn: ImperiumDeckCard[];
  cardsTrashedThisTurn: ImperiumDeckCard[];
  intriguesPlayedThisTurn: IntrigueDeckCard[];
  techTilesFlippedThisTurn: TechTileCard[];
  techTilesBoughtThisTurn: TechTileCard[];
  fieldsVisitedThisTurn: ActionField[];
  boardSpaceMarkersPlacedThisTurn: string[];
  hasCopiedSignetRingEffectThisTurn: boolean;
  leaderFunctionTimingsUsedThisTurn: EffectTimingType[];
  aiStatus: 'ready' | 'working' | 'done';
  needsToPassTurn: boolean;
  resolvingRewardChoices: boolean;
}
