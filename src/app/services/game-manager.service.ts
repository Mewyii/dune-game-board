import { inject, Injectable } from '@angular/core';
import { cloneDeep, min, sample, shuffle } from 'lodash';
import { BehaviorSubject, combineLatest, map, Subscription } from 'rxjs';
import {
  ActionField,
  EffectReward,
  EffectRewardType,
  EffectTimingType,
  EffectType,
  FactionType,
  StructuredConversionEffect,
} from 'src/app/types';
import { IntrigueDeckCard } from 'src/app/types/intrigue';
import { Player } from 'src/app/types/player';
import { hasCustomAgentEffect, hasCustomRevealEffect } from '../helpers/cards';
import { isActiveFactionType } from '../helpers/faction-types';
import {
  getFactionInfluenceModifier,
  getFieldIsBlocked,
  getImperiumCardModifier,
  getModifiedCostsForField,
  getModifiedLocationTakeoverTroopCosts,
  getModifiedRewardsForField,
  getTechTileCostModifier,
  hasFactionInfluenceModifier,
  setAsLeaderAbility,
} from '../helpers/game-modifiers';
import { isResourceType } from '../helpers/resources';
import {
  getFlattenedEffectRewardArray,
  getMultipliedRewardEffects,
  getRewardArrayAIInfos,
  getStructuredConversionEffectIfPossible,
  getStructuredEffectTargets,
  isDreadnoughtEffectType,
  isEffectTimingFullfilled,
  isRewardEffect,
  isStructuredConversionEffect,
  playerCanPayCosts,
} from '../helpers/rewards';
import { getPreviousPlayerIdInTurnOrder } from '../helpers/turn-order';
import { AIManager } from './ai/ai.manager';

import { MatDialog } from '@angular/material/dialog';
import { CardGameAdjustmentsGameInterface, GameState } from 'src/app/types/ai';
import {
  CustomConversionChoice,
  StructuredChoiceEffectWithGameElement,
  StructuredConversionEffectWithGameElement,
} from 'src/app/types/turn-info';
import { CardAcquiringPlacementType } from '../constants/board-settings';
import { imperiumCardsGameAdjustments } from '../constants/imperium-cards-game-adjustments';
import { leadersGameAdjustments } from '../constants/leaders-game-adjustments';
import { techTilesGameAdjustments } from '../constants/tech-tiles-game-adjustments';
import { getCombatUnitsToRetreat } from '../helpers/ai';
import { getPlayerCombatStrength } from '../helpers/combat';
import { delay } from '../helpers/common';
import {
  getDeployableUnitsOfTypeAmount,
  getRetreatableUnitsOfTypeAmount,
  isLeaderFunctionUsedThisTurn,
  playerCanEnterCombat,
} from '../helpers/turn-infos';
import { AIBoardSpacesService } from './ai/ai-board-spaces.service';
import { AICardsService } from './ai/ai-cards.service';
import { AIConflictService } from './ai/ai-conflict.service';
import { AIPlayersService } from './ai/ai-players.service';
import { AIEffectEvaluationService } from './ai/ai.effect-evaluation.service';
import { AudioManager } from './audio-manager.service';
import { BoardSpacesService } from './board-spaces.service';
import { CardsService, ImperiumDeckCard, ImperiumRowCard } from './cards.service';
import { CombatManager } from './combat-manager.service';
import { ConflictDeckCard, ConflictsService } from './conflicts.service';
import { DuneEventsManager } from './dune-events.service';
import { EffectsService } from './game-effects.service';
import { GameModifiersService } from './game-modifier.service';
import { GameStateService } from './game-state.service';
import { IntriguesService } from './intrigues.service';
import { LeaderDeckCard, LeadersService, PlayerLeader } from './leaders.service';
import { LocationsService } from './location-manager.service';
import { LoggingService } from './log.service';
import { NotificationService } from './notification.service';
import { GameSessionService } from './persistence/game-session.service';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { PlayerAgentsService } from './player-agents.service';
import { PlayerResourcesService } from './player-resources.service';
import { isImmediateEffectType, PlayerRewardChoicesService } from './player-reward-choices.service';
import { PlayerScoreManager } from './player-score-manager.service';
import { TurnInfoService } from './player-turn-info.service';
import { PlayersService } from './players.service';
import { RoundPhaseType, RoundService } from './round.service';
import { SettingsService } from './settings.service';
import { TechTileDeckCard, TechTilesService } from './tech-tiles.service';
import { TranslateService } from './translate-service';

export interface BaseGameEffect {
  id: string;
  amount: number;
}

export interface GameEffects {
  imperiumRowCards?: BaseGameEffect;
  spiceAccumulation?: BaseGameEffect;
}

export type GameElement =
  | { type: 'imperium-card'; object: ImperiumDeckCard }
  | { type: 'tech-tile'; object: TechTileDeckCard }
  | { type: 'intrigue'; object: IntrigueDeckCard };

@Injectable({
  providedIn: 'root',
})
export class GameManager {
  private gameStatePersistenceService = inject(GameStatePersistenceService);
  private playerScoreManager = inject(PlayerScoreManager);
  private playersService = inject(PlayersService);
  private combatManager = inject(CombatManager);
  private locationsService = inject(LocationsService);
  private loggingService = inject(LoggingService);
  private leadersService = inject(LeadersService);
  private conflictsService = inject(ConflictsService);
  private techTilesService = inject(TechTilesService);
  private audioManager = inject(AudioManager);
  private settingsService = inject(SettingsService);
  private cardsService = inject(CardsService);
  private gameModifiersService = inject(GameModifiersService);
  private playerRewardChoicesService = inject(PlayerRewardChoicesService);
  private t = inject(TranslateService);
  private intriguesService = inject(IntriguesService);
  private turnInfoService = inject(TurnInfoService);
  private notificationService = inject(NotificationService);
  private playerAgentsService = inject(PlayerAgentsService);
  private playersResourcesService = inject(PlayerResourcesService);
  private gameStateService = inject(GameStateService);
  private boardSpacesService = inject(BoardSpacesService);
  private roundService = inject(RoundService);
  private effectsService = inject(EffectsService);
  private duneEventsManager = inject(DuneEventsManager);
  private aiManager = inject(AIManager);
  private aiPlayersService = inject(AIPlayersService);
  private aiBoardSpacesService = inject(AIBoardSpacesService);
  private aiCardsService = inject(AICardsService);
  private aIConflictService = inject(AIConflictService);
  private effectEvaluationService = inject(AIEffectEvaluationService);
  private dialog = inject(MatDialog);
  private gameSessionService = inject(GameSessionService);

  private startingPlayerIdSubject = new BehaviorSubject<number>(0);
  startingPlayerId$ = this.startingPlayerIdSubject.asObservable();

  private activePlayerIdSubject = new BehaviorSubject<number>(0);
  activePlayerId$ = this.activePlayerIdSubject.asObservable();
  activePlayer$ = combineLatest([this.activePlayerIdSubject.asObservable(), this.playersService.players$]).pipe(
    map(([activePlayerId, players]) => players.find((player) => player.id === activePlayerId)),
  );

  playerEffectChoiceSubscriptions: Subscription[] = [];

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('startingPlayerId', this.startingPlayerIdSubject, {
      scope: 'game',
    });
    this.gameStatePersistenceService.bindSubjectToStorage('activePlayerId', this.activePlayerIdSubject, { scope: 'game' });

