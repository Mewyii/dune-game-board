import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';

import { Subscription, combineLatest } from 'rxjs';
import { isStructuredConversionEffect } from 'src/app/helpers/rewards';
import { getDeployableUnitsOfTypeAmount } from 'src/app/helpers/turn-infos';
import { EffectsService } from 'src/app/services/game-effects.service';
import { GameManager } from 'src/app/services/game-manager.service';
import { PlayerActionLog } from 'src/app/services/log.service';
import { GameSessionService } from 'src/app/services/persistence/game-session.service';
import {
  isImmediateEffectType,
  PlayerRewardChoice,
  PlayerRewardChoices,
  PlayerRewardChoicesService,
} from 'src/app/services/player-reward-choices.service';
import { TurnInfoService } from 'src/app/services/player-turn-info.service';
import { TranslateService } from 'src/app/services/translate-service';
import { MinimizableDialogsService, MinimizedDialog } from '../immediate-effects/minimizable-dialogs.service';
import { Effect, StructuredConversionEffect, StructuredRewardEffect } from 'src/app/types';
import { Player } from 'src/app/types/player';
import {
  LeaderCustomConversionChoice,
  StructuredChoiceEffectWithGameElement,
  StructuredConversionEffectWithGameElement,
} from 'src/app/types/turn-info';

