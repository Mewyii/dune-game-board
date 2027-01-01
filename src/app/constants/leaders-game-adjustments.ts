import { ActionField, DuneLocation, StructuredConversionEffect, StructuredEffect } from 'src/app/types';
import {
  AIAdjustments,
  CardGameAdjustmentsGameInterface,
  CustomEffectFunctionWithId,
  GameState,
  TimedFunction,
} from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import {
  BoardSpaceSelectorData,
  BoardSpaceSelectorDialogComponent,
} from '../components/_common/dialogs/board-space-selector-dialog/board-space-selector-dialog.component';
import {
  ImperiumCardSelectorData,
  ImperiumCardsPreviewDialogComponent,
} from '../components/_common/dialogs/imperium-cards-preview-dialog/imperium-cards-preview-dialog.component';
import {
  TechTileSelectorData,
  TechTileSelectorDialogComponent,
} from '../components/_common/dialogs/tech-tile-selector-dialog/tech-tile-selector-dialog.component';
import { isSignetRingCard } from '../helpers/cards';
import { getPlayerCombatStrength } from '../helpers/combat';
import { isResourceType } from '../helpers/resources';
import { playerCanPayCosts } from '../helpers/rewards';
import { ImperiumDeckCard, ImperiumRowCard } from '../services/cards.service';
import {
  CustomGameActionType,
  FieldCostsModifier,
  FieldRewardsModifier,
  GameModifiers,
} from '../services/game-modifier.service';
import { TechTileDeckCard } from '../services/tech-tiles.service';
import { LanguageString } from '../types/language';

export interface LeaderGameAdjustments {
  id: string;
  aiAdjustments?: AIAdjustments;
  gameModifiers?: GameModifiers;
  customSignetEffects?: StructuredEffect[];
  customSignetFunction?: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => void;
  customSignetAIFunction?: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => void;
  customEffectFunctions?: CustomEffectFunctionWithId[];
  customTimedActivatedFunctions?: TimedFunction[];
  customTimedFunctions?: TimedFunction[];
  customTimedAIFunctions?: TimedFunction[];
  customCardDiscardedFunction?: (
    player: Player,
    gameState: GameState,
    game: CardGameAdjustmentsGameInterface,
    discardedCard: ImperiumDeckCard,
  ) => void;
  customCardAcquiredFunction?: (
    player: Player,
    gameState: GameState,
    game: CardGameAdjustmentsGameInterface,
    acquiredCard: ImperiumDeckCard,
  ) => void;
  signetRingValue?: (player: Player, gameState: GameState, targetBoardSpace?: ActionField) => number;
  signetTokenOrFieldMarkerValue?: (player: Player, gameState: GameState, targetBoardSpace?: ActionField) => number;
}

