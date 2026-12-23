import { getPlayerIdsInTurnOrder } from './imperial-fief';

describe('imperial fief', () => {
  it('orders the players starting with the starting player', () => {
    expect(getPlayerIdsInTurnOrder([1, 2, 3, 4], 3)).toEqual([3, 4, 1, 2]);
  });
});
