import { inject, Injectable } from '@angular/core';
import { cloneDeep } from 'lodash';
import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';
import { Effect, EffectRewardType, EffectType } from 'src/app/types';
import {
  LeaderCustomConversionChoice,
  StructuredChoiceEffectWithGameElement,
  StructuredConversionEffectWithGameElement,
} from 'src/app/types/turn-info';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';

export interface PlayerRewardChoice<T> {
  id: string;
  choice: T;
}

export interface PlayerRewardChoices {
  playerId: number;
  rewardChoices: PlayerRewardChoice<Effect>[];
  rewardsChoices: PlayerRewardChoice<Effect[]>[];
  conversionEffectChoices: PlayerRewardChoice<StructuredConversionEffectWithGameElement>[];
  leaderCustomConversionChoices: PlayerRewardChoice<LeaderCustomConversionChoice>[];
  eitherOrEffectChoices: PlayerRewardChoice<StructuredChoiceEffectWithGameElement>[];
  customChoices: PlayerRewardChoice<string>[];
  conflictChoice: PlayerRewardChoice<boolean> | undefined;
}

export type PlayerScoreType = keyof Omit<PlayerRewardChoices, 'playerId'>;

export type PlayerFactionScoreType = keyof Omit<PlayerRewardChoices, 'playerId' | 'victoryPoints'>;

export interface ImmediateEffect {
  id: string;
  playerId: number;
  choice: EffectType | 'conflict-pick';
  amount?: number;
}

/** Reward choices of human players that open a dialog and have to be resolved right away. */
export const immediateEffectTypes: EffectType[] = [
  'card-discard',
  'intrigue-trash',
  'faction-influence-up-choice',
  'faction-influence-up-twice-choice',
  'faction-influence-down-choice',
  'location-control-choice',
  'imperial-fief-choice',
  'card-return-to-hand',
  'agent-lift',
  'shield-choice',
  'board-space-block',
];

export function hasOpenImmediateEffects(playerRewardChoices: PlayerRewardChoices | undefined) {
  if (!playerRewardChoices) {
    return false;
  }

  return getOpenImmediateEffects(playerRewardChoices).length > 0;
}

export function getOpenImmediateEffects(playerRewardChoices: PlayerRewardChoices): ImmediateEffect[] {
  const openImmediateEffects: ImmediateEffect[] = playerRewardChoices.rewardChoices
    .filter((rewardChoice) => isImmediateEffectType(rewardChoice.choice.type))
    .map((rewardChoice) => ({
      id: rewardChoice.id,
      playerId: playerRewardChoices.playerId,
      choice: rewardChoice.choice.type,
      amount: rewardChoice.choice.amount,
    }));

  const conflictChoice = playerRewardChoices.conflictChoice;
  if (conflictChoice) {
    openImmediateEffects.push({ id: conflictChoice.id, playerId: playerRewardChoices.playerId, choice: 'conflict-pick' });
  }
  return openImmediateEffects;
}

export function isImmediateEffectType(effectType: EffectType) {
  return immediateEffectTypes.includes(effectType);
}

@Injectable({
  providedIn: 'root',
})
export class PlayerRewardChoicesService {
  private gameStatePersistenceService = inject(GameStatePersistenceService);

  private playersRewardChoicesSubject = new BehaviorSubject<PlayerRewardChoices[]>([]);
  playersRewardChoices$ = this.playersRewardChoicesSubject.asObservable().pipe(distinctUntilChanged());

  private playersRewardChoicesNeedingProcessingSubject = new BehaviorSubject<Map<number, string[]>>(
    new Map<number, string[]>(),
  );
  playersRewardChoicesNeedingProcessing$ = this.playersRewardChoicesNeedingProcessingSubject.asObservable();
  playerRewardChoicesNeedingProcessing$ = (playerId: number) =>
    this.playersRewardChoicesNeedingProcessing$.pipe(
      map((x) => x.get(playerId)),
      distinctUntilChanged(),
    );

