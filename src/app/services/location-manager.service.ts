import { inject, Injectable } from '@angular/core';
import { cloneDeep } from 'lodash';
import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';
import { DuneLocation } from 'src/app/types';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { PlayersService } from './players.service';
import { SettingsService } from './settings.service';

export interface OwnedLocation {
  locationId: string;
  playerId: number;
  isShielded: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class LocationsService {
  private gameStatePersistenceService = inject(GameStatePersistenceService);
  private playersService = inject(PlayersService);
  private settingsService = inject(SettingsService);

  private locationsSubject = new BehaviorSubject<DuneLocation[]>([]);
  locations$ = this.locationsSubject.asObservable();

  private ownedLocationsSubject = new BehaviorSubject<OwnedLocation[]>([]);
  ownedLocations$ = this.ownedLocationsSubject.asObservable();

  private imperialFiefLocationIdSubject = new BehaviorSubject<string | undefined>(undefined);
  imperialFiefLocationId$ = this.imperialFiefLocationIdSubject.asObservable();

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('ownedLocations', this.ownedLocationsSubject, { scope: 'game' });
    this.gameStatePersistenceService.bindSubjectToStorage('imperialFiefLocationId', this.imperialFiefLocationIdSubject, {
      scope: 'game',
    });

    this.playersService.players$.subscribe((players) => {
      this.locationsSubject.next(this.settingsService.gameContent.locations);
    });

    this.settingsService.gameContent$.subscribe((gameContent) => {
      this.locationsSubject.next(gameContent.locations);
    });
  }

  get locations() {
    return cloneDeep(this.locationsSubject.value);
  }

  get ownedLocations() {
    return cloneDeep(this.ownedLocationsSubject.value);
  }

  get imperialFiefLocationId() {
    return this.imperialFiefLocationIdSubject.value;
  }

  getLocation(locationId: string) {
    return this.locations.find((x) => x.actionField.title.en === locationId);
  }

  getPlayerLocations(playerId: number) {
    return this.ownedLocations.filter((x) => x.playerId === playerId);
  }

  getPlayerLocation(locationId: string) {
    return this.ownedLocations.find((x) => x.locationId === locationId);
  }

  getEnemyLocations(playerId: number) {
    return this.ownedLocations.filter((x) => x.playerId !== playerId);
  }

  // A player who already controls a fief location (e.g. Rabban with Carthag) can only pick that one.
  getAvailableImperialFiefLocations(playerId: number) {
    const imperialFiefLocationIds = this.settingsService.getImperialFiefLocationIds();
    const fiefLocations = this.locations.filter((x) => imperialFiefLocationIds.includes(x.actionField.title.en));
    const ownedLocations = this.ownedLocations;

    const playerFiefLocations = fiefLocations.filter((x) =>
      ownedLocations.some((owned) => owned.locationId === x.actionField.title.en && owned.playerId === playerId),
    );
    if (playerFiefLocations.length > 0) {
      return playerFiefLocations;
    }

    return fiefLocations.filter((x) => !ownedLocations.some((owned) => owned.locationId === x.actionField.title.en));
  }

  getLocationControlVictoryPoints(locationId: string) {
    const locationControlVictoryPoints = this.settingsService.getLocationControlVictoryPoints();
    if (locationId === this.imperialFiefLocationId) {
      return locationControlVictoryPoints + this.settingsService.getImperialFiefBonusVictoryPoints();
    }
    return locationControlVictoryPoints;
  }

  locationOwner$(locationId: string) {
    return this.ownedLocations$.pipe(
      map((data) => data.find((x) => x.locationId === locationId)),
      distinctUntilChanged(),
    );
  }

  setLocationOwner(locationId: string, playerId: number) {
    const ownedLocations = this.ownedLocations;
    const ownedLocationIndex = ownedLocations.findIndex((x) => x.locationId === locationId);
    if (ownedLocationIndex > -1) {
      const ownedLocation = ownedLocations[ownedLocationIndex];
      ownedLocations[ownedLocationIndex] = { ...ownedLocation, playerId, isShielded: false };
    } else {
      ownedLocations.push({ locationId, playerId, isShielded: false });
    }

    this.ownedLocationsSubject.next(ownedLocations);
  }

  setLocationIsShielded(locationId: string) {
    const ownedLocations = this.ownedLocations;
    const ownedLocationIndex = ownedLocations.findIndex((x) => x.locationId === locationId);
    if (ownedLocationIndex > -1) {
      const ownedLocation = ownedLocations[ownedLocationIndex];
      ownedLocations[ownedLocationIndex] = { ...ownedLocation, isShielded: true };
      this.ownedLocationsSubject.next(ownedLocations);
    }
  }

  resetLocationOwner(locationId: string) {
    const ownedLocations = this.ownedLocations;
    const ownedLocationIndex = ownedLocations.findIndex((x) => x.locationId === locationId);
    if (ownedLocationIndex > -1) {
      ownedLocations.splice(ownedLocationIndex, 1);
    }

    this.ownedLocationsSubject.next(ownedLocations);
  }

  setImperialFiefLocation(locationId: string) {
    this.imperialFiefLocationIdSubject.next(locationId);
  }

  resetLocationOwners() {
    this.ownedLocationsSubject.next([]);
    this.imperialFiefLocationIdSubject.next(undefined);
  }
}
