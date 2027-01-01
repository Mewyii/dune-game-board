import { clamp, sum } from 'lodash';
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
import { GameElement } from '../services/game-manager.service';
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
        selectDiscountedImperiumCard({ player, gameState, game, persuasionDiscount: 1 }, (card, source) =>
          acquireCardAndResolveRevealEffects(player, game, gameElement, card, source),
        );
      },
    },
    customTimedAIFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        selectDiscountedImperiumCardForAI({ player, gameState, game, persuasionDiscount: 1 }, (card, source) =>
          acquireCardAndResolveRevealEffects(player, game, gameElement, card, source),
        );
      },
    },
  },
  {
    id: 'Recruitment Hub',
    aiEvaluation: (player, gameState) =>
      clampAIEvaluation(18 - 1.33 * (gameState.currentRound - 1) + 0.5 * gameState.playerHandCardsRewards.solari),
    customTimedActivatedFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        if (gameState.playerResources.solari < 1) {
          return;
        }
        selectDiscountedImperiumCard({ player, gameState, game, persuasionDiscount: 2 }, (card, source) =>
          acquireCardOnTopOfDeck(player, game, gameElement, card, source),
        );
      },
    },
    customTimedAIFunction: {
      timing: 'timing-reveal-turn',
      function: (player, gameState, game, gameElement) => {
        if (gameState.playerResources.solari < 1) {
          return;
        }
        selectDiscountedImperiumCardForAI({ player, gameState, game, persuasionDiscount: 2 }, (card, source) =>
          acquireCardOnTopOfDeck(player, game, gameElement, card, source),
        );
      },
    },
  },
  {
    id: 'Controlled Spice Explosions',
    aiEvaluation: (player, gameState) => clampAIEvaluation(6 - 1 * gameState.playerHandCardsRewards.spice),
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
        const boardSpaces = gameState.boardSpaces.filter((boardSpace) =>
          gameState.enemyAgentsOnFields.some((agent) => boardSpace.title.en === agent.fieldId),
        );

        if (boardSpaces.length < 1 || !gameState.playerLeader) {
          return;
        }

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
          game.resolveStructuredEffect(
            {
              type: 'helper-or',
              effectLeft: { type: 'reward', effectRewards: [{ type: 'persuasion', amount: 1 }] },
              effectRight: { type: 'reward', effectRewards: [{ type: 'focus' }] },
            },
            player,
            gameState,
          );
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
          exclusiveChoiceOfMultipleEffectsId: exclusiveID,
          element: gameElement,
        });
        game.addPlayerCustomConversionChoice(player.id, {
          effectCosts: [{ type: 'tech-tile-flip' }],
          rewardDescription: {
            en: 'Each opponent loses one troop in the conflict.',
            de: 'Jeder Gegner verliert einen Trupp im Konflikt.',
          },
          exclusiveChoiceOfMultipleEffectsId: exclusiveID,
          element: gameElement,
          customEffectFunctionId: 'stone-burner-troop-loss',
        });
      },
    },
    customEffectFunctions: [
      {
        id: 'stone-burner-troop-loss',
        function: (player, gameState, game) => {
          game.removeTroopsOfEachEnemyFromCombat(player.id, 1);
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
          game.removeTroopsOfEachEnemyFromCombat(player.id, 1);
        } else {
          game.addRewardToPlayer(player.id, { type: 'water' }, { gameElement });
        }
        game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
      },
    },
  },
  {
    id: 'Satellite Control',
    aiEvaluation: (player, gameState) => 4,
    customTimedActivatedFunction: {
      timing: 'timing-round-start',
      function: (player, gameState, game, gameElement) => {
        if (gameState.playerResources.spice < 1) {
          return;
        }

        activateSatelliteControlProtection(player, game, gameElement);
      },
    },
    customTimedAIFunction: {
      timing: 'timing-round-start',
      function: (player, gameState, game, gameElement) => {
        const troopAmount = gameState.playerCombatUnits.troopsInGarrison;
        const spiceAmount = gameState.playerResources.spice;
        if (spiceAmount < 1 || troopAmount < 1) {
          return;
        }

        const troopWeight = 0.04;
        const spiceWeight = 0.03;
        const enemyIntrigueWeight = 0.03;
        const roundWeight = 0.04;
        const enemyIntrigueAmount = sum(gameState.enemyIntrigueCounts.map((x) => x.intrigueCount));
        const usageProbability =
          troopWeight * troopAmount +
          spiceWeight * spiceAmount +
          enemyIntrigueWeight * enemyIntrigueAmount +
          roundWeight * (gameState.currentRound - 1);

        if (Math.random() >= usageProbability) {
          return;
        }

        activateSatelliteControlProtection(player, game, gameElement);
      },
    },
  },
];

