import { SessionChatMessage } from '../persistence/session-api.client';

/** Adds the messages that are not known yet. Messages are kept in the order of their ids. */
export function appendNewChatMessages(knownMessages: SessionChatMessage[], receivedMessages: SessionChatMessage[]) {
  const lastKnownMessageId = getLastChatMessageId(knownMessages);
  const newMessages = receivedMessages.filter((message) => message.id > lastKnownMessageId);
  return [...knownMessages, ...newMessages];
}

export function getLastChatMessageId(messages: SessionChatMessage[]) {
  return messages.length > 0 ? messages[messages.length - 1].id : 0;
}
