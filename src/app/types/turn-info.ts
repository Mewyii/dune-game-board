import { ImperiumDeckCard } from '../services/cards.service';
import { GameElement } from '../services/game-manager.service';
import { CombatUnitType } from './combat-unit';
import { EffectReward, StructuredChoiceEffect, StructuredConversionEffect } from './effect';
import { ActiveFactionType } from './faction';
import { IntrigueDeckCard } from './intrigue';
import { LanguageString } from './language';
import { ActionField } from './location';
import { TechTileCard } from './tech-tile';

export interface StructuredChoiceEffectWithGameElement extends StructuredChoiceEffect {
  exlusiveChoiceOfMultipleEffectsId?: string;
  element?: GameElement;
}

export interface StructuredConversionEffectWithGameElement extends StructuredConversionEffect {
  exlusiveChoiceOfMultipleEffectsId?: string;
  element?: GameElement;
}

// The conversion reward is not a structured effect but the custom conversion function of the player's leader.
export interface LeaderCustomConversionChoice {
  effectCosts: EffectReward[];
  rewardDescription: LanguageString;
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
  aiStatus: 'ready' | 'working' | 'done';
  needsToPassTurn: boolean;
  resolvingRewardChoices: boolean;
}
