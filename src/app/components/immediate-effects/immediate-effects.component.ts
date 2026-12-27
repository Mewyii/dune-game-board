import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';

import { combineLatest, Subscription } from 'rxjs';
import { GameManager } from 'src/app/services/game-manager.service';
import { LeaderDeckCard, LeadersService } from 'src/app/services/leaders.service';
import { GameSessionService } from 'src/app/services/persistence/game-session.service';
import {
  getOpenImmediateEffects,
  ImmediateEffect,
  PlayerRewardChoices,
  PlayerRewardChoicesService,
} from 'src/app/services/player-reward-choices.service';
import { PlayersService } from 'src/app/services/players.service';
import { RoundService } from 'src/app/services/round.service';
import { TranslateService } from 'src/app/services/translate-service';
import {
  LeaderSelectionDialogComponent,
  LeaderSelectionDialogData,
} from '../_common/dialogs/leader-selection-dialog/leader-selection-dialog.component';
import { ImmediateEffectDialogsService } from './immediate-effect-dialogs.service';
import { MinimizableDialogsService } from './minimizable-dialogs.service';

const leaderSelectionDialogId = 'leader-selection';

/** Their dialogs show hidden cards of the player, so only the host and the active player's device may preview them. */
const hiddenCardEffectChoices: ImmediateEffect['choice'][] = ['card-discard', 'intrigue-trash'];

/**
 * Opens the dialogs of immediate effects for the players deciding on this device, one after another.
 * Immediate effects of players deciding on other devices are only shown as minimized read-only previews.
 * Previews of hidden-card effects can only be opened by the host and the active player's device.
 */
