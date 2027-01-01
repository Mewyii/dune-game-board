import { inject, Pipe, PipeTransform } from '@angular/core';
import { SettingsService } from '../services/settings.service';

interface PlayerColor {
  color: string;
  fontColor: string;
}

// Impure, so the color updates when the colorblind mode is toggled.
@Pipe({
  name: 'playerColor',
  standalone: false,
  pure: false,
})
export class PlayerColorPipe implements PipeTransform {
  private readonly darkFontColor = '#101010';
  private readonly lightFontColor = '#e1e1e1';
  private readonly defaultPlayerColors: PlayerColor[] = [
    { color: 'rgb(254, 188, 83)', fontColor: this.darkFontColor },
    { color: 'rgb(175, 196, 208)', fontColor: this.lightFontColor },
    { color: 'rgb(53, 206, 86)', fontColor: this.darkFontColor },
    { color: 'rgb(177, 15, 15)', fontColor: this.lightFontColor },
    { color: 'rgb(44, 86, 255)', fontColor: this.lightFontColor },
    { color: 'rgb(24, 231, 200)', fontColor: this.lightFontColor },
  ];
  // Okabe-Ito palette, distinguishable with protanopia, deuteranopia and tritanopia
  private readonly colorblindPlayerColors: PlayerColor[] = [
    { color: 'rgb(230, 159, 0)', fontColor: this.darkFontColor },
    { color: 'rgb(86, 180, 233)', fontColor: this.darkFontColor },
    { color: 'rgb(0, 158, 115)', fontColor: this.darkFontColor },
    { color: 'rgb(240, 228, 66)', fontColor: this.darkFontColor },
    { color: 'rgb(0, 114, 178)', fontColor: this.lightFontColor },
    { color: 'rgb(204, 121, 167)', fontColor: this.darkFontColor },
  ];

  private settingsService = inject(SettingsService);

  transform(playerId: number | undefined, colorType: keyof PlayerColor = 'color'): string {
    if (playerId === undefined) {
      return '';
    }

    const playerColors = this.settingsService.isColorblindModeActive
      ? this.colorblindPlayerColors
      : this.defaultPlayerColors;
    const lastPlayerColor = playerColors[playerColors.length - 1];
    const playerColor = playerColors[playerId - 1] ?? lastPlayerColor;
    return playerColor[colorType];
  }
}
