import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import * as htmlToImage from 'html-to-image';
import { Subscription } from 'rxjs';
import { ConfirmDialogComponent } from 'src/app/components/confirm-dialog/confirm-dialog.component';
import { TechTileConfiguratorService } from 'src/app/services/configurators/tech-tile-configurator.service';
import { TranslateService } from 'src/app/services/translate-service';
import { TechTileCard } from 'src/app/types/tech-tile';
import { DialogTechTileEditorComponent } from './dialog-tech-tile-editor/dialog-tech-tile-editor.component';

@Component({
  selector: 'dune-tech-tile-configurator',
  templateUrl: './tech-tile-configurator.component.html',
  styleUrl: './tech-tile-configurator.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TechTileConfiguratorComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  techTilesService = inject(TechTileConfiguratorService);
  private dialog = inject(MatDialog);

  subscriptions: Subscription[] = [];

  public techTiles: TechTileCard[] = [];
  public showControls = true;
  public imagePadding = 0;

  public totalTechTileAmount = 0;

  public costs = new Map<number, number>();

  ngOnInit(): void {
    const techTilesSub = this.techTilesService.techTiles$.subscribe((techTiles) => {
      this.totalTechTileAmount = 0;

      this.costs.clear();

      this.techTiles = techTiles;

      for (const techTile of techTiles) {
        this.totalTechTileAmount++;

        const currentAmount = this.costs.get(techTile.costs) ?? 0;
        this.costs.set(techTile.costs, currentAmount + 1);
      }
    });

    this.subscriptions.push(techTilesSub);
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  onExportCardsClicked() {
    const jsonContent = JSON.stringify(this.techTiles, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = 'tech_tiles.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  onImportCardsClicked(input: HTMLInputElement) {
    if (!input.files) {
      return;
    }

    const file = input.files[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.onload = (e: any) => {
      const content = e.target.result;
      const startingCards = JSON.parse(content) as TechTileCard[];
      // this.techTiles.addStartingCards(startingCards);

      input.value = '';
    };

    reader.readAsText(file);
  }

  onAddCardClicked() {
    const dialogRef = this.dialog.open(DialogTechTileEditorComponent, {
      width: '875px',
      data: {
        title: 'Create New Tech Tile',
        techTile: this.createEmptyTechTile(),
      },
    });

    dialogRef.afterClosed().subscribe((result: TechTileCard | undefined) => {
      if (result) {
        this.techTilesService.addTechTile(result);
      }
    });
  }

  onDeleteCardClicked(id: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    dialogRef.afterClosed().subscribe((result: boolean | undefined) => {
      if (result) {
        this.techTilesService.deleteTechTile(id);
      }
    });
  }

  onEditCardClicked(techTile: TechTileCard) {
    const dialogRef = this.dialog.open(DialogTechTileEditorComponent, {
      width: '875px',
      data: {
        title: 'Edit Tech Tile',
        techTile: techTile,
      },
    });

    dialogRef.afterClosed().subscribe((result: TechTileCard | undefined) => {
      if (result) {
        this.techTilesService.editTechTile(result);
      }
    });
  }

  onSaveCardClicked(el: HTMLDivElement, name: string) {
    if (el) {
      htmlToImage
        .toPng(el)
        .then(function (dataUrl) {
          var link = document.createElement('a');
          link.download = name + '.png';
          link.href = dataUrl;
          link.click();
        })
        .catch(function (error) {
          console.error(error);
        });
    }
  }

  onToggleControlsClicked() {
    this.showControls = !this.showControls;
  }

  onSortByCostsClicked() {
    this.techTilesService.sortTechTiles('costs', 'asc');
  }

  private createEmptyTechTile(): TechTileCard {
    return {
      name: { en: '', de: '' },
      costs: 0,
      customEffect: { en: '', de: '' },
      effects: [],
      buyEffects: [],
    };
  }
}
