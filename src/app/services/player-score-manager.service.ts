import { inject, Injectable } from '@angular/core';
import { cloneDeep } from 'lodash';
import { BehaviorSubject } from 'rxjs';
import { ActionType, EffectReward, FactionType } from 'src/app/types';
import { Player } from 'src/app/types/player';
import { CombatManager } from './combat-manager.service';
import { LoggingService } from './log.service';
import { GameStatePersistenceService } from './persistence/game-state-persistence.service';
import { PlayerResourcesService } from './player-resources.service';
import { PlayersService } from './players.service';
import { SettingsService } from './settings.service';

export interface PlayerScore {
  playerId: number;
  victoryPoints: number;
  fremen: number;
  bene: number;
  guild: number;
  emperor: number;
}

export interface PlayerAlliances {
  playerId: number;
  alliances: FactionType[];
}

export type PlayerScoreType = keyof Omit<PlayerScore, 'playerId'>;

export type PlayerFactionScoreType = keyof Omit<PlayerScore, 'playerId' | 'victoryPoints'>;

@Injectable({
  providedIn: 'root',
})
export class PlayerScoreManager {
  private gameStatePersistenceService = inject(GameStatePersistenceService);
  private playersService = inject(PlayersService);
  private combatManager = inject(CombatManager);
  private settingsService = inject(SettingsService);
  private loggingService = inject(LoggingService);
  private playersResourcesService = inject(PlayerResourcesService);

  private playerScoresSubject = new BehaviorSubject<PlayerScore[]>([]);
  playerScores$ = this.playerScoresSubject.asObservable();

  private playersAlliancesSubject = new BehaviorSubject<PlayerAlliances[]>([]);
  playersAlliances$ = this.playersAlliancesSubject.asObservable();

  constructor() {
    this.gameStatePersistenceService.bindSubjectToStorage('playersScores', this.playerScoresSubject, { scope: 'game' });

    this.gameStatePersistenceService.bindSubjectToStorage('playerAlliances', this.playersAlliancesSubject, {
      scope: 'game',
    });
  }

  get playerScores() {
    return cloneDeep(this.playerScoresSubject.value);
  }

  get playersAlliances() {
    return cloneDeep(this.playersAlliancesSubject.value);
  }

  getPlayerAlliances(playerId: number) {
    return cloneDeep(this.playersAlliancesSubject.value.find((x) => x.playerId === playerId));
  }

  getPlayerScore(playerId: number) {
    return this.playerScores.find((x) => x.playerId === playerId);
  }

  getEnemyScore(playerId: number) {
    return this.playerScores.filter((x) => x.playerId !== playerId);
  }

  resetPlayersScores(players: Player[]) {
    const playerScores: PlayerScore[] = [];
    for (let player of players) {
      playerScores.push({
        playerId: player.id,
        victoryPoints: 0,
        fremen: 0,
        bene: 0,
        guild: 0,
        emperor: 0,
      });
    }

    this.playerScoresSubject.next(playerScores);
  }

  resetPlayerAlliances() {
    this.playersAlliancesSubject.next([]);
  }

  addFactionScore(playerId: number, actionType: ActionType, score: number, roundNumber: number) {
    let factionRewards: EffectReward[] = [];
    const playerScores = this.playerScores;
    const playerScoreIndex = playerScores.findIndex((x) => x.playerId === playerId);
    const playerScore = playerScores[playerScoreIndex];

    if (playerScore) {
      if (actionType === 'fremen' || actionType === 'bene' || actionType === 'guild' || actionType === 'emperor') {
        const maxFactionScore = this.settingsService.getFactionInfluenceMaxScore();
        let newScore = playerScore[actionType] + score;

        if (playerScore[actionType] + score > maxFactionScore) {
          newScore = maxFactionScore;
        }

        playerScores[playerScoreIndex] = {
          ...playerScore,
          [actionType]: newScore,
        };

        this.playerScoresSubject.next(playerScores);

        const factionInfluenceRewards = this.settingsService.factionInfluenceRewards.find(
          (x) => x.factionId === actionType,
        )?.rewards;
        if (factionInfluenceRewards) {
          const factionScoreRewards = factionInfluenceRewards[newScore];
          if (factionScoreRewards) {
            factionRewards = factionScoreRewards;
          }
        }

        if (newScore >= this.settingsService.getFactionInfluenceAllianceTreshold()) {
          this.adjustAlliancesBasedOnFactionScore(playerId, actionType, newScore, roundNumber);
        }
      }
    }

    return factionRewards;
  }

  addPlayerScore(playerId: number, scoreType: PlayerScoreType, amount: number, roundNumber: number) {
    const playerScores = this.playerScores;
    const playerScoreIndex = playerScores.findIndex((x) => x.playerId === playerId);
    const playerScore = playerScores[playerScoreIndex];
    const newPlayerScore = playerScore[scoreType] + amount;
    if (playerScore) {
      playerScores[playerScoreIndex] = {
        ...playerScore,
        [scoreType]: newPlayerScore,
      };

      if (scoreType === 'victoryPoints') {
        const vpReward = this.settingsService.getVictoryPointsBoni()?.find((x) => x.score === newPlayerScore)?.reward;

        if (vpReward) {
          if (vpReward.type === 'solari' || vpReward.type === 'spice' || vpReward.type === 'water') {
            this.playersResourcesService.addResourceToPlayer(playerId, vpReward.type, vpReward.amount ?? 1);
          }
          if (vpReward.type === 'troop') {
            this.combatManager.addPlayerTroopsToGarrison(playerId, vpReward.amount ?? 1);
          }
          if (vpReward.type === 'persuasion') {
            this.playersService.addPermanentPersuasionToPlayer(playerId, vpReward.amount ?? 1);
          }
        }
      }

      this.playerScoresSubject.next(playerScores);

      if (scoreType === 'fremen' || scoreType === 'bene' || scoreType === 'guild' || scoreType === 'emperor') {
        if (newPlayerScore >= this.settingsService.getFactionInfluenceAllianceTreshold()) {
          this.adjustAlliancesBasedOnFactionScore(playerId, scoreType, newPlayerScore, roundNumber);
        }
      }
    }
  }