export const leadersGameAdjustments: LeaderGameAdjustments[] = [
  {
    id: 'Paul Atreides',
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) =>
        isPaulSignetBoardSpace(field) && shouldPaulTradeLeaderHealthForSignet(gameState) ? 1.05 : 1,
    },
    customTimedFunctions: [
      {
        timing: 'timing-agent-placed',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (player.isAI || gameState.playerResources['leader-health'] < 1 || !isPaulAgentOnSignetBoardSpace(gameState)) {
            return;
          }

          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: { type: 'reward', effectRewards: [{ type: 'leader-health' }] },
            effectConversionRewards: { type: 'reward', effectRewards: [{ type: 'signet' }] },
          });
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-agent-placed',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (!isPaulAgentOnSignetBoardSpace(gameState) || !shouldPaulTradeLeaderHealthForSignet(gameState)) {
            return;
          }

          game.payCostForPlayer(player.id, { type: 'leader-health' });
          game.addRewardToPlayer(player.id, { type: 'signet' });
        },
      },
    ],
    customSignetFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      const signetCount = gameState.playerResources.signet;
      if (signetCount >= paulMaxUsefulSignets) {
        game.addRewardToPlayer(player.id, { type: 'card-draw' });
        game.addRewardToPlayer(player.id, { type: 'agent-lift' });
        game.resolveRewardChoices();
      } else if (signetCount > 1) {
        game.addRewardToPlayer(player.id, { type: 'card-draw' });
        game.addRewardToPlayer(player.id, { type: 'troop' });
      }

      // The AI does not use the top card visions, so only humans choose one of them.
      if (player.isAI) {
        return;
      }

      const exclusiveID = crypto.randomUUID();
      game.addPlayerCustomConversionChoice(player.id, {
        effectCosts: [],
        rewardDescription: paulDeckVisionDescription,
        customEffectFunctionId: 'paul-vision-deck',
        exclusiveChoiceOfMultipleEffectsId: exclusiveID,
      });
      game.addPlayerCustomConversionChoice(player.id, {
        effectCosts: [],
        rewardDescription: paulIntrigueVisionDescription,
        customEffectFunctionId: 'paul-vision-intrigues',
        exclusiveChoiceOfMultipleEffectsId: exclusiveID,
      });
    },
    customEffectFunctions: [
      {
        id: 'paul-vision-deck',
        function: (player, gameState, game) => addPaulVisionModifier(player, game, 'vision-deck'),
      },
      {
        id: 'paul-vision-intrigues',
        function: (player, gameState, game) => addPaulVisionModifier(player, game, 'vision-intrigues'),
      },
    ],
    signetRingValue: (player, gameState) => {
      let value = 0;
      const signetCount = gameState.playerResources.signet;
      if (signetCount >= paulMaxUsefulSignets) {
        if (gameState.playerAgentsOnFields.length > 0) {
          value += 5.0;
        } else {
          value -= 1.0;
        }
      } else if (signetCount > 1) {
        value += 3.0;
      }
      return value;
    },
    signetTokenOrFieldMarkerValue: (player, gameState, targetBoardSpace) => {
      const signetCount = gameState.playerResources.signet;
      if (signetCount >= paulMaxUsefulSignets) {
        return 0;
      } else {
        return 1.25;
      }
    },
  },
  {
    id: 'Alia Atreides',
    customTimedFunctions: [
      {
        timing: 'timing-game-start',
        function: (player, gameState, game) => {
          const startingCards = [
            ...gameState.playerDeckCards,
            ...gameState.playerHandCards,
            ...(gameState.playerDiscardPileCards ?? []),
          ];
          blockTrashOfAliaSignetRingCards(player, game, startingCards);
        },
      },
      {
        timing: 'timing-reveal-turn',
        function: (player, gameState, game) => {
          const revealedSignetRingCardCount = gameState.playerHandCards.filter(isSignetRingCard).length;
          if (revealedSignetRingCardCount > 0) {
            game.addRewardToPlayer(player.id, {
              type: 'faction-influence-down-choice',
              amount: revealedSignetRingCardCount,
            });
            game.resolveRewardChoices();
          }
        },
      },
    ],
    customCardDiscardedFunction: (player, gameState, game, discardedCard) => {
      if (isSignetRingCard(discardedCard)) {
        game.addRewardToPlayer(player.id, { type: 'faction-influence-down-choice' });
      }
    },
    customCardAcquiredFunction: (player, gameState, game, acquiredCard) => {
      blockTrashOfAliaSignetRingCards(player, game, [acquiredCard]);
    },
    signetRingValue: (player, gameState) => 5,
  },
  {
    id: 'Duke Leto Atreides',
    gameModifiers: {
      customActions: [
        {
          id: 'leto-inspiring-loyalty',
          action: 'field-marker',
        },
      ],
    },
    customSignetFunction: (player, gameState, game) => {
      if (player.isAI || !gameState.playerLeader) {
        return;
      }

      const locations = gameState.locations.filter((location) =>
        gameState.playerAgentsOnFields.some((agent) => location.actionField.title.en === agent.fieldId),
      );
      const greenBoardSpaces: DuneLocation[] = gameState.boardSpaces
        .filter((x) => x.actionType === 'landsraad' && x.costs)
        .map((x) => ({ actionField: x, color: fallbackBoardSpaceColor, position: { marginLeft: 0, marginTop: 0 } }));

      const locationChoices = [...locations, ...greenBoardSpaces];

      if (locationChoices.length < 1) {
        return;
      }

      const dialogRef = game.dialog.open(BoardSpaceSelectorDialogComponent, {
        data: {
          title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectLocationOrBoardSpaceChoice')}`,
          playerId: player.id,
          locations: locationChoices,
          mode: 'select',
          colorScheme: 'positive',
        } as BoardSpaceSelectorData,
        disableClose: true,
      });

      dialogRef.afterClosed().subscribe((location: DuneLocation) => {
        game.playSound('click-soft', { isLocalOnly: true });
        placeLetoFieldMarker(player, game, location.actionField);
      });
    },
    customSignetAIFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      const locations = gameState.locations
        .filter((location) =>
          gameState.playerAgentsOnFields.some((agent) => location.actionField.title.en === agent.fieldId),
        )
        .map((x) => ({ boardSpace: x.actionField, weight: letoLocationMarkerWeight }));
      const greenBoardSpaces = gameState.boardSpaces
        .filter((x) => x.actionType === 'landsraad' && x.costs)
        .map((x) => ({
          boardSpace: x,
          weight: x.costs?.some((cost) => cost.type === 'spice')
            ? letoSpiceCostReductionWeight
            : letoOtherCostReductionWeight,
        }));

      const locationChoices = [...locations, ...greenBoardSpaces];

      if (locationChoices.length < 1) {
        return;
      }

      const totalWeight = locationChoices.reduce((sum, choice) => sum + choice.weight, 0);
      let roll = Math.random() * totalWeight;
      const chosen =
        locationChoices.find((choice) => (roll -= choice.weight) < 0) ?? locationChoices[locationChoices.length - 1];

      placeLetoFieldMarker(player, game, chosen.boardSpace);
    },
    signetRingValue: (player, gameState, targetBoardSpace) => {
      return 1.75;
    },
    signetTokenOrFieldMarkerValue: (player, gameState, targetBoardSpace) => {
      if (targetBoardSpace?.actionType === 'landsraad') {
        return 0.25;
      } else {
        return 2.0;
      }
    },
    customTimedFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const fieldMarkers = gameState.playerGameModifiers?.fieldMarkers;
          const locationsWithAgentsAndFieldMarkers = gameState.locations.filter((location) => {
            const locationId = location.actionField.title.en;
            const hasFieldMarker = fieldMarkers?.some((marker) => marker.amount > 0 && marker.fieldId === locationId);
            const hasPlayerAgent = gameState.playerAgentsOnFields.some((agent) => agent.fieldId === locationId);
            return hasFieldMarker && hasPlayerAgent;
          });
          if (locationsWithAgentsAndFieldMarkers.length > 0) {
            game.addRewardToPlayer(player.id, { type: 'persuasion', amount: locationsWithAgentsAndFieldMarkers.length });
          }
        },
      },
    ],
  },
  {
    id: 'Feyd-Rautha Harkonnen',
    customSignetFunction: (player, gameState, game) => {
      if (player.isAI) {
        return;
      }

      const hasImperiumRowCardWithAgentEffects = gameState.imperiumRowCards.some((card) => card.structuredAgentEffects);
      if (!hasImperiumRowCardWithAgentEffects || gameState.playerResources['leader-health'] < 1) {
        return;
      }

      game.addPlayerCustomConversionChoice(player.id, {
        effectCosts: [{ type: 'leader-health' }],
        rewardDescription: feydSignetConversionRewardDescription,
        customEffectFunctionId: 'feyd-signet-conversion',
      });
    },
    customEffectFunctions: [
      {
        id: 'feyd-signet-conversion',
        function: (player, gameState, game) => {
          if (player.isAI || !gameState.playerLeader) {
            return;
          }

          const imperiumRowCards = gameState.imperiumRowCards.filter((card) => card.structuredAgentEffects);
          const dialogRef = game.dialog.open(ImperiumCardsPreviewDialogComponent, {
            data: {
              title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectCardChoice')}`,
              playerId: player.id,
              imperiumCards: imperiumRowCards,
              mode: 'select',
              colorScheme: 'neutral',
            } as ImperiumCardSelectorData,
            disableClose: true,
          });

          dialogRef.afterClosed().subscribe((chosenImperiumRowCard: ImperiumRowCard) => {
            if (chosenImperiumRowCard && chosenImperiumRowCard.structuredAgentEffects) {
              game.resolveStructuredEffects(chosenImperiumRowCard.structuredAgentEffects, player, gameState);
              game.removeCardFromImperiumRow(player.id, chosenImperiumRowCard);
            }
          });
        },
      },
    ],
    customSignetAIFunction: (player, gameState, game) => {
      const imperiumRowCards = gameState.imperiumRowCards;
      if (imperiumRowCards.length < 1 || gameState.playerResources['leader-health'] < 1) {
        return;
      }

      const leaderHealthEffect: StructuredEffect = { type: 'reward', effectRewards: [{ type: 'leader-health' }] };
      const leaderHealthValue = game.ai.getStructuredEffectUsefulnesAndCosts(
        [leaderHealthEffect],
        player,
        gameState,
      ).usefullness;

      let chosenImperiumRowCard: ImperiumRowCard | undefined;
      let bestEffectValue = leaderHealthValue;
      for (const card of imperiumRowCards) {
        if (card.structuredAgentEffects) {
          const effectEvaluation = game.ai.getStructuredEffectUsefulnesAndCosts(
            card.structuredAgentEffects,
            player,
            gameState,
          );
          if (
            effectEvaluation.usefullness > bestEffectValue &&
            playerCanPayCosts(effectEvaluation.costs, player, gameState)
          ) {
            chosenImperiumRowCard = card;
            bestEffectValue = effectEvaluation.usefullness;
          }
        }
      }

      if (chosenImperiumRowCard && chosenImperiumRowCard.structuredAgentEffects) {
        game.payCostForPlayer(player.id, { type: 'leader-health' });
        game.resolveStructuredEffects(chosenImperiumRowCard.structuredAgentEffects, player, gameState);
        game.removeCardFromImperiumRow(player.id, chosenImperiumRowCard);
      }
    },
    signetRingValue: (player, gameState) => (gameState.playerResources['leader-health'] > 0 ? 2 : 0),
    customTimedActivatedFunctions: [
      {
        timing: 'timing-combat',
        isRepeatable: true,
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }

          const exclusiveID = crypto.randomUUID();
          for (let i = 1; i <= gameState.playerResources.signet; i++) {
            game.addPlayerConversionChoice(player.id, {
              type: 'helper-trade',
              effectCosts: {
                type: 'reward',
                effectRewards: [
                  {
                    type: 'signet',
                    amount: i,
                  },
                ],
              },
              effectConversionRewards: {
                type: 'reward',
                effectRewards: [
                  {
                    type: 'sword',
                    amount: i,
                  },
                ],
              },
              exclusiveChoiceOfMultipleEffectsId: exclusiveID,
            });
          }
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-combat',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }

          const playerCombatIntrigues = gameState.playerCombatIntrigues;
          const playerCombatScore = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);
          const maxAdditionalScoreTroughSignets = gameState.playerResources.signet;

          const sortedEnemyCombatScores = gameState.enemyCombatUnits
            .map((x) => getPlayerCombatStrength(x, gameState))
            .sort((a, b) => b - a);
          const currentCombatRank = sortedEnemyCombatScores.filter((x) => x >= playerCombatScore).length + 1;

          const { playableIntriguesWithSwords, playableIntriguesWithoutSwords } = game.getPlayableCombatIntrigues(
            player,
            gameState,
            playerCombatIntrigues,
          );

          const maxAdditionalScoreThroughIntrigues = playableIntriguesWithSwords.reduce((sum, x) => sum + x.addedScore, 0);
          const maxAdditionalCombatScore = maxAdditionalScoreTroughSignets + maxAdditionalScoreThroughIntrigues;

          const potentialCombatRank =
            sortedEnemyCombatScores.filter((x) => x >= playerCombatScore + maxAdditionalCombatScore).length + 1;

          if (potentialCombatRank < currentCombatRank) {
            const targetEnemyCombatScore = sortedEnemyCombatScores.find(
              (x) => playerCombatScore + maxAdditionalCombatScore > x,
            )!;

            const signetsToBePlayed = Math.min(
              targetEnemyCombatScore + 1 - playerCombatScore,
              maxAdditionalScoreTroughSignets,
            );

            game.payCostForPlayer(player.id, { type: 'signet', amount: signetsToBePlayed });
            game.addRewardToPlayer(player.id, { type: 'sword', amount: signetsToBePlayed });
          }
        },
      },
    ],
  },
  {
    id: 'Count Glossu Rabban',
    customSignetFunction: (player, gameState, game) => {
      if (player.isAI || !gameState.playerLeader) {
        return;
      }

      const playerLocations = gameState.locations.filter((location) =>
        gameState.playerLocations.some((pl) => pl.locationId === location.actionField.title.en),
      );
      if (playerLocations.length < 1) {
        return;
      }

      const dialogRef = game.dialog.open(BoardSpaceSelectorDialogComponent, {
        data: {
          title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectLocationChoice')}`,
          playerId: player.id,
          locations: playerLocations,
          mode: 'select',
          colorScheme: 'positive',
          minSelected: 1,
          maxSelected: 2,
        } as BoardSpaceSelectorData,
        disableClose: true,
      });

      dialogRef.afterClosed().subscribe((locations: DuneLocation[]) => {
        game.playSound('click-soft', { isLocalOnly: true });
        for (const location of locations) {
          if (location.actionField.ownerReward) {
            game.addRewardToPlayer(player.id, location.actionField.ownerReward);
          }
        }
      });
    },
    customSignetAIFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      const resourceOptions = gameState.boardSpaces
        .filter((bs) => gameState.playerLocations.some((pl) => pl.locationId === bs.title.en))
        .map((x) => x.ownerReward)
        .filter((x) => x !== undefined);

      const maxRewardedLocations = 2;
      const resourceChoices = game.ai.getDesiredRewardEffects(player, resourceOptions, gameState, maxRewardedLocations);
      for (const choice of resourceChoices) {
        game.addRewardToPlayer(player.id, choice);
      }
    },
    customTimedFunctions: [
      {
        timing: 'timing-game-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          game.setLocationOwner('Carthag', player.id);
          game.logPlayerGainedLocationControl(player.id, 1, 'Carthag');
          game.addRewardToPlayer(player.id, { type: 'victory-point' });
        },
      },
      {
        timing: 'timing-round-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const handCards = gameState.playerHandCards;
          if (handCards.length < 1) {
            return;
          }

          const randomCard = handCards[Math.floor(Math.random() * handCards.length)];
          game.discardPlayerHandCard(player.id, randomCard);
        },
      },
    ],
    signetRingValue: (player, gameState) => {
      const maxRewardedLocations = 2;
      const valuePerRewardedLocation = 2;
      return Math.min(gameState.playerLocations.length, maxRewardedLocations) * valuePerRewardedLocation;
    },
  },
  {
    id: 'Baron Vladimir Harkonnen',
    customTimedActivatedFunctions: [
      {
        timing: 'timing-round-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerHandCards.length < 1 || !gameState.playerLeader) {
            return;
          }

          const dialogRef = game.dialog.open(ImperiumCardsPreviewDialogComponent, {
            data: {
              title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectCardTrash')}`,
              playerId: player.id,
              imperiumCards: gameState.playerHandCards,
              mode: 'select',
              colorScheme: 'negative',
            } as ImperiumCardSelectorData,
            disableClose: true,
          });

          dialogRef.afterClosed().subscribe((cardToTrash: ImperiumDeckCard) => {
            game.trashImperiumCard(player.id, cardToTrash, 'hand');
            game.addRewardToPlayer(player.id, { type: 'intrigue' });
            game.addRewardToPlayer(player.id, { type: 'intrigue' });
            game.payCostForPlayer(player.id, { type: 'intrigue-trash' });
            game.resolveRewardChoices();
          });
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-round-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (
            gameState.playerDeckCards.length + gameState.playerHandCards.length > 8 &&
            gameState.playerIntrigueCount < 2 &&
            Math.random() > 0.5
          ) {
            game.addRewardToPlayer(player.id, { type: 'card-trash' });
            game.addRewardToPlayer(player.id, { type: 'intrigue' });
            game.addRewardToPlayer(player.id, { type: 'intrigue' });
            game.payCostForPlayer(player.id, { type: 'intrigue-trash' });
          }
        },
      },
    ],
  },
  {
    id: 'Chani Kynes',
    customTimedFunctions: [
      {
        timing: 'timing-game-start',
        function: (player, gameState, game) => {
          const boardSpacesWithWaterCosts = gameState.boardSpaces.filter((x) =>
            x.costs?.some((cost) => cost.type === 'water'),
          );
          const spiceBoardSpaces = boardSpacesWithWaterCosts.filter((x) => x.actionType === 'spice');
          const townBoardSpaces = boardSpacesWithWaterCosts.filter((x) => x.actionType === 'town');

          const chaniCostModifiers: FieldCostsModifier[] = [
            { id: 'chani-spice-field-costs', actionType: 'spice', costType: 'water', amount: -1, isLeaderAbility: true },
            { id: 'chani-town-field-costs', actionType: 'town', costType: 'water', amount: -1, isLeaderAbility: true },
          ];

          const chaniRewardModifiers: FieldRewardsModifier[] = [];

          for (const spiceBoardSpace of spiceBoardSpaces) {
            chaniRewardModifiers.push({
              id: 'chani-spice-field-costs-' + spiceBoardSpace.title.en,
              fieldId: spiceBoardSpace.title.en,
              rewardType: 'spice',
              amount: -1,
              isLeaderAbility: true,
            });
          }
          for (const townBoardSpace of townBoardSpaces) {
            chaniRewardModifiers.push({
              id: 'chani-town-field-costs-' + townBoardSpace.title.en,
              fieldId: townBoardSpace.title.en,
              rewardType: 'troop',
              amount: -1,
              isLeaderAbility: true,
            });
          }

          game.addPlayerGameModifiers(player.id, { fieldCost: chaniCostModifiers, fieldReward: chaniRewardModifiers });
        },
      },
    ],
    customTimedActivatedFunctions: [
      {
        timing: 'timing-reveal-turn',
        isRepeatable: true,
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1 || !gameState.playerLeader) {
            return;
          }

          const { allCards, imperiumRowCards, recruitableCards, alwaysBuyableCards } = game.getAllBuyableCards(
            gameState.playerTurnInfos?.factionRecruitment,
          );

          const reducedFremenCards = allCards
            .filter((x) => x.faction === 'fremen')
            .map((x) => {
              const costs = x.persuasionCosts ?? 0;
              const costReduction = costs > gameState.playerResources.signet ? gameState.playerResources.signet : costs;

              return {
                ...x,
                persuasionCosts: costs - costReduction,
              };
            });

          const availablePersuasion = gameState.playerResources.persuasion;

          const buyableUniqueCards = reducedFremenCards.filter(
            (card, index, self) =>
              (!card.persuasionCosts || card.persuasionCosts <= availablePersuasion) &&
              index === self.findIndex((c) => c.name.en === card.name.en),
          );

          if (buyableUniqueCards.length < 1) {
            return;
          }

          const dialogRef = game.dialog.open(ImperiumCardsPreviewDialogComponent, {
            data: {
              title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectCardAcquire')}`,
              playerId: player.id,
              imperiumCards: buyableUniqueCards,
              mode: 'select',
              colorScheme: 'positive',
            } as ImperiumCardSelectorData,
            disableClose: true,
          });

          dialogRef.afterClosed().subscribe((pickedCard: ImperiumDeckCard) => {
            let source: 'always-buyable' | 'deck' | 'row' = 'always-buyable';
            const reducedCardCosts = pickedCard.persuasionCosts ?? 0;

            if (imperiumRowCards.some((x) => x.id === pickedCard.id)) {
              source = 'row';
            } else if (recruitableCards.some((x) => x.id === pickedCard.id)) {
              source = 'deck';
            }

            const originalCardCosts = allCards.find((x) => x.id === pickedCard.id)?.persuasionCosts ?? 0;
            const costReduction = originalCardCosts - reducedCardCosts;
            game.payCostForPlayer(player.id, { type: 'signet', amount: costReduction });
            game.acquireImperiumCard(player.id, pickedCard, source);
          });
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const availableSignetTokens = gameState.playerResources.signet;
          if (availableSignetTokens < 1) {
            return;
          }

          const availablePersuasion = gameState.playerResources.persuasion;
          const { allCards, imperiumRowCards, recruitableCards } = game.getAllBuyableCards(
            gameState.playerTurnInfos?.factionRecruitment,
          );

          const reducedFremenCards = allCards
            .filter((x) => x.faction === 'fremen' && x.persuasionCosts)
            .map((x) => {
              const originalPersuasionCosts = x.persuasionCosts ?? 0;
              const usedSignetTokens = Math.min(originalPersuasionCosts, availableSignetTokens);
              return { ...x, persuasionCosts: originalPersuasionCosts - usedSignetTokens, usedSignetTokens };
            });

          const cardToBuy = game.ai.getImperiumCardToBuy(availablePersuasion, reducedFremenCards, player, gameState, []);
          if (!cardToBuy) {
            return;
          }

          let source: 'always-buyable' | 'deck' | 'row' = 'always-buyable';
          if (imperiumRowCards.some((x) => x.id === cardToBuy.id)) {
            source = 'row';
          } else if (recruitableCards.some((x) => x.id === cardToBuy.id)) {
            source = 'deck';
          }

          game.acquireImperiumCard(player.id, cardToBuy, source);
          game.payCostForPlayer(player.id, { type: 'signet', amount: cardToBuy.usedSignetTokens });
        },
      },
    ],
    signetTokenOrFieldMarkerValue: (player, gameState) => 1.75,
  },
  {
    id: 'Stilgar',
    customTimedActivatedFunctions: [
      {
        timing: 'timing-combat',
        isRepeatable: true,
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }

          const playerCombatScore = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);
          if (playerCombatScore < 1) {
            return;
          }

          const exclusiveID = crypto.randomUUID();
          for (let i = 1; i <= gameState.playerResources.signet; i++) {
            game.addPlayerConversionChoice(player.id, {
              type: 'helper-trade',
              effectCosts: {
                type: 'reward',
                effectRewards: [
                  {
                    type: 'signet',
                    amount: i,
                  },
                ],
              },
              effectConversionRewards: {
                type: 'reward',
                effectRewards: [
                  {
                    type: 'sword',
                    amount: i * swordsPerStilgarSignetToken,
                  },
                ],
              },
              exclusiveChoiceOfMultipleEffectsId: exclusiveID,
            });
          }
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-combat',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }

          const playerCombatScore = getPlayerCombatStrength(gameState.playerCombatUnits, gameState);
          if (playerCombatScore < 1) {
            return;
          }

          const playerCombatIntrigues = gameState.playerCombatIntrigues;
          const maxAdditionalScoreTroughSignets = gameState.playerResources.signet * swordsPerStilgarSignetToken;

          const sortedEnemyCombatScores = gameState.enemyCombatUnits
            .map((x) => getPlayerCombatStrength(x, gameState))
            .sort((a, b) => b - a);
          const currentCombatRank = sortedEnemyCombatScores.filter((x) => x >= playerCombatScore).length + 1;

          const { playableIntriguesWithSwords } = game.getPlayableCombatIntrigues(player, gameState, playerCombatIntrigues);

          const maxAdditionalScoreThroughIntrigues = playableIntriguesWithSwords.reduce((sum, x) => sum + x.addedScore, 0);
          const maxAdditionalCombatScore = maxAdditionalScoreTroughSignets + maxAdditionalScoreThroughIntrigues;

          const potentialCombatRank =
            sortedEnemyCombatScores.filter((x) => x >= playerCombatScore + maxAdditionalCombatScore).length + 1;

          if (potentialCombatRank < currentCombatRank) {
            const targetEnemyCombatScore = sortedEnemyCombatScores.find(
              (x) => playerCombatScore + maxAdditionalCombatScore > x,
            )!;

            const neededSwords = targetEnemyCombatScore - playerCombatScore + 1;
            const signetsToBePlayed = Math.min(
              Math.ceil(neededSwords / swordsPerStilgarSignetToken),
              gameState.playerResources.signet,
            );

            game.payCostForPlayer(player.id, { type: 'signet', amount: signetsToBePlayed });
            game.addRewardToPlayer(player.id, { type: 'sword', amount: signetsToBePlayed * swordsPerStilgarSignetToken });
          }
        },
      },
    ],
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) => {
        if (gameState.playerResources.signet < 1 || gameState.playerCombatUnits.troopsInGarrison < 1) {
          return 1;
        } else {
          return field.rewards.some((x) => x.type === 'combat') ? 1.05 : 1;
        }
      },
    },
    gameModifiers: {
      fieldFactionAccess: [
        {
          id: 'stilgar-sietch-tabr',
          fieldId: 'Sietch Tabr',
        },
      ],
    },
    signetTokenOrFieldMarkerValue: (player, gameState) => 3,
  },
  {
    id: 'Liet Kynes',
    gameModifiers: {
      factionInfluence: [
        {
          id: 'liet',
          factionType: 'fremen',
          noInfluence: true,
          alternateReward: {
            type: 'water',
          },
        },
      ],
      fieldFactionAccess: [
        {
          id: 'liet-fremen',
          factionType: 'fremen',
        },
      ],
    },
    customSignetFunction: (player, gameState, game) => {
      if (player.isAI) {
        return;
      }

      const exclusiveID = crypto.randomUUID();
      let hasOptions = false;
      if (gameState.playerResources.water > 1) {
        hasOptions = true;
        game.addPlayerConversionChoice(player.id, {
          type: 'helper-trade',
          effectCosts: {
            type: 'reward',
            effectRewards: [
              {
                type: 'water',
              },
              {
                type: 'water',
              },
            ],
          },
          effectConversionRewards: {
            type: 'reward',
            effectRewards: [
              {
                type: 'signet',
                amount: 2,
              },
            ],
          },
          exclusiveChoiceOfMultipleEffectsId: exclusiveID,
        });
      }
      if (gameState.playerResources.signet > 2) {
        hasOptions = true;
        game.addPlayerConversionChoice(player.id, {
          type: 'helper-trade',
          effectCosts: {
            type: 'reward',
            effectRewards: [
              {
                type: 'signet',
                amount: 3,
              },
            ],
          },
          effectConversionRewards: {
            type: 'reward',
            effectRewards: [
              {
                type: 'victory-point',
              },
            ],
          },
          exclusiveChoiceOfMultipleEffectsId: exclusiveID,
        });
      }
      if (hasOptions) {
        game.addPlayerConversionChoice(player.id, {
          type: 'helper-trade',
          effectCosts: {
            type: 'reward',
            effectRewards: [],
          },
          effectConversionRewards: {
            type: 'reward',
            effectRewards: [
              {
                type: 'signet',
              },
            ],
          },
          exclusiveChoiceOfMultipleEffectsId: exclusiveID,
        });
      } else {
        game.addRewardToPlayer(player.id, { type: 'signet' });
      }
    },
    customSignetAIFunction(player, gameState, game) {
      if (gameState.playerResources.signet > 2) {
        game.addRewardToPlayer(player.id, { type: 'victory-point' });
        game.payCostForPlayer(player.id, { type: 'signet', amount: 3 });
      } else if (gameState.playerResources.water > (gameState.playerResources.signet > 0 ? 1 : 2)) {
        game.payCostForPlayer(player.id, { type: 'water', amount: 2 });
        game.addRewardToPlayer(player.id, { type: 'signet', amount: 2 });
      } else {
        game.addRewardToPlayer(player.id, { type: 'signet' });
      }
    },
    signetRingValue: (player, gameState) => {
      let value = 2.5;
      if (gameState.playerResources.signet > 2) {
        value += 10;
      } else {
        value += 1 * gameState.playerResources.signet;
      }
      return value;
    },
  },
  {
    id: 'Princess Irulan Corrino',
    gameModifiers: {
      factionInfluence: [
        {
          id: 'irulan',
          factionType: 'emperor',
          noInfluence: true,
          alternateReward: {
            type: 'solari',
          },
        },
      ],
      fieldFactionAccess: [
        {
          id: 'irulan-emperor',
          factionType: 'emperor',
        },
      ],
    },
    customSignetFunction: (player, gameState, game) => {
      if (player.isAI) {
        return;
      }

      const possibleNewMarkerLocations: DuneLocation[] = gameState.boardSpaces
        .filter((boardSpace) => gameState.playerAgentsOnFields.some((agent) => agent.fieldId === boardSpace.title.en))
        .map((boardSpace) => ({
          actionField: boardSpace,
          color: game.getBoardSpaceColor(boardSpace.actionType) ?? fallbackBoardSpaceColor,
          position: { marginLeft: 0, marginTop: 0 },
        }));

      if (possibleNewMarkerLocations.length < 1 || !gameState.playerLeader) {
        return;
      }

      const dialogRef = game.dialog.open(BoardSpaceSelectorDialogComponent, {
        data: {
          title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectLocationChoice')}`,
          playerId: player.id,
          locations: possibleNewMarkerLocations,
          mode: 'select',
          colorScheme: 'positive',
        } as BoardSpaceSelectorData,
        disableClose: true,
      });

      dialogRef.afterClosed().subscribe((location: DuneLocation) => {
        const boardSpaceID = location.actionField.title.en;
        game.changeFieldMarkerModifier(player.id, boardSpaceID, 1);
        game.updatePlayerTurnInfo(player.id, { boardSpaceMarkersPlacedThisTurn: [boardSpaceID] });
      });
    },
    customSignetAIFunction: (player, gameState, game) => {
      const possibleNewMarkerLocations = gameState.playerAgentsOnFields.map((x) => x.fieldId);

      if (possibleNewMarkerLocations.length > 0) {
        const randomIndex = Math.floor(Math.random() * possibleNewMarkerLocations.length);
        const boardSpaceID = possibleNewMarkerLocations[randomIndex];
        game.changeFieldMarkerModifier(player.id, boardSpaceID, 1);
        game.updatePlayerTurnInfo(player.id, { boardSpaceMarkersPlacedThisTurn: [boardSpaceID] });
      }
    },
    customTimedFunctions: [
      {
        timing: 'timing-agent-placed',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const playerFieldMarkers = gameState.playerGameModifiers?.fieldMarkers;
          const turnInfos = gameState.playerTurnInfos;
          if (!playerFieldMarkers || playerFieldMarkers.length < 1 || !turnInfos) {
            return;
          }

          const agentPlacedOnFieldId = turnInfos.agentPlacedOnFieldId;
          const boardSpaceMarkersPlacedThisTurn = turnInfos.boardSpaceMarkersPlacedThisTurn;

          const viableMarker = playerFieldMarkers.find(
            (x) =>
              x.fieldId === agentPlacedOnFieldId && (x.amount > 1 || !boardSpaceMarkersPlacedThisTurn.includes(x.fieldId)),
          );

          if (viableMarker) {
            game.changeFieldMarkerModifier(player.id, viableMarker.fieldId, -1);
            game.addRewardToPlayer(player.id, { type: 'card-draw', amount: 2 });
          }
        },
      },
    ],
    signetRingValue: (player, gameState, targetBoardSpace) => {
      const playerAgentsOnFields = addPlayerAgentToFields(gameState, player, targetBoardSpace);
      return playerAgentsOnFields.length > 0 ? 2.75 : 0;
    },
    signetTokenOrFieldMarkerValue: (player, gameState) => 4.0,
  },
  {
    id: 'Lady Margot Fenring',
    customTimedActivatedFunctions: [
      {
        timing: 'timing-round-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: {
              type: 'reward',
              effectRewards: [{ type: 'card-discard' }],
            },
            effectConversionRewards: {
              type: 'reward',
              effectRewards: [{ type: 'card-draw' }, { type: 'turn-pass' }],
            },
          });
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-round-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: {
              type: 'reward',
              effectRewards: [{ type: 'card-discard' }],
            },
            effectConversionRewards: {
              type: 'reward',
              effectRewards: [{ type: 'card-draw' }, { type: 'turn-pass' }],
            },
          });
        },
      },
    ],
    customSignetFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      if (player.isAI || !gameState.playerLeader) {
        return;
      }

      const dialogRef = game.dialog.open(ImperiumCardsPreviewDialogComponent, {
        data: {
          title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectCardAcquire')}`,
          playerId: player.id,
          imperiumCards: gameState.imperiumRowCards,
          mode: 'select',
          colorScheme: 'positive',
        } as ImperiumCardSelectorData,
        disableClose: true,
      });

      dialogRef.afterClosed().subscribe((pickedCard: ImperiumDeckCard) => {
        placeMargotSignetOnCard(player, gameState, game, pickedCard.id);
      });
    },
    customSignetAIFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      let targetCard: ImperiumRowCard | undefined;
      const handCardAmount = gameState.playerHandCards.length;
      const buyableCards = gameState.imperiumRowCards.filter(
        (x) => x.persuasionCosts && x.persuasionCosts <= handCardAmount,
      );
      if (buyableCards.length > 0) {
        buyableCards.sort((a, b) => (b.persuasionCosts ?? 0) - (a.persuasionCosts ?? 0));
        targetCard = buyableCards[0] as ImperiumRowCard;
      } else {
        const nonBuyableCards = gameState.imperiumRowCards.filter(
          (x) => x.persuasionCosts && x.persuasionCosts > handCardAmount,
        );
        if (nonBuyableCards.length > 0) {
          nonBuyableCards.sort((a, b) => (b.persuasionCosts ?? 0) - (a.persuasionCosts ?? 0));
          targetCard = nonBuyableCards[0] as ImperiumRowCard;
        }
      }
      if (targetCard) {
        placeMargotSignetOnCard(player, gameState, game, targetCard.id);
      }
    },
    signetRingValue: (player, gameState) => 2.5,
  },
  {
    id: 'Count Hasimir Fenring',
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) => {
        if (gameState.playerResources.signet < 1 || gameState.playerCombatUnits.troopsInGarrison < 1) {
          return 1;
        } else {
          return field.rewards.some((x) => x.type === 'combat') ? 1.05 : 1;
        }
      },
    },
    customTimedFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }
          game.resolveStructuredEffect(
            {
              type: 'helper-or',
              effectLeft: {
                type: 'helper-trade',
                effectCosts: { type: 'reward', effectRewards: [{ type: 'signet' }] },
                effectConversionRewards: { type: 'reward', effectRewards: [{ type: 'sword', amount: 3 }] },
              },
              effectRight: {
                type: 'helper-trade',
                effectCosts: { type: 'reward', effectRewards: [{ type: 'signet' }] },
                effectConversionRewards: {
                  type: 'reward',
                  effectRewards: [{ type: 'persuasion', amount: 1 }, { type: 'intrigue' }],
                },
              },
            },
            player,
            gameState,
          );
        },
      },
    ],
    signetTokenOrFieldMarkerValue: (player, gameState) =>
      3.5 - 0.02 * gameState.playerCardsBought - 0.02 * gameState.playerCardsTrashed,
  },
  {
    id: 'Tessia Vernius',
    customTimedActivatedFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player, gameState, game) => {
          if (gameState.playerTechTiles.length < 1 || !gameState.playerLeader) {
            return;
          }

          const dialogRef = game.dialog.open(TechTileSelectorDialogComponent, {
            data: {
              title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectTechTileTrash')}`,
              playerId: player.id,
              techTiles: gameState.playerTechTiles,
              mode: 'select',
              colorScheme: 'negative',
            } as TechTileSelectorData,
            disableClose: true,
          });

          dialogRef.afterClosed().subscribe((pickedCard: TechTileDeckCard) => {
            game.trashPlayerTechTile(player.id, pickedCard);
            game.addRewardToPlayer(player.id, { type: 'faction-influence-up-choice' });
            game.resolveRewardChoices();
          });
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player, gameState, game) => {
          if (gameState.playerTechTiles.length < 1) {
            return;
          }

          game.resolveStructuredEffect(
            {
              type: 'helper-trade',
              effectCosts: { type: 'reward', effectRewards: [{ type: 'tech-tile-trash' }] },
              effectConversionRewards: { type: 'reward', effectRewards: [{ type: 'faction-influence-up-choice' }] },
            },
            player,
            gameState,
          );
        },
      },
    ],
  },
  {
    id: 'Earl Rhombur Vernius',
    customTimedFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player, gameState, game) => {
          game.addRewardToPlayer(player.id, { type: 'tech' });
        },
      },
    ],
    customTimedActivatedFunctions: [
      {
        timing: 'timing-agent-placed',
        function: openRhomburTechTileDialog,
      },
      {
        timing: 'timing-reveal-turn',
        function: openRhomburTechTileDialog,
      },
      {
        timing: 'timing-reveal-turn',
        function: tradeRhomburSignetTokenForSwords,
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const availableSignetTokens = gameState.playerResources.signet;
          if (availableSignetTokens < 1 || !gameState.playerTurnInfos?.canBuyTech) {
            return;
          }

          const reducedTechTiles = getTechTilesReducedBySignetTokens(game.getBuyableTechTiles(), availableSignetTokens);
          const techTileToBuy = game.ai.getTechTileToBuy(player.id, reducedTechTiles);
          if (techTileToBuy && techTileToBuy.usedSignetTokens > 0) {
            game.payCostForPlayer(player.id, { type: 'signet', amount: techTileToBuy.usedSignetTokens });
            game.acquireTechTile(player.id, techTileToBuy);
          }
        },
      },
      {
        timing: 'timing-reveal-turn',
        function: tradeRhomburSignetTokenForSwords,
      },
    ],
  },
  {
    id: 'Count August Metulli',
    gameModifiers: {
      imperiumRow: [{ id: 'august-metulli-imperium-row-block', isBlocked: true }],
    },
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) =>
        field.rewards.some(
          (x) => x.type === 'persuasion' || x.type === 'council-seat-small' || x.type === 'council-seat-large',
        )
          ? 0.95
          : 1,
    },
    customSignetFunction: (player, gameState, game) => {
      if (player.isAI) {
        return;
      }

      const imperiumRowCards = gameState.imperiumRowCards as ImperiumRowCard[];
      if (imperiumRowCards.length < 1 || !gameState.playerLeader) {
        return;
      }

      const dialogRef = game.dialog.open(ImperiumCardsPreviewDialogComponent, {
        data: {
          title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectCardChoice')}`,
          playerId: player.id,
          imperiumCards: imperiumRowCards,
          mode: 'select',
          colorScheme: 'neutral',
        } as ImperiumCardSelectorData,
        disableClose: true,
      });

      dialogRef.afterClosed().subscribe((chosenImperiumRowCard: ImperiumDeckCard) => {
        if (chosenImperiumRowCard && chosenImperiumRowCard.structuredAgentEffects) {
          const agentEffects = convertConnectionEffectsToDiscardTrades(chosenImperiumRowCard.structuredAgentEffects);
          game.resolveStructuredEffects(agentEffects, player, gameState);
        }
      });
    },
    customSignetAIFunction: (player, gameState, game) => {
      const imperiumRowCards = gameState.imperiumRowCards as ImperiumRowCard[];
      if (imperiumRowCards.length < 1) {
        return;
      }

      const hasNotCopiedSignetRingAlready = !gameState.playerTurnInfos?.hasCopiedSignetRingEffectThisTurn;

      let chosenImperiumRowCard: ImperiumRowCard | undefined;
      let cardEffect: StructuredEffect[] = [];
      let bestEffectValue = 0;
      for (const card of imperiumRowCards) {
        if (card.structuredAgentEffects) {
          const copyableEffects = hasNotCopiedSignetRingAlready
            ? card.structuredAgentEffects
            : card.structuredAgentEffects.filter((effect) => !hasSignetRingReward(effect));
          const agentEffects = convertConnectionEffectsToDiscardTrades(copyableEffects);
          const effectEvaluation = game.ai.getStructuredEffectUsefulnesAndCosts(agentEffects, player, gameState);
          if (
            effectEvaluation.usefullness > bestEffectValue &&
            playerCanPayCosts(effectEvaluation.costs, player, gameState)
          ) {
            chosenImperiumRowCard = card;
            cardEffect = agentEffects;
            bestEffectValue = effectEvaluation.usefullness;
          }
        }
      }

      if (!chosenImperiumRowCard) {
        return;
      }

      if (cardEffect.some((effect) => hasSignetRingReward(effect))) {
        game.updatePlayerTurnInfo(player.id, { hasCopiedSignetRingEffectThisTurn: true });
      }
      game.resolveStructuredEffects(cardEffect, player, gameState);
    },
    signetRingValue: (player, gameState) => {
      const imperiumRowCardsWithAgentEffects = gameState.imperiumRowCards.filter((x) => x.structuredAgentEffects);
      if (imperiumRowCardsWithAgentEffects.length < 1) {
        return 0;
      }
      return 3.0 + 0.25 * imperiumRowCardsWithAgentEffects.length;
    },
  },
  {
    id: 'Lunara Metulli',
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) => {
        if (gameState.playerResources.signet < 1) {
          return 1;
        } else {
          return field.rewards.some((x) => x.type === 'water' || x.type === 'spice') ? 1.05 : 1;
        }
      },
    },
    customTimedFunctions: [
      {
        timing: 'timing-game-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          game.addRewardToPlayer(player.id, { type: 'leadermarker' });
        },
      },
      { timing: 'timing-reveal-turn', function: payOffLunaraDebtIfPossible },
    ],
    customTimedActivatedFunctions: [
      {
        timing: 'timing-agent-placed',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }

          const boardSpace = gameState.boardSpaces.find((x) => x.title.en === gameState.playerAgentPlacedOnFieldThisTurn);
          if (boardSpace) {
            for (const reward of boardSpace.rewards) {
              if (reward.type === 'water' || reward.type === 'spice') {
                game.resolveStructuredEffect(
                  {
                    type: 'helper-trade',
                    effectCosts: { type: 'reward', effectRewards: [{ type: 'signet' }] },
                    effectConversionRewards: { type: 'reward', effectRewards: [{ type: reward.type }] },
                  },
                  player,
                  gameState,
                );
              }
            }
          }
        },
      },
    ],
    customTimedAIFunctions: [
      {
        timing: 'timing-agent-placed',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.signet < 1) {
            return;
          }

          const boardSpace = gameState.boardSpaces.find((x) => x.title.en === gameState.playerAgentPlacedOnFieldThisTurn);
          if (boardSpace) {
            for (const reward of boardSpace.rewards) {
              if (reward.type === 'water' || reward.type === 'spice') {
                game.addRewardToPlayer(player.id, { type: reward.type });
                game.payCostForPlayer(player.id, { type: 'signet' });
                break;
              }
            }
          }
        },
      },
    ],
    signetTokenOrFieldMarkerValue: (player, gameState) => 2.75,
  },
  {
    id: 'Eva Moritani',
    customTimedFunctions: [
      {
        timing: 'timing-round-start',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const playerSignets = gameState.playerResources.signet;
          if (playerSignets < 1) {
            return;
          }
          game.addRewardToPlayer(player.id, { type: 'solari', amount: playerSignets });
        },
      },
      {
        timing: 'timing-reveal-turn',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const playerSignets = gameState.playerResources.signet;
          if (playerSignets < 1) {
            return;
          }

          const exclusiveID = crypto.randomUUID();
          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: {
              type: 'reward',
              effectRewards: [{ type: 'signet' }],
            },
            effectConversionRewards: {
              type: 'reward',
              effectRewards: [
                {
                  type: 'troop',
                  amount: 2,
                },
              ],
            },
            exclusiveChoiceOfMultipleEffectsId: exclusiveID,
          });

          if (playerSignets > 1) {
            game.addPlayerConversionChoice(player.id, {
              type: 'helper-trade',
              effectCosts: {
                type: 'reward',
                effectRewards: [{ type: 'signet', amount: 2 }],
              },
              effectConversionRewards: {
                type: 'reward',
                effectRewards: [
                  {
                    type: 'troop',
                    amount: 3,
                  },
                ],
              },
              exclusiveChoiceOfMultipleEffectsId: exclusiveID,
            });
          }
        },
      },
    ],
    signetTokenOrFieldMarkerValue: (player, gameState, targetBoardSpace) => {
      return 2.75 - 0.1 * (gameState.currentRound - 1);
    },
  },
  {
    id: 'Dara Moritani',
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) => (field.rewards.some((x) => x.type === 'agent') ? 1.1 : 1),
    },
    gameModifiers: {
      fieldEnemyAgentAccess: [
        {
          id: 'dara-enemy-access',
          actionTypes: ['bene', 'emperor', 'fremen', 'guild', 'landsraad'],
        },
      ],
      fieldCost: [{ id: 'dara-landsraad-costs', actionType: 'landsraad', costType: 'solari', amount: 2 }],
    },
    customSignetFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      const rewardAmount = gameState.playerAgentsOnFields.filter((playerAgent) =>
        gameState.enemyAgentsOnFields.some((enemyAgent) => enemyAgent.fieldId === playerAgent.fieldId),
      ).length;

      game.addRewardToPlayer(player.id, { type: 'spice', amount: rewardAmount });
    },
    signetRingValue: (player, gameState, targetBoardSpace) => {
      const playerAgentsOnFields = addPlayerAgentToFields(gameState, player, targetBoardSpace);
      const sharedFieldEnemyAgentCount = gameState.enemyAgentsOnFields.filter((enemyAgent) =>
        playerAgentsOnFields.some((playerAgent) => playerAgent.fieldId === enemyAgent.fieldId),
      ).length;
      return 1 + 2.0 * sharedFieldEnemyAgentCount;
    },
  },
  {
    id: 'Earl Memnon Thorvald',
    aiAdjustments: {
      fieldEvaluationModifier: (player, gameState, field) => {
        if (gameState.playerResources.solari < 1) {
          return 1;
        } else {
          return field.actionType === 'landsraad' ? 1.05 : 1;
        }
      },
    },
    customTimedFunctions: [
      {
        timing: 'timing-agent-placed',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          if (gameState.playerResources.solari < 1) {
            return;
          }

          const field = gameState.boardSpaces.find((x) => x.title.en === gameState.playerAgentPlacedOnFieldThisTurn);
          if (!field || field.actionType !== 'landsraad') {
            return;
          }

          if (!player.isAI) {
            game.resolveStructuredEffect(
              {
                type: 'helper-trade',
                effectCosts: { type: 'reward', effectRewards: [{ type: 'solari' }] },
                effectConversionRewards: { type: 'reward', effectRewards: [{ type: 'troop' }] },
              },
              player,
              gameState,
            );
          } else {
            if (!player.hasMentat && gameState.currentRound < 4) {
              return;
            }

            if (gameState.playerCombatUnits.troopsInGarrison < 6) {
              game.payCostForPlayer(player.id, { type: 'solari' });
              game.addRewardToPlayer(player.id, { type: 'troop' });
            }
          }
        },
      },
    ],
  },
  {
    id: 'The Preacher',
    gameModifiers: {
      fieldEnemyAgentAccess: [
        {
          id: 'preacher-enemy-access',
          actionTypes: ['town'],
        },
      ],
    },
    customSignetFunction: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
      const enemyLocation = gameState.enemyLocations.find(
        (x) => x.locationId === gameState.playerAgentPlacedOnFieldThisTurn,
      );
      if (enemyLocation) {
        game.payCostForPlayer(enemyLocation.playerId, { type: 'card-discard' });
      }
    },
    customTimedFunctions: [
      {
        timing: 'timing-reveal-turn',
        function: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => {
          const exclusiveID = crypto.randomUUID();
          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: {
              type: 'reward',
              effectRewards: [],
            },
            effectConversionRewards: {
              type: 'reward',
              effectRewards: [
                {
                  type: 'focus',
                },
              ],
            },
            exclusiveChoiceOfMultipleEffectsId: exclusiveID,
          });

          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: {
              type: 'reward',
              effectRewards: [
                {
                  type: 'troop',
                  amount: 2,
                },
              ],
            },
            effectConversionRewards: {
              type: 'reward',
              effectRewards: [
                {
                  type: 'persuasion',
                  amount: 3,
                },
              ],
            },
            exclusiveChoiceOfMultipleEffectsId: exclusiveID,
          });

          game.addPlayerConversionChoice(player.id, {
            type: 'helper-trade',
            effectCosts: {
              type: 'reward',
              effectRewards: [
                {
                  type: 'persuasion',
                  amount: 9,
                },
              ],
            },
            effectConversionRewards: {
              type: 'reward',
              effectRewards: [
                {
                  type: 'victory-point',
                },
              ],
            },
            exclusiveChoiceOfMultipleEffectsId: exclusiveID,
          });
        },
      },
    ],
    signetRingValue: (player, gameState) => 1,
  },
];

