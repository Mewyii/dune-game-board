import { SessionChatMessage } from '../persistence/session-api.client';
import { appendNewChatMessages, getLastChatMessageId } from './session-chat-messages';

function createChatMessage(id: number): SessionChatMessage {
  return { id, playerId: 1, playerName: 'Paul', text: `Message ${id}`, sentAtMs: 1_700_000_000_000 + id };
}

describe('session chat messages', () => {
  it('appends only messages that are newer than the last known message', () => {
    const knownMessages = [createChatMessage(1), createChatMessage(2)];
    const receivedMessages = [createChatMessage(1), createChatMessage(2), createChatMessage(3)];

    const mergedIds = appendNewChatMessages(knownMessages, receivedMessages).map((message) => message.id);

    expect(mergedIds).toEqual([1, 2, 3]);
  });

  it('keeps known messages when nothing new was received', () => {
    const knownMessages = [createChatMessage(4)];

    expect(appendNewChatMessages(knownMessages, [createChatMessage(4)])).toEqual(knownMessages);
  });

  it('reports zero as last message id when no messages are known', () => {
    expect(getLastChatMessageId([])).toBe(0);
  });
});
