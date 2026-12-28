import { inject, Injectable } from '@angular/core';
import { cloneDeep } from 'lodash';
import { BehaviorSubject } from 'rxjs';
import { ActionField, EffectRewardType } from 'src/app/types';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';

export interface FieldLog {
  fieldId: string;
  visitedAmount: number;
}

interface LogBase {
  playerId: number;
  roundNumber?: number;
}

export interface playerRewardGainLog extends LogBase {
  type: 'reward-gain';
  rewardType: EffectRewardType;
  amount: number;
}

export interface playerRewardPayLog extends LogBase {
  type: 'reward-pay';
  rewardType: EffectRewardType;
  amount: number;
}

export interface PlayerFieldLog extends LogBase {
  type: 'field-visit';
  fieldName: string;
}

export interface AgentLiftlog extends LogBase {
  type: 'agent-lift';
  fieldName: string;
}

export interface PlayerCardBuyLog extends LogBase {
  type: 'card-buy';
  cardName: string;
}

export interface PlayerCardPlayLog extends LogBase {
  type: 'card-play';
  cardName: string;
}

export interface PlayerCardDiscardLog extends LogBase {
  type: 'card-discard';
  cardName: string;
}

export interface PlayerCardTrashLog extends LogBase {
  type: 'card-trash';
  cardName: string;
}

export interface PlayerCardReturnToHandLog extends LogBase {
  type: 'card-return-to-hand';
  cardName: string;
}

export interface PlayerImperiumRowCardRemoveLog extends LogBase {
  type: 'imperium-row-card-remove';
  cardName: string;
}

export interface PlayerIntriguePlayLog extends LogBase {
  type: 'intrigue-play';
  cardName: string;
}

export interface PlayerIntrigueTrashLog extends LogBase {
  type: 'intrigue-trash';
  cardName: string;
}

export interface PlayerIntrigueStealLog extends LogBase {
  type: 'intrigue-steal';
  enemyPlayerId: number;
}

export interface PlayerVictoryPointGainLog extends LogBase {
  type: 'victory-point-gain';
  source?: string;
}

export interface PlayerVictoryPointLossLog extends LogBase {
  type: 'victory-point-loss';
  source?: string;
}

export interface PlayerCombatWinLog extends LogBase {
  type: 'combat-win';
}

export interface PlayerLocationControlGainLog extends LogBase {
  type: 'location-control-gain';
  locationId: string;
}

export interface PlayerLocationControlLossLog extends LogBase {
  type: 'location-control-loss';
  locationId: string;
}

export interface PlayerTechTileBuyLog extends LogBase {
  type: 'tech-tile-buy';
  techTileName: string;
}

export interface PlayerTechTilePlayLog extends LogBase {
  type: 'tech-tile-play';
  techTileName: string;
}

export interface PlayerTechTileTrashLog extends LogBase {
  type: 'tech-tile-trash';
  techTileName: string;
}

export interface PlayerTroopsAddedToCombatLog extends LogBase {
  type: 'troops-added-to-combat';
  amount: number;
}

export interface PlayerTroopsRetreatedFromCombatLog extends LogBase {
  type: 'troops-retreated-from-combat';
  amount: number;
}

export interface PlayerDreadnoughtsAddedToCombatLog extends LogBase {
  type: 'dreadnoughts-added-to-combat';
  amount: number;
}

export interface PlayerDreadnoughtsRetreatedFromCombatLog extends LogBase {
  type: 'dreadnoughts-retreated-from-combat';
  amount: number;
}

export interface PlayerPickedFactionInfluenceUpChoice extends LogBase {
  type: 'player-pick-faction-influence-up';
  faction: string;
  amount: number;
}

export interface PlayerPickedFactionInfluenceDownChoice extends LogBase {
  type: 'player-pick-faction-influence-down';
  faction: string;
}

export interface PlayerGainedFactionAlliance extends LogBase {
  type: 'player-gain-faction-alliance';
  faction: string;
}

export interface PlayerlostFactionAlliance extends LogBase {
  type: 'player-loss-faction-alliance';
  faction: string;
}

export interface PlayerPickedConflict extends LogBase {
  type: 'player-pick-conflict';
  conflictTitle: string;
  boardSpaceTitle?: string;
}

export interface PlayerLeaderLockInLog extends LogBase {
  type: 'leader-lock-in';
  leaderName: string;
}