const solariPerRhomburSignetToken = 2;
const swordsPerStilgarSignetToken = 4;
const fallbackBoardSpaceColor = 'rgb(72, 89, 71)';
const feydSignetConversionRewardDescription: LanguageString = {
  en: 'Select a card from the imperium row. Activate its agent effect. Then trash it.',
  de: 'Wähle eine Karte aus der Imperium-Reihe. Aktiviere ihren Agenten-Effekt. Entsorge sie anschließend.',
};

const letoLocationMarkerWeight = 1.25;
const letoSpiceCostReductionWeight = 1.5;
const letoOtherCostReductionWeight = 0.5;

const paulMaxUsefulSignets = 4;
const paulDeckVisionDescription: LanguageString = {
  en: 'Look at the top card of your deck.',
  de: 'Sieh dir die oberste Karte deines Decks an.',
};
const paulIntrigueVisionDescription: LanguageString = {
  en: 'Look at the top card of the intrigue deck.',
  de: 'Sieh dir die oberste Karte des Intrigenstapels an.',
};
// The AI keeps one leader health to be able to heal Paul after combat.
const paulMinLeaderHealthToKeep = 1;

// Markers on locations grant persuasion at the reveal turn, markers on landsraad board spaces reduce their costs.
function placeLetoFieldMarker(player: Player, game: CardGameAdjustmentsGameInterface, boardSpace: ActionField) {
  const boardSpaceId = boardSpace.title.en;
  game.changeFieldMarkerModifier(player.id, boardSpaceId, 1);

  const fieldCosts = boardSpace.costs?.[0];
  if (boardSpace.actionType !== 'landsraad' || !fieldCosts || !isResourceType(fieldCosts.type)) {
    return;
  }

  game.addPlayerGameModifiers(player.id, {
    fieldCost: [
      {
        id: 'leto-field-cost-modifier-' + boardSpaceId,
        fieldId: boardSpaceId,
        costType: fieldCosts.type,
        amount: -1,
        isLeaderAbility: true,
      },
    ],
  });
}

