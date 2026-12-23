import { Injectable, inject } from '@angular/core';
import { clamp, take } from 'lodash';
import { getLeastDesiredFactionScoreType, getMostDesiredFactionScoreType } from 'src/app/helpers/ai';
import { getTrashableDreadnoughtsAfterCombatWin } from 'src/app/helpers/combat';
import { getNumberAverage, normalizeNumber } from 'src/app/helpers/common';
import { getImperiumCardModifier, getTechTileCostModifier } from 'src/app/helpers/game-modifiers';
import { isResourceType } from 'src/app/helpers/resources';
import {
  getMultipliedRewardEffects,
  getStructuredEffectTargets,
  isNegativeEffect,
  isRewardEffect,
  isStructuredConversionEffect,
  playerCanPayCosts,
} from 'src/app/helpers/rewards';
import { ActionField, EffectReward, StructuredConversionEffect, StructuredConversionOrRewardEffect } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { CombatUnitType } from 'src/app/types/combat-unit';
import { IntrigueDeckCard } from 'src/app/types/intrigue';
import { Player } from 'src/app/types/player';
import { StructuredConversionEffectWithGameElement } from 'src/app/types/turn-info';
import { AudioManager } from '../audio-manager.service';
import { BoardSpacesService } from '../board-spaces.service';
import { CardsService, ImperiumDeckCard, ImperiumRowCard, ImperiumRowPlot } from '../cards.service';
import { CombatManager, PlayerCombatUnits } from '../combat-manager.service';
import { EffectsService } from '../game-effects.service';
import { GameElement } from '../game-manager.service';
import { GameModifiersService, TechTileModifier } from '../game-modifier.service';
import { GameStateService } from '../game-state.service';
import { IntriguesService } from '../intrigues.service';
import { LeadersService } from '../leaders.service';
import { LoggingService } from '../log.service';
import { PlayerResourcesService } from '../player-resources.service';
import { PlayerFactionScoreType, PlayerScoreManager } from '../player-score-manager.service';
import { TurnInfoService } from '../player-turn-info.service';
import { PlayersService } from '../players.service';
import { RoundPhaseType, RoundService } from '../round.service';
import { SettingsService } from '../settings.service';
import { TechTileDeckCard, TechTilesService } from '../tech-tiles.service';
import { TranslateService } from '../translate-service';
import { AICardsService } from './ai-cards.service';
import { AIConflictService } from './ai-conflict.service';
import { AIPlayersService } from './ai-players.service';
import { AITechTilesService } from './ai-tech-tiles.service';
import { AIEffectEvaluationService } from './ai.effect-evaluation.service';
import { AIFieldEvaluationService, ViableField } from './ai.field-evaluation.service';

@Injectable({
  providedIn: 'root',
})
export class AIManager {
  private playerScoreManager = inject(PlayerScoreManager);
  private playersService = inject(PlayersService);
  private combatManager = inject(CombatManager);
  private loggingService = inject(LoggingService);
  private leadersService = inject(LeadersService);
  private techTilesService = inject(TechTilesService);
  private audioManager = inject(AudioManager);
  private settingsService = inject(SettingsService);
  private cardsService = inject(CardsService);
  private gameModifiersService = inject(GameModifiersService);
  private t = inject(TranslateService);
  private intriguesService = inject(IntriguesService);
  private turnInfoService = inject(TurnInfoService);
  private playersResourcesService = inject(PlayerResourcesService);
  private gameStateService = inject(GameStateService);
  private boardSpaceService = inject(BoardSpacesService);
  private roundService = inject(RoundService);
  private effectsService = inject(EffectsService);
  private aiCardsService = inject(AICardsService);
  private aiConflictService = inject(AIConflictService);
  private aiTechTilesService = inject(AITechTilesService);
  private aiPlayersService = inject(AIPlayersService);
  private effectEvaluationService = inject(AIEffectEvaluationService);
  private fieldEvaluationService = inject(AIFieldEvaluationService);