  removePlayerScore(playerId: number, scoreType: PlayerScoreType, amount: number, roundNumber: number) {
    const playerScores = this.playerScores;
    const playerScoreIndex = playerScores.findIndex((x) => x.playerId === playerId);
    const playerScore = playerScores[playerScoreIndex];
    const currentPlayerScore = playerScore[scoreType];
    const newPlayerScore = currentPlayerScore - amount >= 0 ? currentPlayerScore - amount : 0;

    if (playerScore) {
      playerScores[playerScoreIndex] = {
        ...playerScore,
        [scoreType]: newPlayerScore,
      };

      this.playerScoresSubject.next(playerScores);

      if (scoreType === 'fremen' || scoreType === 'bene' || scoreType === 'guild' || scoreType === 'emperor') {
        const factionInfluenceRewards = this.settingsService.factionInfluenceRewards.find(
          (x) => x.factionId === scoreType,
        )?.rewards;
        if (factionInfluenceRewards) {
          for (let i = newPlayerScore + 1; i <= currentPlayerScore; i++) {
            const factionScoreRewards = factionInfluenceRewards[i];
            for (const reward of factionScoreRewards ?? []) {
              if (reward.type === 'victory-point') {
                this.removePlayerScore(playerId, 'victoryPoints', reward.amount ?? 1, roundNumber);
              }
            }
          }
        }

        if (newPlayerScore >= this.settingsService.getFactionInfluenceAllianceTreshold()) {
          this.adjustAlliancesBasedOnFactionScore(playerId, scoreType, newPlayerScore, roundNumber);
        }
      }

      if (scoreType === 'victoryPoints') {
        const vpReward = this.settingsService
          .getVictoryPointsBoni()
          ?.find((x) => x.score === playerScore[scoreType])?.reward;

        if (vpReward) {
          if (vpReward.type === 'persuasion') {
            this.playersService.removePermanentPersuasionFromPlayer(playerId, vpReward.amount ?? 1);
          }
        }
      }
    }
  }

  addAllianceToPlayer(playerId: number, factionType: PlayerFactionScoreType, roundNumber: number) {
    const playerAlliances = this.playersAlliances;
    const playerIndex = this.playersAlliances.findIndex((x) => x.playerId === playerId);
    if (playerIndex > -1) {
      playerAlliances[playerIndex] = {
        ...playerAlliances[playerIndex],
        alliances: [...playerAlliances[playerIndex].alliances, factionType],
      };
    } else {
      playerAlliances.push({ playerId, alliances: [factionType] });
    }

    this.playersAlliancesSubject.next(playerAlliances);

    this.addPlayerScore(playerId, 'victoryPoints', 1, roundNumber);
    this.loggingService.logPlayerGainedVictoryPoint(playerId, roundNumber, 'Alliance');
  }

  removeAllianceFromPlayer(playerId: number, factionType: PlayerFactionScoreType, roundNumber: number) {
    const playerAlliances = this.playersAlliances;
    const playerIndex = this.playersAlliances.findIndex((x) => x.playerId === playerId);
    if (playerIndex > -1) {
      playerAlliances[playerIndex] = {
        ...playerAlliances[playerIndex],
        alliances: playerAlliances[playerIndex].alliances.filter((x) => x !== factionType),
      };

      this.playersAlliancesSubject.next(playerAlliances);

      this.removePlayerScore(playerId, 'victoryPoints', 1, roundNumber);
      this.loggingService.logPlayerLostVictoryPoint(playerId, roundNumber, 'Alliance');
    }
  }

  adjustAlliancesBasedOnFactionScore(
    playerId: number,
    factionType: PlayerFactionScoreType,
    score: number,
    roundNumber: number,
  ) {
    const playerWithAlliance = this.playersAlliances.find((x) =>
      x.alliances.some((allianceType) => allianceType === factionType),
    );
    if (playerWithAlliance) {
      if (playerWithAlliance.playerId !== playerId) {
        const enemyPlayerScores = this.playerScores.find((x) => x.playerId === playerWithAlliance.playerId);
        if (enemyPlayerScores) {
          const enemyFactionScore = enemyPlayerScores[factionType];
          if (score > enemyFactionScore) {
            this.removeAllianceFromPlayer(playerWithAlliance.playerId, factionType, roundNumber);
            this.loggingService.logPlayerLostFactionAlliance(playerWithAlliance.playerId, factionType);
            this.addAllianceToPlayer(playerId, factionType, roundNumber);
            this.loggingService.logPlayerGainedFactionAlliance(playerId, factionType);
          }
        }
      }
    } else {
      this.addAllianceToPlayer(playerId, factionType, roundNumber);
      this.loggingService.logPlayerGainedFactionAlliance(playerId, factionType);
    }
  }
}