export interface PlayerLeaderHealLog extends LogBase {
  type: 'leader-heal';
}

export interface PlayerPassedConflictLog extends LogBase {
  type: 'conflict-pass';
}

export interface PlayerDefendingTroopsDeployedLog extends LogBase {
  type: 'defending-troops-deployed';
  locationName: string;
  amount: number;
}

export interface PlayerLocationShieldLog extends LogBase {
  type: 'location-shield';
  locationId: string;
}

export interface PlayerBoardSpaceBlockLog extends LogBase {
  type: 'board-space-block';
  boardSpaceId: string;
}

export type PlayerActionLog =
  | playerRewardGainLog
  | playerRewardPayLog
  | PlayerFieldLog
  | AgentLiftlog
  | PlayerCardBuyLog
  | PlayerCardPlayLog
  | PlayerCardTrashLog
  | PlayerCardDiscardLog
  | PlayerCardReturnToHandLog
  | PlayerImperiumRowCardRemoveLog
  | PlayerIntriguePlayLog
  | PlayerIntrigueTrashLog
  | PlayerIntrigueStealLog
  | PlayerCombatWinLog
  | PlayerLocationControlGainLog
  | PlayerLocationControlLossLog
  | PlayerVictoryPointGainLog
  | PlayerVictoryPointLossLog
  | PlayerTechTilePlayLog
  | PlayerTechTileTrashLog
  | PlayerTechTileBuyLog
  | PlayerTroopsAddedToCombatLog
  | PlayerTroopsRetreatedFromCombatLog
  | PlayerDreadnoughtsAddedToCombatLog
  | PlayerDreadnoughtsRetreatedFromCombatLog
  | PlayerPickedFactionInfluenceUpChoice
  | PlayerPickedFactionInfluenceDownChoice
  | PlayerGainedFactionAlliance
  | PlayerlostFactionAlliance
  | PlayerPickedConflict
  | PlayerLeaderLockInLog
  | PlayerLeaderHealLog
  | PlayerPassedConflictLog
  | PlayerDefendingTroopsDeployedLog
  | PlayerLocationShieldLog
  | PlayerBoardSpaceBlockLog;

@Injectable({
  providedIn: 'root',
})
export class LoggingService {
  private gameStatePersistenceService = inject(GameStatePersistenceService);

  private logSubject = new BehaviorSubject<FieldLog[]>([]);
  log$ = this.logSubject.asObservable();

  private playerActionLogSubject = new BehaviorSubject<PlayerActionLog[]>([]);
  playerActionLog$ = this.playerActionLogSubject.asObservable();

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('log', this.logSubject, { scope: 'game' });