  private playersRewardChoicesBeingProcessedSubject = new BehaviorSubject<Map<number, boolean>>(new Map<number, boolean>());
  playersRewardChoicesBeingProcessed$ = this.playersRewardChoicesBeingProcessedSubject.asObservable();

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('playerRewardChoices', this.playersRewardChoicesSubject, {
      scope: 'game',
    });

    this.gameStatePersistenceService.bindSubjectToStorage(
      'playerRewardChoicesNeedingProcessing',
      this.playersRewardChoicesNeedingProcessingSubject,
      {
        scope: 'game',
        toStorable: (choicesNeedingProcessing) => Array.from(choicesNeedingProcessing.entries()),
        fromStorable: (storedEntries: [number, string[]][]) => new Map<number, string[]>(storedEntries),
      },
    );
  }

  get playersRewardChoices() {
    return cloneDeep(this.playersRewardChoicesSubject.value);
  }

  get playersRewardChoicesBeingProcessed() {
    return cloneDeep(this.playersRewardChoicesBeingProcessedSubject.value);
  }

  get playersRewardChoicesNeedingProcessing() {
    return cloneDeep(this.playersRewardChoicesNeedingProcessingSubject.value);
  }

  resetPlayerRewardChoices() {
    this.playersRewardChoicesSubject.next([]);
    this.playersRewardChoicesNeedingProcessingSubject.next(new Map<number, string[]>());
    this.playersRewardChoicesBeingProcessedSubject.next(new Map<number, boolean>());
  }

  getPlayerRewardChoices(playerId: number) {
    return cloneDeep(this.playersRewardChoicesSubject.value.find((x) => x.playerId === playerId));
  }

  getPlayerRewardChoicesBeingProcessed(playerId: number) {
    return cloneDeep(this.playersRewardChoicesBeingProcessedSubject.value.get(playerId)) ?? false;
  }

  addPlayerRewardChoice(playerId: number, reward: Effect) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].rewardChoices.push({ id: id, choice: reward });
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.rewardChoices.push({ id: id, choice: reward });
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  addPlayerRewardsChoice(playerId: number, rewards: Effect[]) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].rewardsChoices.push({ id: id, choice: rewards });
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.rewardsChoices.push({ id: id, choice: rewards });
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  addPlayerCustomChoice(playerId: number, customChoice: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].customChoices.push({ id: id, choice: customChoice });
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.customChoices.push({ id: id, choice: customChoice });
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  addPlayerConversionChoice(playerId: number, conversionChoice: StructuredConversionEffectWithGameElement) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].conversionEffectChoices.push({ id: id, choice: conversionChoice });
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.conversionEffectChoices.push({ id: id, choice: conversionChoice });
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  addPlayerLeaderCustomConversionChoice(playerId: number, conversionChoice: LeaderCustomConversionChoice) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].leaderCustomConversionChoices.push({ id: id, choice: conversionChoice });
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.leaderCustomConversionChoices.push({ id: id, choice: conversionChoice });
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  addPlayerEitherOrChoice(playerId: number, choiceCoice: StructuredChoiceEffectWithGameElement) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].eitherOrEffectChoices.push({ id: id, choice: choiceCoice });
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.eitherOrEffectChoices.push({ id: id, choice: choiceCoice });
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  setPlayerConflictChoice(playerId: number, choice: boolean) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);
    const id = crypto.randomUUID();

    if (index > -1) {
      playerRewardChoices[index].conflictChoice = { id: id, choice };
      this.playersRewardChoicesSubject.next(playerRewardChoices);
    } else {
      const newPlayerRewardChoices = this.getInitialPlayerRewardChoices(playerId);
      newPlayerRewardChoices.conflictChoice = { id: id, choice };
      playerRewardChoices.push(newPlayerRewardChoices);

      this.playersRewardChoicesSubject.next(playerRewardChoices);
    }

    this.addPlayerChoiceNeedsProcessing(playerId, id);
  }

  removePlayerRewardChoice(playerId: number, id: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].rewardChoices = playerRewardChoices[index].rewardChoices.filter((x) => x.id !== id);
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  removePlayerRewardsChoice(playerId: number, id: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].rewardsChoices = playerRewardChoices[index].rewardsChoices.filter((x) => x.id !== id);
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  removePlayerCustomChoice(playerId: number, id: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].customChoices = playerRewardChoices[index].customChoices.filter((x) => x.id !== id);
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  removePlayerConversionChoice(playerId: number, id: string, exlusiveChoiceOfMultipleEffectsId?: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].conversionEffectChoices = playerRewardChoices[index].conversionEffectChoices.filter(
        (x) =>
          x.id !== id &&
          (exlusiveChoiceOfMultipleEffectsId
            ? x.choice.exlusiveChoiceOfMultipleEffectsId !== exlusiveChoiceOfMultipleEffectsId
            : true),
      );
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  removePlayerLeaderCustomConversionChoice(playerId: number, id: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].leaderCustomConversionChoices = playerRewardChoices[
        index
      ].leaderCustomConversionChoices.filter((x) => x.id !== id);
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  removePlayerEitherOrChoice(playerId: number, id: string, exlusiveChoiceOfMultipleEffectsId?: string) {
    const playerRewardChoices = this.playersRewardChoices;

    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].eitherOrEffectChoices = playerRewardChoices[index].eitherOrEffectChoices.filter(
        (x) =>
          x.id !== id &&
          (exlusiveChoiceOfMultipleEffectsId
            ? x.choice.exlusiveChoiceOfMultipleEffectsId !== exlusiveChoiceOfMultipleEffectsId
            : true),
      );
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  removePlayerConflictChoice(playerId: number, id: string) {
    const playerRewardChoices = this.playersRewardChoices;
    const index = playerRewardChoices.findIndex((x) => x.playerId === playerId);

    if (index > -1) {
      playerRewardChoices[index].conflictChoice = undefined;
      this.playersRewardChoicesSubject.next(playerRewardChoices);
      this.removePlayerChoiceNeedsProcessing(playerId, id);
    }
  }

  getPlayerRewardChoice(playerId: number, rewardType: EffectRewardType) {
    const playerRewardChoices = this.playersRewardChoices;
    const playerRewardChoice = playerRewardChoices.find((x) => x.playerId === playerId);

    if (playerRewardChoice) {
      return playerRewardChoice.rewardChoices.find((x) => x.choice.type === rewardType);
    } else {
      return undefined;
    }
  }

  setPlayerRewardChoiceProcessing(playerId: number, processing: boolean) {
    const playerRewardChoicesBeingProcessed = this.playersRewardChoicesBeingProcessed;
    playerRewardChoicesBeingProcessed.set(playerId, processing);

    this.playersRewardChoicesBeingProcessedSubject.next(playerRewardChoicesBeingProcessed);
  }

  private addPlayerChoiceNeedsProcessing(playerId: number, id: string) {
    const playersRewardChoicesNeedingProcessing = this.playersRewardChoicesNeedingProcessing;
    const playerEntry = playersRewardChoicesNeedingProcessing.get(playerId);

    if (playerEntry) {
      playersRewardChoicesNeedingProcessing.set(playerId, [...playerEntry, id]);
    } else {
      playersRewardChoicesNeedingProcessing.set(playerId, [id]);
    }

    this.playersRewardChoicesNeedingProcessingSubject.next(playersRewardChoicesNeedingProcessing);
  }

  removePlayerChoiceNeedsProcessing(playerId: number, id: string) {
    const playersRewardChoicesNeedingProcessing = this.playersRewardChoicesNeedingProcessing;
    const playerEntry = playersRewardChoicesNeedingProcessing.get(playerId);
    if (playerEntry) {
      playersRewardChoicesNeedingProcessing.set(
        playerId,
        playerEntry.filter((x) => x !== id),
      );
      this.playersRewardChoicesNeedingProcessingSubject.next(playersRewardChoicesNeedingProcessing);
    }
  }

  private getInitialPlayerRewardChoices(playerId: number): PlayerRewardChoices {
    return {
      playerId,
      rewardChoices: [],
      rewardsChoices: [],
      customChoices: [],
      conversionEffectChoices: [],
      leaderCustomConversionChoices: [],
      eitherOrEffectChoices: [],
      conflictChoice: undefined,
    };
  }
}
