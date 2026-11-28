import { getShownHandPlayerId } from './shown-hand-player';

describe('getShownHandPlayerId', () => {
  const activePlayerId = 2;
  const ownPlayerId = 3;

  it('follows the active player in a local game', () => {
    expect(getShownHandPlayerId(activePlayerId, undefined, 'own')).toBe(activePlayerId);
  });

  it('keeps showing the own hand during the turn of another player', () => {
    expect(getShownHandPlayerId(activePlayerId, [ownPlayerId], 'own')).toBe(ownPlayerId);
  });

  it('shows the hand of the active player after switching the hand view', () => {
    expect(getShownHandPlayerId(activePlayerId, [ownPlayerId], 'active')).toBe(activePlayerId);
  });

  it('shows the hand of the active player if it is controlled by this device', () => {
    expect(getShownHandPlayerId(ownPlayerId, [1, ownPlayerId], 'own')).toBe(ownPlayerId);
  });

  it('shows the hand of the active player if this device has no seat', () => {
    expect(getShownHandPlayerId(activePlayerId, [], 'own')).toBe(activePlayerId);
  });
});
