import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { splitFieldByRewardChoices } from 'src/app/helpers/ai';
import { isActiveFactionType } from 'src/app/helpers/faction-types';
import { BoardSpacesService } from 'src/app/services/board-spaces.service';
import { ActionField, Effect, FactionType } from 'src/app/types';
import {
  COMBAT_FIELD_DREADNOUGHT_VALUE_FACTOR,
  COMBAT_FIELD_TROOP_VALUE_FACTOR,
  FACTION_INFLUENCE_VALUE,
  NEUTRAL_REWARD_VALUES,
} from './neutral-reward-values';

interface FieldValue {
  fieldId: string;
  value: number;
  ownerRewardValuePerRound?: number;
  requiredInfluence?: FactionType;
  minPlayerCount?: number;
}

@Component({
  selector: 'dune-board-evaluation',
  templateUrl: './board-evaluation.component.html',
  styleUrls: ['./board-evaluation.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class BoardEvaluationComponent implements OnInit, OnDestroy {
  boardSpacesService = inject(BoardSpacesService);

  public fieldValues: FieldValue[] = [];

  private boardSpacesSubscription: Subscription | undefined;

  ngOnInit(): void {
    this.boardSpacesSubscription = this.boardSpacesService.boardSpaces$.subscribe((boardSpaces) => {
      this.fieldValues = boardSpaces.map((boardSpace) => this.getFieldValue(boardSpace));
      this.fieldValues.sort((a, b) => b.value - a.value);
    });
  }

  ngOnDestroy(): void {
    this.boardSpacesSubscription?.unsubscribe();
  }

  private getFieldValue(field: ActionField): FieldValue {
    const fieldOptionValues = splitFieldByRewardChoices(field).map((fieldOption) => this.getFieldOptionValue(fieldOption));

    return {
      fieldId: field.title.en,
      value: Math.max(...fieldOptionValues),
      ownerRewardValuePerRound: field.ownerReward ? this.getRewardValue(field.ownerReward, false) : undefined,
      requiredInfluence: field.requiresInfluence?.type,
      minPlayerCount: field.activeForPlayerCount,
    };
  }

  private getFieldOptionValue(fieldOption: ActionField) {
    const isCombatField = fieldOption.rewards.some((reward) => reward.type === 'combat');
    const rewardsValue = this.getRewardsValue(fieldOption.rewards, isCombatField);
    const costsValue = this.getRewardsValue(fieldOption.costs ?? [], false);
    const factionInfluenceValue = isActiveFactionType(fieldOption.actionType) ? FACTION_INFLUENCE_VALUE : 0;

    return rewardsValue - costsValue + factionInfluenceValue;
  }

  private getRewardsValue(rewards: Effect[], isCombatField: boolean) {
    return rewards.reduce((sum, reward) => sum + this.getRewardValue(reward, isCombatField), 0);
  }

  private getRewardValue(reward: Effect, isCombatField: boolean) {
    const baseValue = NEUTRAL_REWARD_VALUES[reward.type] ?? 0;

    // The amount of a council seat is its persuasion per round, not the number of seats.
    const isCouncilSeat = reward.type === 'council-seat-small' || reward.type === 'council-seat-large';
    const amount = isCouncilSeat ? 1 : (reward.amount ?? 1);

    if (isCombatField && reward.type === 'troop') {
      return baseValue * amount * COMBAT_FIELD_TROOP_VALUE_FACTOR;
    }
    if (isCombatField && reward.type === 'dreadnought') {
      return baseValue * amount * COMBAT_FIELD_DREADNOUGHT_VALUE_FACTOR;
    }
    return baseValue * amount;
  }
}
