import { getPreviousPlayerIdInTurnOrder } from './turn-order';

describe('turn order', () => {
  it('returns the player before the given one', () => {
    expect(getPreviousPlayerIdInTurnOrder([1, 2, 3, 4], 3)).toBe(2);
  });

  it('wraps around to the highest player id before the first player', () => {
    expect(getPreviousPlayerIdInTurnOrder([1, 2, 3, 4], 1)).toBe(4);
  });
});
