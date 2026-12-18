import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GAME_STATE_STORAGE, GameStateStorage } from './persistence/game-state-storage';
import {
  getOpenImmediateEffects,
  hasOpenImmediateEffects,
  PlayerRewardChoicesService,
} from './player-reward-choices.service';

describe('PlayerRewardChoicesService', () => {
  let rewardChoicesService: PlayerRewardChoicesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_STATE_STORAGE, useValue: createInMemoryStorage() }],
    });
    rewardChoicesService = TestBed.inject(PlayerRewardChoicesService);
  });

  it('clears the choices needing processing on reset, so a re-added player starts without open choices', async () => {
    const playerId = 3;
    rewardChoicesService.addPlayerCustomChoice(playerId, 'Trash a card');

    rewardChoicesService.resetPlayerRewardChoices();

    const choicesNeedingProcessing = await firstValueFrom(
      rewardChoicesService.playerRewardChoicesNeedingProcessing$(playerId),
    );
    expect(choicesNeedingProcessing).toBeUndefined();
  });

  it('reports open immediate effects for a pending card discard', () => {
    const playerId = 2;
    rewardChoicesService.addPlayerRewardChoice(playerId, { type: 'card-discard' });

    expect(hasOpenImmediateEffects(rewardChoicesService.getPlayerRewardChoices(playerId))).toBe(true);
  });

  it('does not report open immediate effects for choices without a dialog', () => {
    const playerId = 2;
    rewardChoicesService.addPlayerCustomChoice(playerId, 'Trash a card');

    expect(hasOpenImmediateEffects(rewardChoicesService.getPlayerRewardChoices(playerId))).toBe(false);
  });

  it('lists pending dialog choices and the conflict pick as open immediate effects', () => {
    const playerId = 4;
    rewardChoicesService.addPlayerRewardChoice(playerId, { type: 'intrigue-trash' });
    rewardChoicesService.addPlayerRewardChoice(playerId, { type: 'water' });
    rewardChoicesService.setPlayerConflictChoice(playerId, true);

    const playerRewardChoices = rewardChoicesService.getPlayerRewardChoices(playerId);
    const openEffectTypes = playerRewardChoices ? getOpenImmediateEffects(playerRewardChoices).map((x) => x.choice) : [];

    expect(openEffectTypes).toEqual(['intrigue-trash', 'conflict-pick']);
  });

  it('keeps the amount of a pending board space block as open immediate effect', () => {
    const playerId = 5;
    rewardChoicesService.addPlayerRewardChoice(playerId, { type: 'board-space-block', amount: 3 });

    const playerRewardChoices = rewardChoicesService.getPlayerRewardChoices(playerId);
    const openEffects = playerRewardChoices ? getOpenImmediateEffects(playerRewardChoices) : [];

    expect(openEffects.map((effect) => ({ choice: effect.choice, amount: effect.amount }))).toEqual([
      { choice: 'board-space-block', amount: 3 },
    ]);
  });
});

function createInMemoryStorage(): GameStateStorage {
  const storedItems = new Map<string, string>();
  return {
    readItem: (key) => storedItems.get(key) ?? null,
    writeItem: (key, serializedValue) => {
      storedItems.set(key, serializedValue);
    },
    removeItem: (key) => {
      storedItems.delete(key);
    },
  };
}