@Component({
  selector: 'dune-player-reward-choices',
  templateUrl: './player-reward-choices.component.html',
  styleUrl: './player-reward-choices.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class PlayerRewardChoicesComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  private gameManager = inject(GameManager);
  private playerRewardChoicesService = inject(PlayerRewardChoicesService);
  private turnInfoService = inject(TurnInfoService);
  private effectsService = inject(EffectsService);
  private minimizableDialogsService = inject(MinimizableDialogsService);
  private gameSessionService = inject(GameSessionService);

  minimizedDialogs$ = this.minimizableDialogsService.minimizedDialogs$;

  activePlayerId: number = 0;
  activePlayer: Player | undefined;
  playerRewardChoices: PlayerRewardChoices | undefined;
  rewardChoicesWithoutDialog: PlayerRewardChoice<Effect>[] = [];
  isActivePlayerDecidedHere = true;
  playerActionLog: PlayerActionLog[] = [];
  deployableUnits = 0;
  deployableTroops = 0;
  deployableDreadnoughts = 0;

  activeEffectId = '';

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    const activePlayerSub = this.gameManager.activePlayer$.subscribe((activePlayer) => {
      this.activeEffectId = '';

      this.activePlayerId = activePlayer?.id ?? 0;
      this.activePlayer = activePlayer;
      this.updateActivePlayerRewardChoices(this.playerRewardChoicesService.playersRewardChoices);
    });

    const playersRewardChoicesSub = this.playerRewardChoicesService.playersRewardChoices$.subscribe(
      (playersRewardChoices) => {
        this.updateActivePlayerRewardChoices(playersRewardChoices);
      },
    );

    const activePlayerDecisionSub = combineLatest([
      this.gameManager.activePlayerId$,
      this.gameSessionService.activeSession$,
      this.gameSessionService.seats$,
    ]).subscribe(([activePlayerId]) => {
      this.isActivePlayerDecidedHere = this.gameSessionService.isPlayerDecidedOnThisDevice(activePlayerId);
    });

    const turnInfosSub = this.turnInfoService.turnInfos$.subscribe(() => {
      const playerTurnInfos = this.turnInfoService.getPlayerTurnInfos(this.activePlayerId);
      if (playerTurnInfos) {
        this.deployableUnits = playerTurnInfos.deployableUnits - playerTurnInfos.deployedUnits;
        this.deployableTroops = getDeployableUnitsOfTypeAmount(playerTurnInfos, 'troop');
        this.deployableDreadnoughts = getDeployableUnitsOfTypeAmount(playerTurnInfos, 'dreadnought');
      } else {
        this.deployableUnits = 0;
        this.deployableTroops = 0;
        this.deployableDreadnoughts = 0;
      }
    });

    this.subscriptions.push(activePlayerSub, playersRewardChoicesSub, activePlayerDecisionSub, turnInfosSub);
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  private updateActivePlayerRewardChoices(playersRewardChoices: PlayerRewardChoices[]) {
    this.playerRewardChoices = playersRewardChoices.find((x) => x.playerId === this.activePlayerId);
    // Immediate effects are resolved via dialogs, which are listed as minimized dialogs instead.
    this.rewardChoicesWithoutDialog =
      this.playerRewardChoices?.rewardChoices.filter((rewardChoice) => !isImmediateEffectType(rewardChoice.choice.type)) ??
      [];
  }

  onMinimizedDialogClicked(minimizedDialog: MinimizedDialog) {
    this.minimizableDialogsService.restore(minimizedDialog.id);
  }

  onRewardChoiceClicked(id: string) {
    this.playerRewardChoicesService.removePlayerRewardChoice(this.activePlayerId, id);
  }

  onRewardsChoiceClicked(id: string) {
    this.playerRewardChoicesService.removePlayerRewardsChoice(this.activePlayerId, id);
  }

  onCustomChoiceClicked(id: string) {
    this.playerRewardChoicesService.removePlayerCustomChoice(this.activePlayerId, id);
  }

  setEffectActive(id: string) {
    if (this.activeEffectId !== id) {
      this.activeEffectId = id;
    } else {
      this.activeEffectId = '';
    }
  }

  onOptionEffectRightClicked(effect: PlayerRewardChoice<StructuredChoiceEffectWithGameElement>) {
    const optionSuccessFull = this.gameManager.resolveEffectChoice(this.activePlayerId, effect.choice, 'right');
    if (optionSuccessFull) {
      this.playerRewardChoicesService.removePlayerEitherOrChoice(
        this.activePlayerId,
        effect.id,
        effect.choice.exlusiveChoiceOfMultipleEffectsId,
      );
    }
  }

  onOptionEffectLeftClicked(effect: PlayerRewardChoice<StructuredChoiceEffectWithGameElement>) {
    const optionSuccessFull = this.gameManager.resolveEffectChoice(this.activePlayerId, effect.choice, 'left');
    if (optionSuccessFull) {
      this.playerRewardChoicesService.removePlayerEitherOrChoice(
        this.activePlayerId,
        effect.id,
        effect.choice.exlusiveChoiceOfMultipleEffectsId,
      );
    }
  }

  onConvertEffectClicked(effect: PlayerRewardChoice<StructuredConversionEffectWithGameElement>) {
    const conversionSuccessFull = this.gameManager.resolveEffectConversionIfPossible(this.activePlayerId, effect.choice);
    if (conversionSuccessFull) {
      this.playerRewardChoicesService.removePlayerConversionChoice(
        this.activePlayerId,
        effect.id,
        effect.choice.exlusiveChoiceOfMultipleEffectsId,
      );
    }
  }

  onDenyConversionClicked(id: string) {
    this.playerRewardChoicesService.removePlayerConversionChoice(this.activePlayerId, id);
  }

  onConvertLeaderCustomConversionClicked(conversion: PlayerRewardChoice<LeaderCustomConversionChoice>) {
    const conversionSuccessFull = this.gameManager.resolveLeaderCustomConversionIfPossible(
      this.activePlayerId,
      conversion.choice,
    );
    if (conversionSuccessFull) {
      this.playerRewardChoicesService.removePlayerLeaderCustomConversionChoice(this.activePlayerId, conversion.id);
    }
  }

  onDenyLeaderCustomConversionClicked(id: string) {
    this.playerRewardChoicesService.removePlayerLeaderCustomConversionChoice(this.activePlayerId, id);
  }

  onDeployTroopsClicked(amount: number) {
    this.effectsService.addUnitsToCombatIfPossible(this.activePlayerId, 'troop', amount);
  }

  onDeployDreadnoughtsClicked(amount: number) {
    this.effectsService.addUnitsToCombatIfPossible(this.activePlayerId, 'dreadnought', amount);
  }

  public isStructuredConversionEffect(effect: StructuredConversionEffect | StructuredRewardEffect) {
    return isStructuredConversionEffect(effect);
  }
}