function blockTrashOfAliaSignetRingCards(player: Player, game: CardGameAdjustmentsGameInterface, cards: ImperiumDeckCard[]) {
  const signetRingCards = cards.filter(isSignetRingCard);
  if (signetRingCards.length < 1) {
    return;
  }

  game.addPlayerGameModifiers(player.id, {
    cardTrashBlock: signetRingCards.map((card) => ({
      id: 'alia-card-trash-block-' + card.id,
      cardId: card.id,
      isLeaderAbility: true,
    })),
  });
}

// Margot's signet makes the card cheaper for her and more expensive for every opponent.
function placeMargotSignetOnCard(
  player: Player,
  gameState: GameState,
  game: CardGameAdjustmentsGameInterface,
  cardId: string,
) {
  game.addPlayerImperiumRowModifier(player.id, { cardId, persuasionAmount: -1, isLeaderAbility: true });
  for (const enemy of gameState.enemyPlayers) {
    game.addPlayerImperiumRowModifier(enemy.id, { cardId, persuasionAmount: 1 });
  }
}

function addPaulVisionModifier(player: Player, game: CardGameAdjustmentsGameInterface, action: CustomGameActionType) {
  game.addPlayerGameModifiers(player.id, {
    customActions: [{ id: 'paul-' + action, action, currentRoundOnly: true, isLeaderAbility: true }],
  });
}

