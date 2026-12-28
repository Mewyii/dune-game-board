import { ChangeDetectionStrategy, Component, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { ACTION_TYPE_PATHS } from 'src/app/helpers/action-types';

import { getCardsFieldAccess } from 'src/app/helpers/cards';
import { isFactionScoreType } from 'src/app/helpers/faction-score';

import { getFieldIsBlocked, getModifiedCostsForField, getModifiedRewardsForField } from 'src/app/helpers/game-modifiers';
import { isResourceType } from 'src/app/helpers/resources';

import { getFlattenedEffectRewardArray } from 'src/app/helpers/rewards';
import { AudioManager } from 'src/app/services/audio-manager.service';
import { BoardSpacesService } from 'src/app/services/board-spaces.service';
import { CardsService } from 'src/app/services/cards.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { EffectWithModifier, GameModifiersService, RewardWithModifier } from 'src/app/services/game-modifier.service';
import { PlayerAgentsService } from 'src/app/services/player-agents.service';
import { PlayerResourcesService, Resources } from 'src/app/services/player-resources.service';
import { PlayerScoreManager } from 'src/app/services/player-score-manager.service';
import { PlayersService } from 'src/app/services/players.service';
import { TranslateService } from 'src/app/services/translate-service';
import { ActionField, EffectType } from 'src/app/types';
import { Player, PlayerTurnState } from 'src/app/types/player';

@Component({
  selector: 'app-dune-action',
  templateUrl: './dune-action.component.html',
  styleUrls: ['./dune-action.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class DuneActionComponent implements OnInit, OnChanges {
  t = inject(TranslateService);
  private gameManager = inject(GameManager);
  private playersService = inject(PlayersService);
  private audioManager = inject(AudioManager);
  private cardsService = inject(CardsService);
  private playerScoreManager = inject(PlayerScoreManager);
  private gameModifierService = inject(GameModifiersService);
  private playerAgentsService = inject(PlayerAgentsService);
  private playerResourcesService = inject(PlayerResourcesService);
  private boardSpaceService = inject(BoardSpacesService);

  @Input() actionField: ActionField = {
    title: { de: 'fremenkrieger', en: 'fremen warriors' },
    actionType: 'fremen',
    costs: [{ type: 'water', amount: 1 }],
    rewards: [{ type: 'troop', amount: 2 }],
    pathToImage: 'assets/images/fremen_warriors.jpeg',
  };

  @Input() backgroundColor: string = '';
  @Input() disabled = false;

  public transparentBackgroundColor: string = '';
  public backgroundGradient: string = '';
  public pathToActionType = '';
  public mouseHover = false;

  public playerOnField: Player | undefined;
  public additionalPlayersOnField: Player[] = [];

  public accumulatedSpice = 0;
  public isHighCouncilField = false;

  public highCouncilSeats: string[] = [];

  public activePlayerId: number = 0;
  public activePlayerTurnState: PlayerTurnState | undefined;
  public activePlayerResources: Resources = this.playerResourcesService.getInitialPlayerResources();
  public activePlayerIsAI = false;

  public isAccessibleByPlayer = false;

  public actionCosts: RewardWithModifier[] = [];

  public actionRewards: EffectWithModifier[] = [];

  public isBlocked = false;

  public canPlaceFieldMarkers = false;
  public playerFieldMarkers: { playerId: number; amount: number }[] = [];

  playerColors: { [key: number]: string } = {};

  public isActiveForPlayerCount = true;

  subscriptions: Subscription[] = [];

  ngOnInit(): void {
    this.actionCosts = this.actionField.costs ?? [];
    this.actionRewards = this.actionField.rewards ?? [];
    this.pathToActionType = ACTION_TYPE_PATHS[this.actionField.actionType] ?? '';
    this.transparentBackgroundColor = this.backgroundColor.replace(')', ' / 50%)');
    const gradientColor1 = this.adjustRGBColor(this.backgroundColor, -16);
    const gradientColor2 = this.adjustRGBColor(this.backgroundColor, -24);
    const gradientColor3 = this.adjustRGBColor(this.backgroundColor, -32);
    this.backgroundGradient =
      'linear-gradient(' + gradientColor1 + ', 5%, ' + gradientColor2 + ', 70%, ' + gradientColor3 + ')';

    const agentsOnFieldsSub = this.playerAgentsService.playersAgentsOnFields$.subscribe((agentsOnFields) => {
      const playerIds = agentsOnFields.filter((x) => x.fieldId === this.actionField.title.en).map((x) => x.playerId);
      if (playerIds.length > 0) {
        const firstPlayerId = playerIds.shift()!;
        const players = this.playersService.getPlayers();
        this.playerOnField = players.find((x) => x.id === firstPlayerId);

        this.additionalPlayersOnField = [];
        for (const playerId of playerIds) {
          const playerOnField = players.find((x) => x.id === playerId);
          if (playerOnField) {
            this.additionalPlayersOnField.push(playerOnField);
          }
        }
      } else {
        this.additionalPlayersOnField = [];
        this.playerOnField = undefined;
      }
    });

    const activePlayerIdSub = this.gameManager.activePlayerId$.subscribe((playerId) => {
      this.activePlayerId = playerId;
      const player = this.playersService.getPlayer(this.activePlayerId);

      this.activePlayerTurnState = player?.turnState;
      this.activePlayerResources = this.playerResourcesService.getPlayerResources(this.activePlayerId);
      this.activePlayerIsAI = player?.isAI ?? false;

      this.isAccessibleByPlayer = this.activePlayerIsAI ? false : this.getPlayerAccessibility();

      const fieldCostModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldCost');
      this.actionCosts = getModifiedCostsForField(this.actionField, fieldCostModifiers);

      const fieldRewardModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldReward');
      this.actionRewards = getModifiedRewardsForField(this.actionField, fieldRewardModifiers);

      const fieldBlockModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldBlock');
      this.isBlocked = getFieldIsBlocked(this.actionField, fieldBlockModifiers);

      this.canPlaceFieldMarkers = this.gameModifierService.playerHasCustomActionAvailable(
        this.activePlayerId,
        'field-marker',
      );
      this.playerFieldMarkers = this.gameModifierService.getPlayerFieldMarkers(this.actionField.title.en);
    });

    const playerHandsSub = this.cardsService.playerHands$.subscribe((playerHandCards) => {
      this.isAccessibleByPlayer = this.activePlayerIsAI ? false : this.getPlayerAccessibility();
    });

    const playersSub = this.playersService.players$.subscribe((players) => {
      const player = this.playersService.getPlayer(this.activePlayerId);
      this.activePlayerIsAI = player?.isAI ?? false;

      this.activePlayerTurnState = player?.turnState;
      this.activePlayerResources = this.playerResourcesService.getPlayerResources(this.activePlayerId);

      this.isAccessibleByPlayer = this.activePlayerIsAI ? false : this.getPlayerAccessibility();

      if (this.actionField.activeForPlayerCount) {
        this.isActiveForPlayerCount = players.length >= this.actionField.activeForPlayerCount;
      }
    });

    const accumulatedSpiceOnBoardSpacesSub = this.boardSpaceService.accumulatedSpiceOnBoardSpaces$.subscribe(
      (accumulatedSpice) => {
        const spiceOnField = accumulatedSpice.find((x) => x.boardSpaceId === this.actionField.title.en);
        this.accumulatedSpice = spiceOnField?.amount ?? 0;
      },
    );

    const playerScoresSub = this.playerScoreManager.playerScores$.subscribe((playerScores) => {
      this.isAccessibleByPlayer = this.activePlayerIsAI ? false : this.getPlayerAccessibility();
    });

    const playerGameModifiersSub = this.gameModifierService.playerGameModifiers$.subscribe((x) => {
      const fieldCostModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldCost');
      this.actionCosts = getModifiedCostsForField(this.actionField, fieldCostModifiers);

      const fieldRewardModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldReward');
      this.actionRewards = getModifiedRewardsForField(this.actionField, fieldRewardModifiers);

      const fieldBlockModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldBlock');
      this.isBlocked = getFieldIsBlocked(this.actionField, fieldBlockModifiers);

      this.canPlaceFieldMarkers = this.gameModifierService.playerHasCustomActionAvailable(
        this.activePlayerId,
        'field-marker',
      );
      this.playerFieldMarkers = this.gameModifierService.getPlayerFieldMarkers(this.actionField.title.en);
    });

    const playerColorsSub = this.playersService.playerColors$.subscribe((playerColors) => {
      this.playerColors = playerColors;
    });

    this.isHighCouncilField = this.actionField.rewards.some(
      (x) => x.type === 'council-seat-small' || x.type === 'council-seat-large',
    );
    if (this.isHighCouncilField) {
      const highCouncilSeatsSub = this.playersService.players$.subscribe((players) => {
        this.highCouncilSeats = players.filter((x) => x.hasCouncilSeat).map((x) => x.color);
      });
      this.subscriptions.push(highCouncilSeatsSub);
    }

    this.subscriptions.push(
      agentsOnFieldsSub,
      activePlayerIdSub,
      playerHandsSub,
      playersSub,
      accumulatedSpiceOnBoardSpacesSub,
      playerScoresSub,
      playerGameModifiersSub,
      playerColorsSub,
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    const fieldCostModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldCost');
    this.actionCosts = getModifiedCostsForField(this.actionField, fieldCostModifiers);

    const fieldRewardModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldReward');
    this.actionRewards = getModifiedRewardsForField(this.actionField, fieldRewardModifiers);

    const fieldBlockModifiers = this.gameModifierService.getPlayerGameModifier(this.activePlayerId, 'fieldBlock');
    this.isBlocked = getFieldIsBlocked(this.actionField, fieldBlockModifiers);

    this.pathToActionType = ACTION_TYPE_PATHS[this.actionField.actionType] ?? '';
    this.transparentBackgroundColor = this.backgroundColor.replace(')', ' / 50%)');
    const gradientColor1 = this.adjustRGBColor(this.backgroundColor, -16);
    const gradientColor2 = this.adjustRGBColor(this.backgroundColor, -24);
    const gradientColor3 = this.adjustRGBColor(this.backgroundColor, -32);
    this.backgroundGradient =
      'linear-gradient(' + gradientColor1 + ', 5%, ' + gradientColor2 + ', 70%, ' + gradientColor3 + ')';
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  public async onActionFieldClicked() {
    if (this.disabled || !this.isActiveForPlayerCount) {
      return;
    }

    if (this.gameManager.activePlayerId) {
      await this.gameManager.addAgentToField(this.actionField);
    }
  }

  onPlayerMarkerRightClicked(playerId: number, field: ActionField) {
    if (!this.isActiveForPlayerCount) {
      return;
    }

    this.gameManager.liftPlayerAgentFromField(playerId, field);
    return false;
  }

  onRewardClicked(fieldId: string, rewardType: EffectType) {
    if (this.disabled || !this.isActiveForPlayerCount) {
      return;
    }

    if (rewardType === 'spice-accumulation') {
      this.boardSpaceService.increaseAccumulatedSpiceOnBoardSpace(fieldId);
      this.audioManager.playSound('click-soft', { isLocalOnly: true });
    }
  }

  onRewardRightClicked(fieldId: string, rewardType: EffectType) {
    if (this.disabled || !this.isActiveForPlayerCount) {
      return;
    }

    if (rewardType === 'spice-accumulation') {
      this.boardSpaceService.decreaseAccumulatedSpiceOnBoardSpace(fieldId);
      this.audioManager.playSound('click-soft', { isLocalOnly: true });
    }
    return false;
  }

  public trackSpiceOnField(index: number, spiceOnField: number) {
    return index * 100 + spiceOnField;
  }

  public onFieldMarkerChangeClicked(changeAmount: number) {
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.gameModifierService.changeFieldMarkerModifier(this.activePlayerId, this.actionField.title.en, changeAmount);

    return false;
  }

  private getPlayerAccessibility() {
    const factionInfluenceRequired = this.actionField.requiresInfluence?.type;
    const costs = this.actionCosts;
    const playerHand = this.cardsService.getPlayerHand(this.activePlayerId);
    if (!playerHand) {
      return false;
    }

    if (factionInfluenceRequired && isFactionScoreType(factionInfluenceRequired)) {
      const playerScore = this.playerScoreManager.getPlayerScore(this.activePlayerId);
      if (!playerScore || playerScore[factionInfluenceRequired] < 2) {
        return false;
      }
    }

    for (const cost of getFlattenedEffectRewardArray(costs)) {
      if (isResourceType(cost.type)) {
        const costAmount = cost.amount ?? 1;
        const playerResourceAmount = this.activePlayerResources[cost.type];
        if (playerResourceAmount < costAmount) {
          return false;
        }
      }
    }

    return getCardsFieldAccess(playerHand.cards).includes(this.actionField.actionType);
  }

  private adjustRGBColor(rgb: string, amount: number) {
    const regex = /rgb\((\d+), (\d+), (\d+)\)/;
    const match = rgb.match(regex);

    if (match) {
      let r = parseInt(match[1], 10);
      let g = parseInt(match[2], 10);
      let b = parseInt(match[3], 10);

      r = Math.max(0, r + amount);
      g = Math.max(0, g + amount);
      b = Math.max(0, b + amount);

      return `rgb(${r}, ${g}, ${b})`;
    } else {
      return rgb;
    }
  }
}
