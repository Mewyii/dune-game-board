import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { SessionChatService } from 'src/app/services/multiplayer/session-chat.service';
import { PlayersService } from 'src/app/services/players.service';
import { GameSessionService } from 'src/app/services/persistence/game-session.service';
import { SessionChatMessage } from 'src/app/services/persistence/session-api.client';
import { TranslateService } from 'src/app/services/translate-service';

export const maxChatMessageLength = 100;

@Component({
  selector: 'dune-session-chat',
  templateUrl: './session-chat.component.html',
  styleUrl: './session-chat.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class SessionChatComponent implements OnInit, OnDestroy {
  t = inject(TranslateService);
  playersService = inject(PlayersService);
  private gameSessionService = inject(GameSessionService);
  private chatService = inject(SessionChatService);

  @ViewChild('messageList') messageListRef?: ElementRef<HTMLDivElement>;

  readonly maxMessageLength = maxChatMessageLength;

  isSessionActive = false;
  canWriteMessages = false;
  messages: SessionChatMessage[] = [];
  messageInput = '';

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    this.subscriptions.push(
      this.gameSessionService.activeSession$.subscribe((session) => (this.isSessionActive = session !== undefined)),
      this.gameSessionService.playerIdsControlledByThisDevice$.subscribe(
        (playerIds) => (this.canWriteMessages = (playerIds?.length ?? 0) > 0),
      ),
      this.chatService.messages$.subscribe((messages) => this.onMessagesChanged(messages)),
    );
  }

  ngOnDestroy(): void {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  get inputPlaceholder(): string {
    return this.t.translate(this.canWriteMessages ? 'sessionChatPlaceholder' : 'sessionChatNoSeatHint');
  }

  getAuthorName(message: SessionChatMessage): string {
    return message.playerName || this.t.translate('multiplayerSlotPlayer', false, message.playerId);
  }

  async onSendClicked(): Promise<void> {
    const text = this.messageInput.trim();
    if (!text || !this.canWriteMessages) {
      return;
    }

    try {
      await this.chatService.sendMessage(text);
      this.messageInput = '';
    } catch (error) {
      console.error('Chat message could not be sent.', error);
    }
  }

  private onMessagesChanged(messages: SessionChatMessage[]): void {
    this.messages = messages;
    setTimeout(() => this.scrollToLatestMessage());
  }

  private scrollToLatestMessage(): void {
    const messageList = this.messageListRef?.nativeElement;
    if (messageList) {
      messageList.scrollTop = messageList.scrollHeight;
    }
  }
}