@Component({
  selector: 'dune-immediate-effects',
  templateUrl: './immediate-effects.component.html',
  styleUrl: './immediate-effects.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ImmediateEffectsComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  private gameManager = inject(GameManager);
  private playerRewardChoicesService = inject(PlayerRewardChoicesService);
  private dialog = inject(MatDialog);
  private leadersService = inject(LeadersService);
  private playersService = inject(PlayersService);
  private roundService = inject(RoundService);
  private gameSessionService = inject(GameSessionService);
  private minimizableDialogsService = inject(MinimizableDialogsService);
  private immediateEffectDialogsService = inject(ImmediateEffectDialogsService);

  private openEffectsDecidedHere: ImmediateEffect[] = [];
  private effectIdInOpenDialog: string | undefined;
  private previewedEffectIds = new Set<string>();

  private leaderSelectionPlayerId: number | undefined;

  subscriptions: Subscription[] = [];

  ngOnInit(): void {
    const immediateEffectsSub = combineLatest([
      this.playerRewardChoicesService.playersRewardChoices$,
      this.gameSessionService.activeSession$,
      this.gameSessionService.seats$,
    ]).subscribe(([playersRewardChoices]) => {
      const openEffects = this.getOpenEffectsOfHumanPlayers(playersRewardChoices);
      const isEffectDecidedHere = (effect: ImmediateEffect) =>
        this.gameSessionService.isPlayerDecidedOnThisDevice(effect.playerId);

      this.updateEffectPreviews(openEffects.filter((effect) => !isEffectDecidedHere(effect)));
      this.openEffectsDecidedHere = openEffects.filter(isEffectDecidedHere);
      this.openNextEffectDialog();
    });

    const leaderSelectionSub = combineLatest([
      this.roundService.currentRoundPhase$,
      this.gameManager.activePlayerId$,
      this.leadersService.playerLeaders$,
      this.gameSessionService.activeSession$,
      this.gameSessionService.seats$,
    ]).subscribe(([roundPhase, activePlayerId, playerLeaders]) => {
      const activePlayerLeader = playerLeaders.find((playerLeader) => playerLeader.playerId === activePlayerId);
      const isActivePlayerSelectingLeaderHere =
        roundPhase === 'select-leaders' &&
        !!activePlayerLeader &&
        !activePlayerLeader.isLockedIn &&
        this.gameSessionService.isPlayerDecidedOnThisDevice(activePlayerId);

      this.updateLeaderSelectionDialog(isActivePlayerSelectingLeaderHere ? activePlayerId : undefined);
    });

    this.subscriptions.push(immediateEffectsSub, leaderSelectionSub);
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
    this.minimizableDialogsService.close(leaderSelectionDialogId);
    for (const effectId of this.previewedEffectIds) {
      this.minimizableDialogsService.close(effectId);
    }
  }

  private getOpenEffectsOfHumanPlayers(playersRewardChoices: PlayerRewardChoices[]) {
    return playersRewardChoices
      .filter((playerRewardChoices) => {
        const player = this.playersService.getPlayer(playerRewardChoices.playerId);
        return !!player && !player.isAI;
      })
      .flatMap((playerRewardChoices) => getOpenImmediateEffects(playerRewardChoices));
  }

  private canOpenEffectPreview(effect: ImmediateEffect) {
    if (!hiddenCardEffectChoices.includes(effect.choice)) {
      return true;
    }
    const activePlayerId = this.gameManager.activePlayerId;
    return (
      this.gameSessionService.playerIsSessionHost || this.gameSessionService.isPlayerDecidedOnThisDevice(activePlayerId)
    );
  }

  private openNextEffectDialog() {
    if (this.effectIdInOpenDialog !== undefined) {
      return;
    }

    const nextEffect = this.openEffectsDecidedHere[0];
    if (!nextEffect) {
      return;
    }

    this.effectIdInOpenDialog = nextEffect.id;
    const effectDialog = this.immediateEffectDialogsService.createImmediateEffectDialog(nextEffect, 'select');
    if (!effectDialog) {
      this.finishEffect(nextEffect);
      return;
    }

    const dialogRef = this.dialog.open(effectDialog.component, { data: effectDialog.data, disableClose: true });
    dialogRef.afterClosed().subscribe((selection) => {
      if (selection !== undefined) {
        effectDialog.applySelection(selection);
      }
      this.finishEffect(nextEffect);
    });
  }

  private finishEffect(effect: ImmediateEffect) {
    if (effect.choice === 'conflict-pick') {
      this.playerRewardChoicesService.removePlayerConflictChoice(effect.playerId, effect.id);
    } else {
      this.playerRewardChoicesService.removePlayerRewardChoice(effect.playerId, effect.id);
    }

    this.effectIdInOpenDialog = undefined;
    this.openNextEffectDialog();
  }

  private updateEffectPreviews(effectsDecidedElsewhere: ImmediateEffect[]) {
    const currentEffectIds = new Set(effectsDecidedElsewhere.map((effect) => effect.id));

    for (const previewedEffectId of this.previewedEffectIds) {
      if (!currentEffectIds.has(previewedEffectId)) {
        this.minimizableDialogsService.close(previewedEffectId);
      }
    }

    for (const effect of effectsDecidedElsewhere) {
      if (!this.previewedEffectIds.has(effect.id)) {
        this.addEffectPreview(effect);
      }
    }

    this.previewedEffectIds = currentEffectIds;
  }

  private addEffectPreview(effect: ImmediateEffect) {
    this.minimizableDialogsService.addMinimizedPreview({
      id: effect.id,
      title: this.immediateEffectDialogsService.getImmediateEffectTitle(effect),
      openPreview: () => this.openEffectPreviewDialog(effect),
    });
  }

  private openEffectPreviewDialog(effect: ImmediateEffect): MatDialogRef<unknown, unknown> | undefined {
    if (!this.canOpenEffectPreview(effect)) {
      return undefined;
    }
    const effectDialog = this.immediateEffectDialogsService.createImmediateEffectDialog(effect, 'preview');
    if (!effectDialog) {
      return undefined;
    }
    return this.dialog.open(effectDialog.component, { data: effectDialog.data });
  }

  private updateLeaderSelectionDialog(selectingPlayerId: number | undefined) {
    if (selectingPlayerId === this.leaderSelectionPlayerId) {
      return;
    }

    this.minimizableDialogsService.close(leaderSelectionDialogId);
    this.leaderSelectionPlayerId = selectingPlayerId;
    if (selectingPlayerId !== undefined) {
      this.showLeaderSelectionDialog(selectingPlayerId);
    }
  }

  private showLeaderSelectionDialog(playerId: number) {
    this.minimizableDialogsService.open<LeaderSelectionDialogComponent, LeaderDeckCard>({
      id: leaderSelectionDialogId,
      title: this.t.translate('leaderSelectionDialogTitle', false, playerId),
      component: LeaderSelectionDialogComponent,
      config: { data: { playerId } as LeaderSelectionDialogData, maxWidth: '95vw' },
      onClosed: (confirmedLeader) => {
        if (!confirmedLeader) {
          return;
        }
        this.gameManager.lockInLeader(playerId, confirmedLeader);
        if (this.leadersService.playerLeaders.every((x) => x.isLockedIn)) {
          this.gameManager.beginPlay();
        } else {
          this.gameManager.endPlayerTurn(playerId);
        }
      },
    });
  }
}
