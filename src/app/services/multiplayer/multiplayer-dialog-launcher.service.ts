import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import {
  MultiplayerDialogComponent,
  MultiplayerDialogData,
} from '../../components/multiplayer-dialog/multiplayer-dialog.component';
import { PlayerNameDialogComponent } from '../../components/player-name-dialog/player-name-dialog.component';
import { MultiplayerPlayerNameService } from './multiplayer-player-name.service';

/** Opens the multiplayer dialog; asks for the player name first if this device has none yet. */
@Injectable({
  providedIn: 'root',
})
export class MultiplayerDialogLauncherService {
  private dialog = inject(MatDialog);
  private playerNameService = inject(MultiplayerPlayerNameService);

  openMultiplayerDialog(data?: MultiplayerDialogData) {
    if (this.playerNameService.hasPlayerName()) {
      this.openMultiplayerDialogWithoutNameCheck(data);
      return;
    }

    const nameDialogRef = this.dialog.open(PlayerNameDialogComponent, { width: '420px', disableClose: true });
    nameDialogRef.afterClosed().subscribe((playerName: string | undefined) => {
      if (!playerName) {
        return;
      }
      this.playerNameService.setPlayerName(playerName);
      this.openMultiplayerDialogWithoutNameCheck(data);
    });
  }

  private openMultiplayerDialogWithoutNameCheck(data?: MultiplayerDialogData) {
    this.dialog.open(MultiplayerDialogComponent, { data });
  }
}
