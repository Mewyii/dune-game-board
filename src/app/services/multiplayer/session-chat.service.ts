import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ActiveGameSession, GameSessionService } from '../persistence/game-session.service';
import { SessionApiClient, SessionChatMessage } from '../persistence/session-api.client';
import { appendNewChatMessages, getLastChatMessageId } from './session-chat-messages';

const pollIntervalInMs = 2000;

/** Chat of the active multiplayer session. Messages are polled from the backend while a session is active. */
@Injectable({
  providedIn: 'root',
})
export class SessionChatService {
  private gameSessionService = inject(GameSessionService);
  private sessionApiClient = inject(SessionApiClient);

  private messagesSubject = new BehaviorSubject<SessionChatMessage[]>([]);
  messages$ = this.messagesSubject.asObservable();

  private pollIntervalId: ReturnType<typeof setInterval> | undefined;
  private sessionCode: string | undefined;

  constructor() {
    this.gameSessionService.activeSession$.subscribe((session) => this.onActiveSessionChanged(session));
  }

  /** Throws a `SessionApiError` with the code 'not-seated' if this device has no seat. */
  async sendMessage(text: string) {
    if (!this.sessionCode) {
      throw new Error('There is no active game session.');
    }
    const sentMessage = await this.sessionApiClient.sendChatMessage(
      this.sessionCode,
      this.gameSessionService.deviceId,
      text,
    );
    this.addMessages([sentMessage]);
  }

  private onActiveSessionChanged(session: ActiveGameSession | undefined) {
    this.stopPolling();
    this.messagesSubject.next([]);
    if (!session) {
      return;
    }

    this.sessionCode = session.sessionCode;
    this.pollIntervalId = setInterval(() => void this.pollNewMessages(), pollIntervalInMs);
    void this.pollNewMessages();
  }

  private async pollNewMessages() {
    const sessionCode = this.sessionCode;
    if (!sessionCode) {
      return;
    }

    const lastKnownMessageId = getLastChatMessageId(this.messagesSubject.value);
    try {
      const receivedMessages = await this.sessionApiClient.getChatMessages(sessionCode, lastKnownMessageId);
      if (this.sessionCode === sessionCode) {
        this.addMessages(receivedMessages);
      }
    } catch (error) {
      console.error('Session chat could not be loaded.', error);
    }
  }

  private addMessages(receivedMessages: SessionChatMessage[]) {
    this.messagesSubject.next(appendNewChatMessages(this.messagesSubject.value, receivedMessages));
  }

  private stopPolling() {
    clearInterval(this.pollIntervalId);
    this.pollIntervalId = undefined;
    this.sessionCode = undefined;
  }
}