type ImperiumCardSource = 'always-buyable' | 'deck' | 'row';

interface DiscountedCardSelection {
  player: Player;
  gameState: GameState;
  game: CardGameAdjustmentsGameInterface;
  persuasionDiscount: number;
}

type CardSelectedCallback = (card: ImperiumDeckCard, source: ImperiumCardSource) => void;

function clampAIEvaluation(evaluation: number) {
  const minEvaluation = 0;
  const maxEvaluation = 20;
  return clamp(evaluation, minEvaluation, maxEvaluation);
}

function activateSatelliteControlProtection(
  player: Player,
  game: CardGameAdjustmentsGameInterface,
  gameElement: GameElement,
) {
  game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
  game.payCostForPlayer(player.id, { type: 'spice' }, { gameElement });
  game.addPlayerGameModifiers(player.id, {
    enemyTroopTrashProtection: [{ id: 'satellite-control-protection', currentRoundOnly: true }],
  });
}

function selectDiscountedImperiumCard(selection: DiscountedCardSelection, onCardSelected: CardSelectedCallback) {
  const { player, gameState, game } = selection;
  if (!gameState.playerLeader) {
    return;
  }

  const { discountedCards, imperiumRowCards, recruitableCards } = getDiscountedBuyableCards(selection);
  const availablePersuasion = gameState.playerResources.persuasion;
  const affordableUniqueCards = discountedCards.filter(
    (card, index, self) =>
      (!card.persuasionCosts || card.persuasionCosts <= availablePersuasion) &&
      index === self.findIndex((otherCard) => otherCard.name.en === card.name.en),
  );

  if (affordableUniqueCards.length < 1) {
    return;
  }

  const dialogRef = game.dialog.open(ImperiumCardsPreviewDialogComponent, {
    data: {
      title: `${game.translation.translateLS(gameState.playerLeader.name)}: ${game.translation.translate('commonEffectCardAcquire')}`,
      playerId: player.id,
      imperiumCards: affordableUniqueCards,
      mode: 'select',
      colorScheme: 'positive',
    } as ImperiumCardSelectorData,
    disableClose: true,
  });

  dialogRef.afterClosed().subscribe((pickedCard: ImperiumDeckCard) => {
    onCardSelected(pickedCard, getImperiumCardSource(pickedCard, imperiumRowCards, recruitableCards));
  });
}

function selectDiscountedImperiumCardForAI(selection: DiscountedCardSelection, onCardSelected: CardSelectedCallback) {
  const { player, gameState, game } = selection;
  const { discountedCards, imperiumRowCards, recruitableCards } = getDiscountedBuyableCards(selection);
  const availablePersuasion = gameState.playerResources.persuasion;

  const cardToBuy = game.ai.getImperiumCardToBuy(availablePersuasion, discountedCards, player, gameState, []);
  if (cardToBuy) {
    onCardSelected(cardToBuy, getImperiumCardSource(cardToBuy, imperiumRowCards, recruitableCards));
  }
}

function getDiscountedBuyableCards({ gameState, game, persuasionDiscount }: DiscountedCardSelection) {
  const { allCards, imperiumRowCards, recruitableCards } = game.getAllBuyableCards(
    gameState.playerTurnInfos?.factionRecruitment,
  );

  const discountedCards = allCards.map((card) => ({
    ...card,
    persuasionCosts: card.persuasionCosts ? Math.max(0, card.persuasionCosts - persuasionDiscount) : undefined,
  }));

  return { discountedCards, imperiumRowCards, recruitableCards };
}

function getImperiumCardSource(
  card: ImperiumDeckCard,
  imperiumRowCards: ImperiumDeckCard[],
  recruitableCards: ImperiumDeckCard[],
): ImperiumCardSource {
  if (imperiumRowCards.some((x) => x.id === card.id)) {
    return 'row';
  }
  if (recruitableCards.some((x) => x.id === card.id)) {
    return 'deck';
  }
  return 'always-buyable';
}

function acquireCardAndResolveRevealEffects(
  player: Player,
  game: CardGameAdjustmentsGameInterface,
  gameElement: GameElement,
  card: ImperiumDeckCard,
  source: ImperiumCardSource,
) {
  game.acquireImperiumCard(player.id, card, source);
  game.resolveImperiumCardRevealEffects(player, card);
  game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
}

function acquireCardOnTopOfDeck(
  player: Player,
  game: CardGameAdjustmentsGameInterface,
  gameElement: GameElement,
  card: ImperiumDeckCard,
  source: ImperiumCardSource,
) {
  game.acquireImperiumCard(player.id, card, source, { acquireLocation: 'above-deck' });
  game.payCostForPlayer(player.id, { type: 'tech-tile-flip' }, { gameElement });
  game.payCostForPlayer(player.id, { type: 'solari' }, { gameElement });
}
