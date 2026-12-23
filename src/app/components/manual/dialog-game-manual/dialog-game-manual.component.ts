import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { getFlatConversionEffects } from 'src/app/helpers/rewards';
import { CardConfiguratorService } from 'src/app/services/configurators/card-configurator.service';
import { IntrigueConfiguratorService } from 'src/app/services/configurators/intrigue-configurator.service';
import { LeaderConfiguratorService } from 'src/app/services/configurators/leader.service';
import { TechTileConfiguratorService } from 'src/app/services/configurators/tech-tile-configurator.service';
import { SettingsService } from 'src/app/services/settings.service';
import { TranslateService } from 'src/app/services/translate-service';
import { LanguageString } from 'src/app/types';
import { createManualChapters } from '../content/manual-chapters';
import { ManualChapter, ManualGameValues } from '../types';

const startingAgents = 2;
const cardsDrawnPerRound = 5;
const minPlayerCount = 2;
const exampleFactionType = 'fremen';
const exampleLocationTitle = 'Arrakeen';

@Component({
  selector: 'dune-dialog-game-manual',
  templateUrl: './dialog-game-manual.component.html',
  styleUrl: './dialog-game-manual.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class DialogGameManualComponent {
  t = inject(TranslateService);
  dialogRef = inject<MatDialogRef<DialogGameManualComponent>>(MatDialogRef);
  settingsService = inject(SettingsService);
  private cardConfiguratorService = inject(CardConfiguratorService);
  private intrigueConfiguratorService = inject(IntrigueConfiguratorService);
  private techTileConfiguratorService = inject(TechTileConfiguratorService);
  private leaderConfiguratorService = inject(LeaderConfiguratorService);

  chapters: ManualChapter[] = createManualChapters(this.getManualGameValues());

  exampleImperiumCard = this.cardConfiguratorService.imperiumCards.find(
    (card) =>
      card.faction &&
      card.persuasionCosts &&
      card.fieldAccess?.length &&
      card.agentEffects?.length &&
      card.revealEffects?.length,
  );
  exampleIntrigue = this.intrigueConfiguratorService.intrigues.find((intrigue) => intrigue.type === 'combined');
  exampleTechTile = this.techTileConfiguratorService.techTiles[0];
  exampleLeader = this.leaderConfiguratorService.leaders[0];
  exampleFaction = this.settingsService.getFactions().find((faction) => faction.type === exampleFactionType);
  exampleBoardSpace = this.exampleFaction?.actionFields[0];
  exampleLocation =
    this.settingsService.locations.find((location) => location.actionField.title.en === exampleLocationTitle) ??
    this.settingsService.locations[0];
  exampleConflict =
    this.settingsService.getConflicts().find((conflict) => conflict.boardSpaceId) ?? this.settingsService.getConflicts()[0];
  techReplacementEffects = getFlatConversionEffects(this.settingsService.getTechReplacementConversion());

  onClose() {
    this.dialogRef.close();
  }

  private getManualGameValues(): ManualGameValues {
    return {
      finaleTriggers: this.getFinaleTriggersDescription(),
      cardsDrawnPerRound,
      startingAgents,
      troopStrength: this.settingsService.getTroopStrength(),
      dreadnoughtStrength: this.settingsService.getDreadnoughtStrength(),
      maxDreadnoughts: this.settingsService.getMaxPlayerDreadnoughtCount(),
      maxIntrigues: this.settingsService.getMaxPlayerIntrigueCount(),
      maxDeployableUnits: this.settingsService.getCombatMaxDeployableUnits(),
      ownedLocationDefendingTroops: this.settingsService.getOwnedLocationDefendingTroops(),
      shieldedLocationDefendingTroops: this.settingsService.getShieldedLocationDefendingTroops(),
      locationVictoryPoints: this.settingsService.getLocationControlVictoryPoints(),
      imperialFiefLocations: this.settingsService.getImperialFiefLocationIds().join(' / '),
      imperialFiefBonusVictoryPoints: this.settingsService.getImperialFiefBonusVictoryPoints(),
      allianceThreshold: this.settingsService.getFactionInfluenceAllianceTreshold(),
      maxInfluence: this.settingsService.getFactionInfluenceMaxScore(),
      imperiumRowCards: this.settingsService.getImperiumRowCards(),
      recruitmentCardAmount: this.settingsService.getRecruitmentCardAmount(),
      victoryPointBonusScores:
        this.settingsService
          .getVictoryPointsBoni()
          ?.map((bonus) => bonus.score)
          .join(', ') ?? '',
      useTechTiles: this.settingsService.getUseTechtiles(),
      useDreadnoughts: this.settingsService.getUseDreadnoughts(),
      eventsEnabled: this.settingsService.eventsEnabled,
    };
  }

  private getFinaleTriggersDescription(): LanguageString {
    const triggerGroups: { minPlayers: number; maxPlayers: number; trigger: number }[] = [];
    for (let playerCount = minPlayerCount; playerCount <= this.settingsService.getMaxPlayers(); playerCount++) {
      const trigger = this.settingsService.getFinaleTriggerForPlayerCount(playerCount) ?? 0;
      const lastGroup = triggerGroups[triggerGroups.length - 1];
      if (lastGroup && lastGroup.trigger === trigger) {
        lastGroup.maxPlayers = playerCount;
      } else {
        triggerGroups.push({ minPlayers: playerCount, maxPlayers: playerCount, trigger });
      }
    }

    const groupDescriptions = triggerGroups.map((group) => {
      const playerRange =
        group.minPlayers === group.maxPlayers ? `${group.minPlayers}` : `${group.minPlayers}–${group.maxPlayers}`;
      return {
        de: `${group.trigger} {resource:victory-point} bei ${playerRange} Spielern`,
        en: `${group.trigger} {resource:victory-point} with ${playerRange} players`,
      };
    });

    return {
      de: groupDescriptions.map((description) => description.de).join(', '),
      en: groupDescriptions.map((description) => description.en).join(', '),
    };
  }
}
