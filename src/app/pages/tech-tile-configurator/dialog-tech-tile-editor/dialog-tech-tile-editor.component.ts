import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { cloneDeep } from 'lodash';
import { TranslateService } from 'src/app/services/translate-service';
import {
  activeFactionTypes,
  combatUnitTypes,
  effectActionMultipliers,
  effectChoices,
  effectConditions,
  effectConversions,
  effectMultipliers,
  effectRewards,
  effectSeparators,
  effectTargets,
  effectTimings,
  FactionType,
  nonFactionActionTypes,
  passiveFactionTypes,
  resourceTypes,
} from 'src/app/types';
import { TechTileCard } from 'src/app/types/tech-tile';

@Component({
  selector: 'dune-dialog-tech-tile-editor',
  templateUrl: './dialog-tech-tile-editor.component.html',
  styleUrls: ['./dialog-tech-tile-editor.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class DialogTechTileEditorComponent {
  t = inject(TranslateService);
  dialogRef = inject<MatDialogRef<DialogTechTileEditorComponent>>(MatDialogRef);
  data = inject<{
    title: string;
    techTile: TechTileCard;
  }>(MAT_DIALOG_DATA);

  techTile!: TechTileCard;
  editMode = false;

  factions = [...activeFactionTypes, ...passiveFactionTypes, ''].sort((a, b) => a.localeCompare(b)) as FactionType[];
  actionTypes = [...activeFactionTypes, ...passiveFactionTypes, ...nonFactionActionTypes].sort((a, b) => a.localeCompare(b));
  rewardTypes = [...resourceTypes, ...combatUnitTypes, ...effectRewards].sort((a, b) => a.localeCompare(b));
  targetTypes = [...effectTargets].sort((a, b) => a.localeCompare(b));
  effectMultiplierTypes = [...effectMultipliers, ...effectActionMultipliers].sort((a, b) => a.localeCompare(b));
  effectTypes = [
    ...effectSeparators,
    ...effectTimings,
    ...effectConditions,
    ...effectChoices,
    ...effectConversions,
    ...this.targetTypes,
    ...this.effectMultiplierTypes,
    ...this.rewardTypes,
  ];
  fontSizes = ['large', 'medium', 'small'];
  imagePositions = ['top', 'center', 'bottom'];

  constructor() {
    this.techTile = cloneDeep(this.data.techTile);
    this.techTile.effects = this.techTile.effects ?? [];
    this.techTile.buyEffects = this.techTile.buyEffects ?? [];
    this.editMode = this.techTile.name.en !== '';
  }

  get dialogTitle(): string {
    return this.data.title;
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSave(): void {
    if (this.techTile.name?.en?.trim()) {
      this.dialogRef.close(this.techTile);
    }
  }
}
