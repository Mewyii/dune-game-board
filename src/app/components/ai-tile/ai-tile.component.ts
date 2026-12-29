import { ChangeDetectionStrategy, Component, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { aiPersonalities } from 'src/app/constants/ai';
import { AIPlayer, AIPlayersService } from 'src/app/services/ai/ai-players.service';
import { AIManager } from 'src/app/services/ai/ai.manager';
import { GameManager } from 'src/app/services/game-manager.service';
import { TranslateService } from 'src/app/services/translate-service';
import { Player } from 'src/app/types/player';

type RgbColor = [red: number, green: number, blue: number];

const intenseGreen: RgbColor = [46, 139, 62];
const neutralGray: RgbColor = [74, 74, 74];
const slightRed: RgbColor = [122, 74, 74];
const intenseRed: RgbColor = [183, 28, 28];
const fullGreenValue = 8.5;
const neutralValue = 5;
const slightRedValue = 1.5;

@Component({
  selector: 'dune-ai-tile',
  templateUrl: './ai-tile.component.html',
  styleUrls: ['./ai-tile.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AITileComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  private gameManager = inject(GameManager);
  private aiManager = inject(AIManager);
  private aIPlayersService = inject(AIPlayersService);

  @Input() showDetails = false;

  activeAIPlayerId: number = 0;
  activePlayer: Player | undefined;
  activeAIPlayer: AIPlayer | undefined;

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    const activeAIPlayerIdSub = this.aIPlayersService.activeAIPlayerId$.subscribe((playerId) => {
      this.activeAIPlayerId = playerId;
      this.activeAIPlayer = this.aIPlayersService.getAIPlayer(playerId);
    });

    const aiPlayersSub = this.aIPlayersService.aiPlayers$.subscribe((aiPlayers) => {
      this.activeAIPlayer = aiPlayers.find((x) => x.playerId === this.activePlayer?.id);
    });

    const activePlayerSub = this.gameManager.activePlayer$.subscribe((activePlayer) => {
      this.activePlayer = activePlayer;
    });

    this.subscriptions.push(activeAIPlayerIdSub, aiPlayersSub, activePlayerSub);
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  getFieldBackgroundColor(value: number): string {
    if (value >= fullGreenValue) {
      return toCssRgb(intenseGreen);
    }

    if (value >= neutralValue) {
      const greenShare = (value - neutralValue) / (fullGreenValue - neutralValue);
      return toCssRgb(mixRgb(neutralGray, intenseGreen, greenShare));
    }

    if (value >= slightRedValue) {
      const redShare = (value - slightRedValue) / (neutralValue - slightRedValue);
      return toCssRgb(mixRgb(slightRed, neutralGray, redShare));
    }

    return toCssRgb(intenseRed);
  }

  onChangeFieldAccessClicked(canAccessBlockedFields: boolean) {
    if (!this.activePlayer) {
      return;
    }

    this.aIPlayersService.setAccessToBlockedFieldsForPlayer(this.activeAIPlayerId, canAccessBlockedFields);

    this.aiManager.setPreferredFieldsForAIPlayer(this.activeAIPlayerId);
  }

  onSetNextAIPersonalityClicked() {
    if (!this.activePlayer || !this.activeAIPlayer) {
      return;
    }

    const personalityName = this.activeAIPlayer.name;
    const keys = Object.keys(aiPersonalities);
    const nextIndex = keys.indexOf(personalityName) + 1;
    if (nextIndex < keys.length) {
      const nextPersonalityName = keys[nextIndex];

      const personality = (aiPersonalities as any)[nextPersonalityName];

      this.aIPlayersService.setAIPersonalityToPlayer(this.activeAIPlayerId, nextPersonalityName, personality);
      this.aiManager.setPreferredFieldsForAIPlayer(this.activeAIPlayerId);
    }
  }

  onSetPreviousAIPersonalityClicked() {
    if (!this.activePlayer || !this.activeAIPlayer) {
      return;
    }

    const personalityName = this.activeAIPlayer.name;
    const keys = Object.keys(aiPersonalities);
    const previousIndex = keys.indexOf(personalityName) - 1;
    if (previousIndex >= 0) {
      const previousPersonalityName = keys[previousIndex];

      const personality = (aiPersonalities as any)[previousPersonalityName];

      this.aIPlayersService.setAIPersonalityToPlayer(this.activeAIPlayerId, previousPersonalityName, personality);
      this.aiManager.setPreferredFieldsForAIPlayer(this.activeAIPlayerId);
    }
  }
}

function mixRgb(from: RgbColor, to: RgbColor, share: number): RgbColor {
  const clampedShare = Math.min(Math.max(share, 0), 1);
  return [
    from[0] + (to[0] - from[0]) * clampedShare,
    from[1] + (to[1] - from[1]) * clampedShare,
    from[2] + (to[2] - from[2]) * clampedShare,
  ];
}

function toCssRgb([red, green, blue]: RgbColor): string {
  return `rgb(${Math.round(red)}, ${Math.round(green)}, ${Math.round(blue)})`;
}
