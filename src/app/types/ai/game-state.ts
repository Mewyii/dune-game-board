import { GameContent } from 'src/app/constants/board-settings';
import { DuneEvent } from 'src/app/constants/events';
import { AIPlayer } from 'src/app/services/ai/ai-players.service';
import { SpiceAccumulation } from 'src/app/services/board-spaces.service';
import {
  ImperiumDeckCard,
  ImperiumDeckPlot,
  ImperiumRowCard,
  ImperiumRowPlot,
  PlayerCardStack,
} from 'src/app/services/cards.service';
import { PlayerCombatUnits } from 'src/app/services/combat-manager.service';
import { PlayerGameModifiers } from 'src/app/services/game-modifier.service';
import { LeaderDeckCard, PlayerLeader } from 'src/app/services/leaders.service';
import { OwnedLocation } from 'src/app/services/location-manager.service';
import { PlayerAgent, PlayerAgentOnField } from 'src/app/services/player-agents.service';
import { Resources } from 'src/app/services/player-resources.service';
import { PlayerFactionScoreType, PlayerScore } from 'src/app/services/player-score-manager.service';
import { RoundPhaseType } from 'src/app/services/round.service';
import { TechTileDeckCard } from 'src/app/services/tech-tiles.service';
import { ActionField, ActionType, ActiveFactionType, DuneLocation, EffectRewardType, FactionType } from 'src/app/types';
import { Conflict } from 'src/app/types/conflict';
import { IntrigueDeckCard, PlayerIntrigueStack } from 'src/app/types/intrigue';
import { Player } from 'src/app/types/player';
import { TurnInfo } from 'src/app/types/turn-info';

export type PlayerGameElementRewards = { [key in EffectRewardType]: number };
export type PlayerGameElementFactions = { [key in ActiveFactionType]: number };
export type PlayerGameElementFieldAccess = { [key in ActionType]: number };
export type SwordsWithCards = { handCards: number; cards: number; techTiles: number };
export type PlayerSwordsWithCards = SwordsWithCards & { playerId: number };

export type GameState = Readonly<{
  aiPlayer: AIPlayer | undefined;
  playersCount: number;
  playerScore: PlayerScore;
  enemyScore: PlayerScore[];
  playerCombatUnits: PlayerCombatUnits;
  currentRound: number;
  currentRoundPhase: RoundPhaseType;
  accumulatedSpiceOnBoardSpaces: SpiceAccumulation[];
  enemyCombatUnits: PlayerCombatUnits[];
  agentsOnFields: PlayerAgentOnField[];
  playerAgentsOnFields: PlayerAgentOnField[];
  enemyAgentsOnFields: PlayerAgentOnField[];
  playerAgentsAvailable: number;
  enemyAgentsAvailable: PlayerAgent[];
  isOpeningTurn: boolean;
  isFinale: boolean;
  enemyPlayers: Player[];
  playerLeader: (LeaderDeckCard & { isFlipped: boolean }) | undefined;
  conflict?: Conflict;
  availableTechTiles: TechTileDeckCard[];
  currentEvent: DuneEvent | undefined;
  playerDeckSizeTotal: number;
  playerDeckCards: ImperiumDeckCard[];
  playerHandCards: ImperiumDeckCard[];
  playerDiscardPileCards?: ImperiumDeckCard[];
  playerTrashPileCards?: ImperiumDeckCard[];
  playerCardsBought: number;
  playerCardsTrashed: number;
  playerDreadnoughtCount: number;
  imperiumRowCards: (ImperiumRowCard | ImperiumRowPlot)[];
  imperiumDeckCards: (ImperiumDeckCard | ImperiumDeckPlot)[];
  playerFactionFriendships: PlayerFactionScoreType[];
  playerFactionAlliances: FactionType[];
  playerFieldUnlocksForFactions: ActiveFactionType[];
  playerFieldUnlocksForIds: string[];
  playerEnemyFieldTypeAcessTroughCards: ActionType[];
  playerEnemyFieldTypeAcessTroughGameModifiers: ActionType[];
  blockedFieldsForIds: string[];
  blockedFieldsForActionTypes: ActionType[];
  playerIntrigues: IntrigueDeckCard[];
  playerIntriguesRewards: PlayerGameElementRewards;
  playerIntriguesConversionCosts: PlayerGameElementRewards;
  playerCombatIntrigues: IntrigueDeckCard[];
  playerIntrigueCount: number;
  playerCombatIntrigueCount: number;
  playerIntrigueStealAmount: number;
  enemyIntrigues: PlayerIntrigueStack[];
  enemyIntrigueCounts: { playerId: number; intrigueCount: number }[];
  locations: DuneLocation[];
  freeLocations: string[];
  playerLocations: OwnedLocation[];
  enemyLocations: OwnedLocation[];
  imperialFiefLocationId?: string;
  enemyLeaders: PlayerLeader[];
  enemyDiscardPiles: PlayerCardStack[];
  aiEstimatedEnemySwordsOnCards: PlayerSwordsWithCards[];
  rival?: Player;
  playerTurnInfos?: TurnInfo;
  playerCardsFactions: PlayerGameElementFactions;
  playerCardsRewards: PlayerGameElementRewards;
  playerCardsFieldAccess: ActionType[];
  playerCardsFieldAccessCounts: PlayerGameElementFieldAccess;
  playerCardsConnectionEffects: PlayerGameElementFactions;
  playerHandCardsFactions: PlayerGameElementFactions;
  playerHandCardsRewards: PlayerGameElementRewards;
  playerHandCardsFieldAccess: ActionType[];
  playerHandCardsFieldAccessCounts: PlayerGameElementFieldAccess;
  playerHandCardsConnectionAgentEffects: PlayerGameElementFactions;
  playerHandCardsConnectionRevealEffects: PlayerGameElementFactions;
  playerCardsFactionsInPlay: PlayerGameElementFactions;
  playerTechTiles: TechTileDeckCard[];
  playerTechTilesFactions: PlayerGameElementFactions;
  playerTechTilesRewards: PlayerGameElementRewards;
  playerTechTilesConversionCosts: PlayerGameElementRewards;
  playerGameModifiers?: PlayerGameModifiers;
  gameSettings: Pick<
    GameContent,
    | 'combatMaxDeployableUnits'
    | 'troopCombatStrength'
    | 'dreadnoughtCombatStrength'
    | 'factionInfluenceMaxScore'
    | 'factionInfluenceAllianceTreshold'
  > &
    Required<
      Pick<
        GameContent,
        | 'ownedLocationDefendingTroops'
        | 'shieldedLocationDefendingTroops'
        | 'locationControlVictoryPoints'
        | 'imperialFiefBonusVictoryPoints'
      >
    > & {
      finaleTrigger: number;
    };
  boardSpaces: ActionField[];
  playerAgentPlacedOnFieldThisTurn?: string;
  playerResources: Resources;
}>;
