import { inject, Injectable } from '@angular/core';
import { cloneDeep } from 'lodash';
import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';
import { ResourceType } from 'src/app/types';
import { Player } from 'src/app/types/player';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { SettingsService } from './settings.service';

export type Resources = {
  [key in ResourceType]: number;
};

export interface PlayerResources {
  playerId: number;
  resources: Resources;
}

@Injectable({
  providedIn: 'root',
})
export class PlayerResourcesService {
  private gameStatePersistenceService = inject(GameStatePersistenceService);
  private settingsService = inject(SettingsService);

  private playersResourcesSubject = new BehaviorSubject<PlayerResources[]>([]);
  playersResources$ = this.playersResourcesSubject.asObservable();
  playerResources$ = (playerId: number) =>
    this.playersResources$.pipe(
      map((x) => x.find((resources) => resources.playerId === playerId)?.resources),
      distinctUntilChanged(),
    );

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('playerResources', this.playersResourcesSubject, {
      scope: 'game',
    });
  }

  getPlayersResources() {
    return cloneDeep(this.playersResourcesSubject.value);
  }

  getPlayerResources(playerId: number) {
    const resources = this.playersResourcesSubject.value.find((x) => x.playerId === playerId)?.resources;
    return resources ? cloneDeep(resources) : this.getInitialPlayerResources();
  }

  getPlayerResourceAmount(playerId: number, type: ResourceType) {
    const playerResources = this.playersResourcesSubject.value.find((x) => x.playerId === playerId);
    return playerResources ? playerResources.resources[type] : 0;
  }

  resetPlayerResources(players: Player[]) {
    const newPlayersResources = players.map((player) => ({
      playerId: player.id,
      resources: this.getInitialPlayerResources(),
    }));

    this.playersResourcesSubject.next(newPlayersResources);
  }

  addResourceToPlayer(id: number, type: ResourceType, amount: number, valuesCanGetNegative?: boolean) {
    const playersResources = this.getPlayersResources();

    const playerResources = playersResources.find((x) => x.playerId === id);
    if (playerResources) {
      const currentAmount = playerResources.resources[type] || 0;
      const newAmount = currentAmount + amount;
      if (valuesCanGetNegative || newAmount >= 0) {
        playerResources.resources[type] = newAmount;
        this.playersResourcesSubject.next(playersResources);
      }
    }
  }

  removeResourceFromPlayer(id: number, type: ResourceType, amount: number, valuesCanGetNegative?: boolean) {
    this.addResourceToPlayer(id, type, -amount, valuesCanGetNegative);
  }

  resetResourceForPlayer(id: number, type: ResourceType) {
    this.addResourceToPlayer(id, type, -this.getPlayerResourceAmount(id, type), true);
  }

  getInitialPlayerResources() {
    const initialResources: Resources = {
      water: 0,
      spice: 0,
      solari: 0,
      focus: 0,
      signet: 0,
      'leader-health': 0,
      persuasion: 0,
      leadermarker: 0,
    };
    return initialResources;
  }
}
