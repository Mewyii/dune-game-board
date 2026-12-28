import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { AudioManager } from 'src/app/services/audio-manager.service';
import { LeaderBrowseDirection } from 'src/app/services/leader-assignment';
import { LeaderDeckCard, LeadersService } from 'src/app/services/leaders.service';
import { PlayersService } from 'src/app/services/players.service';
import { TranslateService } from 'src/app/services/translate-service';
import { Player } from 'src/app/types/player';
import { DialogMinimizedResult, dialogMinimizedResult } from '../../../../types/common/minimizable-dialog';

export interface LeaderSelectionDialogData {
  playerId: number;
}

/** Closes with the confirmed leader. The leader is locked in by the component that opened the dialog. */
export type LeaderSelectionDialogResult = LeaderDeckCard | DialogMinimizedResult;

@Component({
  selector: 'dune-leader-selection-dialog',
  templateUrl: './leader-selection-dialog.component.html',
  styleUrl: './leader-selection-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class LeaderSelectionDialogComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  data = inject<LeaderSelectionDialogData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<LeaderSelectionDialogComponent, LeaderSelectionDialogResult>>(MatDialogRef);
  private leadersService = inject(LeadersService);
  private playersService = inject(PlayersService);
  private audioManager = inject(AudioManager);

  player: Player | undefined;
  leader: LeaderDeckCard | undefined;

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    const playersSub = this.playersService.players$.subscribe((players) => {
      this.player = players.find((player) => player.id === this.data.playerId);
    });

    const playerLeadersSub = this.leadersService.playerLeaders$.subscribe((playerLeaders) => {
      this.leader = playerLeaders.find((playerLeader) => playerLeader.playerId === this.data.playerId)?.leader;
    });

    this.subscriptions.push(playersSub, playerLeadersSub);
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  onBrowseLeadersClicked(direction: LeaderBrowseDirection) {
    this.audioManager.playSound('click-soft', { isLocalOnly: true });
    this.leadersService.assignNeighbouringLeaderToPlayer(this.data.playerId, direction);
  }

  onRandomLeaderClicked() {
    this.audioManager.playSound('click', { isLocalOnly: true });
    this.leadersService.assignRandomFreeLeaderToPlayer(this.data.playerId);
  }

  onConfirmClicked() {
    if (!this.leader) {
      return;
    }
    this.dialogRef.close(this.leader);
  }

  onMinimizeClicked() {
    this.dialogRef.close(dialogMinimizedResult);
  }
}