function isPaulSignetBoardSpace(boardSpace: ActionField) {
  return boardSpace.actionType === 'fremen' || boardSpace.actionType === 'spice';
}

function isPaulAgentOnSignetBoardSpace(gameState: GameState) {
  const boardSpace = gameState.boardSpaces.find((x) => x.title.en === gameState.playerAgentPlacedOnFieldThisTurn);
  return !!boardSpace && isPaulSignetBoardSpace(boardSpace);
}

function shouldPaulTradeLeaderHealthForSignet(gameState: GameState) {
  return (
    gameState.playerResources['leader-health'] > paulMinLeaderHealthToKeep &&
    gameState.playerResources.signet < paulMaxUsefulSignets
  );
}

function addPlayerAgentToFields(gameState: GameState, player: Player, targetBoardSpace?: ActionField) {
  if (!targetBoardSpace) {
    return gameState.playerAgentsOnFields;
  }
  return [
    ...gameState.playerAgentsOnFields,
    { playerId: player.id, fieldId: targetBoardSpace.title.en, state: 'placed' as const },
  ];
}

function getTechTilesReducedBySignetTokens(techTiles: TechTileDeckCard[], availableSignetTokens: number) {
  return techTiles.map((techTile) => {
    const maxUsableSignetTokens = Math.floor(techTile.costs / solariPerRhomburSignetToken);
    const usedSignetTokens = Math.min(availableSignetTokens, maxUsableSignetTokens);
    return {
      ...techTile,
      costs: techTile.costs - usedSignetTokens * solariPerRhomburSignetToken,
      usedSignetTokens,
    };
  });
}

