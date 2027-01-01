import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { combineLatest, Subscription } from 'rxjs';
import { House } from 'src/app/constants/minor-houses';

import { leadersGameAdjustments } from 'src/app/constants/leaders-game-adjustments';
import { techTilesGameAdjustments } from 'src/app/constants/tech-tiles-game-adjustments';
import { isEffectTimingFullfilled } from 'src/app/helpers/rewards';
import { isLeaderFunctionUsedThisTurn } from 'src/app/helpers/turn-infos';
import { AIManager } from 'src/app/services/ai/ai.manager';
import { AudioManager } from 'src/app/services/audio-manager.service';
import { CombatManager, PlayerCombatUnits } from 'src/app/services/combat-manager.service';
import { EffectsService } from 'src/app/services/game-effects.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { IntriguesService } from 'src/app/services/intrigues.service';
import { LeaderDeckCard, LeadersService, PlayerLeader } from 'src/app/services/leaders.service';
import { MinorHousesService, PlayerHouse } from 'src/app/services/minor-houses.service';
import { GameSessionService } from 'src/app/services/persistence/game-session.service';
import { PlayerAgent, PlayerAgentsService } from 'src/app/services/player-agents.service';
import { PlayerResourcesService, Resources } from 'src/app/services/player-resources.service';
import { hasOpenImmediateEffects, PlayerRewardChoicesService } from 'src/app/services/player-reward-choices.service';
import { TurnInfoService } from 'src/app/services/player-turn-info.service';
import { PlayersService } from 'src/app/services/players.service';
import { RoundPhaseType, RoundService } from 'src/app/services/round.service';
import { SettingsService } from 'src/app/services/settings.service';
import { PlayerTechTile, TechTileDeckCard, TechTilesService } from 'src/app/services/tech-tiles.service';
import { TranslateService } from 'src/app/services/translate-service';
import { EffectRewardType, LanguageString, ResourceType } from 'src/app/types';
import { Player } from 'src/app/types/player';
import { TurnInfo } from 'src/app/types/turn-info';
import { AdditionalPlayerActionsDialogComponent } from '../_common/dialogs/additional-player-actions-dialog/additional-player-actions-dialog.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'dune-leaders',
  templateUrl: './leaders.component.html',
  styleUrls: ['./leaders.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class LeadersComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  private leadersService = inject(LeadersService);
  private gameManager = inject(GameManager);
  private playersService = inject(PlayersService);
  private combatManager = inject(CombatManager);
  private minorHouseService = inject(MinorHousesService);
  private techTilesService = inject(TechTilesService);
  private intriguesService = inject(IntriguesService);
  private audioManager = inject(AudioManager);
  private dialog = inject(MatDialog);
  private turnInfoService = inject(TurnInfoService);
  private settingsService = inject(SettingsService);
  private playerAgentsService = inject(PlayerAgentsService);
  private playerResourcesService = inject(PlayerResourcesService);
  private effectsService = inject(EffectsService);
  private roundService = inject(RoundService);
  private aiManager = inject(AIManager);
  private playerRewardChoicesService = inject(PlayerRewardChoicesService);
  private gameSessionService = inject(GameSessionService);

  subscriptions: Subscription[] = [];

  currentRound = 0;

  currentRoundPhase: RoundPhaseType | undefined;

  playerLeader: (PlayerLeader & { hasActiveEffect: boolean; hasActiveFunction: boolean }) | undefined;
  activePlayerId: number = 0;

  activeLeader: LeaderDeckCard | undefined;
  isLeaderActive = false;

  activePlayer: Player | undefined;
  activePlayerResources: Resources = this.playerResourcesService.getInitialPlayerResources();

  activePlayerCombatUnits: PlayerCombatUnits | undefined;

  activePlayerAvailableAgents: PlayerAgent[] | undefined;

  activePlayerIntrigueCount = 0;

  houses: House[] = [];
  playerHouses: PlayerHouse[] = [];
  houseTitle: LanguageString = { de: 'haus', en: 'house' };

  playerTechTiles: (PlayerTechTile & {
    hasActiveEffect: boolean;
    hasActiveFunction: boolean;
  })[] = [];
  activeTechTileId = '';
  hoveredTechTileId = '';

  turnInfos: TurnInfo | undefined;

  showAIDetails = false;

  isAIDisabled = false;

  playerIsSessionHost = true;

  canControlActivePlayerTurn = true;

  activePlayerHasOpenImmediateEffects = false;

  /** Players have to choose their leader and resolve their immediate effects before they can end their turn. */
  get hasActivePlayerOpenDecisions() {
    const hasLeaderToChoose = !!this.playerLeader && !this.playerLeader.isLockedIn;
    return hasLeaderToChoose || this.activePlayerHasOpenImmediateEffects;
  }

  ngOnInit(): void {
    const playerLeadersSub = this.leadersService.playerLeaders$.subscribe((playerLeaders) => {
      this.activeLeader = this.playerLeader?.leader;

      this.playerLeader = this.getLeaderWithMetadata(
        this.leadersService.playerLeaders.find((x) => x.playerId === this.activePlayerId),
      );
      this.activeLeader = this.playerLeader?.leader;
      this.isAIDisabled = this.getIsAIDisabled();
    });

    const currentRoundPhaseSub = this.roundService.currentRoundPhase$.subscribe((roundPhase) => {
      this.currentRoundPhase = roundPhase;

      this.playerLeader = this.getLeaderWithMetadata(
        this.leadersService.playerLeaders.find((x) => x.playerId === this.activePlayerId),
      );
      this.activeLeader = this.playerLeader?.leader;
      this.isAIDisabled = this.getIsAIDisabled();
    });

    const activePlayerSub = this.gameManager.activePlayer$.subscribe((activePlayer) => {
      this.activePlayer = activePlayer;
      this.activePlayerId = activePlayer?.id ?? 0;

      this.playerLeader = this.getLeaderWithMetadata(
        this.leadersService.playerLeaders.find((x) => x.playerId === this.activePlayerId),
      );
      this.activeLeader = this.playerLeader?.leader;
      this.activePlayerCombatUnits = this.combatManager.getPlayerCombatUnits(this.activePlayerId);
      this.houses = this.minorHouseService.getPlayerHouses(this.activePlayerId);
      this.playerTechTiles = this.getPlayerTechTilesWithMetadata();
      this.activePlayerAvailableAgents = this.playerAgentsService.getAvailablePlayerAgents(this.activePlayerId);
      this.activePlayerIntrigueCount = this.intriguesService.getPlayerIntrigueCount(this.activePlayerId);
      this.activePlayerResources = this.playerResourcesService.getPlayerResources(this.activePlayerId);
      this.isAIDisabled = this.getIsAIDisabled();
    });

    const playerCombatUnitsSub = this.combatManager.playerCombatUnits$.subscribe((playerCombatUnits) => {
      this.activePlayerCombatUnits = playerCombatUnits.find((x) => x.playerId === this.activePlayerId);
    });

    const availablePlayersAgentsSub = this.playerAgentsService.availablePlayersAgents$.subscribe((availablePlayerAgents) => {
      this.activePlayerAvailableAgents = availablePlayerAgents.filter((x) => x.playerId === this.activePlayerId);
    });

    const playerHousesSub = this.minorHouseService.playerHouses$.subscribe((playerHouses) => {
      this.playerHouses = playerHouses;
      this.houses = this.minorHouseService.getPlayerHouses(this.activePlayerId);
    });

    const playerTechTilesSub = this.techTilesService.playerTechTiles$.subscribe((playerTechTiles) => {
      this.playerTechTiles = this.getPlayerTechTilesWithMetadata();
    });

    const currentRoundSub = this.roundService.currentRound$.subscribe((currentTurn) => {
      this.currentRound = currentTurn;

      this.playerLeader = this.getLeaderWithMetadata(
        this.leadersService.playerLeaders.find((x) => x.playerId === this.activePlayerId),
      );
      this.activeLeader = this.playerLeader?.leader;
    });

    const playersIntriguesSub = this.intriguesService.playersIntrigues$.subscribe(() => {
      this.activePlayerIntrigueCount = this.intriguesService.getPlayerIntrigueCount(this.activePlayerId);
      this.isAIDisabled = this.getIsAIDisabled();
    });

    const turnInfosSub = this.turnInfoService.turnInfos$.subscribe(() => {
      const newTurnInfos = this.turnInfoService.getPlayerTurnInfos(this.activePlayerId);
      const hasAgentPlacementChanged = this.turnInfos?.agentPlacedOnFieldId !== newTurnInfos?.agentPlacedOnFieldId;
      const haveUsedLeaderFunctionsChanged =
        this.turnInfos?.leaderFunctionTimingsUsedThisTurn.length !== newTurnInfos?.leaderFunctionTimingsUsedThisTurn.length;
      if (hasAgentPlacementChanged || haveUsedLeaderFunctionsChanged) {
        this.turnInfos = newTurnInfos;
        this.playerLeader = this.getLeaderWithMetadata(
          this.leadersService.playerLeaders.find((x) => x.playerId === this.activePlayerId),
        );
        this.activeLeader = this.playerLeader?.leader;
      } else {
        this.turnInfos = newTurnInfos;
      }
      this.isAIDisabled = this.getIsAIDisabled();
    });

    const playersResourcesSub = this.playerResourcesService.playersResources$.subscribe(() => {
      this.activePlayerResources = this.playerResourcesService.getPlayerResources(this.activePlayerId);
    });

    const openImmediateEffectsSub = combineLatest([
      this.gameManager.activePlayer$,
      this.playerRewardChoicesService.playersRewardChoices$,
    ]).subscribe(([activePlayer, playersRewardChoices]) => {
      const activePlayerRewardChoices = playersRewardChoices.find((x) => x.playerId === activePlayer?.id);
      this.activePlayerHasOpenImmediateEffects = !activePlayer?.isAI && hasOpenImmediateEffects(activePlayerRewardChoices);
    });

    const isHostSub = this.gameSessionService.isHost$.subscribe((isHost) => {
      this.playerIsSessionHost = isHost;
    });

    const activePlayerTurnControlSub = combineLatest([
      this.gameManager.activePlayerId$,
      this.gameSessionService.activeSession$,
      this.gameSessionService.seats$,
    ]).subscribe(([activePlayerId]) => {
      this.canControlActivePlayerTurn = this.gameSessionService.canControlTurnOfPlayer(activePlayerId);
    });

    this.subscriptions.push(
      playerLeadersSub,
      currentRoundPhaseSub,
      activePlayerSub,
      playerCombatUnitsSub,
      availablePlayersAgentsSub,
      playerHousesSub,
      playerTechTilesSub,
      currentRoundSub,
      playersIntriguesSub,
      turnInfosSub,
      playersResourcesSub,
      openImmediateEffectsSub,
      isHostSub,
      activePlayerTurnControlSub,
    );
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  onFlipLeaderClicked() {
    if (this.activeLeader && this.activePlayer) {
      this.audioManager.playSound('tech-tile');
      this.leadersService.flipLeader(this.activePlayer.id);
      this.isLeaderActive = false;
    }
  }

  onHealLeaderClicked() {
    if (this.activeLeader && this.activePlayer) {
      this.gameManager.healLeader(this.activePlayer.id);
      this.isLeaderActive = false;
    }
  }

  onActivateLeaderClicked(leader: PlayerLeader, type: 'effect' | 'function') {
    this.gameManager.activatePlayerLeader(this.activePlayerId, leader, type);
  }

  onAddTroopToGarrisonClicked(player: Player) {
    this.effectsService.addTroopsToPlayer(player.id, 1);
    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
  }

  onRemoveTroopFromGarrisonClicked(player: Player) {
    this.audioManager.playSound('click-reverse', { isLocalOnly: true });
    this.combatManager.removePlayerTroopsFromGarrison(player.id, 1);

    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
    return false;
  }

  onAddShipToGarrisonClicked(player: Player) {
    this.effectsService.addDreadnoughtToPlayer(player.id);
    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
  }

  onRemoveShipFromGarrisonClicked(player: Player) {
    this.audioManager.playSound('click-reverse', { isLocalOnly: true });
    this.combatManager.removePlayerShipsFromGarrison(player.id, 1);

    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
    return false;
  }

  onAddRewardClicked(player: Player, type: EffectRewardType) {
    this.effectsService.addRewardToPlayer(player.id, { type });

    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
    return false;
  }

  onRemoveResourceClicked(player: Player, type: ResourceType) {
    this.audioManager.playSound('click-reverse', { isLocalOnly: true });
    this.playerResourcesService.removeResourceFromPlayer(player.id, type, 1);

    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
    return false;
  }

  onAddPlayerAgentClicked(playerId: number) {
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.playerAgentsService.addPlayerAgent(playerId);
  }

  onRemovePlayerAgentClicked(playerId: number) {
    this.audioManager.playSound('click-reverse', { isLocalOnly: true });
    this.playerAgentsService.removePlayerAgent(playerId);
    return false;
  }

  onHouseLevelUpClicked(houseId: string) {
    this.minorHouseService.addPlayerHouseLevel(this.activePlayerId, houseId);
  }

  onHouseLevelDownClicked(houseId: string) {
    this.minorHouseService.removePlayerHouseLevel(this.activePlayerId, houseId);
  }

  onActivateTechClicked(techTile: TechTileDeckCard, type: 'effect' | 'function') {
    this.gameManager.activatePlayerTechtile(this.activePlayerId, techTile, type);
  }

  onFlipTechClicked(techTileId: string) {
    this.audioManager.playSound('tech-tile');
    this.techTilesService.flipTechTile(techTileId);
  }

  onTrashTechClicked(techTile: TechTileDeckCard) {
    if (!this.activePlayer) {
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Are you sure you want to trash this tech tile?',
      },
    });

    dialogRef.afterClosed().subscribe((result: boolean | undefined) => {
      if (result) {
        this.gameManager.trashPlayerTechTile(this.activePlayer!.id, techTile);
      }
    });
  }

  onAddPersuasionGainedThisRoundClicked(player: Player) {
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.playerResourcesService.addResourceToPlayer(player.id, 'persuasion', 1);

    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
  }

  onRemovePersuasionGainedThisRoundClicked(player: Player) {
    this.audioManager.playSound('click-reverse', { isLocalOnly: true });
    this.playerResourcesService.removeResourceFromPlayer(player.id, 'persuasion', 1);

    this.aiManager.setPreferredFieldsForAIPlayer(player.id);
    return false;
  }

  onAddAdditionalCombatPowerToPlayer(playerId: number) {
    this.audioManager.playSound('sword');
    this.combatManager.addAdditionalCombatPowerToPlayer(playerId, 1);
  }

  onRemoveAdditionalCombatPowerFromPlayer(playerId: number) {
    this.audioManager.playSound('sword');
    this.combatManager.removeAdditionalCombatPowerFromPlayer(playerId, 1);
    return false;
  }

  onPlayerCanEnterCombatClicked(playerId: number) {
    if (!this.turnInfos?.canEnterCombat) {
      let deployableUnits = this.settingsService.getCombatMaxDeployableUnits();
      this.turnInfoService.setPlayerTurnInfo(playerId, {
        canEnterCombat: true,
        deployableUnits,
      });
    } else {
      this.turnInfoService.setPlayerTurnInfo(playerId, {
        canEnterCombat: false,
        deployableUnits: 0,
      });
    }
  }

  onPlayerCanBuyTechClicked(playerId: number) {
    this.turnInfoService.setPlayerTurnInfo(playerId, {
      canBuyTech: !this.turnInfos?.canBuyTech,
    });
  }

  onAIIncreaseInfluenceChoiceClicked(playerId: number) {
    if (this.activePlayer) {
      this.effectsService.addRewardToPlayer(playerId, {
        type: 'faction-influence-up-choice',
      });
      this.gameManager.aiResolveRewardChoices(this.activePlayer);
    }
  }

  onAIDecreaseInfluenceChoiceClicked(playerId: number) {
    if (this.activePlayer) {
      this.effectsService.payCostForPlayer(playerId, {
        type: 'faction-influence-down-choice',
      });
      this.gameManager.aiResolveRewardChoices(this.activePlayer);
    }
  }

  onRevealCardsClicked(playerId: number) {
    if (!this.canControlActivePlayerTurn) {
      return;
    }
    this.audioManager.playSound('click-soft', { isLocalOnly: true });

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Revealing Cards',
      },
    });

    dialogRef.afterClosed().subscribe((result: boolean | undefined) => {
      if (result) {
        this.gameManager.setPlayerRevealTurn(playerId);
      }
    });
  }

  onEndTurnClicked(playerId: number) {
    if (this.hasActivePlayerOpenDecisions || !this.canControlActivePlayerTurn) {
      return;
    }
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.isLeaderActive = false;
    this.gameManager.endPlayerTurn(playerId);
  }

  onAiActionClicked(playerId: number) {
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.gameManager.executeAITurn(playerId);
  }

  onPassConflictClicked(playerId: number) {
    if (!this.canControlActivePlayerTurn) {
      return;
    }
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.gameManager.playerPassedConflict(playerId);
  }

  onShowAdditionalPlayerActionsClicked() {
    const dialogRef = this.dialog.open(AdditionalPlayerActionsDialogComponent);

    dialogRef.afterClosed().subscribe(() => {});
  }

  setTechTileActive(techTileId: string) {
    if (this.activeTechTileId !== techTileId) {
      this.activeTechTileId = techTileId;
    } else {
      this.activeTechTileId = '';
    }
  }

  setCardHover(cardId: string) {
    if (this.hoveredTechTileId !== cardId) {
      this.hoveredTechTileId = cardId;
    } else {
      this.hoveredTechTileId = '';
    }
  }

  getTransparentColor(color: string, opacity: number) {
    var _opacity = Math.round(Math.min(Math.max(opacity || 1, 0), 1) * 255);
    return color + _opacity.toString(16).toUpperCase();
  }

  private getIsAIDisabled(): boolean {
    if (!this.activePlayer || !this.playerLeader) {
      return true;
    }

    if (
      !this.playerLeader.isLockedIn ||
      this.currentRoundPhase === 'select-leaders' ||
      (this.currentRoundPhase === 'agent-placement' && this.activePlayer.turnState === 'revealed') ||
      (this.currentRoundPhase === 'combat' &&
        (this.activePlayer.turnState === 'done' ||
          (this.activePlayerIntrigueCount < 1 && this.activePlayerResources.signet < 1))) ||
      this.currentRoundPhase === 'combat-resolvement' ||
      this.turnInfos?.aiStatus === 'working' ||
      this.turnInfos?.aiStatus === 'done' ||
      this.turnInfos?.needsToPassTurn
    ) {
      return true;
    }
    return false;
  }

  private getPlayerTechTilesWithMetadata() {
    const playerTechTiles = this.techTilesService.getPlayerTechTiles(this.activePlayerId);
    if (!this.activePlayer || !this.currentRoundPhase || playerTechTiles.length < 1) {
      return [];
    }

    return playerTechTiles.map((x) => {
      let hasActiveEffect = false;
      let hasActiveFunction = false;

      if (!!x.techTile.structuredEffects) {
        hasActiveEffect = x.techTile.structuredEffects.some(
          (x) =>
            x.type !== 'reward' &&
            (!x.timing || isEffectTimingFullfilled(x.timing.type, this.activePlayer!, this.getPartialGameState())),
        );
      }

      const activeFunction = techTilesGameAdjustments.find(
        (y) => x.techTile.name.en === y.id && y.customTimedActivatedFunction,
      )?.customTimedActivatedFunction;

      if (activeFunction) {
        if (isEffectTimingFullfilled(activeFunction.timing, this.activePlayer!, this.getPartialGameState())) {
          hasActiveFunction = true;
        }
      }
      return {
        ...x,
        hasActiveEffect,
        hasActiveFunction,
      };
    });
  }

  private getLeaderWithMetadata(playerLeader: PlayerLeader | undefined) {
    const activeLeader = playerLeader?.leader;
    if (!activeLeader) {
      return undefined;
    }

    let hasActiveEffect = false;
    let hasActiveFunction = false;

    if (playerLeader.isFlipped) {
      return { ...playerLeader, hasActiveEffect, hasActiveFunction };
    }

    if (activeLeader.structuredPassiveEffects) {
      hasActiveEffect = activeLeader.structuredPassiveEffects.some(
        (x) =>
          x.type !== 'reward' &&
          (!x.timing || isEffectTimingFullfilled(x.timing.type, this.activePlayer!, this.getPartialGameState())),
      );
    }

    const activeFunctions = leadersGameAdjustments.find(
      (x) => x.id === activeLeader.name.en && x.customTimedActivatedFunctions,
    )?.customTimedActivatedFunctions;

    if (activeFunctions) {
      hasActiveFunction = activeFunctions.some(
        (x) =>
          !isLeaderFunctionUsedThisTurn(x, this.turnInfos) &&
          isEffectTimingFullfilled(x.timing, this.activePlayer!, this.getPartialGameState()),
      );
    }

    return { ...playerLeader, hasActiveEffect, hasActiveFunction };
  }

  private getPartialGameState() {
    return {
      currentRound: this.roundService.currentRound,
      currentRoundPhase: this.roundService.currentRoundPhase,
      playerAgentsOnFields: this.playerAgentsService.getPlayerAgentsOnFields(this.activePlayerId),
      playerTurnInfos: this.turnInfos,
    };
  }
}
