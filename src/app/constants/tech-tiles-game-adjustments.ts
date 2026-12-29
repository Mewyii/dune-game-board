import { DuneLocation } from 'src/app/types';
import {
  CardGameAdjustmentsGameInterface,
  CustomEffectFunctionWithId,
  GameState,
  TimedFunctionWithGameElement,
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
import { getFlattenedEffectRewardArray } from '../helpers/rewards';
import { ImperiumDeckCard } from '../services/cards.service';
import { GameModifiers } from '../services/game-modifier.service';

export interface TechTileGameAdjustments {
  id: string;
  aiEvaluation?: (player: Player, gameState: GameState) => number; //Only for custom effect texts. Keep costs in mind, Max value should be 20, min 0
  gameModifiers?: GameModifiers;
  customTimedActivatedFunction?: TimedFunctionWithGameElement;
  customTimedFunction?: TimedFunctionWithGameElement;
  customTimedAIFunction?: TimedFunctionWithGameElement;
  customEffectFunctions?: CustomEffectFunctionWithId[];
  onTrashFunction?: (player: Player, gameState: GameState, game: CardGameAdjustmentsGameInterface) => void;
}

export const techTilesGameAdjustments: TechTileGameAdjustments[] = [
  {
    id: 'Upgraded Carryall Suspensors',
    aiEvaluation: (player, gameState) => 14 - 1.25 * (gameState.currentRound - 1),
    gameModifiers: {
      fieldCost: [
        {
          id: 'carryall-suspensors',
          actionType: 'spice',
          costType: 'water',
          amount: -1,
        },
      ],
    },
    onTrashFunction: (player, gameState, game) => {
      game.removeGameModifier(player.id, 'fieldCost', 'carryall-suspensors');
    },
  },
  {
    id: 'Enhanced Sandcrawler Engines',
    aiEvaluation: (player, gameState) => 16 - 1 * (gameState.currentRound - 1),
    gameModifiers: {
      fieldReward: [
        {
          id: 'sandcrawler-engines',
          actionType: 'spice',
          rewardType: 'spice',
          amount: 1,
        },
      ],
    },
    onTrashFunction: (player, gameState, game) => {
      game.removeGameModifier(player.id, 'fieldReward', 'sandcrawler-engines');
    },
  },
  {
    id: 'Trade Port',
    aiEvaluation: (player, gameState) =>
      0 + (1.25 + 0.2 * gameState.playerCardsRewards['card-draw']) * gameState.playerCardsFactions.guild,
    customTimedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const playerGuildCardAmount =
          gameState.playerHandCards.filter((x) => x.faction === 'guild').length +
          (gameState.playerDiscardPileCards?.filter((x) => x.faction === 'guild').length ?? 0);

        if (playerGuildCardAmount > 2) {
          game.addRewardToPlayer(player.id, { type: 'tech' });
          game.addRewardToPlayer(player.id, { type: 'solari', amount: 2 });
        } else if (playerGuildCardAmount > 1) {
          game.addRewardToPlayer(player.id, { type: 'tech' });
        } else if (playerGuildCardAmount > 0) {
          game.addRewardToPlayer(player.id, { type: 'solari' });
        }
      },
    },
  },
  {
    id: 'Botanical Research Station',
    aiEvaluation: (player, gameState) =>
      0 + (1.25 + 0.2 * gameState.playerCardsRewards['card-draw']) * gameState.playerCardsFactions.fremen,
    customTimedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const playerFremenCardAmount =
          gameState.playerHandCards.filter((x) => x.faction === 'fremen').length +
          (gameState.playerDiscardPileCards?.filter((x) => x.faction === 'fremen').length ?? 0);

        if (playerFremenCardAmount > 2) {
          game.addRewardToPlayer(player.id, { type: 'focus' });
          game.addRewardToPlayer(player.id, { type: 'persuasion' });
        } else if (playerFremenCardAmount > 1) {
          game.addRewardToPlayer(player.id, { type: 'focus' });
        } else if (playerFremenCardAmount > 0) {
          game.addRewardToPlayer(player.id, { type: 'persuasion' });
        }
      },
    },
  },
  {
    id: 'Sardaukar Commando Post',
    aiEvaluation: (player, gameState) =>
      0 + (1.25 + 0.2 * gameState.playerCardsRewards['card-draw']) * gameState.playerCardsFactions.emperor,
    customTimedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const playerEmperorCardAmount =
          gameState.playerHandCards.filter((x) => x.faction === 'emperor').length +
          (gameState.playerDiscardPileCards?.filter((x) => x.faction === 'emperor').length ?? 0);

        if (playerEmperorCardAmount > 2) {
          game.addRewardToPlayer(player.id, { type: 'sword', amount: 2 });
          game.addRewardToPlayer(player.id, { type: 'intrigue' });
        } else if (playerEmperorCardAmount > 1) {
          game.addRewardToPlayer(player.id, { type: 'sword', amount: 2 });
        } else if (playerEmperorCardAmount > 0) {
          game.addRewardToPlayer(player.id, { type: 'sword' });
        }
      },
    },
  },
  {
    id: 'Missionaria Protectiva',
    aiEvaluation: (player, gameState) =>
      0 + (1.25 + 0.2 * gameState.playerCardsRewards['card-draw']) * gameState.playerCardsFactions.bene,
    customTimedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const playerBeneCardAmount =
          gameState.playerHandCards.filter((x) => x.faction === 'bene').length +
          (gameState.playerDiscardPileCards?.filter((x) => x.faction === 'bene').length ?? 0);

        if (playerBeneCardAmount > 2) {
          game.addRewardToPlayer(player.id, { type: 'faction-influence-up-choice' });
          game.resolveRewardChoices();
        } else if (playerBeneCardAmount > 1) {
          game.addRewardToPlayer(player.id, { type: 'intrigue' });
        } else if (playerBeneCardAmount > 0) {
          game.addRewardToPlayer(player.id, { type: 'intrigue-trash' });
          game.resolveRewardChoices();
          game.addRewardToPlayer(player.id, { type: 'intrigue' });
        }
      },
    },
  },
  {
    id: 'Spice Refineries',
    aiEvaluation: (player, gameState) => 18 - 0.33 * (gameState.currentRound - 1),
    gameModifiers: {
      fieldCost: [
        {
          id: 'spice-refineries',
          costType: 'spice',
          amount: -1,
          minCosts: 1,
        },
      ],
    },
    onTrashFunction: (player, gameState, game) => {
      game.removeGameModifier(player.id, 'fieldCost', 'spice-refineries');
    },
  },
  {
    id: 'Planetary Surveillance',
    aiEvaluation: (player, gameState) => 2 + 0.5 * (gameState.currentRound - 1),
    gameModifiers: {
      locationTakeoverTroopCosts: [
        {
          id: 'planetary-surveillance-conquering-cost-town',
          locationType: 'town',
          amount: -1,
        },
        {
          id: 'planetary-surveillance-conquering-cost-spice',
          locationType: 'spice',
          amount: -1,
        },
      ],
    },
    onTrashFunction: (player, gameState, game) => {
      game.removeGameModifier(player.id, 'locationTakeoverTroopCosts', 'planetary-surveillance-conquering-cost-town');
      game.removeGameModifier(player.id, 'locationTakeoverTroopCosts', 'planetary-surveillance-conquering-cost-spice');
    },
  },
  {
    id: 'Deployment Ship',
    aiEvaluation: (player, gameState) => 6 + 1.5 * (gameState.currentRound - 1),
    customTimedActivatedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const { allCards, imperiumRowCards, recruitableCards } = game.getAllBuyableCards(
          gameState.playerTurnInfos?.factionRecruitment,
        );

        const reducedCards = allCards.map((x) => {
          return {
            ...x,
            persuasionCosts: x.persuasionCosts ? x.persuasionCosts - 1 : undefined,
          };
        });

        const availablePersuasion = gameState.playerResources.persuasion;

        const buyableUniqueCards = reducedCards.filter(
          (card, index, self) =>
            (!card.persuasionCosts || card.persuasionCosts <= availablePersuasion) &&
            index === self.findIndex((c) => c.name.en === card.name.en),
        );

        if (buyableUniqueCards.length < 1 || !gameState.playerLeader) {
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
          if (imperiumRowCards.some((x) => x.id === pickedCard.id)) {
            source = 'row';
          } else if (recruitableCards.some((x) => x.id === pickedCard.id)) {
            source = 'deck';
          }

          game.acquireImperiumCard(player.id, pickedCard, source);
          if (pickedCard.structuredRevealEffects) {
            game.resolveStructuredEffects(pickedCard.structuredRevealEffects, player, gameState);
          } else if (pickedCard.customRevealEffect) {
            // TODO
          }

          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
        });
      },
    },
    customTimedAIFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const { allCards, imperiumRowCards, recruitableCards } = game.getAllBuyableCards(
          gameState.playerTurnInfos?.factionRecruitment,
        );

        const reducedCards = allCards.map((x) => {
          return {
            ...x,
            persuasionCosts: x.persuasionCosts ? x.persuasionCosts - 1 : undefined,
          };
        });

        const availablePersuasion = gameState.playerResources.persuasion;
        const cardToBuy = game.ai.getImperiumCardToBuy(availablePersuasion, reducedCards, player, gameState, []);
        if (cardToBuy) {
          let source: 'always-buyable' | 'deck' | 'row' = 'always-buyable';
          if (imperiumRowCards.some((x) => x.id === cardToBuy.id)) {
            source = 'row';
          } else if (recruitableCards.some((x) => x.id === cardToBuy.id)) {
            source = 'deck';
          }

          game.acquireImperiumCard(player.id, cardToBuy, source);
          if (cardToBuy.structuredRevealEffects) {
            game.resolveStructuredEffects(cardToBuy.structuredRevealEffects, player, gameState);
          } else if (cardToBuy.customRevealEffect) {
            // TODO
          }

          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
        }
      },
    },
  },
  {
    id: 'Recruitment Hub',
    aiEvaluation: (player, gameState) =>
      18 - 1.33 * (gameState.currentRound - 1) + 0.5 * gameState.playerHandCardsRewards.solari,
    customTimedActivatedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        if (gameState.playerResources.solari < 1) {
          return;
        }
        const availablePersuasion = gameState.playerResources.persuasion;
        const { allCards, imperiumRowCards, recruitableCards } = game.getAllBuyableCards(
          gameState.playerTurnInfos?.factionRecruitment,
        );

        const reducedCards = allCards.map((x) => {
          return {
            ...x,
            persuasionCosts: x.persuasionCosts ? (x.persuasionCosts > 2 ? x.persuasionCosts - 2 : 0) : undefined,
          };
        });

        const buyableUniqueCards = reducedCards.filter(
          (card, index, self) =>
            (!card.persuasionCosts || card.persuasionCosts <= availablePersuasion) &&
            index === self.findIndex((c) => c.name.en === card.name.en),
        );

        if (buyableUniqueCards.length < 1 || !gameState.playerLeader) {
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
          if (imperiumRowCards.some((x) => x.id === pickedCard.id)) {
            source = 'row';
          } else if (recruitableCards.some((x) => x.id === pickedCard.id)) {
            source = 'deck';
          }

          game.acquireImperiumCard(player.id, pickedCard, source, { acquireLocation: 'above-deck' });

          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
          game.payCostForPlayer(player.id, { type: 'solari' }, { gameElement });
        });
      },
    },
    customTimedAIFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        if (gameState.playerResources.solari < 1) {
          return;
        }
        const availablePersuasion = gameState.playerResources.persuasion;
        const { allCards, imperiumRowCards, recruitableCards } = game.getAllBuyableCards(
          gameState.playerTurnInfos?.factionRecruitment,
        );

        const reducedCards = allCards.map((x) => {
          return {
            ...x,
            persuasionCosts: x.persuasionCosts ? (x.persuasionCosts > 2 ? x.persuasionCosts - 2 : 0) : undefined,
          };
        });

        const cardToBuy = game.ai.getImperiumCardToBuy(availablePersuasion, reducedCards, player, gameState, []);
        if (cardToBuy) {
          let source: 'always-buyable' | 'deck' | 'row' = 'always-buyable';
          if (imperiumRowCards.some((x) => x.id === cardToBuy.id)) {
            source = 'row';
          } else if (recruitableCards.some((x) => x.id === cardToBuy.id)) {
            source = 'deck';
          }

          game.acquireImperiumCard(player.id, cardToBuy, source, { acquireLocation: 'above-deck' });

          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
          game.payCostForPlayer(player.id, { type: 'solari' }, { gameElement });
        }
      },
    },
  },
  {
    id: 'Controlled Spice Explosions',
    aiEvaluation: (player, gameState) => 6 - 1 * gameState.playerHandCardsRewards.spice,
    customTimedActivatedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const spiceSpaces = gameState.locations.filter((x) => x.actionField.actionType === 'spice');

        if (spiceSpaces.length < 1 || !gameState.playerLeader) {
          return;
        }

        const dialogRef = game.dialog.open(BoardSpaceSelectorDialogComponent, {
          data: {
            title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectLocationChoice')}`,
            playerId: player.id,
            locations: spiceSpaces,
            mode: 'select',
            colorScheme: 'neutral',
          } as BoardSpaceSelectorData,
          disableClose: true,
        });
        dialogRef.afterClosed().subscribe((location: DuneLocation) => {
          game.increaseAccumulatedSpiceOnBoardSpace(location.actionField.title.en);
          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
        });
      },
    },
    customTimedAIFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const spiceSpaces = gameState.boardSpaces.filter((x) => x.actionType === 'spice');
        const waterAmount = gameState.playerResources.water;

        let targetSpace = undefined;
        let targetSpaceWaterCosts = 0;

        for (const spiceSpace of spiceSpaces) {
          let waterCostAmount = 0;
          if (spiceSpace.costs) {
            const waterCosts = spiceSpace.costs.filter((x) => x.type === 'water');
            if (waterCosts.length > 0) {
              const combinedWaterCosts = getFlattenedEffectRewardArray(waterCosts);
              waterCostAmount = combinedWaterCosts[0].amount ?? 1;
            }
          }

          if (waterCostAmount <= waterAmount && waterCostAmount >= targetSpaceWaterCosts) {
            targetSpace = spiceSpace;
            targetSpaceWaterCosts = waterCostAmount;
          }
        }

        if (targetSpace) {
          game.increaseAccumulatedSpiceOnBoardSpace(targetSpace.title.en);
          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
        }
      },
    },
  },
  {
    id: 'Heavy Lasguns',
    aiEvaluation: (player, gameState) => 2 + 1.25 * (gameState.currentRound - 1) + (player.hasMentat ? 2 : 0),
    customTimedActivatedFunction: {
      timing: 'timing-turn-start',
      function: (player, gameState, game, gameElement) => {
        if (!gameState.playerLeader) {
          return;
        }

        const boardSpaces = gameState.boardSpaces.filter((boardSpace) =>
          gameState.enemyAgentsOnFields.some((agent) => boardSpace.title.en === agent.fieldId),
        );

        const dialogRef = game.dialog.open(BoardSpaceSelectorDialogComponent, {
          data: {
            title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectLocationChoice')}`,
            playerId: player.id,
            locations: boardSpaces.map((x) => ({ actionField: x, color: game.getBoardSpaceColor(x.actionType) })),
            mode: 'select',
            colorScheme: 'neutral',
          } as BoardSpaceSelectorData,
          disableClose: true,
        });

        dialogRef.afterClosed().subscribe((location: DuneLocation) => {
          const enemyAgents = gameState.enemyAgentsOnFields.filter((x) => x.fieldId === location.actionField.title.en);
          for (const enemyAgent of enemyAgents) {
            game.setPlayerAgentInTimeout(enemyAgent.playerId, location.actionField.title.en);
          }
          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
        });
      },
    },
    customTimedAIFunction: {
      timing: 'timing-turn-start',
      function: (player, gameState, game, gameElement) => {
        if (gameState.enemyAgentsOnFields.length < 1 || gameState.playerAgentsOnFields.length < 1) {
          return;
        }
        const locationThreat = gameState.enemyAgentsOnFields.find((x) =>
          gameState.playerLocations.some((pl) => pl.locationId === x.fieldId),
        );
        if (locationThreat && Math.random() > 0.33) {
          const enemyAgents = gameState.enemyAgentsOnFields.filter((x) => x.fieldId === locationThreat.fieldId);
          for (const enemyAgent of enemyAgents) {
            game.setPlayerAgentInTimeout(enemyAgent.playerId, locationThreat.fieldId);
          }
          game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
        }
      },
    },
  },
  {
    id: 'Stilltents',
    aiEvaluation: (player, gameState) =>
      15 -
      0.5 * (gameState.currentRound - 1) +
      (player.hasMentat ? 2 : 0) -
      0.1 * gameState.playerResources.spice -
      0.25 * gameState.playerCardsTrashed,
    customTimedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        const spiceSpaces = gameState.boardSpaces.filter((x) => x.actionType === 'spice');

        const hasSpiceSpacesWithPlayerAgents = spiceSpaces.some((boardSpace) =>
          gameState.agentsOnFields.some((agent) => boardSpace.title.en === agent.fieldId),
        );
        if (hasSpiceSpacesWithPlayerAgents) {
          game.addRewardToPlayer(player.id, { type: 'persuasion', amount: 1 }, { gameElement });
          game.addRewardToPlayer(player.id, { type: 'focus' }, { gameElement });
        }
      },
    },
  },
  {
    id: 'Stone Burner',
    aiEvaluation: (player, gameState) => (player.hasCouncilSeat ? 12 : 6) - 0.5 * (gameState.currentRound - 1),
    customTimedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        if (player.isAI || !player.hasCouncilSeat) {
          return;
        }

        const exclusiveID = crypto.randomUUID();
        game.addPlayerConversionChoice(player.id, {
          type: 'helper-trade',
          effectCosts: { type: 'reward', effectRewards: [{ type: 'tech-tile-flip' }] },
          effectConversionRewards: { type: 'reward', effectRewards: [{ type: 'water' }] },
          exlusiveChoiceOfMultipleEffectsId: exclusiveID,
          element: gameElement,
        });
        game.addPlayerCustomConversionChoice(player.id, {
          effectCosts: [{ type: 'tech-tile-flip' }],
          rewardDescription: {
            en: 'Each opponent loses one troop in the conflict.',
            de: 'Jeder Gegner verliert einen Trupp im Konflikt.',
          },
          exlusiveChoiceOfMultipleEffectsId: exclusiveID,
          element: gameElement,
          customEffectFunctionId: 'stone-burner-troop-loss',
        });
      },
    },
    customEffectFunctions: [
      {
        id: 'stone-burner-troop-loss',
        function: (player, gameState, game) => {
          removeOneTroopOfEachOpponentFromCombat(gameState, game);
        },
      },
    ],
    customTimedAIFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        if (!player.hasCouncilSeat) {
          return;
        }

        const enemiesWithTroopsInCombat = gameState.enemyCombatUnits.filter((x) => x.troopsInCombat > 0).length;
        const isPlayerInCombat = gameState.playerCombatUnits.troopsInCombat > 0;
        const isTroopLossMoreUseful = enemiesWithTroopsInCombat > 1 || (enemiesWithTroopsInCombat > 0 && isPlayerInCombat);

        if (isTroopLossMoreUseful) {
          removeOneTroopOfEachOpponentFromCombat(gameState, game);
        } else {
          game.addRewardToPlayer(player.id, { type: 'water' }, { gameElement });
        }
        game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
      },
    },
  },
];

function removeOneTroopOfEachOpponentFromCombat(gameState: GameState, game: CardGameAdjustmentsGameInterface) {
  for (const enemy of gameState.enemyCombatUnits) {
    if (enemy.troopsInCombat > 0) {
      game.removePlayerTroopsFromCombat(enemy.playerId, 1);
    }
  }
}