function openRhomburTechTileDialog(player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) {
  const availableSignetTokens = gameState.playerResources.signet;
  if (availableSignetTokens < 1 || !gameState.playerTurnInfos?.canBuyTech || !gameState.playerLeader) {
    return;
  }

  const reducedTechTiles = getTechTilesReducedBySignetTokens(game.getBuyableTechTiles(), availableSignetTokens);
  const affordableTechTiles = reducedTechTiles.filter((techTile) => techTile.costs <= gameState.playerResources.solari);
  if (affordableTechTiles.length < 1) {
    return;
  }

  const dialogRef = game.dialog.open(TechTileSelectorDialogComponent, {
    data: {
      title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectTechTileAcquire')}`,
      playerId: player.id,
      techTiles: affordableTechTiles,
      mode: 'select',
      colorScheme: 'positive',
    } as TechTileSelectorData,
    disableClose: true,
  });

  dialogRef.afterClosed().subscribe((pickedTechTile: TechTileDeckCard) => {
    const usedSignetTokens = affordableTechTiles.find((x) => x.id === pickedTechTile.id)?.usedSignetTokens ?? 0;
    game.payCostForPlayer(player.id, { type: 'signet', amount: usedSignetTokens });
    game.acquireTechTile(player.id, pickedTechTile);
  });
}