  getCardAndFieldToPlay(playerHandCards: ImperiumDeckCard[], player: Player, gameState: GameState) {
    const aiPlayer = this.aiPlayersService.aiPlayers.find((x) => x.playerId === player.id);
    if (!aiPlayer) {
      return undefined;
    }

    const preferredFields = aiPlayer.preferredFields;

    const cardAndFieldEvaluations: { field: ViableField; evaluation: number; card: ImperiumDeckCard }[] = [];
    for (const [fieldIndex, preferredField] of preferredFields.entries()) {
      const boardField = gameState.boardSpaces.find((x) => x.title.en === preferredField.fieldId);

      const virtualGameState = boardField ? getGameStateAfterBoardSpaceResources(boardField, player, gameState) : gameState;

      const cardEvaluations = playerHandCards.map((card) => {
        return {
          card,
          evaluationValue: this.aiCardsService.getImperiumCardPlayEvaluation(card, player, virtualGameState, boardField),
        };
      });

      const usableCards = cardEvaluations.filter(
        (cardEvaluation) =>
          (preferredField.requiresInfiltration ? cardEvaluation.card.canInfiltrate : true) &&
          cardEvaluation.card.fieldAccess?.some((x) => x === preferredField.actionType),
      );

      if (usableCards.length > 0) {
        const evaluations = usableCards.map((cardEvaluation) => {
          const evaluation = preferredField.value - 2 * fieldIndex + 2.5 * cardEvaluation.evaluationValue;
          return { field: preferredField, evaluation, card: cardEvaluation.card };
        });

        cardAndFieldEvaluations.push(...evaluations);
      }
    }

    if (cardAndFieldEvaluations.length > 0) {
      cardAndFieldEvaluations.sort((a, b) => b.evaluation - a.evaluation);

      return { cardToPlay: cardAndFieldEvaluations[0].card, preferredField: cardAndFieldEvaluations[0].field };
    }
    return undefined;
  }

  aiPlayIntrigue(player: Player, intrigue: IntrigueDeckCard, gameState: GameState) {
    const intrigueEffects =
      gameState.currentRoundPhase === 'agent-placement' ? intrigue.structuredPlotEffects : intrigue.structuredCombatEffects;

    this.loggingService.logPlayerPlayedIntrigue(player.id, this.t.translateLS(intrigue.name));
    this.turnInfoService.updatePlayerTurnInfo(player.id, { intriguesPlayedThisTurn: [intrigue] });

    this.intriguesService.trashPlayerIntrigue(player.id, intrigue.id);

    if (intrigueEffects) {
      this.effectsService.resolveStructuredEffects(intrigueEffects, player, gameState, {
        type: 'intrigue',
        object: intrigue,
      });
    }
  }

  aiHealLeadersIfUsefulAndPossible(playerId: number, timing: RoundPhaseType) {
    const playerLeader = this.leadersService.getPlayerLeader(playerId);
    if (playerLeader && playerLeader.isFlipped) {
      const healTokens = this.playersResourcesService.getPlayerResourceAmount(playerId, 'leader-health');
      const healCosts = timing === 'combat-resolvement' ? 1 : 2;

      if (healTokens < healCosts) {
        return;
      }

      let shouldHealLeader = false;
      if (timing === 'combat-resolvement') {
        shouldHealLeader = true;
      } else {
        if (this.roundService.isFinale || healTokens > 3) {
          shouldHealLeader = true;
        } else if (Math.random() < 0.025 * this.roundService.currentRound) {
          shouldHealLeader = true;
        }
      }

      if (shouldHealLeader) {
        this.effectsService.payCostForPlayer(playerId, { type: 'leader-health', amount: healCosts });
        this.leadersService.unflipLeader(playerId);
      }
    }
  }

  aiBuyImperiumCard(playerId: number, availablePersuasion: number) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const gameState = this.getGameState(player);
    const imperiumRowModifiers = this.gameModifiersService.getPlayerGameModifier(playerId, 'imperiumRow');

    const { allCards, imperiumRowCards, recruitableCards } = this.cardsService.getAllBuyableCards(
      this.turnInfoService.getPlayerTurnInfo(playerId, 'factionRecruitment'),
    );