    this.playersService.playerIds$.subscribe((playerIds) => {
      for (const subscription of this.playerEffectChoiceSubscriptions) {
        subscription.unsubscribe();
      }
      this.playerEffectChoiceSubscriptions = [];
      for (const playerId of playerIds) {
        const subscription = this.playerRewardChoicesService
          .playerRewardChoicesNeedingProcessing$(playerId)
          .subscribe((playerRewardChoices) => {
            if (playerRewardChoices && playerRewardChoices.length > 0) {
              const choicesBeingProcessed = this.playerRewardChoicesService.getPlayerRewardChoicesBeingProcessed(playerId);
              if (!choicesBeingProcessed) {
                const player = this.playersService.getPlayer(playerId);
                if (player) {
                  if (!player.isAI) {
                    this.resolvePlayerRewardChoicesOnThisDevice(player);
                  } else {
                    this.aiResolveRewardChoices(player);
                  }
                }
              }
            }
          });
        this.playerEffectChoiceSubscriptions.push(subscription);
      }
    });
  }

  get startingPlayerId() {
    return cloneDeep(this.startingPlayerIdSubject.value);
  }

  get activePlayerId() {
    return cloneDeep(this.activePlayerIdSubject.value);
  }

  getActivePlayer() {
    return this.playersService.getPlayer(this.activePlayerId);
  }

  startGame() {
    this.loggingService.clearLogs();
    this.audioManager.playSound('atmospheric');
    this.gameModifiersService.resetAllPlayerGameModifiers();
    const newPlayers = this.playersService.resetPlayers();
    this.combatManager.resetAdditionalCombatPower();
    this.combatManager.deleteAllPlayerTroopsFromCombat();
    this.combatManager.resetAllPlayerShips();
    this.combatManager.setInitialPlayerCombatUnits(newPlayers);
    this.locationsService.resetLocationOwners();
    this.playerRewardChoicesService.resetPlayerRewardChoices();
    this.playerAgentsService.deleteAllPlayerAgents();

    this.playerScoreManager.resetPlayersScores(newPlayers);
    this.playersResourcesService.resetPlayerResources(newPlayers);
    this.playerScoreManager.resetPlayerAlliances();
    this.boardSpacesService.resetAccumulatedSpiceOnBoardSpaces();

    this.cardsService.setLimitedCustomCards();
    this.cardsService.setUnlimitedCustomCards();

    this.createCardDecks();

    this.cardsService.setInitialPlayerDecks();

    this.aiPlayersService.setAIPlayers(newPlayers);
    this.leadersService.createLeaderDeck();
    this.leadersService.assignRandomLeadersToPlayers(newPlayers);
    this.conflictsService.createConflictDeck();
    if (this.settingsService.getConflictsMode() === 'random') {
      this.conflictsService.setNextConflict();
    }
    if (this.settingsService.eventsEnabled) {
      this.duneEventsManager.setEventDeck();
    }

    this.roundService.resetRound();
    this.roundService.setRoundPhase('select-leaders');

    // The last player in turn order selects their leader first, the starting player last.
    const playerIds = newPlayers.map((x) => x.id);
    const startingPlayerId = sample(playerIds) ?? 1;
    this.startingPlayerIdSubject.next(startingPlayerId);
    this.activePlayerIdSubject.next(getPreviousPlayerIdInTurnOrder(playerIds, startingPlayerId));

    for (const player of newPlayers) {
      this.playerAgentsService.addPlayerAgents(player.id, player.agents);
      this.cardsService.drawPlayerCardsFromDeck(player.id, player.cardsDrawnAtRoundStart);

      if (player.isAI) {
        if (this.aiPlayersService.aiDifficulty === 'hard') {
          this.effectsService.addRewardToPlayer(player.id, { type: 'victory-point' });
        }
      }
    }

    this.turnInfoService.resetTurnInfos();
  }

  private createCardDecks() {
    const useTechTiles = this.settingsService.getUseTechtiles();
    const hasTechEffects = useTechTiles || !!this.settingsService.getTechReplacementConversion();
    const useDreadnoughts = this.settingsService.getUseDreadnoughts();

    const isUnusableEffectType = (type: EffectType) =>
      (!hasTechEffects && type === 'tech') || (!useDreadnoughts && isDreadnoughtEffectType(type));
    const hasUnusableEffect = (effects?: { type: EffectType }[]) => !!effects?.some((x) => isUnusableEffectType(x.type));

    this.techTilesService.createTechTileDeck(
      (card) => useTechTiles && !hasUnusableEffect(card.buyEffects) && !hasUnusableEffect(card.effects),
    );
    this.cardsService.createImperiumDeck(
      (card) =>
        !hasUnusableEffect(card.buyEffects) &&
        !hasUnusableEffect(card.agentEffects) &&
        !hasUnusableEffect(card.revealEffects),
    );
    this.intriguesService.createIntrigueDeck(
      (card) => !hasUnusableEffect(card.plotEffects) && !hasUnusableEffect(card.combatEffects),
    );
  }

  beginPlay() {
    this.audioManager.playSound('game-start');
    this.roundService.setFirstRound();
    this.roundService.setRoundPhase('agent-placement');

    const players = this.playersService.getPlayers();
    const firstActivePlayerId = this.startingPlayerId;

    for (const player of players) {
      this.resolveLeaderEffects(player.id, 'timing-game-start');
    }
    this.createImperialFiefChoice(firstActivePlayerId);

    this.playersService.increaseTurnNumberForPlayer(firstActivePlayerId);
    this.activePlayerIdSubject.next(firstActivePlayerId);

    this.resolveLeaderEffects(firstActivePlayerId, 'timing-round-start');

    if (this.settingsService.eventsEnabled) {
      const event = this.duneEventsManager.getCurrentEvent();
      if (event) {
        const players = this.playersService.getPlayers();
        if (event.gameEffects) {
          this.resolveGameEffects(event.gameEffects);
        }

        for (const player of players) {
          if (event.gameModifiers) {
            this.gameModifiersService.addPlayerGameModifiers(player.id, event.gameModifiers);
          }
          if (event.immediatePlayerEffects) {
            const gameState = this.getGameState(player);
            this.effectsService.resolveStructuredEffects(event.immediatePlayerEffects, player, gameState);
          }
        }
      }
    }

    const player = this.playersService.getPlayer(firstActivePlayerId);
    if (player?.isAI) {
      this.setActiveAIPlayer(this.startingPlayerId);
      this.aiManager.setPreferredFieldsForAIPlayer(this.startingPlayerId);
    }
  }

  resolveConflict() {
    this.audioManager.playSound('fog');

    const conflict = this.conflictsService.currentConflict;
    if (conflict) {
      let playerCombatScores = this.combatManager.getPlayerCombatScores().filter((x) => x.score > 0);
      playerCombatScores.sort((a, b) => b.score - a.score);

      const playerScoreGroups = new Map<number, number[]>();
      for (const [index, playerScore] of playerCombatScores.entries()) {
        const otherPlayersWithHigherScore = playerCombatScores.filter(
          (x) => x.playerId !== playerScore.playerId && x.score > playerScore.score,
        );
        const otherPlayersWithSameScore = playerCombatScores.filter(
          (x) => x.playerId !== playerScore.playerId && x.score === playerScore.score,
        );

        const scoreGroup = otherPlayersWithHigherScore.length + otherPlayersWithSameScore.length;

        const group = playerScoreGroups.get(scoreGroup);
        if (group) {
          group.push(playerScore.playerId);
        } else {
          playerScoreGroups.set(scoreGroup, [playerScore.playerId]);
        }
      }

      const conflictRewards = conflict.rewards;

      for (const [index, playerScoreGroup] of playerScoreGroups.entries()) {
        const conflictReward = conflictRewards[index];
        if (conflictReward) {
          for (const playerId of playerScoreGroup) {
            for (const reward of conflictReward) {
              this.effectsService.addRewardToPlayer(playerId, reward, { source: 'Combat' });
            }

            this.resolveRewardChoices();
          }
          if (index === 0 && playerScoreGroup.length === 1) {
            const playerId = playerScoreGroup[0];

            const firstPlayerScore = playerCombatScores.find((x) => x.playerId === playerId)?.score ?? 0;
            const otherPlayersScoresCombined = playerCombatScores.slice(1).reduce((sum, x) => sum + x.score, 0);

            if (firstPlayerScore > otherPlayersScoresCombined) {
              const returnedTroops = Math.floor(
                (firstPlayerScore - otherPlayersScoresCombined) / this.settingsService.getTroopStrength(),
              );
              this.combatManager.addPlayerTroopsToGarrison(playerId, returnedTroops);
              this.loggingService.logPlayerRetreatedTroopsFromCombat(playerId, returnedTroops);
            }

            const winnerDreadnoughtsInCombat = this.combatManager.getPlayerCombatUnits(playerId)?.shipsInCombat ?? 0;
            const unshieldedPlayerLocations = this.locationsService
              .getPlayerLocations(playerId)
              .filter((x) => !x.isShielded).length;
            const maxShieldableLocations = min([winnerDreadnoughtsInCombat, unshieldedPlayerLocations]);
            for (let i = 0; i < maxShieldableLocations; i++) {
              this.playerRewardChoicesService.addPlayerConversionChoice(playerId, {
                type: 'helper-trade',
                effectCosts: { type: 'reward', effectRewards: [{ type: 'dreadnought-trash' }] },
                effectConversionRewards: {
                  type: 'reward',
                  effectRewards: [{ type: 'victory-point' }, { type: 'shield-choice' }],
                },
              });

              this.resolveRewardChoices();
            }

            this.loggingService.logPlayerWonCombat(playerId, this.roundService.currentRound);
          }
        }
      }
    }

    this.roundService.setRoundPhase('combat-resolvement');

    for (const player of this.playersService.getPlayers()) {
      if (player.isAI) {
        this.aiManager.aiHealLeadersIfUsefulAndPossible(player.id, 'combat-resolvement');
      }
    }
  }

  async setNextRound() {
    this.audioManager.playSound('ping');
    this.gameModifiersService.removeTemporaryGameModifiers();

    this.conflictsService.putCurrentConflictToDiscardPile();
    this.boardSpacesService.accumulateSpiceOnBoardSpaces();
    this.playerAgentsService.resetPlayerAgents();
    this.combatManager.setAllPlayerShipsFromTimeoutToGarrison();
    this.combatManager.setAllPlayerShipsFromCombatToTimeout();
    this.combatManager.deleteAllPlayerTroopsFromCombat();
    this.combatManager.resetAdditionalCombatPower();
    this.playersService.resetTurnStateForPlayers();
    this.playersService.resetTurnNumberForPlayers();

    if (this.settingsService.getConflictsMode() === 'random') {
      this.conflictsService.setNextConflict();
    } else {
      this.conflictsService.resetCurrentConflict();
    }

    if (this.shouldTriggerFinale()) {
      this.roundService.setFinale(true);
    }

    this.roundService.setNextRound();
    this.roundService.setRoundPhase('agent-placement');

    this.startingPlayerIdSubject.next(
      this.playersService.getPlayerCount() > this.startingPlayerId ? this.startingPlayerId + 1 : 1,
    );

    this.activePlayerIdSubject.next(this.startingPlayerId);
    this.playersService.increaseTurnNumberForPlayer(this.startingPlayerId);

    if (this.settingsService.getChurnRowCards()) {
      this.cardsService.churnAndClearImperiumRow();
    }
    this.cardsService.shufflePlayerDiscardPilesUnderDecks();

    this.techTilesService.unFlipTechTiles();

    this.turnInfoService.resetTurnInfos();

    const nextEvent = this.duneEventsManager.setNextEvent();
    if (nextEvent && nextEvent.gameEffects) {
      this.resolveGameEffects(nextEvent.gameEffects);
    }

    const players = this.playersService.getPlayers();
    for (const player of players) {
      this.playersResourcesService.resetResourceForPlayer(player.id, 'persuasion');

      if (nextEvent) {
        if (nextEvent.gameModifiers) {
          this.gameModifiersService.addPlayerGameModifiers(player.id, nextEvent.gameModifiers);
        }
        if (nextEvent.immediatePlayerEffects) {
          const gameState = this.getGameState(player);
          this.effectsService.resolveStructuredEffects(nextEvent.immediatePlayerEffects, player, gameState);
        }
      }

      const playerLeader = this.leadersService.getPlayerLeader(player.id);
      if (!playerLeader?.isFlipped && playerLeader?.leader.structuredPassiveEffects) {
        const gameState = this.getGameState(player);
        this.effectsService.resolveStructuredEffects(playerLeader.leader.structuredPassiveEffects, player, gameState);
      }

      this.resolveRewardChoices();
    }

    for (const player of this.playersService.getPlayers()) {
      this.cardsService.drawPlayerCardsFromDeck(player.id, player.cardsDrawnAtRoundStart);

      if (player.id === this.startingPlayerId) {
        this.resolveLeaderEffects(player.id, 'timing-round-start');
        await this.resolveTechTileEffects(player.id, 'timing-round-start');

        if (player.isAI) {
          this.setActiveAIPlayer(this.startingPlayerId);
          this.aiManager.setPreferredFieldsForAIPlayer(player.id);
        }
      }
    }
  }

  finishGame() {
    this.audioManager.playSound('atmospheric');
    this.playerAgentsService.resetPlayerAgents();
    this.combatManager.resetAdditionalCombatPower();
    this.loggingService.printLogs();
    this.roundService.resetRound();
    this.roundService.setRoundPhase('none');
    this.startingPlayerIdSubject.next(0);
    this.activePlayerIdSubject.next(0);
    this.setActiveAIPlayer(0);
    this.duneEventsManager.resetEventDeck();
    this.leadersService.resetLeaders();
    this.conflictsService.resetConflicts();
    this.cardsService.resetPlayerHandCards();
    this.cardsService.resetPlayerTrashedCards();
    this.cardsService.resetImperiumRowCards();
    this.techTilesService.resetTechTileDeck();

    this.roundService.setFinale(false);
  }

  async setPlayerRevealTurn(playerId: number) {
    const player = this.playersService.getPlayer(playerId);

    if (!player) {
      return;
    }

    this.audioManager.playSound('card-reveal');
    this.playersService.setTurnStateForPlayer(playerId, 'reveal');

    this.playersResourcesService.addResourceToPlayer(player.id, 'persuasion', player.permanentPersuasion);

    const playerLocations = this.locationsService.getPlayerLocations(playerId);
    for (const playerLocation of playerLocations) {
      const field = this.boardSpacesService.getBoardSpace(playerLocation.locationId);
      if (field && field.ownerReward) {
        this.effectsService.addRewardToPlayer(player.id, field.ownerReward);
      }
    }

    const playerHand = this.cardsService.getPlayerHand(playerId);
    if (playerHand) {
      for (const card of playerHand.cards) {
        this.resolveImperiumCardEffects(card, player, 'timing-reveal-turn');
      }
    }

    this.resolveLeaderEffects(playerId, 'timing-reveal-turn');
    await this.resolveTechTileEffects(playerId, 'timing-reveal-turn');

    this.resolveRewardChoices();
  }

  playerPassedConflict(playerId: number) {
    this.playersService.setTurnStateForPlayer(playerId, 'done');
    this.loggingService.logPlayerPassedConflict(playerId);
  }

  async addAgentToField(field: ActionField) {
    const activePlayer = this.getActivePlayer();

    if (
      this.roundService.currentRoundPhase !== 'agent-placement' ||
      !activePlayer ||
      activePlayer.turnState !== 'agent-placement'
    ) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNotAgentTurnPhase'));
      return;
    }

    const playerCard = this.cardsService.getPlayedPlayerCard(activePlayer.id);
    if (!playerCard) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningCardNeededToPlaceAgent'));
      return;
    }

    const playedCard = this.cardsService.getPlayerHandCard(activePlayer.id, playerCard.cardId);

    if (!playedCard || !playedCard.fieldAccess?.some((x) => x === field.actionType)) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningCardNeedsToHaveFieldAccess'));
      return;
    }

    const playerAgentsOnField = this.playerAgentsService.getPlayerAgentsOnField(field.title.en);
    const cardCanInfiltrate = playedCard.canInfiltrate;
    if (playerAgentsOnField.length > 0) {
      const ownPlayerAgentsOnField = playerAgentsOnField.some((x) => x.playerId === activePlayer.id);
      if (ownPlayerAgentsOnField) {
        this.notificationService.showWarning(this.t.translate('playerboardWarningBoardSpaceAlreadyOccupiedByOwnAgent'));
        return;
      } else if (!cardCanInfiltrate) {
        this.notificationService.showWarning(this.t.translate('playerboardWarningBoardSpaceAlreadyOccupied'));
        return;
      }
    }

    if (!playedCard || !playedCard.fieldAccess?.some((x) => x === field.actionType)) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningCardNeedsToHaveFieldAccess'));
      return;
    }

    const activePlayerAgentCount = this.playerAgentsService.getAvailablePlayerAgentCount(activePlayer.id);
    if (activePlayerAgentCount < 1) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNoAgentsLeft'));
      return;
    }

    const playerTurnInfo = this.turnInfoService.getPlayerTurnInfos(activePlayer.id);
    const agentAlreadyPlacedThisTurn = playerTurnInfo?.agentPlacedOnFieldId;
    if (agentAlreadyPlacedThisTurn) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningAgentAlreadyPlacedThisTurn'));
      return;
    }

    const playerNeedsToPassTurn = playerTurnInfo?.needsToPassTurn;
    if (playerNeedsToPassTurn) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNeedToPassTurn'));
      return;
    }

    const gameModifiers = this.gameModifiersService.getPlayerGameModifiers(activePlayer.id);

    if (getFieldIsBlocked(field, gameModifiers?.fieldBlock)) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningFieldIsBlocked'));
      return;
    }

    const fieldCosts = getModifiedCostsForField(field, gameModifiers?.fieldCost);

    if (fieldCosts) {
      if (!playerCanPayCosts(fieldCosts, activePlayer, this.getGameState(activePlayer))) {
        this.notificationService.showWarning(this.t.translate('playerboardWarningNotEnoughResources'));
        return;
      }

      for (let cost of fieldCosts) {
        if (isResourceType(cost.type)) {
          this.playersResourcesService.removeResourceFromPlayer(activePlayer.id, cost.type, cost.amount ?? 1);
        }
      }
    }

    this.audioManager.playSound('click', { isLocalOnly: true });

    this.setPlayerAgentOnField(activePlayer.id, field);

    const fieldRewards = getModifiedRewardsForField(field, gameModifiers?.fieldReward);

    const { rewardOptionIndex, hasRewardChoice: hasRewardOptions } = getRewardArrayAIInfos(fieldRewards);
    let rewards: EffectReward[] = [];
    let rewardOptionLeft: EffectReward | undefined = undefined;
    let rewardOptionRight: EffectReward | undefined = undefined;

    if (hasRewardOptions) {
      for (const [index, reward] of fieldRewards.entries()) {
        if (isRewardEffect(reward)) {
          if (index === rewardOptionIndex - 1) {
            rewardOptionLeft = reward;
          } else if (index === rewardOptionIndex + 1) {
            rewardOptionRight = reward;
          } else {
            rewards.push(reward);
          }
        }
      }
    } else {
      rewards = fieldRewards as EffectReward[];
    }

    for (const reward of getFlattenedEffectRewardArray(rewards)) {
      this.effectsService.addRewardToPlayer(activePlayer.id, reward);

      if (reward.type === 'spice-accumulation' && this.boardSpacesService.boardSpaceHasAccumulatedSpice(field.title.en)) {
        const accumulatedSpice = this.boardSpacesService.getAccumulatedSpiceForBoardSpace(field.title.en);
        this.effectsService.addRewardToPlayer(activePlayer.id, { type: 'spice', amount: accumulatedSpice });
        this.boardSpacesService.resetAccumulatedSpiceOnBoardSpace(field.title.en);
      }
    }

    if (isActiveFactionType(field.actionType)) {
      if (hasFactionInfluenceModifier(gameModifiers, field.actionType)) {
        const factionInfluenceModifier = getFactionInfluenceModifier(gameModifiers, field.actionType);
        if (factionInfluenceModifier) {
          if (factionInfluenceModifier.noInfluence) {
            if (factionInfluenceModifier.alternateReward) {
              this.effectsService.addRewardToPlayer(activePlayer.id, factionInfluenceModifier.alternateReward);
            }
          }
        }
      } else {
        this.audioManager.playSound('influence');
        const factionRewards = this.playerScoreManager.addFactionScore(
          activePlayer.id,
          field.actionType,
          1,
          this.roundService.currentRound,
        );

        for (const reward of factionRewards) {
          this.effectsService.addRewardToPlayer(activePlayer.id, reward);
        }
      }
    }

    if (!activePlayer.isAI) {
      if (hasRewardOptions && rewardOptionLeft && rewardOptionRight) {
        this.playerRewardChoicesService.addPlayerEitherOrChoice(activePlayer.id, {
          type: 'helper-or',
          effectLeft: { type: 'reward', effectRewards: [rewardOptionLeft] },
          effectRight: { type: 'reward', effectRewards: [rewardOptionRight] },
        });
      }
      if (field.conversionOptions) {
        const exclusiveID = crypto.randomUUID();
        for (const option of field.conversionOptions) {
          const [_, conversionEffect] = getStructuredConversionEffectIfPossible(option);
          if (conversionEffect) {
            this.playerRewardChoicesService.addPlayerConversionChoice(activePlayer.id, {
              type: 'helper-trade',
              effectCosts: conversionEffect.effectCosts,
              effectConversionRewards: conversionEffect.effectConversionRewards,
              exclusiveChoiceOfMultipleEffectsId: exclusiveID,
            });
          }
        }
      }
    } else if (activePlayer.isAI) {
      const aiPlayer = this.aiPlayersService.getAIPlayer(activePlayer.id);

      if (activePlayer && aiPlayer) {
        if (hasRewardOptions && rewardOptionLeft && rewardOptionRight) {
          const aiDecision = this.aiBoardSpacesService.getFieldDecision(activePlayer.id, field.title.en);
          if (rewardOptionLeft.type.includes(aiDecision)) {
            this.effectsService.addRewardToPlayer(activePlayer.id, rewardOptionLeft, { source: 'Board Space' });
          } else {
            this.effectsService.addRewardToPlayer(activePlayer.id, rewardOptionRight, { source: 'Board Space' });
          }
        }

        if (field.conversionOptions) {
          const gameState = this.getGameState(activePlayer);
          const conversionEffects: StructuredConversionEffect[] = [];
          for (const conversionOption of field.conversionOptions) {
            const [_, conversionEffect] = getStructuredConversionEffectIfPossible(conversionOption);
            if (conversionEffect) {
              const costEffects = getMultipliedRewardEffects(conversionEffect.effectCosts, gameState);
              if (playerCanPayCosts(costEffects, activePlayer, gameState)) {
                conversionEffects.push(conversionEffect);
              }
            }
          }

          this.aiManager.aiPickAndConvertRewardsIfUsefulAndPossible(conversionEffects, activePlayer, gameState);
        }
      }
    }
    this.turnInfoService.updatePlayerTurnInfo(activePlayer.id, { fieldsVisitedThisTurn: [field] });

    this.resolveImperiumCardEffects(playedCard, activePlayer, 'timing-agent-placed');
    this.resolveLeaderEffects(activePlayer.id, 'timing-agent-placed');
    await this.resolveTechTileEffects(activePlayer.id, 'timing-agent-placed');

    this.resolveRewardChoices();

    this.loggingService.logAgentAction(field);
  }

  private setPlayerAgentOnField(playerId: number, field: ActionField) {
    this.playerAgentsService.setPlayerAgentOnField(playerId, field.title.en);

    this.turnInfoService.setPlayerTurnInfo(playerId, { agentPlacedOnFieldId: field.title.en });

    this.loggingService.logPlayerSentAgentToField(playerId, this.t.translateLS(field.title));
  }

  liftPlayerAgentFromField(playerId: number, field: ActionField) {
    this.audioManager.playSound('click-reverse', { isLocalOnly: true });

    const agentLiftTodo = this.playerRewardChoicesService.getPlayerRewardChoice(playerId, 'agent-lift');
    if (agentLiftTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, agentLiftTodo.id);
    }

    this.playerAgentsService.removePlayerAgentFromField(playerId, field.title.en);
    this.loggingService.logPlayerLiftedAgentFromField(playerId, this.t.translateLS(field.title));
  }

  async endPlayerTurn(playerId: number) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    if (this.roundService.currentRoundPhase === 'agent-placement') {
      if (player.turnState === 'agent-placement') {
        this.cardsService.discardPlayedPlayerCard(playerId);
      } else if (player.turnState === 'reveal') {
        const playerHand = this.cardsService.getPlayerHand(player.id);
        if (playerHand && playerHand.cards) {
          this.cardsService.discardPlayerHandCards(player.id);
          this.playersService.setTurnStateForPlayer(player.id, 'revealed');
        }
      }
    }

    this.turnInfoService.clearPlayerTurnInfo(playerId);

    await this.setNextPlayerTurn();
  }

  async setNextPlayerTurn() {
    const players = this.playersService.getPlayers();
    const nextPlayer = this.getNextPlayer(players);
    if (nextPlayer) {
      this.activePlayerIdSubject.next(nextPlayer.id);

      if (this.roundService.currentRoundPhase === 'agent-placement') {
        this.playersService.increaseTurnNumberForPlayer(nextPlayer.id);
        const currentTurnNumber = nextPlayer.turnNumber + 1;

        if (nextPlayer.isAI) {
          this.setActiveAIPlayer(nextPlayer.id);
          this.aiManager.setPreferredFieldsForAIPlayer(nextPlayer.id);

          if (currentTurnNumber === 1) {
            this.resolveLeaderEffects(nextPlayer.id, 'timing-round-start');
            await this.resolveTechTileEffects(nextPlayer.id, 'timing-round-start');
          }
        }
      }
    }
  }

  private getNextPlayer(players: Player[]) {
    if (this.roundService.currentRoundPhase === 'select-leaders') {
      const previousPlayerId = getPreviousPlayerIdInTurnOrder(
        players.map((x) => x.id),
        this.activePlayerId,
      );
      return players.find((x) => x.id === previousPlayerId);
    }
    return players.find((x) => x.id > this.activePlayerId) ?? players[0];
  }

  setRoundState(turnPhase: RoundPhaseType) {
    if (turnPhase === 'combat') {
      this.audioManager.playSound('conflict');
    }
    this.roundService.setRoundPhase(turnPhase);
  }

  setRoundStateToCombat() {
    this.setRoundState('combat');

    const players = this.playersService.getPlayers();
    for (const player of players) {
      const playerIntrigues = this.intriguesService.getPlayerIntrigues(player.id);
      if (
        (!playerIntrigues || playerIntrigues.length) < 1 &&
        this.playersResourcesService.getPlayerResources(player.id).signet < 1
      ) {
        this.playersService.setTurnStateForPlayer(player.id, 'done');
      }
    }
  }

  setAIActiveForPlayer(player: Player, active: boolean) {
    this.audioManager.playSound('tech-tile');

    this.playersService.setAIActiveForPlayer(player.id, active);
    if (active) {
      this.aiPlayersService.addAIPlayer(player.id);
      if (this.roundService.currentRound > 0) {
        this.aiManager.setPreferredFieldsForAIPlayer(player.id);
      }
    } else {
      this.aiPlayersService.removeAIPlayer(player.id);
    }
    this.aiPlayersService.setActiveAIPlayerId(player.id);
  }

  setActiveAIPlayer(playerId: number) {
    this.aiPlayersService.setActiveAIPlayerId(playerId);
  }

  changeLocationOwner(locationId: string, playerId: number) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const playerAgentsOnFields = this.playerAgentsService.getPlayerAgentsOnFields(playerId).map((x) => x.fieldId);
    if (playerAgentsOnFields.some((x) => x === locationId)) {
      const playerLocation = this.locationsService.getPlayerLocation(locationId);
      if (playerLocation?.playerId === playerId) {
        return;
      }

      let takeOverFromEnemy = false;

      if (playerLocation && playerLocation.playerId !== playerId) {
        takeOverFromEnemy = true;
      }

      const locationVictoryPoints = this.locationsService.getLocationControlVictoryPoints(locationId);
      if (playerLocation && takeOverFromEnemy) {
        const location = this.boardSpacesService.getBoardSpace(locationId);
        const troopTakeOverCosts = playerLocation.isShielded
          ? this.settingsService.getShieldedLocationDefendingTroops()
          : this.settingsService.getOwnedLocationDefendingTroops();

        const effectiveTakeOverTroopCosts = getModifiedLocationTakeoverTroopCosts(
          troopTakeOverCosts,
          location,
          this.gameModifiersService.getPlayerGameModifier(playerId, 'locationTakeoverTroopCosts'),
        );

        const troopsInGarrison = this.combatManager.getPlayerTroopsInGarrison(playerId);

        if (troopsInGarrison < effectiveTakeOverTroopCosts) {
          return;
        }

        if (effectiveTakeOverTroopCosts > 0) {
          this.effectsService.payCostForPlayer(playerId, { type: 'troop-trash', amount: effectiveTakeOverTroopCosts });
        }

        this.effectsService.payCostForPlayer(
          playerLocation.playerId,
          { type: 'victory-point', amount: locationVictoryPoints },
          { source: 'Location-Loss' },
        );
        this.loggingService.logPlayerLostLocationControl(
          playerLocation.playerId,
          this.roundService.currentRound,
          locationId,
        );
      }
      const locationControlChoice = this.playerRewardChoicesService.getPlayerRewardChoice(
        playerId,
        'location-control-choice',
      );
      if (locationControlChoice) {
        this.playerRewardChoicesService.removePlayerRewardChoice(playerId, locationControlChoice.id);
      }

      this.audioManager.playSound('location-control');
      this.locationsService.setLocationOwner(locationId, playerId);
      this.effectsService.addRewardToPlayer(
        player.id,
        { type: 'victory-point', amount: locationVictoryPoints },
        { source: 'Location' },
      );
      this.loggingService.logPlayerGainedLocationControl(playerId, this.roundService.currentRound, locationId);
    }
  }

  setImperialFief(playerId: number, locationId: string) {
    this.audioManager.playSound('location-control');
    // A leader ability like Rabban's may already have granted the location, then only the fief bonus is added.
    const isAlreadyLocationOwner = this.locationsService.getPlayerLocation(locationId)?.playerId === playerId;
    this.locationsService.setImperialFiefLocation(locationId);

    if (isAlreadyLocationOwner) {
      this.effectsService.addRewardToPlayer(
        playerId,
        { type: 'victory-point', amount: this.settingsService.getImperialFiefBonusVictoryPoints() },
        { source: 'Location' },
      );
      return;
    }

    this.locationsService.setLocationOwner(locationId, playerId);
    this.effectsService.addRewardToPlayer(
      playerId,
      { type: 'victory-point', amount: this.locationsService.getLocationControlVictoryPoints(locationId) },
      { source: 'Location' },
    );
    this.loggingService.logPlayerGainedLocationControl(playerId, this.roundService.currentRound, locationId);
  }

  private createImperialFiefChoice(startingPlayerId: number) {
    const playerIds = this.playersService.getPlayers().map((x) => x.id);
    const fiefHolderId = getPreviousPlayerIdInTurnOrder(playerIds, startingPlayerId);
    const fiefLocations = this.locationsService.getAvailableImperialFiefLocations(fiefHolderId);
    if (fiefLocations.length < 1) {
      return;
    }

    if (fiefLocations.length === 1) {
      this.setImperialFief(fiefHolderId, fiefLocations[0].actionField.title.en);
    } else {
      this.effectsService.addRewardToPlayer(fiefHolderId, { type: 'imperial-fief-choice' });
    }

    for (const playerId of playerIds.filter((x) => x !== fiefHolderId)) {
      this.effectsService.addRewardToPlayer(playerId, { type: 'intrigue' });
    }

    this.resolveRewardChoices();
  }

  playPlayerIntrigue(playerId: number, intrigue: IntrigueDeckCard) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const roundPhase = this.roundService.currentRoundPhase;
    if (roundPhase !== 'agent-placement' && roundPhase !== 'combat') {
      this.notificationService.showWarning(this.t.translate('intrigueWarningCombatWrongRoundPhase'));
      return;
    }

    if (intrigue.type === 'complot' && roundPhase !== 'agent-placement') {
      this.notificationService.showWarning(this.t.translate('intrigueWarningComplotWrongRoundPhase'));
      return;
    }
    if (intrigue.type === 'combat' && roundPhase !== 'combat') {
      this.notificationService.showWarning(this.t.translate('intrigueWarningCombatWrongRoundPhase'));
      return;
    }

    if (roundPhase === 'agent-placement') {
      this.effectsService.resolveStructuredEffects(intrigue.structuredPlotEffects, player, this.getGameState(player), {
        type: 'intrigue',
        object: intrigue,
      });
    }
    if (roundPhase === 'combat') {
      this.effectsService.resolveStructuredEffects(intrigue.structuredCombatEffects, player, this.getGameState(player), {
        type: 'intrigue',
        object: intrigue,
      });
    }

    this.resolveRewardChoices();

    this.intriguesService.trashPlayerIntrigue(playerId, intrigue.id);
    this.loggingService.logPlayerPlayedIntrigue(playerId, this.t.translateLS(intrigue.name));
    this.turnInfoService.updatePlayerTurnInfo(playerId, { intriguesPlayedThisTurn: [intrigue] });
  }

  trashPlayerIntrigue(playerId: number, intrigue: IntrigueDeckCard) {
    const intrigueTrashTodo = this.playerRewardChoicesService.getPlayerRewardChoice(playerId, 'intrigue-trash');
    if (intrigueTrashTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, intrigueTrashTodo.id);
    }

    this.intriguesService.trashPlayerIntrigue(playerId, intrigue.id);
    this.loggingService.logPlayerTrashedIntrigue(playerId, this.t.translateLS(intrigue.name));
  }

  increasePlayerFactionScore(playerId: number, factionType: FactionType) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }
    const influenceUpChoiceTodo = this.playerRewardChoicesService.getPlayerRewardChoice(
      playerId,
      'faction-influence-up-choice',
    );
    if (influenceUpChoiceTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, influenceUpChoiceTodo.id);
    }

    this.effectsService.addRewardToPlayer(playerId, {
      type: ('faction-influence-up-' + factionType) as EffectRewardType,
    });

    this.loggingService.logPlayerPickedFactionInfluenceUpChoice(playerId, factionType, 1);
  }

  decreasePlayerFactionScore(playerId: number, factionType: FactionType) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const influenceDownChoiceTodo = this.playerRewardChoicesService.getPlayerRewardChoice(
      playerId,
      'faction-influence-down-choice',
    );
    if (influenceDownChoiceTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, influenceDownChoiceTodo.id);
    }

    this.effectsService.addRewardToPlayer(playerId, {
      type: ('faction-influence-down-' + factionType) as EffectRewardType,
    });
    this.loggingService.logPlayerPickedFactionInfluenceDownChoice(playerId, factionType);
  }

  addUnitsIntoCombat(playerId: number, unitType: 'troop' | 'dreadnought', amount: number) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const deployedUnits = this.effectsService.addUnitsToCombatIfPossible(playerId, unitType, amount);

    const currentConflict = this.conflictsService.currentConflict;
    if (!currentConflict && deployedUnits > 0) {
      this.playerRewardChoicesService.setPlayerConflictChoice(player.id, true);
      this.resolveRewardChoices();
    }
  }

  pickCurrentConflict(playerId: number, conflict: ConflictDeckCard) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    this.conflictsService.setCurrentConflict(conflict.id);
    const boardSpace = conflict.boardSpaceId ? this.boardSpacesService.getBoardSpace(conflict.boardSpaceId) : undefined;
    const boardSpaceName = boardSpace && boardSpace.title ? this.t.translateLS(boardSpace.title) : undefined;
    this.loggingService.logPlayerPickedConflict(
      player.id,
      this.t.translateLS(conflict.name),
      this.roundService.currentRound,
      boardSpaceName,
    );

    if (boardSpace) {
      const ownedLocation = this.locationsService.getPlayerLocation(boardSpace.title.en);
      if (ownedLocation && playerId !== ownedLocation.playerId) {
        const defendingTroops = ownedLocation.isShielded
          ? this.settingsService.getShieldedLocationDefendingTroops()
          : this.settingsService.getOwnedLocationDefendingTroops();
        this.combatManager.createPlayerTroopsIntoCombat(ownedLocation.playerId, defendingTroops);
        this.loggingService.logPlayerDefendingTroopsDeployed(
          ownedLocation.playerId,
          this.t.translateLS(boardSpace.title),
          defendingTroops,
        );
      }
    }

    const conflictChoice = this.playerRewardChoicesService.getPlayerRewardChoices(playerId)?.conflictChoice;
    if (conflictChoice) {
      this.playerRewardChoicesService.removePlayerConflictChoice(playerId, conflictChoice.id);
    }
  }

  private resolveImperiumCardEffects(card: ImperiumDeckCard, player: Player, timing: EffectTimingType) {
    if (timing === 'timing-agent-placed') {
      if (card.structuredAgentEffects) {
        const gameState = this.getGameState(player);

        this.effectsService.resolveStructuredEffects(card.structuredAgentEffects, player, gameState, {
          type: 'imperium-card',
          object: card,
        });
      }
      if (hasCustomAgentEffect(card)) {
        const customEffects = imperiumCardsGameAdjustments.find((x) => x.id === card.name.en);
        if (customEffects?.customAgentFunction) {
          const gameState = this.getGameState(player);
          const updatedPlayer = this.playersService.getPlayer(player.id);
          if (updatedPlayer) {
            customEffects.customAgentFunction(updatedPlayer, gameState, this.getUsableGameCommands(), {
              type: 'imperium-card',
              object: card,
            });
          }
        } else if (player.isAI && customEffects?.customAgentAIFunction) {
          const gameState = this.getGameState(player);
          const updatedPlayer = this.playersService.getPlayer(player.id);
          if (updatedPlayer) {
            customEffects.customAgentAIFunction(updatedPlayer, gameState, this.getUsableGameCommands(), {
              type: 'imperium-card',
              object: card,
            });
          }
        } else {
          const localizedString = this.t.translateLS(card.customAgentEffect);
          this.playerRewardChoicesService.addPlayerCustomChoice(player.id, localizedString);
        }
      }
    } else if (timing === 'timing-reveal-turn') {
      if (card.structuredRevealEffects) {
        const gameState = this.getGameState(player);

        this.effectsService.resolveStructuredEffects(card.structuredRevealEffects, player, gameState, {
          type: 'imperium-card',
          object: card,
        });
      }
      if (hasCustomRevealEffect(card)) {
        const customEffects = imperiumCardsGameAdjustments.find((x) => x.id === card.name.en);
        if (customEffects?.customRevealFunction) {
          const gameState = this.getGameState(player);
          const updatedPlayer = this.playersService.getPlayer(player.id);
          if (updatedPlayer) {
            customEffects.customRevealFunction(updatedPlayer, gameState, this.getUsableGameCommands(), {
              type: 'imperium-card',
              object: card,
            });
          }
        } else if (player.isAI && customEffects?.customRevealAIFunction) {
          const gameState = this.getGameState(player);
          const updatedPlayer = this.playersService.getPlayer(player.id);
          if (updatedPlayer) {
            customEffects.customRevealAIFunction(updatedPlayer, gameState, this.getUsableGameCommands(), {
              type: 'imperium-card',
              object: card,
            });
          }
        } else {
          const localizedString = this.t.translateLS(card.customRevealEffect);
          this.playerRewardChoicesService.addPlayerCustomChoice(player.id, localizedString);
        }
      }
    }

    this.resolveRewardChoices();
  }

  private resolveLeaderSignetRing(player: Player, gameState: GameState) {
    const playerLeader = this.leadersService.getPlayerLeader(player.id);
    if (!playerLeader || playerLeader.isFlipped) {
      return;
    }

    const leader = playerLeader.leader;

    if (leader.structuredSignetEffects) {
      this.effectsService.resolveStructuredEffects(leader.structuredSignetEffects, player, gameState);
    } else if (leader.customSignetEffects) {
      this.effectsService.resolveStructuredEffects(leader.customSignetEffects, player, gameState);
    } else if (leader.customSignetFunction) {
      leader.customSignetFunction(player, gameState, this.getUsableGameCommands());
    } else if (!leader.customSignetAIFunction && leader.signetDescription.en) {
      this.playerRewardChoicesService.addPlayerCustomChoice(player.id, this.t.translateLS(leader.signetDescription));
    }

    if (player.isAI && leader.customSignetAIFunction) {
      leader.customSignetAIFunction(player, gameState, this.getUsableGameCommands());
    }
  }

  private resolveLeaderEffects(playerId: number, timing: EffectTimingType, ignoreStructuredEffects = false) {
    const player = this.playersService.getPlayer(playerId);
    const playerLeader = this.leadersService.getPlayerLeader(playerId);
    const leader = playerLeader?.leader;
    if (!player || !leader || playerLeader?.isFlipped) {
      return;
    }
    let effectsResolved = false;

    if (leader.customTimedFunctions) {
      for (const customTimedFunction of leader.customTimedFunctions) {
        if (customTimedFunction.timing === timing) {
          const gameState = this.getGameState(player);
          const updatedPlayer = this.playersService.getPlayer(player.id);
          if (updatedPlayer) {
            customTimedFunction.function(updatedPlayer, gameState, this.getUsableGameCommands());
            effectsResolved = true;
          }
        }
      }
    }

    if (!player.isAI) {
      if (!ignoreStructuredEffects) {
        const effects = leader.structuredPassiveEffects;
        if (effects) {
          for (const effect of effects) {
            if (effect.type === 'reward') {
              const gameState = this.getGameState(player);
              this.effectsService.resolveStructuredEffect(effect, player, gameState, undefined);
              effectsResolved = true;
            }
          }
        }
      }
    }

    if (player.isAI) {
      if (!ignoreStructuredEffects && leader.structuredPassiveEffects) {
        const gameState = this.getGameState(player);
        const updatedPlayer = this.playersService.getPlayer(player.id);
        if (updatedPlayer) {
          this.effectsService.resolveStructuredEffects(leader.structuredPassiveEffects, updatedPlayer, gameState);
          effectsResolved = true;
        }
      }

      if (leader.customTimedAIFunctions) {
        for (const customTimedAIFunction of leader.customTimedAIFunctions) {
          if (customTimedAIFunction.timing === timing) {
            const gameState = this.getGameState(player);
            const updatedPlayer = this.playersService.getPlayer(player.id);
            if (updatedPlayer) {
              customTimedAIFunction.function(updatedPlayer, gameState, this.getUsableGameCommands());
              effectsResolved = true;
            }
          }
        }
      }
    }

    this.resolveRewardChoices();
    return effectsResolved;
  }

  private resolveLeaderCardDiscardedEffects(playerId: number, discardedCard: ImperiumDeckCard) {
    const player = this.playersService.getPlayer(playerId);
    const playerLeader = this.leadersService.getPlayerLeader(playerId);
    const customCardDiscardedFunction = playerLeader?.leader.customCardDiscardedFunction;
    if (!player || !customCardDiscardedFunction || playerLeader.isFlipped) {
      return;
    }

    customCardDiscardedFunction(player, this.getGameState(player), this.getUsableGameCommands(), discardedCard);
    this.resolveRewardChoices();
  }

  // Runs for wounded leaders too, because leader ability modifiers are only suppressed while wounded.
  private resolveLeaderCardAcquiredEffects(playerId: number, acquiredCard: ImperiumDeckCard) {
    const player = this.playersService.getPlayer(playerId);
    const playerLeader = this.leadersService.getPlayerLeader(playerId);
    const customCardAcquiredFunction = playerLeader?.leader.customCardAcquiredFunction;
    if (!player || !customCardAcquiredFunction) {
      return;
    }

    customCardAcquiredFunction(player, this.getGameState(player), this.getUsableGameCommands(), acquiredCard);
  }

  private async resolveTechTileEffects(playerId: number, timing: EffectTimingType) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return false;
    }

    let effectsResolved = false;

    const playerTechTiles = this.techTilesService.getPlayerTechTiles(player.id);
    for (const playerTechTile of playerTechTiles) {
      const techTile = playerTechTile.techTile;

      if (!playerTechTile.isFlipped) {
        const customEffects = techTilesGameAdjustments.find((x) => x.id === techTile.name.en);

        if (techTile.customEffect?.en) {
          if (customEffects?.customTimedFunction) {
            if (customEffects.customTimedFunction.timing == timing) {
              const gameState = this.getGameState(player);
              const updatedPlayer = this.playersService.getPlayer(player.id);
              if (updatedPlayer) {
                customEffects.customTimedFunction.function(updatedPlayer, gameState, this.getUsableGameCommands(), {
                  type: 'tech-tile',
                  object: techTile,
                });
                effectsResolved = true;
              }
            }
          }
        }

        if (!player.isAI) {
          const effects = techTile.structuredEffects;
          if (effects) {
            for (const effect of effects) {
              if (effect.type === 'reward') {
                const gameState = this.getGameState(player);
                this.effectsService.resolveStructuredEffect(effect, player, gameState, {
                  type: 'tech-tile',
                  object: techTile,
                });
                effectsResolved = true;
              }
            }
          }
        }

        if (player.isAI) {
          const effects = techTile.structuredEffects;
          if (effects) {
            const gameState = this.getGameState(player);
            const effectEvaluation = this.effectEvaluationService.getStructuredEffectsEvaluationForTurnState(
              effects,
              player,
              gameState,
            );
            if (effectEvaluation > 0 && Math.random() > (effects.length - 1) / 5) {
              this.effectsService.resolveStructuredEffects(effects, player, gameState, {
                type: 'tech-tile',
                object: techTile,
              });
              effectsResolved = true;
            }
          }

          if (customEffects?.customTimedAIFunction) {
            if (customEffects.customTimedAIFunction.timing == timing) {
              const gameState = this.getGameState(player);
              const updatedPlayer = this.playersService.getPlayer(player.id);
              if (updatedPlayer) {
                customEffects.customTimedAIFunction.function(updatedPlayer, gameState, this.getUsableGameCommands(), {
                  type: 'tech-tile',
                  object: techTile,
                });
                effectsResolved = true;
                await delay(2000);
              }
            }
          }
        }
      }
    }

    this.resolveRewardChoices();
    return effectsResolved;
  }

  private resolveGameEffects(gameEffects: GameEffects) {
    if (gameEffects.imperiumRowCards) {
      this.cardsService.addCardsToImperiumRow(gameEffects.imperiumRowCards.amount);
    } else if (gameEffects.spiceAccumulation) {
      this.boardSpacesService.accumulateSpiceOnBoardSpaces(gameEffects.spiceAccumulation.amount);
    }
  }

  resolveRewardChoices() {
    for (const player of this.playersService.getPlayers()) {
      if (player.isAI) {
        this.aiResolveRewardChoices(player);
      } else {
        this.resolvePlayerRewardChoicesOnThisDevice(player);
      }
    }
  }

  shieldPlayerLocation(playerId: number, locationId: string) {
    this.audioManager.playSound('shield');
    this.locationsService.setLocationIsShielded(locationId);
    this.loggingService.logPlayerShieldedLocation(playerId, locationId);
  }

  blockBoardSpacesForRound(playerId: number, boardSpaceIds: string[]) {
    const enemyPlayerIds = this.playersService
      .getPlayers()
      .map((player) => player.id)
      .filter((id) => id !== playerId);

    for (const affectedPlayerId of [playerId, ...enemyPlayerIds]) {
      for (const boardSpaceId of boardSpaceIds) {
        this.gameModifiersService.addPlayerGameModifiers(affectedPlayerId, {
          fieldBlock: [{ id: 'board-space-block', fieldId: boardSpaceId, currentRoundOnly: true }],
        });
      }
    }
    for (const boardSpaceId of boardSpaceIds) {
      this.loggingService.logPlayerBlockedBoardSpace(playerId, boardSpaceId);
    }
  }

  private resolvePlayerRewardChoicesOnThisDevice(player: Player) {
    if (!this.gameSessionService.isPlayerDecidedOnThisDevice(player.id)) {
      return;
    }
    this.resolvePlayerRewardChoices(player);
  }

  private resolvePlayerRewardChoices(player: Player) {
    const gameState = this.getGameState(player);

    const playerRewardChoices = this.playerRewardChoicesService.getPlayerRewardChoices(player.id);
    const choicesBeingProcessed = this.playerRewardChoicesService.getPlayerRewardChoicesBeingProcessed(player.id);
    if (!playerRewardChoices || choicesBeingProcessed) {
      return;
    } else {
      this.playerRewardChoicesService.setPlayerRewardChoiceProcessing(player.id, true);
    }

    for (const rewardChoice of playerRewardChoices.rewardChoices) {
      const choiceType = rewardChoice.choice.type;
      const choiceAmount = rewardChoice.choice.amount ?? 1;

      // Immediate effects stay open until the player resolves their dialog in the ImmediateEffectsComponent.
      if (isImmediateEffectType(choiceType)) {
        this.playerRewardChoicesService.removePlayerChoiceNeedsProcessing(player.id, rewardChoice.id);
        continue;
      }

      if (choiceType === 'signet-ring') {
        for (let i = 0; i < choiceAmount; i++) {
          this.resolveLeaderSignetRing(player, gameState);
        }
      }
      this.playerRewardChoicesService.removePlayerRewardChoice(player.id, rewardChoice.id);
    }

    this.playerRewardChoicesService.setPlayerRewardChoiceProcessing(player.id, false);
  }

  aiResolveRewardChoices(player: Player, depth = 0) {
    if (depth > 2 || !this.gameSessionService.playerIsSessionHost) {
      return;
    }

    const gameState = this.getGameState(player);

    const playerRewardChoices = this.playerRewardChoicesService.getPlayerRewardChoices(player.id);
    const choicesBeingProcessed = this.playerRewardChoicesService.getPlayerRewardChoicesBeingProcessed(player.id);
    if (!playerRewardChoices) {
      return;
    } else if (depth === 0 && choicesBeingProcessed) {
      return;
    } else if (!choicesBeingProcessed) {
      this.playerRewardChoicesService.setPlayerRewardChoiceProcessing(player.id, true);
    }

    for (const conversionChoice of playerRewardChoices.conversionEffectChoices) {
      const updatedPlayer = this.playersService.getPlayer(player.id);
      const updatedGameState = this.getGameState(player);

      if (updatedPlayer && updatedGameState) {
        this.aiManager.aiConvertRewardIfUsefulAndPossible(updatedPlayer, conversionChoice.choice, updatedGameState);

        this.playerRewardChoicesService.removePlayerConversionChoice(
          player.id,
          conversionChoice.id,
          conversionChoice.choice.exclusiveChoiceOfMultipleEffectsId,
        );
      }
    }
    for (const eitherOrChoice of playerRewardChoices.eitherOrEffectChoices) {
      const updatedPlayer = this.playersService.getPlayer(player.id);
      const updatedGameState = this.getGameState(player);

      if (updatedPlayer && updatedGameState) {
        this.aiManager.aiChooseRewardOption(
          updatedPlayer,
          eitherOrChoice.choice.effectLeft,
          eitherOrChoice.choice.effectRight,
          updatedGameState,
          eitherOrChoice.choice.element,
        );

        this.playerRewardChoicesService.removePlayerEitherOrChoice(
          player.id,
          eitherOrChoice.id,
          eitherOrChoice.choice.exclusiveChoiceOfMultipleEffectsId,
        );
      }
    }
    for (const rewardChoice of playerRewardChoices.rewardChoices) {
      const choiceType = rewardChoice.choice.type;
      const choiceAmount = rewardChoice.choice.amount ?? 1;

      if (choiceType === 'card-discard') {
        for (let i = 0; i < choiceAmount; i++) {
          this.aiDiscardHandCard(player.id);
        }
      } else if (choiceType === 'intrigue-trash') {
        for (let i = 0; i < choiceAmount; i++) {
          this.aiManager.aiTrashIntrigue(player.id);
        }
      } else if (choiceType === 'agent-lift') {
        for (let i = 0; i < choiceAmount; i++) {
          const agentPlacedOnFieldId = this.turnInfoService.getPlayerTurnInfo(player.id, 'agentPlacedOnFieldId');
          const playerAgentsOnOtherFields = this.playerAgentsService
            .getPlayerAgentsOnFields(player.id)
            .filter((x) => x.fieldId !== agentPlacedOnFieldId);
          const boardSpacesWithAgents = playerAgentsOnOtherFields
            .map((x) => this.boardSpacesService.getBoardSpace(x.fieldId))
            .filter((x) => !!x);
          const locations = boardSpacesWithAgents.filter((x) => x.ownerReward);
          const liftableBoardSpaces = locations.length > 0 ? locations : boardSpacesWithAgents;

          if (liftableBoardSpaces.length > 0) {
            shuffle(liftableBoardSpaces);
            this.liftPlayerAgentFromField(player.id, liftableBoardSpaces[0]);
          }
        }
      } else if (choiceType === 'location-control-choice') {
        for (let i = 0; i < choiceAmount; i++) {
          const updatedGameState = this.getGameState(player);
          const desiredLocation = this.aiBoardSpacesService.getLocationToControl(player, updatedGameState);
          if (desiredLocation) {
            this.changeLocationOwner(desiredLocation.actionField.title.en, player.id);
          }
        }
      } else if (choiceType === 'imperial-fief-choice') {
        const fiefLocation = this.aiBoardSpacesService.getPreferredLocationForPlayer(
          player,
          this.locationsService.getAvailableImperialFiefLocations(player.id),
          this.getGameState(player),
        );
        if (fiefLocation) {
          this.setImperialFief(player.id, fiefLocation.actionField.title.en);
        }
      } else if (choiceType === 'shield-choice') {
        for (let i = 0; i < choiceAmount; i++) {
          const updatedGameState = this.getGameState(player);
          const locationId = this.aiBoardSpacesService.getLocationToShield(player, updatedGameState);
          if (locationId) {
            this.shieldPlayerLocation(player.id, locationId);
          }
        }
      } else if (choiceType === 'board-space-block') {
        this.aiBlockBoardSpaces(player, choiceAmount);
      } else if (choiceType === 'faction-influence-up-choice') {
        for (let i = 0; i < choiceAmount; i++) {
          const factionType = this.aiManager.getFactionInfluenceIncreaseChoice(player);
          if (factionType) {
            this.increasePlayerFactionScore(player.id, factionType);
          }
        }
      } else if (choiceType === 'faction-influence-up-twice-choice') {
        const factionTypes = this.aiManager.getFactionInfluenceIncreaseTwiceChoices(player, choiceAmount);
        for (const factionType of factionTypes) {
          this.increasePlayerFactionScore(player.id, factionType);
          this.increasePlayerFactionScore(player.id, factionType);
        }
      } else if (choiceType === 'faction-influence-down-choice') {
        for (let i = 0; i < choiceAmount; i++) {
          const factionType = this.aiManager.getFactionInfluenceDecreaseChoice(player);
          if (factionType) {
            this.decreasePlayerFactionScore(player.id, factionType);
          }
        }
      } else if (choiceType === 'signet-ring') {
        for (let i = 0; i < choiceAmount; i++) {
          this.resolveLeaderSignetRing(player, gameState);
        }
      } else if (choiceType === 'card-return-to-hand') {
        const cardToReturn = this.aiManager.getCardToReturnToHandFromDiscardPile(player.id);
        if (cardToReturn) {
          this.returnDiscardedPlayerCardToHand(player.id, cardToReturn);
        }
      } else if (choiceType === 'card-trash') {
        for (let i = 0; i < choiceAmount; i++) {
          this.aiManager.aiTrashCardFromHandOrDiscardPile(player.id);
        }
      } else if (choiceType === 'card-trash-in-play') {
        for (let i = 0; i < choiceAmount; i++) {
          this.aiManager.aiTrashCardFromDiscardPile(player.id);
        }
      } else if (choiceType === 'card-trash-from-hand') {
        for (let i = 0; i < choiceAmount; i++) {
          this.aiManager.aiTrashCardFromHand(player.id);
        }
      } else if (choiceType === 'tech-tile-trash') {
        const techTile = this.aiManager.getTechTileToTrash(player.id);
        if (techTile) {
          this.techTilesService.trashPlayerTechTile(techTile.techTile.id);
          const trashEffect = techTilesGameAdjustments.find((x) => x.id === techTile.techTile.id)?.onTrashFunction;
          if (trashEffect) {
            trashEffect(player, gameState, this.getUsableGameCommands());
          }
          this.loggingService.logPlayerTrashedTechTile(player.id, this.t.translateLS(techTile.techTile.name));
        }
      } else if (choiceType === 'shipping') {
        const desiredEffects = this.effectEvaluationService.getDesiredRewardEffects(
          player,
          [{ type: 'spice' }, { type: 'water' }, { type: 'solari' }],
          gameState,
        );

        if (desiredEffects.length > 0) {
          this.effectsService.addRewardToPlayer(player.id, desiredEffects[0]);
        }
      }

      this.playerRewardChoicesService.removePlayerRewardChoice(player.id, rewardChoice.id);
    }
    if (playerRewardChoices.conflictChoice) {
      const playerAgentsOnFields = this.playerAgentsService.getPlayerAgentsOnFields(player.id);
      let pickableConflicts = this.conflictsService.conflictStack.filter((x) =>
        playerAgentsOnFields.some((y) => y.fieldId === x.boardSpaceId),
      );
      if (pickableConflicts.length < 1) {
        pickableConflicts = this.conflictsService.conflictDiscardPile.filter((x) =>
          playerAgentsOnFields.some((y) => y.fieldId === x.boardSpaceId),
        );

        if (pickableConflicts.length > 0) {
          this.conflictsService.removeConflictsFromDiscardPile(pickableConflicts.map((x) => x.id));
          this.conflictsService.addConflictsToConflictStack(pickableConflicts);
        }
      }

      const pickedConflict = this.aIConflictService.getConflictToPick(pickableConflicts, player, gameState);
      if (pickedConflict) {
        this.pickCurrentConflict(player.id, pickedConflict);
      }
    }

    this.aiResolveRewardChoices(player, depth + 1);

    this.playerRewardChoicesService.setPlayerRewardChoiceProcessing(player.id, false);
  }

  // Retreating means the AI gave up on a better place, so it adds no units in the same turn.
  aiRetreatOrAddUnitsToCombatIfPossible(player: Player) {
    const hasRetreatedUnits = this.aiRetreatUnitsFromCombatIfPossible(player);
    if (!hasRetreatedUnits) {
      this.aiAddUnitsToCombatIfPossible(player);
    }
  }

  aiRetreatUnitsFromCombatIfPossible(player: Player) {
    const turnInfo = this.turnInfoService.getPlayerTurnInfos(player.id);
    if (!turnInfo) {
      return false;
    }

    const retreatableTroops = getRetreatableUnitsOfTypeAmount(turnInfo, 'troop');
    const retreatableDreadnoughts = getRetreatableUnitsOfTypeAmount(turnInfo, 'dreadnought');
    if (retreatableTroops < 1 && retreatableDreadnoughts < 1) {
      return false;
    }

    const gameState = this.getGameState(player);
    const unitsToRetreat = getCombatUnitsToRetreat(
      gameState.playerCombatUnits,
      retreatableTroops,
      retreatableDreadnoughts,
      gameState,
    );

    const retreatedTroops = this.effectsService.retreatUnitsIfPossible(player.id, 'troop', unitsToRetreat.troops);
    const retreatedDreadnoughts = this.effectsService.retreatUnitsIfPossible(
      player.id,
      'dreadnought',
      unitsToRetreat.dreadnoughts,
    );
    return retreatedTroops > 0 || retreatedDreadnoughts > 0;
  }

  aiAddUnitsToCombatIfPossible(player: Player) {
    const turnInfo = this.turnInfoService.getPlayerTurnInfos(player.id);
    let needsToPickConflict = false;

    if (turnInfo) {
      if (playerCanEnterCombat(turnInfo)) {
        const aiPlayer = this.aiPlayersService.getAIPlayer(player.id);
        if (aiPlayer) {
          const gameState = this.getGameState(player);
          const deployableUnits = turnInfo.deployableUnits - turnInfo.deployedUnits;
          const deployableTroops = getDeployableUnitsOfTypeAmount(turnInfo, 'troop');
          const deployableDreadnoughts = getDeployableUnitsOfTypeAmount(turnInfo, 'dreadnought');

          const addedUnitsToCombat = this.aiManager.aiAddUnitsToCombat(
            player,
            gameState,
            deployableUnits,
            deployableTroops,
            deployableDreadnoughts,
          );

          const currentConflict = this.conflictsService.currentConflict;
          if (addedUnitsToCombat && !currentConflict) {
            this.playerRewardChoicesService.setPlayerConflictChoice(player.id, true);
            needsToPickConflict = true;
          }
        }
      }

      if (needsToPickConflict) {
        this.aiResolveRewardChoices(player);
      }
    }
  }

  aiBuyTechTileIfPossible(player: Player) {
    const turnInfo = this.turnInfoService.getPlayerTurnInfos(player.id);

    if (turnInfo) {
      if (turnInfo.canBuyTech) {
        const costModifiers = this.gameModifiersService.getPlayerGameModifier(player.id, 'techTiles');

        const desiredTechTile = this.aiManager.aiGetTechTileToBuyIfPossible(
          player.id,
          costModifiers,
          this.techTilesService.buyableTechTiles,
        );
        if (desiredTechTile) {
          const costModifier = getTechTileCostModifier(desiredTechTile, costModifiers);

          this.buyTechTileForPlayer(
            player,
            desiredTechTile,
            this.playersResourcesService.getPlayerResourceAmount(player.id, 'solari'),
            costModifier,
          );
        }
      }
    }
  }

  resolveEffectChoice(
    playerId: number,
    effect: StructuredChoiceEffectWithGameElement,
    choice: 'left' | 'right',
    gameState?: GameState,
  ) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return false;
    }
    const realGameState = gameState ? gameState : this.getGameState(player);

    const chosenEffect = choice === 'left' ? effect.effectLeft : effect.effectRight;

    if (isStructuredConversionEffect(chosenEffect)) {
      this.resolveEffectConversionIfPossible(playerId, { ...chosenEffect, element: effect.element }, realGameState);
    } else {
      const rewards = getMultipliedRewardEffects(chosenEffect, realGameState);

      const targetPlayers = getStructuredEffectTargets(chosenEffect, player, realGameState);
      for (const targetPlayer of targetPlayers) {
        for (const reward of rewards) {
          this.effectsService.addRewardToPlayer(targetPlayer.id, reward, { gameElement: effect.element });
        }
        this.resolveRewardChoices();
      }
    }

    return true;
  }

  resolveEffectConversionIfPossible(
    playerId: number,
    effect: StructuredConversionEffectWithGameElement,
    gameState?: GameState,
  ) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return false;
    }
    const realGameState = gameState ? gameState : this.getGameState(player);

    const effectCosts = getMultipliedRewardEffects(effect.effectCosts, realGameState);

    if (playerCanPayCosts(effectCosts, player, realGameState)) {
      for (const cost of effectCosts) {
        this.effectsService.payCostForPlayer(player.id, cost, { gameElement: effect.element });
      }

      const rewards = getMultipliedRewardEffects(effect.effectConversionRewards, realGameState);

      const targetPlayers = getStructuredEffectTargets(effect.effectConversionRewards, player, realGameState);
      for (const targetPlayer of targetPlayers) {
        for (const reward of rewards) {
          this.effectsService.addRewardToPlayer(targetPlayer.id, reward, { gameElement: effect.element });
        }
        this.resolveRewardChoices();
      }

      return true;
    } else {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNotEnoughResources'));
      return false;
    }
  }

  resolveCustomConversionIfPossible(playerId: number, conversionChoice: CustomConversionChoice) {
    const player = this.playersService.getPlayer(playerId);
    const element = conversionChoice.element;
    const customEffectFunctions =
      element?.type === 'tech-tile'
        ? techTilesGameAdjustments.find((x) => x.id === element.object.name.en)?.customEffectFunctions
        : this.leadersService.getLeader(playerId)?.customEffectFunctions;

    const customConversionFunction = customEffectFunctions?.find(
      (x) => x.id === conversionChoice.customEffectFunctionId,
    )?.function;
    if (!player || !customConversionFunction) {
      return false;
    }

    const gameState = this.getGameState(player);
    if (!playerCanPayCosts(conversionChoice.effectCosts, player, gameState)) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNotEnoughResources'));
      return false;
    }

    for (const cost of conversionChoice.effectCosts) {
      this.effectsService.payCostForPlayer(player.id, cost, { gameElement: conversionChoice.element });
    }

    customConversionFunction(player, this.getGameState(player), this.getUsableGameCommands());
    this.resolveRewardChoices();
    return true;
  }

  acquireImperiumCard(
    playerId: number,
    card: ImperiumRowCard | ImperiumDeckCard,
    source: 'deck' | 'row' | 'always-buyable',
    options?: { additionalCostModifier?: number; acquireLocation: CardAcquiringPlacementType },
  ) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const cardModifiers = this.gameModifiersService.getPlayerGameModifier(playerId, 'imperiumRow');
    const calculatedModifier = getImperiumCardModifier(card, cardModifiers);
    if (calculatedModifier.isBlocked) {
      return;
    }
    const costModifier = calculatedModifier.costModifier + (options?.additionalCostModifier ?? 0);

    const availablePersuasion = this.playersResourcesService.getPlayerResourceAmount(playerId, 'persuasion');
    const totalPersuasionCosts = card.persuasionCosts ? card.persuasionCosts + costModifier : 0;
    const playerCanAffordCard = availablePersuasion >= totalPersuasionCosts;

    if (playerCanAffordCard) {
      this.audioManager.playSound('card-buy');
      if (card.persuasionCosts) {
        this.playersResourcesService.removeResourceFromPlayer(playerId, 'persuasion', totalPersuasionCosts);
      }
      if (card.buyEffects) {
        for (const effect of card.buyEffects) {
          this.effectsService.addRewardToPlayer(player.id, effect, { source: 'Imperium Card Buy Effect' });
        }

        this.resolveRewardChoices();
      }

      if (source === 'deck') {
        this.cardsService.aquirePlayerCardFromImperiumDeck(playerId, card, options?.acquireLocation);
      } else if (source === 'row') {
        this.cardsService.aquirePlayerCardFromImperiumRow(playerId, card, options?.acquireLocation);
      } else {
        this.cardsService.aquirePlayerCardFromLimitedCustomCards(playerId, card, options?.acquireLocation);
      }

      this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsBoughtThisTurn: [card] });
      this.resolveLeaderCardAcquiredEffects(playerId, card);

      this.loggingService.logPlayerBoughtCard(playerId, this.t.translateLS(card.name));

      return true;
    } else {
      this.notificationService.showWarning(this.t.translate('buyCardWarningNotEnoughPersuasion'));
    }

    return false;
  }

  discardImperiumCardFromHand(playerId: number, card: ImperiumDeckCard) {
    const cardDiscardTodo = this.playerRewardChoicesService.getPlayerRewardChoice(playerId, 'card-discard');
    if (cardDiscardTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, cardDiscardTodo.id);
    }

    this.audioManager.playSound('card-discard');
    this.cardsService.discardPlayerHandCard(playerId, card);

    this.loggingService.logPlayerDiscardedCard(playerId, this.t.translateLS(card.name));
    this.resolveLeaderCardDiscardedEffects(playerId, card);
  }

  aiDiscardHandCard(playerId: number) {
    const discardedCard = this.aiManager.aiDiscardHandCard(playerId);
    if (discardedCard) {
      this.resolveLeaderCardDiscardedEffects(playerId, discardedCard);
    }
  }

  trashImperiumCard(playerId: number, card: ImperiumDeckCard, source: 'hand' | 'discard-pile') {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }
    if (this.gameModifiersService.isPlayerCardTrashBlocked(playerId, card.id)) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningCardCannotBeTrashed'));
      return;
    }
    const hasFocus = this.playersResourcesService.getPlayerResourceAmount(playerId, 'focus') > 0;
    const hasTrashTodo = this.playerRewardChoicesService.getPlayerRewardChoice(playerId, 'card-trash');
    let canTrashCard = false;
    if (hasTrashTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, hasTrashTodo.id);
      canTrashCard = true;
    } else if (hasFocus) {
      this.playersResourcesService.removeResourceFromPlayer(playerId, 'focus', 1);
      canTrashCard = true;
    } else {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNotEnoughResources'));
    }

    if (canTrashCard) {
      this.audioManager.playSound('trash-card');
      if (source === 'hand') {
        this.cardsService.trashPlayerHandCard(playerId, card);
      } else {
        this.cardsService.trashDiscardedPlayerCard(playerId, card);
      }
      this.loggingService.logPlayerTrashedCard(playerId, this.t.translateLS(card.name));
    }
  }

  removeCardFromImperiumRow(playerId: number, card: ImperiumRowCard) {
    const isCardRemoved = this.cardsService.removeCardFromImperiumRow(card);
    if (isCardRemoved) {
      this.loggingService.logPlayerRemovedCardFromImperiumRow(playerId, this.t.translateLS(card.name));
    }
  }

  returnDiscardedPlayerCardToHand(playerId: number, card: ImperiumDeckCard) {
    const cardReturnTodo = this.playerRewardChoicesService.getPlayerRewardChoice(playerId, 'card-return-to-hand');
    if (cardReturnTodo) {
      this.playerRewardChoicesService.removePlayerRewardChoice(playerId, cardReturnTodo.id);
    }

    this.cardsService.returnDiscardedPlayerCardToHand(playerId, card);
    this.loggingService.logPlayerReturnedCardToHand(playerId, this.t.translateLS(card.name));
  }

  acquirePlayerTechTile(playerId: number, techTile: TechTileDeckCard) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const canBuyTech = this.turnInfoService.getPlayerTurnInfo(playerId, 'canBuyTech');
    if (!canBuyTech) {
      this.notificationService.showWarning(this.t.translate('techBoardWarningNoTechGainedThisTurn'));
      return;
    }

    const costModifiers = this.gameModifiersService.getPlayerGameModifier(playerId, 'techTiles');
    const costModifier = getTechTileCostModifier(techTile, costModifiers);

    const availablePlayerSolari = this.playersResourcesService.getPlayerResourceAmount(playerId, 'solari');
    const playerCanAffordTechTile = techTile.costs + costModifier <= availablePlayerSolari;

    if (playerCanAffordTechTile) {
      this.buyTechTileForPlayer(player, techTile, availablePlayerSolari, costModifier);
    } else {
      this.notificationService.showWarning(this.t.translate('buyTechTileWarningNotEnoughTech'));
    }
  }

  trashPlayerTechTile(playerId: number, techTile: TechTileDeckCard) {
    this.techTilesService.trashPlayerTechTile(techTile.id);
    this.loggingService.logPlayerTrashedTechTile(playerId, this.t.translateLS(techTile.name));
  }

  activatePlayerTechtile(playerId: number, techTile: TechTileDeckCard, type: 'effect' | 'function') {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    if (type === 'effect') {
      if (techTile.structuredEffects) {
        this.effectsService.resolveStructuredEffects(techTile.structuredEffects, player, this.getGameState(player), {
          type: 'tech-tile',
          object: techTile,
        });

        this.resolveRewardChoices();
      }
    }

    if (type === 'function') {
      const activeFunction = techTilesGameAdjustments.find(
        (y) => techTile.name.en === y.id && y.customTimedActivatedFunction,
      )?.customTimedActivatedFunction;
      if (activeFunction) {
        if (
          isEffectTimingFullfilled(activeFunction.timing, player, {
            currentRound: this.roundService.currentRound,
            currentRoundPhase: this.roundService.currentRoundPhase,
            playerAgentsOnFields: this.playerAgentsService.getPlayerAgentsOnFields(player.id),
            playerTurnInfos: this.turnInfoService.getPlayerTurnInfos(player.id),
          })
        ) {
          activeFunction.function(player, this.getGameState(player), this.getUsableGameCommands(), {
            type: 'tech-tile',
            object: techTile,
          });
        }
      }
    }
  }

  activatePlayerLeader(playerId: number, playerLeader: PlayerLeader, type: 'effect' | 'function') {
    const player = this.playersService.getPlayer(playerId);
    if (!player || playerLeader.isFlipped) {
      return;
    }

    const leader = playerLeader.leader;

    if (type === 'effect') {
      if (leader.structuredPassiveEffects) {
        this.effectsService.resolveStructuredEffects(leader.structuredPassiveEffects, player, this.getGameState(player));

        this.resolveRewardChoices();
      }
    }

    if (type === 'function') {
      const activeFunctions = leadersGameAdjustments.find(
        (y) => leader.name.en === y.id && y.customTimedActivatedFunctions,
      )?.customTimedActivatedFunctions;
      if (activeFunctions && activeFunctions.length > 0) {
        const playerTurnInfos = this.turnInfoService.getPlayerTurnInfos(player.id);
        const usableFunctions = activeFunctions.filter(
          (activeFunction) =>
            !isLeaderFunctionUsedThisTurn(activeFunction, playerTurnInfos) &&
            isEffectTimingFullfilled(activeFunction.timing, player, {
              currentRound: this.roundService.currentRound,
              currentRoundPhase: this.roundService.currentRoundPhase,
              playerAgentsOnFields: this.playerAgentsService.getPlayerAgentsOnFields(player.id),
              playerTurnInfos,
            }),
        );

        const usedOncePerTurnTimings = usableFunctions.filter((x) => !x.isRepeatable).map((x) => x.timing);
        if (usedOncePerTurnTimings.length > 0) {
          this.turnInfoService.updatePlayerTurnInfo(player.id, {
            leaderFunctionTimingsUsedThisTurn: usedOncePerTurnTimings,
          });
        }

        for (const usableFunction of usableFunctions) {
          usableFunction.function(player, this.getGameState(player), this.getUsableGameCommands());
        }
      }
    }
  }

  private aiBlockBoardSpaces(player: Player, amount: number) {
    const gameState = this.getGameState(player);
    const boardSpaceIds = this.aiBoardSpacesService.getBoardSpaceIdsToBlock(player, gameState, amount);
    this.blockBoardSpacesForRound(player.id, boardSpaceIds);
  }

  private getUsableGameCommands(): CardGameAdjustmentsGameInterface {
    return {
      // High-level game actions
      acquireImperiumCard: (playerId, card, source, options) => this.acquireImperiumCard(playerId, card, source, options),
      resolveRewardChoices: () => this.resolveRewardChoices(),
      playSound: (sound, options) => this.audioManager.playSound(sound, options),
      addRewardToPlayer: (playerId, reward) => this.effectsService.addRewardToPlayer(playerId, reward),
      payCostForPlayer: (playerId, cost, options) => this.effectsService.payCostForPlayer(playerId, cost, options),
      removeGameModifier: (playerId, modifierType, modifierId) =>
        this.gameModifiersService.removePlayerGameModifier(playerId, modifierType, modifierId),
      addPlayerGameModifiers: (playerId, modifiers) => this.gameModifiersService.addPlayerGameModifiers(playerId, modifiers),
      increaseAccumulatedSpiceOnBoardSpace: (boardSpaceId) =>
        this.boardSpacesService.increaseAccumulatedSpiceOnBoardSpace(boardSpaceId),
      removePlayerShipsFromCombat: (playerId, amount) => this.combatManager.retreatPlayerShipsFromCombat(playerId, amount),
      setPlayerAgentInTimeout: (playerId, fieldId) => this.playerAgentsService.setPlayerAgentInTimeout(playerId, fieldId),
      setLocationOwner: (boardSpaceId, playerId) => this.locationsService.setLocationOwner(boardSpaceId, playerId),
      changeFieldMarkerModifier: (playerId, fieldId, changeAmount) =>
        this.gameModifiersService.changeFieldMarkerModifier(playerId, fieldId, changeAmount),
      addPlayerImperiumRowModifier: (playerId, content) =>
        this.gameModifiersService.addPlayerImperiumRowModifier(playerId, content),
      logPlayerGainedLocationControl: (playerId, roundNumber, locationId) =>
        this.loggingService.logPlayerGainedLocationControl(playerId, roundNumber, locationId),
      resolveStructuredEffect: (effect, player, gameState, gameElement, timing) =>
        this.effectsService.resolveStructuredEffect(effect, player, gameState, gameElement, timing),
      resolveStructuredEffects: (effects, player, gameState, gameElement, timing) =>
        this.effectsService.resolveStructuredEffects(effects, player, gameState, gameElement, timing),
      retreatPlayerTroopsFromCombat: (playerId, amount) =>
        this.combatManager.retreatPlayerTroopsFromCombat(playerId, amount),
      retreatPlayerShipsFromCombat: (playerId, amount) => this.combatManager.retreatPlayerShipsFromCombat(playerId, amount),
      removeTroopsOfEachEnemyFromCombat: (playerId, amount) => {
        for (const enemy of this.combatManager.getEnemyCombatUnits(playerId)) {
          const isEnemyInCombat = enemy.troopsInCombat > 0;
          const isEnemyProtected = this.gameModifiersService.isPlayerProtectedFromEnemyTroopTrash(enemy.playerId);
          if (isEnemyInCombat && !isEnemyProtected) {
            this.combatManager.removePlayerTroopsFromCombat(enemy.playerId, amount);
          }
        }
      },
      addPlayerIntrigue: (playerId, intrigue) => this.intriguesService.addPlayerIntrigue(playerId, intrigue),
      trashPlayerIntrigue: (playerId, intrigueId, addToDiscardPile?) =>
        this.intriguesService.trashPlayerIntrigue(playerId, intrigueId, addToDiscardPile),
      removePersuasionFromPlayer: (playerId, amount) =>
        this.playersResourcesService.removeResourceFromPlayer(playerId, 'persuasion', amount),
      getAllBuyableCards: (playerId) => this.cardsService.getAllBuyableCards(playerId),
      getBoardSpaceColor: (actionType) => this.settingsService.getBoardSpaceColor(actionType),
      ai: {
        getImperiumCardToBuy: (availablePersuasion, cards, player, gameState, imperiumRowModifiers) =>
          this.aiCardsService.getImperiumCardToBuy(availablePersuasion, cards, player, gameState, imperiumRowModifiers),
        getCardToTrash: (cards, player, gameState) => this.aiCardsService.getCardToTrash(cards, player, gameState),
        getDesiredRewardEffects: (player, resourceOptions, gameState, maxEffects) =>
          this.effectEvaluationService.getDesiredRewardEffects(player, resourceOptions, gameState, maxEffects),
        getStructuredEffectUsefulnesAndCosts: (effects, player, gameState) =>
          this.effectEvaluationService.getStructuredEffectUsefulnesAndCostsForTurnState(effects, player, gameState),
        getTechTileToBuy: (playerId, techTiles) =>
          this.aiManager.aiGetTechTileToBuyIfPossible(
            playerId,
            this.gameModifiersService.getPlayerGameModifier(playerId, 'techTiles'),
            techTiles,
          ),
      },
      resolveImperiumCardRevealEffects: (player, card) =>
        this.resolveImperiumCardEffects(card, player, 'timing-reveal-turn'),
      trashImperiumCard: (playerId, card, source) => this.trashImperiumCard(playerId, card, source),
      removeCardFromImperiumRow: (playerId, card) => this.removeCardFromImperiumRow(playerId, card),
      updatePlayerTurnInfo: (playerId, turnInfo) => this.turnInfoService.updatePlayerTurnInfo(playerId, turnInfo),
      getPlayableCombatIntrigues: (player, gameState, playerCombatIntrigues) =>
        this.aIConflictService.getPlayableCombatIntrigues(player, gameState, playerCombatIntrigues),
      acquireTechTile: (playerId, techTile) => this.acquirePlayerTechTile(playerId, techTile),
      getBuyableTechTiles: () => this.techTilesService.buyableTechTiles,
      trashPlayerTechTile: (playerId, techTile) => this.trashPlayerTechTile(playerId, techTile),
      discardPlayerHandCard: (playerId, card) => this.cardsService.discardPlayerHandCard(playerId, card),
      returnDiscardedPlayerCardToHand: (playerId, card) => this.returnDiscardedPlayerCardToHand(playerId, card),
      addPlayerRewardChoice: (playerId, reward) => this.effectsService.addPlayerRewardChoiceIfResolvable(playerId, reward),
      addPlayerConversionChoice: (playerId, reward) =>
        this.playerRewardChoicesService.addPlayerConversionChoice(playerId, reward),
      addPlayerCustomConversionChoice: (playerId, conversionChoice) =>
        this.playerRewardChoicesService.addPlayerCustomConversionChoice(playerId, conversionChoice),
      removePlayerRewardChoice: (playerId, id) => this.playerRewardChoicesService.removePlayerRewardChoice(playerId, id),
      dialog: this.dialog,
      translation: this.t,
    };
  }

  private buyTechTileForPlayer(player: Player, techTile: TechTileDeckCard, solariAmount: number, costModifier: number) {
    const effectiveCosts = techTile.costs + costModifier;

    if (effectiveCosts > solariAmount) {
      this.notificationService.showWarning(this.t.translate('playerboardWarningNotEnoughResources'));
    }

    if (effectiveCosts > 0) {
      const techCosts = effectiveCosts > solariAmount ? solariAmount : effectiveCosts;
      this.playersResourcesService.removeResourceFromPlayer(player.id, 'solari', techCosts);
      this.loggingService.logPlayerResourcePaid(player.id, 'solari', techCosts);
    }

    this.techTilesService.setPlayerTechTile(player.id, techTile.name.en);

    if (techTile.buyEffects) {
      for (const reward of techTile.buyEffects) {
        this.effectsService.addRewardToPlayer(player.id, reward, { source: 'Tech Tile Buy Effect' });
      }

      this.resolveRewardChoices();
    }
    if (techTile.gameModifiers) {
      this.gameModifiersService.addPlayerGameModifiers(player.id, techTile.gameModifiers);
    }

    this.audioManager.playSound('aquire-tech');

    this.loggingService.logPlayerBoughtTechTile(player.id, this.t.translateLS(techTile.name));
    this.turnInfoService.updatePlayerTurnInfo(player.id, { techTilesBoughtThisTurn: [techTile] });
  }

  private shouldTriggerFinale() {
    const playerCount = this.playersService.getPlayers().length;
    const finaleTrigger = this.settingsService.getFinaleTriggerForPlayerCount(playerCount);

    if (finaleTrigger) {
      return this.playerScoreManager.playerScores.some((x) => x.victoryPoints >= finaleTrigger);
    } else {
      return false;
    }
  }

  lockInLeader(playerId: number, leader: LeaderDeckCard) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }
    this.audioManager.playSound('leader-lock-in');
    this.leadersService.lockInLeader(playerId);

    for (const startingResource of this.settingsService.getStartingResources()) {
      this.effectsService.addRewardToPlayer(player.id, startingResource);
    }
    for (const startingResource of leader.startingResources) {
      this.effectsService.addRewardToPlayer(player.id, startingResource);
    }

    if (leader.gameModifiers) {
      this.gameModifiersService.addPlayerGameModifiers(playerId, setAsLeaderAbility(leader.gameModifiers));
    }

    this.loggingService.logPlayerLockedInLeader(playerId, this.t.translateLS(leader.name));
    this.resolveRewardChoices();
  }

  healLeader(playerId: number) {
    const leaderHealAmount = this.playersResourcesService.getPlayerResourceAmount(playerId, 'leader-health');
    const healCosts = this.roundService.currentRoundPhase === 'combat-resolvement' ? 1 : 2;
    if (leaderHealAmount >= healCosts) {
      this.effectsService.payCostForPlayer(playerId, { type: 'leader-health', amount: healCosts });
      this.leadersService.unflipLeader(playerId);
      this.loggingService.logPlayerHealedLeader(playerId);
    }
  }

  async executeAITurn(playerId: number) {
    const player = this.playersService.getPlayer(playerId);

    if (!player || player.turnState === 'done' || !this.gameSessionService.playerIsSessionHost) {
      return;
    }

    this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'working' });

    const roundPhase = this.roundService.currentRoundPhase;

    if (roundPhase === 'agent-placement') {
      this.aiManager.aiHealLeadersIfUsefulAndPossible(player.id, 'agent-placement');

      const leaderEffectsHandled = this.resolveLeaderEffects(playerId, 'timing-turn-start');

      if (this.turnInfoService.getPlayerTurnInfo(playerId, 'needsToPassTurn')) {
        this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
        return;
      }

      const techTilesPlayed = await this.resolveTechTileEffects(playerId, 'timing-turn-start');

      if (this.turnInfoService.getPlayerTurnInfo(playerId, 'needsToPassTurn')) {
        this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
        return;
      }

      // AI Play Intrigues
      const playerIntrigues = this.intriguesService.getPlayerIntrigues(player.id, 'complot') ?? [];

      let intriguesPlayed = false;
      for (const intrigue of playerIntrigues) {
        const currentPlotIntrigues = this.intriguesService.getPlayerIntrigues(playerId, 'complot');
        const isStillInHand = currentPlotIntrigues.some((x) => x.id === intrigue.id);
        if (!isStillInHand) {
          continue;
        }

        const player = this.playersService.getPlayer(playerId)!;
        const gameState = this.getGameState(player);
        const playerIntrigueCount = currentPlotIntrigues.length;

        const isPlayableAndUseful = this.aiCardsService.aiIsPlayableAndUsefulIntrigue(player, intrigue, gameState);
        if (isPlayableAndUseful && (Math.random() < 0.4 + 0.4 * playerIntrigueCount || gameState.isFinale)) {
          this.aiManager.aiPlayIntrigue(player, intrigue, gameState);
          this.resolveRewardChoices();

          intriguesPlayed = true;
          await delay(2000);

          if (this.turnInfoService.getPlayerTurnInfo(playerId, 'needsToPassTurn')) {
            this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
            return;
          }
        }
      }

      if (leaderEffectsHandled || techTilesPlayed || intriguesPlayed) {
        this.aiManager.setPreferredFieldsForAIPlayer(player.id);
      }

      if (this.turnInfoService.getPlayerTurnInfo(playerId, 'needsToPassTurn')) {
        this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
        return;
      }

      const playerAgentCount = this.playerAgentsService.getAvailablePlayerAgentCount(playerId);

      let couldPlaceAgent = false;
      if (player.turnState === 'agent-placement' && playerAgentCount > 0) {
        const gameState = this.getGameState(player);

        const playerHandCards = this.cardsService.getPlayerHand(player.id)?.cards;
        if (playerHandCards && playerHandCards.length > 0) {
          const cardAndField = this.aiManager.getCardAndFieldToPlay(playerHandCards, player, gameState);

          const boardField = this.boardSpacesService.boardSpaces.find((x) =>
            cardAndField?.preferredField.fieldId.includes(x.title.en),
          );
          if (boardField && cardAndField) {
            this.cardsService.setPlayedPlayerCard(playerId, cardAndField.cardToPlay.id);
            this.loggingService.logPlayerPlayedCard(playerId, this.t.translateLS(cardAndField.cardToPlay.name));
            this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsPlayedThisTurn: [cardAndField.cardToPlay] });
            await this.addAgentToField(boardField);

            couldPlaceAgent = true;
            this.aiBuyTechTileIfPossible(player);
            this.aiRetreatOrAddUnitsToCombatIfPossible(player);
            this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
          }
        }
      }

      if (!couldPlaceAgent && player.turnState !== 'reveal') {
        await this.setPlayerRevealTurn(playerId);
        this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'ready' });
      }
      if (player.turnState === 'reveal') {
        const maxCardsBoughtPerTurn = 3;
        for (let i = 0; i < maxCardsBoughtPerTurn; i++) {
          const playerPersuasionAvailable = this.playersResourcesService.getPlayerResourceAmount(playerId, 'persuasion');

          const boughtCard = this.aiManager.aiBuyImperiumCard(playerId, playerPersuasionAvailable);
          if (boughtCard) {
            this.resolveLeaderCardAcquiredEffects(playerId, boughtCard);
            this.aiResolveRewardChoices(player);
          } else {
            break;
          }
        }

        const playerFocusTokens = this.playersResourcesService.getPlayerResourceAmount(playerId, 'focus');
        for (let i = 0; i < playerFocusTokens; i++) {
          const success = this.aiManager.aiTrashCardFromHandOrDiscardPile(playerId);
          if (success) {
            this.playersResourcesService.removeResourceFromPlayer(playerId, 'focus', 1);
          } else {
            break;
          }
        }

        this.aiBuyTechTileIfPossible(player);
        this.aiRetreatOrAddUnitsToCombatIfPossible(player);

        const playerHand = this.cardsService.getPlayerHand(player.id);
        if (playerHand && playerHand.cards) {
          this.cardsService.discardPlayerHandCards(player.id);
          this.playersService.setTurnStateForPlayer(player.id, 'revealed');
        }
        this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
      }
    } else if (roundPhase === 'combat') {
      if (player.turnState === 'revealed') {
        const gameState = this.getGameState(player);

        this.resolveLeaderEffects(playerId, 'timing-combat');

        const playerCombatIntrigues = gameState.playerCombatIntrigues;
        const playerCombatScore = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);

        if (playerCombatIntrigues.length < 1 || playerCombatScore < 1) {
          this.playersService.setTurnStateForPlayer(playerId, 'done');
        } else {
          const sortedEnemyCombatScores = gameState.enemyCombatUnits
            .map((x) => getPlayerCombatStrength(x, gameState))
            .sort((a, b) => b - a);
          const currentCombatRank = sortedEnemyCombatScores.filter((x) => x >= playerCombatScore).length + 1;

          if (currentCombatRank === 1 && !this.roundService.isFinale) {
            this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
            return;
          }

          const { playableIntriguesWithSwords, playableIntriguesWithoutSwords } =
            this.aIConflictService.getPlayableCombatIntrigues(player, gameState, playerCombatIntrigues);

          const maxAdditionalCombatScore = playableIntriguesWithSwords.reduce((sum, x) => sum + x.addedScore, 0);

          const potentialCombatRank =
            sortedEnemyCombatScores.filter((x) => x >= playerCombatScore + maxAdditionalCombatScore).length + 1;

          if (potentialCombatRank < currentCombatRank) {
            const chanceToPlayIntrigues = 1 / (2 * potentialCombatRank - 1);
            if (chanceToPlayIntrigues > Math.random() || this.roundService.isFinale) {
              const targetEnemyCombatScore = sortedEnemyCombatScores.find(
                (x) => playerCombatScore + maxAdditionalCombatScore > x,
              )!;

              let playerCurrentCombatScore = playerCombatScore;

              for (const intrigueWithCombatScore of playableIntriguesWithSwords) {
                const intrigue = intrigueWithCombatScore.intrigue;
                this.aiManager.aiPlayIntrigue(player, intrigue, gameState);
                this.resolveRewardChoices();
                await delay(2000);

                playerCurrentCombatScore += intrigueWithCombatScore.addedScore;
                if (playerCurrentCombatScore > targetEnemyCombatScore) {
                  break;
                }
              }
            }
          } else if (playableIntriguesWithoutSwords.length > 0) {
            for (const playableIntrigue of playableIntriguesWithoutSwords) {
              const potentialCombatRank =
                sortedEnemyCombatScores.filter((x) => x >= playerCombatScore - playableIntrigue.subtractedScore).length + 1;
              if (Math.random() < 0.5 && potentialCombatRank === currentCombatRank) {
                const isPlayableAndUseful = this.aiCardsService.aiIsPlayableAndUsefulIntrigue(
                  player,
                  playableIntrigue.intrigue,
                  gameState,
                );
                if (isPlayableAndUseful) {
                  this.aiManager.aiPlayIntrigue(player, playableIntrigue.intrigue, gameState);
                  this.resolveRewardChoices();
                  break;
                }
              }
            }
          } else if (playableIntriguesWithSwords.length < 1) {
            this.playersService.setTurnStateForPlayer(playerId, 'done');
          }
        }
        this.aiRetreatUnitsFromCombatIfPossible(player);
      }
      this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
    } else {
      this.turnInfoService.setPlayerTurnInfo(player.id, { aiStatus: 'done' });
    }
  }

  private getGameState(player: Player) {
    return this.gameStateService.getGameState(
      player,
      this.roundService.currentRound,
      this.roundService.currentRoundPhase,
      this.roundService.isFinale,
      this.boardSpacesService.accumulatedSpiceOnBoardSpaces,
    );
  }
}