function tradeRhomburSignetTokenForSwords(player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) {
  if (gameState.playerResources.signet < 1 || !gameState.playerLeader) {
    return;
  }

  game.resolveStructuredEffect(
    {
      type: 'helper-trade',
      effectCosts: { type: 'reward', effectRewards: [{ type: 'signet' }] },
      effectConversionRewards: { type: 'reward', effectRewards: [{ type: 'sword' }, { type: 'sword' }] },
    },
    player,
    gameState,
  );
}

function hasSignetRingReward(effect: StructuredEffect): boolean {
  if (effect.type === 'reward') {
    return effect.effectRewards.some((reward) => reward.type === 'signet-ring');
  }
  if ('effectConversionRewards' in effect) {
    return hasSignetRingReward(effect.effectConversionRewards);
  }
  return hasSignetRingReward(effect.effectLeft) || hasSignetRingReward(effect.effectRight);
}

function convertConnectionEffectsToDiscardTrades(effects: StructuredEffect[]): StructuredEffect[] {
  return effects.map((effect) => {
    if (effect.condition?.type !== 'condition-connection') {
      return effect;
    }
    return {
      type: 'helper-trade',
      effectCosts: { type: 'reward', effectRewards: [{ type: 'card-discard' }] },
      effectConversionRewards: { ...effect, condition: undefined },
    } as StructuredConversionEffect;
  });
}

function payOffLunaraDebtIfPossible(player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) {
  const debtInSolari = 4;
  const hasDebtToken = gameState.playerResources.leadermarker > 0;
  if (!hasDebtToken || gameState.playerResources.solari < debtInSolari) {
    return;
  }

  game.payCostForPlayer(player.id, { type: 'leadermarker' });
  game.payCostForPlayer(player.id, { type: 'solari', amount: debtInSolari });
  game.addRewardToPlayer(player.id, { type: 'faction-influence-up-choice' });
  game.resolveRewardChoices();
}