    const cardToBuy = this.aiCardsService.getImperiumCardToBuy(
      availablePersuasion,
      allCards,
      player,
      gameState,
      imperiumRowModifiers,
    );
    if (cardToBuy) {
      this.audioManager.playSound('card-buy');
      const calculatedModifier = getImperiumCardModifier(cardToBuy, imperiumRowModifiers);
      if (cardToBuy.persuasionCosts) {
        this.playersResourcesService.removeResourceFromPlayer(
          playerId,
          'persuasion',
          cardToBuy.persuasionCosts + calculatedModifier.costModifier,
        );
      }
      if (cardToBuy.buyEffects) {
        for (const effect of cardToBuy.buyEffects) {
          this.effectsService.addRewardToPlayer(player.id, effect, { source: 'Imperium Card Buy Effect' });
        }
      }

      if (this.cardsService.limitedCustomCards.some((x) => x.id === cardToBuy.id)) {
        this.cardsService.aquirePlayerCardFromLimitedCustomCards(playerId, cardToBuy);
        this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsBoughtThisTurn: [cardToBuy] });
      } else if (recruitableCards.some((x) => x.id === cardToBuy.id)) {
        this.cardsService.aquirePlayerCardFromImperiumDeck(playerId, cardToBuy);
        this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsBoughtThisTurn: [cardToBuy] });
      } else if (imperiumRowCards.some((x) => x.id === cardToBuy.id)) {
        this.cardsService.aquirePlayerCardFromImperiumRow(playerId, cardToBuy);
        this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsBoughtThisTurn: [cardToBuy] });
      } else {
        const acquireLocation = this.settingsService.getCardAcquiringRuleImperiumRow();

        if (acquireLocation === 'discard-pile') {
          this.cardsService.addCardToPlayerDiscardPile(playerId, cardToBuy);
        } else if (acquireLocation === 'below-deck') {
          this.cardsService.addCardUnderPlayerDeck(playerId, cardToBuy);
        } else if (acquireLocation === 'above-deck') {
          this.cardsService.addCardOnTopOfPlayerDeck(playerId, cardToBuy);
        } else {
          this.cardsService.addCardToPlayerHand(playerId, cardToBuy);
        }

        this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsBoughtThisTurn: [cardToBuy] });
      }

      this.loggingService.logPlayerBoughtCard(playerId, this.t.translateLS(cardToBuy.name));

      return true;
    }
    return false;
  }

  aiBuyPlotCards(playerId: number, availablePersuasion: number) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const imperiumRowPlots = this.cardsService.imperiumRow.filter((x) => x.type === 'plot') as ImperiumRowPlot[];
    const imperiumRowModifiers = this.gameModifiersService.getPlayerGameModifier(playerId, 'imperiumRow');

    const plotToBuy = this.aiCardsService.getPlotToBuy(availablePersuasion, imperiumRowPlots, player, imperiumRowModifiers);
    if (plotToBuy) {
      const calculatedModifier = getImperiumCardModifier(plotToBuy, imperiumRowModifiers);
      if (plotToBuy.persuasionCosts) {
        this.playersResourcesService.removeResourceFromPlayer(
          playerId,
          'persuasion',
          plotToBuy.persuasionCosts + calculatedModifier.costModifier,
        );
      }
      this.cardsService.aquirePlayerPlotFromImperiumRow(playerId, plotToBuy);

      this.loggingService.logPlayerBoughtCard(playerId, this.t.translateLS(plotToBuy.name));
    }
  }

  aiTrashCardInPlay(playerId: number) {
    const cards: ImperiumDeckCard[] = [];
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards;
    if (playerHandCards) {
      cards.push(...playerHandCards);
    }
    const playerDiscardPileCards = this.cardsService.getPlayerDiscardPile(playerId)?.cards;
    if (playerDiscardPileCards) {
      cards.push(...playerDiscardPileCards);
    }

    const playerDeckCards = this.cardsService.getPlayerDeck(playerId)?.cards;
    if ((playerDeckCards?.length ?? 0) + (playerHandCards?.length ?? 0) + (playerDiscardPileCards?.length ?? 0) < 9) {
      return;
    }

    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const gameState = this.getGameState(player);

    const cardToTrash = this.aiCardsService.getCardToTrash(cards, player, gameState);
    if (cardToTrash) {
      this.audioManager.playSound('trash-card');
      this.cardsService.trashDiscardedPlayerCard(playerId, cardToTrash);
      this.cardsService.trashPlayerHandCard(playerId, cardToTrash);

      this.turnInfoService.updatePlayerTurnInfo(playerId, { cardsTrashedThisTurn: [cardToTrash] });
      this.loggingService.logPlayerTrashedCard(playerId, this.t.translateLS(cardToTrash.name));
      return true;
    }
    return false;
  }

  aiDiscardHandCard(playerId: number) {
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards;
    if (playerHandCards) {
      const activeCards = this.cardsService.playedPlayerCards;
      const discardableCards = playerHandCards.filter((x) => !activeCards.some((y) => x.id === y.cardId));

      const player = this.playersService.getPlayer(playerId);
      if (!player) {
        return;
      }

      const gameState = this.getGameState(player);
      const cardToDiscard = this.aiCardsService.getCardToDiscard(discardableCards, player, gameState);
      if (cardToDiscard) {
        this.cardsService.discardPlayerHandCard(playerId, cardToDiscard);

        this.loggingService.logPlayerDiscardedCard(playerId, this.t.translateLS(cardToDiscard.name));
      }
      return cardToDiscard;
    }
    return undefined;
  }

  aiTrashCardFromHand(playerId: number) {
    const playerHandCards = this.cardsService.getPlayerHand(playerId)?.cards;
    if (playerHandCards) {
      const activeCards = this.cardsService.playedPlayerCards;
      const trashableCards = playerHandCards.filter((x) => !activeCards.some((y) => x.id === y.cardId));

      const player = this.playersService.getPlayer(playerId);
      if (!player) {
        return;
      }

      const gameState = this.getGameState(player);
      const cardToTrash = this.aiCardsService.getCardToTrash(trashableCards, player, gameState);
      if (cardToTrash) {
        this.cardsService.trashPlayerHandCard(playerId, cardToTrash);

        this.loggingService.logPlayerTrashedCard(playerId, this.t.translateLS(cardToTrash.name));
      }
    }
  }

  aiTrashCardFromDiscardPile(playerId: number) {
    const playerDiscardPileCards = this.cardsService.getPlayerDiscardPile(playerId)?.cards;
    if (playerDiscardPileCards) {
      const player = this.playersService.getPlayer(playerId);
      if (!player) {
        return;
      }

      const gameState = this.getGameState(player);
      const cardToTrash = this.aiCardsService.getCardToTrash(playerDiscardPileCards, player, gameState);
      if (cardToTrash) {
        this.cardsService.trashDiscardedPlayerCard(playerId, cardToTrash);

        this.loggingService.logPlayerTrashedCard(playerId, this.t.translateLS(cardToTrash.name));
      }
    }
  }

  getCardToReturnToHandFromDiscardPile(playerId: number) {
    const playerDiscardPileCards = this.cardsService.getPlayerDiscardPile(playerId)?.cards;
    if (!playerDiscardPileCards) {
      return;
    }
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }

    const gameState = this.getGameState(player);
    return this.aiCardsService.getCardToPlay(playerDiscardPileCards, player, gameState);
  }

  aiTrashIntrigue(playerId: number) {
    const playerIntrigues = this.intriguesService.getPlayerIntrigues(playerId);
    if (playerIntrigues && playerIntrigues.length > 0) {
      const player = this.playersService.getPlayer(playerId);
      if (!player) {
        return;
      }

      const gameState = this.getGameState(player);

      const intrigueToTrash = this.aiCardsService.getIntrigueToTrash(playerIntrigues, player, gameState);
      if (intrigueToTrash) {
        this.intriguesService.trashPlayerIntrigue(playerId, intrigueToTrash.id);

        this.loggingService.logPlayerTrashedIntrigue(playerId, this.t.translateLS(intrigueToTrash.name));
      }
    }
  }

  getTechTileToTrash(playerId: number) {
    const playerTechTiles = this.techTilesService.getPlayerTechTiles(playerId);
    if (playerTechTiles && playerTechTiles.length > 0) {
      const player = this.playersService.getPlayer(playerId);
      if (!player) {
        return undefined;
      }

      const gameState = this.getGameState(player);

      return this.aiTechTilesService.getTechTileToTrash(playerTechTiles, player, gameState);
    }
    return undefined;
  }

  aiGetTechTileToBuyIfPossible<T extends TechTileDeckCard>(
    playerId: number,
    costModifiers: TechTileModifier[] | undefined,
    buyableTechTiles: T[],
  ) {
    const player = this.playersService.getPlayer(playerId);
    if (!player) {
      return;
    }
    const availablePlayerSolari = this.playersResourcesService.getPlayerResourceAmount(playerId, 'solari');
    const affordableTechTiles = buyableTechTiles.filter(
      (x) => x.costs + getTechTileCostModifier(x, costModifiers) <= availablePlayerSolari,
    );

    if (affordableTechTiles.length < 1) {
      return undefined;
    }

    // The option to buy a tech tile expires with the turn, so the AI buys the best affordable one
    // unless it is barely useful. Whether waiting for a better tile is worth it is decided before triggering the effect.
    const minimumTechTileDesire = 0.25;
    const gameState = this.getGameState(player);
    const evaluatedTechTiles = affordableTechTiles.map((techTile) => ({
      techTile,
      desire: this.aiTechTilesService.getTechTileBuyEvaluation(techTile, player, gameState),
    }));
    evaluatedTechTiles.sort((a, b) => b.desire - a.desire);
    const { techTile: desiredTechTile, desire } = evaluatedTechTiles[0];

    const isFree = desiredTechTile.costs + getTechTileCostModifier(desiredTechTile, costModifiers) < 1;
    if (desire > minimumTechTileDesire || isFree || this.roundService.isFinale) {
      return desiredTechTile;
    }
    return undefined;
  }

  aiAddUnitsToCombat(
    player: Player,
    gameState: GameState,
    deployableUnits: number,
    deployableTroops: number,
    deployableDreadnoughts: number,
  ) {
    const playerCombatUnits = this.combatManager.getPlayerCombatUnits(player.id);
    if (!playerCombatUnits) {
      return false;
    }

    const deploySlots = { sharedUnits: deployableUnits, troops: deployableTroops, dreadnoughts: deployableDreadnoughts };

    if (this.roundService.isFinale) {
      // Dreadnoughts are stronger, so they get the shared slots first in the last combat.
      const finaleDreadnoughts = getAddableUnitsAmount('dreadnought', playerCombatUnits, deploySlots, 0);
      const finaleTroops = getAddableUnitsAmount('troop', playerCombatUnits, deploySlots, finaleDreadnoughts);
      this.effectsService.addUnitsToCombatIfPossible(player.id, 'troop', finaleTroops);
      this.effectsService.addUnitsToCombatIfPossible(player.id, 'dreadnought', finaleDreadnoughts);
      return true;
    }

    const addableTroops = getAddableUnitsAmount('troop', playerCombatUnits, deploySlots, 0);
    const addUnitsDecision = this.aiConflictService.getAddAdditionalUnitsToCombatDecision(playerCombatUnits, gameState);
    const desiredTroops = this.getTroopsToAddForDecision(addUnitsDecision, addableTroops);
    const { troopsToAdd, dreadnoughtsToAdd } = this.getTroopsAndDreadnoughtsToAdd(
      playerCombatUnits,
      deploySlots,
      desiredTroops,
      gameState,
    );

    if (troopsToAdd > 0) {
      this.effectsService.addUnitsToCombatIfPossible(player.id, 'troop', troopsToAdd);
    }
    if (dreadnoughtsToAdd > 0) {
      this.effectsService.addUnitsToCombatIfPossible(player.id, 'dreadnought', dreadnoughtsToAdd);
    }
    return troopsToAdd > 0 || dreadnoughtsToAdd > 0;
  }

  // Troops get the shared slots first. Dreadnoughts only take them over if that makes a combat win likely.
  private getTroopsAndDreadnoughtsToAdd(
    playerCombatUnits: PlayerCombatUnits,
    deploySlots: CombatDeploySlots,
    desiredTroops: number,
    gameState: GameState,
  ) {
    const dreadnoughtsAddableAfterTroops = getAddableUnitsAmount(
      'dreadnought',
      playerCombatUnits,
      deploySlots,
      desiredTroops,
    );
    const dreadnoughtsAfterTroops = this.aiConflictService.getDreadnoughtsToDeployAmount(
      playerCombatUnits,
      desiredTroops,
      dreadnoughtsAddableAfterTroops,
      gameState,
    );
    const troopsUseSharedSlots = desiredTroops > deploySlots.troops;
    if (dreadnoughtsAfterTroops > 0 || !troopsUseSharedSlots) {
      return { troopsToAdd: desiredTroops, dreadnoughtsToAdd: dreadnoughtsAfterTroops };
    }

    const dreadnoughtsAddableFirst = getAddableUnitsAmount('dreadnought', playerCombatUnits, deploySlots, 0);
    const troopsAfterDreadnoughts = Math.min(
      desiredTroops,
      getAddableUnitsAmount('troop', playerCombatUnits, deploySlots, dreadnoughtsAddableFirst),
    );
    const dreadnoughtsToAdd = this.aiConflictService.getDreadnoughtsToDeployAmount(
      playerCombatUnits,
      troopsAfterDreadnoughts,
      dreadnoughtsAddableFirst,
      gameState,
    );
    const troopsToAdd = Math.min(
      desiredTroops,
      getAddableUnitsAmount('troop', playerCombatUnits, deploySlots, dreadnoughtsToAdd),
    );
    return { troopsToAdd, dreadnoughtsToAdd };
  }

  private getTroopsToAddForDecision(addUnitsDecision: 'none' | 'all' | number, addableTroops: number) {
    if (addUnitsDecision === 'none') {
      return 0;
    }
    if (addUnitsDecision === 'all') {
      return addableTroops;
    }

    const troopsNeeded = Math.ceil(addUnitsDecision / this.settingsService.getTroopStrength());
    return Math.min(troopsNeeded, addableTroops);
  }

  getFactionInfluenceIncreaseChoice(player: Player) {
    const increasedFactionScoreTypes: PlayerFactionScoreType[] = [];
    const playerScores = this.playerScoreManager.playerScores;
    if (playerScores) {
      const factionAllianceTreshold = this.settingsService.getFactionInfluenceAllianceTreshold();
      const maxFactionInfluence = this.settingsService.getFactionInfluenceMaxScore();
      const desiredScoreType = getMostDesiredFactionScoreType(
        player.id,
        playerScores,
        1,
        factionAllianceTreshold,
        maxFactionInfluence,
        increasedFactionScoreTypes,
      );

      if (desiredScoreType) {
        return desiredScoreType;
      }
    }
    return undefined;
  }

  getFactionInfluenceIncreaseTwiceChoices(player: Player, amount: number) {
    const influenceGainPerChoice = 2;
    const chosenFactionScoreTypes: PlayerFactionScoreType[] = [];
    const playerScores = this.playerScoreManager.playerScores;
    const factionAllianceTreshold = this.settingsService.getFactionInfluenceAllianceTreshold();
    const maxFactionInfluence = this.settingsService.getFactionInfluenceMaxScore();

    for (let i = 0; i < amount; i++) {
      const desiredScoreType = getMostDesiredFactionScoreType(
        player.id,
        playerScores,
        influenceGainPerChoice,
        factionAllianceTreshold,
        maxFactionInfluence,
        chosenFactionScoreTypes,
      );
      if (desiredScoreType) {
        chosenFactionScoreTypes.push(desiredScoreType);
      }
    }
    return chosenFactionScoreTypes;
  }

  getFactionInfluenceDecreaseChoice(playerId: number) {
    const playerScores = this.playerScoreManager.getPlayerScore(playerId);
    if (playerScores) {
      const leastDesiredScoreType = getLeastDesiredFactionScoreType(playerScores);
      if (leastDesiredScoreType) {
        return leastDesiredScoreType;
      }
    }
    return undefined;
  }

  aiConvertRewardIfUsefulAndPossible(
    player: Player,
    effect: StructuredConversionEffectWithGameElement,
    gameState: GameState,
    overrideConversionIsUseful?: boolean,
  ) {
    const effectCosts = getMultipliedRewardEffects(effect.effectCosts, gameState);
    const effectRewards = getMultipliedRewardEffects(effect.effectConversionRewards, gameState);
    const targetPlayers = getStructuredEffectTargets(effect.effectConversionRewards, player, gameState);

    const conversionIsUseful = overrideConversionIsUseful
      ? overrideConversionIsUseful
      : this.effectEvaluationService.getEffectConversionDecision(
          player,
          gameState,
          effectCosts,
          effectRewards,
          targetPlayers,
        );

    if (conversionIsUseful && playerCanPayCosts(effectCosts, player, gameState)) {
      for (const cost of effectCosts) {
        this.effectsService.payCostForPlayer(player.id, cost, { gameElement: effect.element });
      }

      for (const targetPlayer of targetPlayers) {
        for (const reward of effectRewards) {
          this.effectsService.addRewardToPlayer(targetPlayer.id, reward, { gameElement: effect.element });
        }
      }
    }
  }

  aiPickAndConvertRewardsIfUsefulAndPossible(
    conversionEffects: StructuredConversionEffect[],
    player: Player,
    gameState: GameState,
    maxConversions = 1,
  ) {
    const conversionEvaluations = conversionEffects.map((x) => ({
      effect: x,
      evaluation: this.effectEvaluationService.getConversionEffectEvaluation(x, player, gameState),
    }));
    conversionEvaluations.sort((a, b) => b.evaluation - a.evaluation);

    const effectsToConvert: StructuredConversionEffect[] = [];
    let effectsAdded = 0;
    for (const conversionEvaluation of conversionEvaluations) {
      if (effectsAdded < maxConversions) {
        effectsToConvert.push(conversionEvaluation.effect);
        effectsAdded++;
      }
    }

    this.effectsService.resolveStructuredEffects(effectsToConvert, player, gameState);
  }

  aiChooseRewardOption(
    player: Player,
    leftSideEffect: StructuredConversionOrRewardEffect,
    rightSideEffect: StructuredConversionOrRewardEffect,
    gameState: GameState,
    gameElement?: GameElement,
  ) {
    let chosenEffect: StructuredConversionOrRewardEffect | undefined;

    let canChooseLeftSide = true;
    let canChooseRightSide = true;
    if (isStructuredConversionEffect(leftSideEffect)) {
      const costEffects = getMultipliedRewardEffects(leftSideEffect.effectCosts, gameState);
      if (!playerCanPayCosts(costEffects, player, gameState)) {
        canChooseLeftSide = false;
      }
    } else {
      const rewards = getMultipliedRewardEffects(leftSideEffect, gameState);
      for (const reward of rewards) {
        if (isNegativeEffect(reward)) {
          if (!playerCanPayCosts([reward], player, gameState)) {
            canChooseLeftSide = false;
          }
        }
      }
    }
    if (isStructuredConversionEffect(rightSideEffect)) {
      const costEffects = getMultipliedRewardEffects(rightSideEffect.effectCosts, gameState);
      if (!playerCanPayCosts(costEffects, player, gameState)) {
        canChooseRightSide = false;
      }
    } else {
      const rewards = getMultipliedRewardEffects(rightSideEffect, gameState);
      for (const reward of rewards) {
        if (isNegativeEffect(reward)) {
          if (!playerCanPayCosts([reward], player, gameState)) {
            canChooseRightSide = false;
          }
        }
      }
    }
    if (canChooseLeftSide && canChooseRightSide) {
      chosenEffect = this.effectEvaluationService.getEffectChoiceDecision(
        player,
        gameState,
        leftSideEffect,
        rightSideEffect,
      );
    } else if (canChooseLeftSide) {
      chosenEffect = leftSideEffect;
    } else if (canChooseRightSide) {
      chosenEffect = rightSideEffect;
    }

    if (chosenEffect) {
      this.effectsService.resolveStructuredEffect(chosenEffect, player, gameState, gameElement);
    }
  }

  setPreferredFieldsForAIPlayer(playerId: number) {
    const player = this.playersService.getPlayer(playerId);
    if (!player || !player.isAI) {
      return;
    }

    const gameState = this.gameStateService.getGameState(
      player,
      this.roundService.currentRound,
      this.roundService.currentRoundPhase,
      this.roundService.isFinale,
      this.boardSpaceService.accumulatedSpiceOnBoardSpaces,
    );

    const aiPlayers = this.aiPlayersService.aiPlayers;
    const aiPlayer = aiPlayers.find((x) => x.playerId === player.id);

    const playerLeader = gameState.playerLeader;

    if (!aiPlayer || !gameState.playerHandCards || !playerLeader) {
      return;
    }

    const conflictEvaluation = this.getConflictEvaluation(player, gameState);

    const techEvaluation = clamp(
      normalizeNumber(
        Math.max(
          ...gameState.availableTechTiles.map((x) => this.aiTechTilesService.getTechTileBuyEvaluation(x, player, gameState)),
        ),
        15,
        0,
      ),
      0,
      1,
    );

    const evaluatedImperiumRowCards = (
      gameState.imperiumRowCards.filter((x) => x.type === 'imperium-card') as ImperiumRowCard[]
    ).map((x) => this.aiCardsService.getImperiumCardBuyEvaluation(x, player, gameState));
    evaluatedImperiumRowCards.sort((a, b) => b - a);
    const topThreeImperiumRowCardEvaluations = take(evaluatedImperiumRowCards, 3);
    const imperiumRowEvaluation = clamp(normalizeNumber(getNumberAverage(topThreeImperiumRowCardEvaluations), 20, 4), 0, 1);

    const gameStateEvaluations = { conflictEvaluation, techEvaluation, imperiumRowEvaluation };
    // The field evaluation reads these values, so it needs the current ones instead of the last stored ones.
    if (gameState.aiPlayer) {
      gameState.aiPlayer.gameStateEvaluations = gameStateEvaluations;
    }

    const { preferredFields } = this.fieldEvaluationService.getPreferredFieldsForAIPlayer(
      player,
      gameState,
      playerLeader,
      aiPlayer,
      this.aiPlayersService.aiDifficulty,
    );

    this.aiPlayersService.setPreferredFieldsForAIPlayer(player, preferredFields, gameStateEvaluations);
  }

  // The AI often ends up second, so the second place reward adds a share to the value of the conflict.
  private getConflictEvaluation(player: Player, gameState: GameState) {
    if (!gameState.conflict) {
      return 0.4 + 0.025 * gameState.playerCombatUnits.troopsInGarrison + 0.1 * gameState.playerCombatUnits.shipsInGarrison;
    }

    const [firstPlaceRewards, secondPlaceRewards] = gameState.conflict.rewards;

    const trashableDreadnoughtsInCombat = Math.min(
      gameState.playerCombatUnits.shipsInCombat,
      getTrashableDreadnoughtsAfterCombatWin(gameState),
    );
    const dreadnoughtTrashEvaluation =
      this.effectEvaluationService.getRewardEffectEvaluation('victory-point', player, gameState) +
      this.effectEvaluationService.getRewardEffectEvaluation('shield-choice', player, gameState);

    const maxConflictEvaluation = 30;

    const firstPlaceEvaluation =
      this.getConflictPlaceRewardsEvaluation(firstPlaceRewards, player, gameState, maxConflictEvaluation) +
      normalizeNumber(trashableDreadnoughtsInCombat * dreadnoughtTrashEvaluation, maxConflictEvaluation, 0);
    const secondPlaceEvaluation = this.getConflictPlaceRewardsEvaluation(
      secondPlaceRewards,
      player,
      gameState,
      maxConflictEvaluation,
    );

    return 0.75 * firstPlaceEvaluation + 0.5 * secondPlaceEvaluation;
  }

  private getConflictPlaceRewardsEvaluation(
    placeRewards: EffectReward[] | undefined,
    player: Player,
    gameState: GameState,
    maxConflictEvaluation: number,
  ) {
    if (!placeRewards) {
      return 0;
    }

    const evaluation = normalizeNumber(
      this.effectEvaluationService.getRewardArrayEvaluation(placeRewards, player, gameState),
      maxConflictEvaluation,
      0,
    );
    const evaluationForTurnState = normalizeNumber(
      this.effectEvaluationService.getRewardArrayEvaluationForTurnState(placeRewards, player, gameState),
      maxConflictEvaluation,
      0,
    );
    return (evaluation + evaluationForTurnState) / 2;
  }

  private getGameState(player: Player) {
    return this.gameStateService.getGameState(
      player,
      this.roundService.currentRound,
      this.roundService.currentRoundPhase,
      this.roundService.isFinale,
      this.boardSpaceService.accumulatedSpiceOnBoardSpaces,
    );
  }
}

