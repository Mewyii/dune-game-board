import { inject, Injectable } from '@angular/core';
import { cloneDeep } from 'lodash';
import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';
import { ActionType, FactionInfluenceReward, FactionType, LanguageType } from 'src/app/types';
import { Conflict } from 'src/app/types/conflict';
import { AI, AppMode, boardSettings, GameContent, Settings } from '../constants/board-settings';
import { gameContentCustomBeginner, gameContentCustomExpert } from '../constants/game-content';
import { aiCustomBeginner } from '../constants/game-content/custom-beginner/ai';
import { aiCustomExpert } from '../constants/game-content/custom-expert/ai';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private gameStatePersistenceService = inject(GameStatePersistenceService);

  private AIs = [aiCustomBeginner, aiCustomExpert];
  private AISubject = new BehaviorSubject<AI>(aiCustomExpert);
  AI$ = this.AISubject.asObservable();

  private gameContentsSubject = new BehaviorSubject<GameContent[]>([gameContentCustomBeginner, gameContentCustomExpert]);
  gameContents$ = this.gameContentsSubject.asObservable();

  factionInfluenceRewards: { factionId: FactionType; rewards: FactionInfluenceReward }[] = [];

  private settingsSubject = new BehaviorSubject<Settings>(boardSettings);
  private settings$ = this.settingsSubject.asObservable();
  gameContent$ = this.settings$.pipe(
    map((x) => x.gameContent),
    distinctUntilChanged(),
  );
  mode$ = this.settings$.pipe(
    map((x) => x.mode),
    distinctUntilChanged(),
  );
  language$ = this.settings$.pipe(
    map((x) => x.language),
    distinctUntilChanged(),
  );
  eventsEnabled$ = this.settings$.pipe(
    map((x) => x.eventsEnabled),
    distinctUntilChanged(),
  );
  autoplayMusic$ = this.settings$.pipe(
    map((x) => x.autoplayMusic),
    distinctUntilChanged(),
  );

  // Display preference of this device only, so it must not be part of the synchronized host settings.
  private isColorblindModeActiveSubject = new BehaviorSubject<boolean>(false);
  isColorblindModeActive$ = this.isColorblindModeActiveSubject.asObservable();

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('gameContents', this.gameContentsSubject, {
      scope: 'host-setup',
    });
    this.gameStatePersistenceService.bindSubjectToStorage('settings', this.settingsSubject, { scope: 'host-setup' });
    this.gameStatePersistenceService.bindSubjectToStorage('isColorblindModeActive', this.isColorblindModeActiveSubject, {
      scope: 'local',
    });

    this.settings$.subscribe((settings) => {
      this.setFields();
      this.selectAIForGameContent(settings.gameContent);
    });
  }

  private get settings() {
    return cloneDeep(this.settingsSubject.value);
  }

  get gameContent() {
    return cloneDeep(this.settingsSubject.value.gameContent);
  }

  get ai() {
    return cloneDeep(this.AISubject.value);
  }

  get mode() {
    return cloneDeep(this.settingsSubject.value.mode);
  }

  get language() {
    return cloneDeep(this.settingsSubject.value.language);
  }

  get eventsEnabled() {
    return cloneDeep(this.settingsSubject.value.eventsEnabled);
  }

  get isColorblindModeActive() {
    return this.isColorblindModeActiveSubject.value;
  }

  get locations() {
    return cloneDeep(this.settingsSubject.value.gameContent.locations);
  }

  getFactionName(factionType: FactionType) {
    return cloneDeep(this.settingsSubject.value.gameContent.factions.find((x) => x.type === factionType)?.title);
  }

  getFactionColor(factionType: FactionType) {
    return cloneDeep(this.settingsSubject.value.gameContent.factions.find((x) => x.type === factionType)?.primaryColor);
  }

  getFactionSecondaryColor(factionType: FactionType) {
    return cloneDeep(this.settingsSubject.value.gameContent.factions.find((x) => x.type === factionType)?.secondaryColor);
  }

  getBoardSpaceColor(actionType: ActionType) {
    const locationColor = this.settingsSubject.value.gameContent.locations.find(
      (x) => x.actionField.actionType === actionType,
    )?.color;

    const factionColor = this.settingsSubject.value.gameContent.factions.find((x) => x.type === actionType)?.primaryColor;

    if (locationColor) {
      return cloneDeep(locationColor);
    } else {
      return cloneDeep(factionColor);
    }
  }

  getConflicts() {
    return cloneDeep(this.settingsSubject.value.gameContent.conflicts);
  }

  setConflicts(conflicts: Conflict[]) {
    const updatedGameContent = { ...this.settings.gameContent, conflicts: cloneDeep(conflicts) };
    const gameContents = [...this.gameContentsSubject.value];
    const gameContentIndex = gameContents.findIndex((x) => x.name === updatedGameContent.name);

    if (gameContentIndex > -1) {
      gameContents[gameContentIndex] = updatedGameContent;
      this.gameContentsSubject.next(gameContents);
    }

    this.settingsSubject.next({ ...this.settings, gameContent: updatedGameContent });
  }

  getConflictCardsPerLevel() {
    return cloneDeep(this.settingsSubject.value.gameContent.conflictCardsPerLevel);
  }

  getConflictsMode() {
    return cloneDeep(this.settingsSubject.value.gameContent.conflictsMode);
  }

  getStartingResources() {
    return cloneDeep(this.settingsSubject.value.gameContent.startingResources);
  }

  getTroopStrength() {
    return cloneDeep(this.settingsSubject.value.gameContent.troopCombatStrength);
  }

  getDreadnoughtStrength() {
    return cloneDeep(this.settingsSubject.value.gameContent.dreadnoughtCombatStrength);
  }

  getMaxPlayerDreadnoughtCount() {
    return cloneDeep(this.settingsSubject.value.gameContent.maxPlayerDreadnoughtCount);
  }

  getMaxPlayerIntrigueCount() {
    return cloneDeep(this.settingsSubject.value.gameContent.maxPlayerIntrigueCount);
  }

  getOwnedLocationDefendingTroops() {
    return cloneDeep(this.settingsSubject.value.gameContent.ownedLocationDefendingTroops ?? 0);
  }

  getShieldedLocationDefendingTroops() {
    return cloneDeep(this.settingsSubject.value.gameContent.shieldedLocationDefendingTroops ?? 0);
  }

  getLocationControlVictoryPoints() {
    return this.settingsSubject.value.gameContent.locationControlVictoryPoints ?? 1;
  }

  getImperialFiefLocationIds() {
    return cloneDeep(this.settingsSubject.value.gameContent.imperialFiefLocationIds ?? []);
  }

  getImperialFiefBonusVictoryPoints() {
    return this.settingsSubject.value.gameContent.imperialFiefBonusVictoryPoints ?? 0;
  }

  getCombatMaxDeployableUnits() {
    return cloneDeep(this.settingsSubject.value.gameContent.combatMaxDeployableUnits);
  }

  getUseTechtiles() {
    return cloneDeep(this.settingsSubject.value.gameContent.useTechTiles);
  }

  getTechReplacementConversion() {
    return cloneDeep(this.settingsSubject.value.gameContent.techReplacementConversion);
  }

  getUseDreadnoughts() {
    return cloneDeep(this.settingsSubject.value.gameContent.useDreadnoughts);
  }

  getFactions() {
    return cloneDeep(this.settingsSubject.value.gameContent.factions);
  }

  getVictoryPointsBoni() {
    return cloneDeep(this.settingsSubject.value.gameContent.victoryPointBoni);
  }

  getFinaleTriggerForPlayerCount(playerCount: number) {
    return this.settingsSubject.value.gameContent.finaleTrigger
      .filter((trigger) => trigger.playerCount <= playerCount)
      .sort((a, b) => a.playerCount - b.playerCount)
      .pop()?.trigger;
  }

  getRecruitmentCardAmount() {
    return cloneDeep(this.settingsSubject.value.gameContent.recruitmentCardAmount);
  }

  getFactionInfluenceMaxScore() {
    return cloneDeep(this.settingsSubject.value.gameContent.factionInfluenceMaxScore);
  }

  getFactionInfluenceAllianceTreshold() {
    return cloneDeep(this.settingsSubject.value.gameContent.factionInfluenceAllianceTreshold);
  }

  getImperiumRowCards() {
    return cloneDeep(this.settingsSubject.value.gameContent.imperiumRowCards);
  }

  getMaxPlayers() {
    return cloneDeep(this.settingsSubject.value.gameContent.maxPlayers);
  }

  getCustomCards() {
    return cloneDeep(this.settingsSubject.value.gameContent.customCards);
  }

  getCardAcquiringRuleFoldspace() {
    return cloneDeep(this.settingsSubject.value.gameContent.cardAcquiringRules.foldspace);
  }
  getCardAcquiringRuleImperiumRow() {
    return cloneDeep(this.settingsSubject.value.gameContent.cardAcquiringRules.imperiumRow);
  }
  getCardAcquiringRuleLimited() {
    return cloneDeep(this.settingsSubject.value.gameContent.cardAcquiringRules.limited);
  }
  getCardAcquiringRuleUnlimited() {
    return cloneDeep(this.settingsSubject.value.gameContent.cardAcquiringRules.unlimited);
  }
  getChurnRowCards() {
    return cloneDeep(this.settingsSubject.value.gameContent.churnRowCards);
  }

  setFields(players = 0) {
    const gameContent = this.gameContent;
    this.factionInfluenceRewards = gameContent.factions
      .filter((x) => x.influenceRewards)
      .map((x) => ({ factionId: x.type, rewards: x.influenceRewards! }));
  }

  changeLanguage(lang: LanguageType) {
    this.settingsSubject.next({ ...this.settings, language: lang });
  }

  setAutoplayMusic(autoplayMusic: boolean) {
    this.settingsSubject.next({ ...this.settings, autoplayMusic });
  }

  setGameContent(name: string) {
    const gameContent = this.gameContentsSubject.value.find((x) => x.name === name);
    if (gameContent) {
      this.settingsSubject.next({ ...this.settings, gameContent });
    }
  }

  setCustomGameContent(gameContent: GameContent) {
    gameContent.name = 'custom';

    const gameContents = this.gameContentsSubject.value;
    const index = gameContents.findIndex((x) => x.name === gameContent.name);
    if (index < 0) {
      this.gameContentsSubject.next([...gameContents, gameContent]);
    } else {
      gameContents[index] = gameContent;
      this.gameContentsSubject.next(gameContents);
    }
    this.setGameContent(gameContent.name);
  }

  enableEvents(value: boolean) {
    this.settingsSubject.next({ ...this.settings, eventsEnabled: value });
  }

  setMode(mode: AppMode) {
    this.settingsSubject.next({ ...this.settings, mode });
  }

  setColorblindModeActive(isActive: boolean) {
    this.isColorblindModeActiveSubject.next(isActive);
  }

  private selectAIForGameContent(gameContent: GameContent) {
    const ai = this.AIs.find((x) => x.name === gameContent.aiName) ?? aiCustomExpert;
    if (ai !== this.AISubject.value) {
      this.AISubject.next(ai);
    }
  }
}