    this.gameStatePersistenceService.bindSubjectToStorage('playerActionLog', this.playerActionLogSubject, { scope: 'game' });
  }

  get log() {
    return cloneDeep(this.logSubject.value);
  }

  get playerActionLogs() {
    return cloneDeep(this.playerActionLogSubject.value);
  }

  getPlayerActionLog(playerId: number) {
    return cloneDeep(this.playerActionLogSubject.value.filter((x) => x.playerId === playerId));
  }

  clearLogs() {
    this.logSubject.next([]);
    this.playerActionLogSubject.next([]);
  }

  logAgentAction(actionField: ActionField) {
    const log = this.log;

    const logIndex = log.findIndex((x) => x.fieldId === actionField.title.en);
    if (logIndex >= 0) {
      const logEntry = log[logIndex];
      log[logIndex] = {
        ...logEntry,
        visitedAmount: logEntry.visitedAmount + 1,
      };
    } else {
      log.push({ fieldId: actionField.title.en, visitedAmount: 1 });
    }

    this.logSubject.next(log);
  }

  logPlayerResourceGained(playerId: number, rewardType: EffectRewardType, amount: number | undefined) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'reward-gain', rewardType: rewardType, amount: amount ?? 1 },
    ]);
  }

  logPlayerResourcePaid(playerId: number, rewardType: EffectRewardType, amount: number | undefined) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'reward-pay', rewardType: rewardType, amount: amount ?? 1 },
    ]);
  }

  logPlayerSentAgentToField(playerId: number, fieldName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'field-visit', fieldName: fieldName }]);
  }

  logPlayerLiftedAgentFromField(playerId: number, fieldName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'agent-lift', fieldName: fieldName }]);
  }

  logPlayerBoughtCard(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'card-buy', cardName: cardName }]);
  }

  logPlayerPlayedCard(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'card-play', cardName: cardName }]);
  }

  logPlayerDiscardedCard(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'card-discard', cardName: cardName }]);
  }

  logPlayerTrashedCard(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'card-trash', cardName: cardName }]);
  }

  logPlayerReturnedCardToHand(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'card-return-to-hand', cardName: cardName },
    ]);
  }

  logPlayerRemovedCardFromImperiumRow(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'imperium-row-card-remove', cardName: cardName },
    ]);
  }

  logPlayerTrashedIntrigue(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'intrigue-trash', cardName: cardName }]);
  }

  logPlayerStoleIntrigue(playerId: number, enemyPlayerId: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'intrigue-steal', enemyPlayerId }]);
  }

  logPlayerPlayedIntrigue(playerId: number, cardName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'intrigue-play', cardName: cardName }]);
  }

  logPlayerWonCombat(playerId: number, roundNumber: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'combat-win', roundNumber }]);
  }

  logPlayerGainedLocationControl(playerId: number, roundNumber: number, locationId: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'location-control-gain', roundNumber, locationId },
    ]);
  }

  logPlayerLostLocationControl(playerId: number, roundNumber: number, locationId: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'location-control-loss', roundNumber, locationId },
    ]);
  }

  logPlayerBoughtTechTile(playerId: number, techTileName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'tech-tile-buy', techTileName }]);
  }

  logPlayerPlayedTechTile(playerId: number, techTileName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'tech-tile-play', techTileName }]);
  }

  logPlayerTrashedTechTile(playerId: number, techTileName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'tech-tile-trash', techTileName }]);
  }

  logPlayerGainedVictoryPoint(playerId: number, roundNumber: number, source?: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'victory-point-gain', roundNumber, source },
    ]);
  }

  logPlayerLostVictoryPoint(playerId: number, roundNumber: number, source?: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'victory-point-loss', roundNumber, source },
    ]);
  }

  logPlayerAddedTroopsToCombat(playerId: number, amount: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'troops-added-to-combat', amount }]);
  }

  logPlayerRetreatedTroopsFromCombat(playerId: number, amount: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'troops-retreated-from-combat', amount }]);
  }

  logPlayerAddedDreadnoughtsToCombat(playerId: number, amount: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'dreadnoughts-added-to-combat', amount }]);
  }

  logPlayerPickedFactionInfluenceUpChoice(playerId: number, faction: string, amount: number) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'player-pick-faction-influence-up', faction, amount },
    ]);
  }

  logPlayerPickedFactionInfluenceDownChoice(playerId: number, faction: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'player-pick-faction-influence-down', faction },
    ]);
  }

  logPlayerRetreatedDreadnoughtsFromCombat(playerId: number, amount: number) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'dreadnoughts-retreated-from-combat', amount },
    ]);
  }
  logPlayerGainedFactionAlliance(playerId: number, faction: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'player-gain-faction-alliance', faction },
    ]);
  }

  logPlayerLostFactionAlliance(playerId: number, faction: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'player-loss-faction-alliance', faction },
    ]);
  }

  logPlayerPickedConflict(playerId: number, conflictTitle: string, roundNumber: number, boardSpaceTitle?: string) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'player-pick-conflict', conflictTitle, boardSpaceTitle, roundNumber },
    ]);
  }

  logPlayerLockedInLeader(playerId: number, leaderName: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'leader-lock-in', leaderName }]);
  }

  logPlayerHealedLeader(playerId: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'leader-heal' }]);
  }

  logPlayerPassedConflict(playerId: number) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'conflict-pass' }]);
  }

  logPlayerShieldedLocation(playerId: number, locationId: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'location-shield', locationId }]);
  }

  logPlayerBlockedBoardSpace(playerId: number, boardSpaceId: string) {
    this.playerActionLogSubject.next([...this.playerActionLogs, { playerId, type: 'board-space-block', boardSpaceId }]);
  }

  logPlayerDefendingTroopsDeployed(playerId: number, locationName: string, amount: number) {
    this.playerActionLogSubject.next([
      ...this.playerActionLogs,
      { playerId, type: 'defending-troops-deployed', locationName, amount },
    ]);
  }

  printLogs() {
    console.log(this.log);
    console.log(this.playerActionLogs);
  }
}