function getGameStateAfterBoardSpaceResources(boardSpace: ActionField, player: Player, gameState: GameState): GameState {
  const playerResources = { ...gameState.playerResources };
  for (const reward of boardSpace.rewards) {
    if (isRewardEffect(reward) && isResourceType(reward.type)) {
      playerResources[reward.type] += reward.amount ?? 1;
    }
  }
  if (boardSpace.costs && playerCanPayCosts(boardSpace.costs, player, gameState)) {
    for (const cost of boardSpace.costs) {
      if (isResourceType(cost.type)) {
        playerResources[cost.type] -= cost.amount ?? 1;
      }
    }
  }
  return { ...gameState, playerResources };
}

interface CombatDeploySlots {
  sharedUnits: number;
  troops: number;
  dreadnoughts: number;
}

// Type specific slots are used first, shared slots only for the rest.
function getAddableUnitsAmount(
  unitType: CombatUnitType,
  playerCombatUnits: PlayerCombatUnits,
  deploySlots: CombatDeploySlots,
  otherUnitTypeAmount: number,
) {
  const isTroop = unitType === 'troop';
  const unitsInGarrison = isTroop ? playerCombatUnits.troopsInGarrison : playerCombatUnits.shipsInGarrison;
  const typeSlots = isTroop ? deploySlots.troops : deploySlots.dreadnoughts;
  const otherTypeSlots = isTroop ? deploySlots.dreadnoughts : deploySlots.troops;
  const sharedSlotsUsedByOtherType = Math.max(0, otherUnitTypeAmount - otherTypeSlots);
  const remainingSharedSlots = Math.max(0, deploySlots.sharedUnits - sharedSlotsUsedByOtherType);
  return Math.max(0, Math.min(unitsInGarrison, typeSlots + remainingSharedSlots));
}
