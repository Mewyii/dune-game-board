import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { maxPlayerNameLength } from 'src/app/services/multiplayer/multiplayer-player-name.service';
import { TranslateService } from 'src/app/services/translate-service';

export interface PlayerNameDialogData {
  playerName?: string;
}

@Component({
  selector: 'dune-player-name-dialog',
  templateUrl: './player-name-dialog.component.html',
  styleUrls: ['./player-name-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class PlayerNameDialogComponent {
  t = inject(TranslateService);
  dialogRef = inject<MatDialogRef<PlayerNameDialogComponent, string>>(MatDialogRef);

  readonly maxLength = maxPlayerNameLength;
  private data = inject<PlayerNameDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  playerNameInput = this.data?.playerName ?? '';

  get isNameValid() {
    return this.playerNameInput.trim().length > 0;
  }

  confirm() {
    if (!this.isNameValid) {
      return;
    }
    this.dialogRef.close(this.playerNameInput.trim());
  }
}
