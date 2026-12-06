import { inject, Injectable } from '@angular/core';
import { GAME_STATE_STORAGE } from '../persistence/game-state-storage';

export const maxPlayerNameLength = 20;

const playerNameStorageKey = 'multiplayerPlayerName';

/** The name of this device's player. It is chosen once and stays on this device. */
@Injectable({
  providedIn: 'root',
})
export class MultiplayerPlayerNameService {
  private storage = inject(GAME_STATE_STORAGE);

  hasPlayerName() {
    return this.getPlayerName().length > 0;
  }

  getPlayerName() {
    return this.storage.readItem(playerNameStorageKey)?.trim() ?? '';
  }

  setPlayerName(playerName: string) {
    this.storage.writeItem(playerNameStorageKey, playerName.trim().slice(0, maxPlayerNameLength));
  }
}
