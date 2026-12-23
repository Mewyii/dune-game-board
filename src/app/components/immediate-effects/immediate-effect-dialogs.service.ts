import { Injectable, inject } from '@angular/core';
import { LocaleType } from 'src/app/locales';
import { LeadersService } from 'src/app/services/leaders.service';
import { ImmediateEffect } from 'src/app/services/player-reward-choices.service';
import { TranslateService } from 'src/app/services/translate-service';
import { BoardEffectDialogsService } from './board-effect-dialogs.service';
import { CardEffectDialogsService } from './card-effect-dialogs.service';
import { ImmediateEffectDialog, ImmediateEffectDialogMode } from './immediate-effect-dialog';

const effectTitleTranslationKeys: Partial<Record<ImmediateEffect['choice'], LocaleType>> = {
  'card-discard': 'commonEffectCardDiscard',
  'card-return-to-hand': 'commonEffectCardChoice',
  'card-trash': 'commonEffectCardTrash',
  'card-trash-from-hand': 'commonEffectCardTrash',
  'card-trash-in-play': 'commonEffectCardTrash',
  'intrigue-trash': 'commonEffectIntrigueTrash',
  'faction-influence-up-choice': 'commonEffectFactionInfluenceIncrease',
  'faction-influence-up-twice-choice': 'commonEffectFactionInfluenceIncrease',
  'faction-influence-down-choice': 'commonEffectFactionInfluenceDecrease',
  'conflict-pick': 'commonEffectConflictChoice',
  'location-control-choice': 'commonEffectLocationChoice',
  'imperial-fief-choice': 'commonEffectImperialFiefChoice',
  'shield-choice': 'commonEffectLocationChoice',
  'agent-lift': 'commonEffectLocationChoice',
  'board-space-block': 'commonEffectLocationChoice',
};

@Injectable({
  providedIn: 'root',
})
export class ImmediateEffectDialogsService {
  private t = inject(TranslateService);
  private leadersService = inject(LeadersService);
  private cardEffectDialogsService = inject(CardEffectDialogsService);
  private boardEffectDialogsService = inject(BoardEffectDialogsService);

  /** Returns undefined if the player has nothing to choose from, so the effect can be skipped. */
  createImmediateEffectDialog(effect: ImmediateEffect, mode: ImmediateEffectDialogMode): ImmediateEffectDialog | undefined {
    const request = { effect, title: this.getImmediateEffectTitle(effect), mode };
    return (
      this.cardEffectDialogsService.createCardEffectDialog(request) ??
      this.boardEffectDialogsService.createBoardEffectDialog(request)
    );
  }

  getImmediateEffectTitle(effect: ImmediateEffect) {
    const translationKey = effectTitleTranslationKeys[effect.choice];
    const effectName = translationKey ? this.t.translate(translationKey) : effect.choice;

    const leaderName = this.leadersService.getPlayerLeaderName(effect.playerId);
    if (!leaderName) {
      return effectName;
    }
    return `${this.t.translateLS(leaderName)}: ${effectName}`;
  }
}
