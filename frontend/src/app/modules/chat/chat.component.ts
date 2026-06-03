import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../data/services/auth.service';
import { WebSocketService } from '../../data/services/websocket.service';
import { ChatService } from '../../data/services/chat.service';
import { User, AuthResponse } from '../../data/models/user.model';
import { Message } from '../../data/models/message.model';
import { Group } from '../../data/models/message.model';

export type ChatTarget = { type: 'user'; user: User } | { type: 'group'; group: Group };

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {

  me!: AuthResponse;
  users: User[] = [];
  groups: Group[] = [];
  messages: Message[] = [];
  activeTarget: ChatTarget | null = null;
  isLoadingHistory = false;
  hasMoreMessages = true;
  wsConnected = false;

  private subs: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private wsService: WebSocketService,
    private chatService: ChatService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.me = this.authService.getCurrentUser()!;

    // Kết nối WebSocket
    this.wsService.connect();

    // Theo dõi trạng thái kết nối WebSocket
    this.subs.push(
      this.wsService.connected$.subscribe(status => {
        this.wsConnected = status;
        console.log('[Chat] WebSocket connected:', status);
      })
    );

    // Tải danh sách users và groups
    this.loadUsers();
    this.chatService.getMyGroups().subscribe({
      next: g => this.groups = g,
      error: err => console.error('[Chat] Lỗi tải groups:', err)
    });

    // Lắng nghe tin nhắn mới từ WebSocket
    this.subs.push(
      this.wsService.messageReceived$.subscribe(msg => this.onNewMessage(msg))
    );

    // Lắng nghe presence
    this.subs.push(
      this.wsService.presence$.subscribe(event => {
        const user = this.users.find(u => u.id === event['userId']);
        if (user) user.online = event['online'];
      })
    );
  }

  loadUsers() {
    this.chatService.getUsers().subscribe({
      next: users => this.users = users,
      error: err => console.error('[Chat] Lỗi tải users:', err)
    });
  }

  openUserChat(user: User) {
    this.activeTarget = { type: 'user', user };
    this.messages = [];
    this.hasMoreMessages = true;
    this.loadHistory();
    if (this.wsConnected) {
      this.wsService.sendRead(user.id);
    }
  }

  openGroupChat(group: Group) {
    this.activeTarget = { type: 'group', group };
    this.messages = [];
    this.hasMoreMessages = true;
    this.wsService.subscribeToGroup(group.id);
    this.loadHistory();
  }

  loadHistory() {
    if (!this.activeTarget || this.isLoadingHistory || !this.hasMoreMessages) return;
    this.isLoadingHistory = true;

    const oldestId = this.messages.length ? this.messages[0].id : undefined;

    const obs = this.activeTarget.type === 'user'
      ? this.chatService.getPrivateHistory(this.activeTarget.user.id, oldestId)
      : this.chatService.getGroupHistory(this.activeTarget.group.id, oldestId);

    obs.subscribe({
      next: (batch) => {
        if (batch.length < 20) this.hasMoreMessages = false;
        this.messages = [...batch, ...this.messages];
        this.isLoadingHistory = false;
      },
      error: (err) => {
        console.error('[Chat] Lỗi tải lịch sử:', err);
        this.isLoadingHistory = false;
      }
    });
  }

  onSendMessage(payload: { content: string; type: string; fileUrl?: string }) {
    if (!this.activeTarget) return;

    if (this.wsConnected) {
      // Gửi qua WebSocket (real-time)
      if (this.activeTarget.type === 'user') {
        this.wsService.sendPrivate(this.activeTarget.user.id, payload.content, payload.type, payload.fileUrl);
      } else {
        this.wsService.sendGroup(this.activeTarget.group.id, payload.content, payload.type, payload.fileUrl);
      }
    } else {
      // Fallback: WebSocket chưa kết nối -> reload history sau 500ms
      console.warn('[Chat] WebSocket chưa kết nối, dùng fallback HTTP...');
      // Vẫn thử gửi qua WS (nó sẽ log lỗi ra console)
      if (this.activeTarget.type === 'user') {
        this.wsService.sendPrivate(this.activeTarget.user.id, payload.content, payload.type, payload.fileUrl);
      } else {
        this.wsService.sendGroup(this.activeTarget.group.id, payload.content, payload.type, payload.fileUrl);
      }
      // Reload lịch sử sau 500ms
      setTimeout(() => {
        this.messages = [];
        this.hasMoreMessages = true;
        this.loadHistory();
      }, 500);
    }
  }

  onTyping() {
    if (!this.activeTarget || !this.wsConnected) return;
    if (this.activeTarget.type === 'user') {
      this.wsService.sendTyping(this.activeTarget.user.id);
    } else {
      this.wsService.sendTyping(undefined, this.activeTarget.group.id);
    }
  }

  private onNewMessage(msg: Message) {
    if (!this.activeTarget) return;

    const isForCurrentChat =
      (this.activeTarget.type === 'user' &&
        ((msg.senderId === this.activeTarget.user.id && msg.receiverId === this.me.userId) ||
         (msg.senderId === this.me.userId && msg.receiverId === this.activeTarget.user.id))) ||
      (this.activeTarget.type === 'group' && msg.groupId === this.activeTarget.group.id);

    if (isForCurrentChat) {
      // Tránh tin nhắn trùng lặp
      const exists = this.messages.some(m => m.id === msg.id);
      if (!exists) {
        this.messages = [...this.messages, msg];
        this.cdr.detectChanges(); // Ép Angular cập nhật giao diện ngay lập tức
      }
    }
  }

  logout() { this.authService.logout(); }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
    this.wsService.disconnect();
  }
}
