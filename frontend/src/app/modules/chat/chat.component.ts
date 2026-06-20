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
  private pollTimer: any = null;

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

    // Polling: tự động kiểm tra tin nhắn mới mỗi 3 giây
    // Đảm bảo tin nhắn luôn được cập nhật dù WebSocket có bị đứt
    this.startPolling();

    // Polling: cập nhật danh sách user online mỗi 10 giây
    this.startUserPolling();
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
    // Đánh dấu đã đọc: xóa in đậm ngay trên UI và gọi API lưu xuống DB
    if (user.hasUnread) {
      user.hasUnread = false;
      this.chatService.markRead(user.id).subscribe();
    }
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

    // Optimistic update: hiện tin nhắn ngay trên giao diện
    const optimisticMsg: Message = {
      id: Date.now(), // ID tạm thời
      senderId: this.me.userId,
      senderName: this.me.fullName,
      senderAvatar: this.me.avatarUrl,
      receiverId: this.activeTarget.type === 'user' ? this.activeTarget.user.id : undefined,
      groupId: this.activeTarget.type === 'group' ? this.activeTarget.group.id : undefined,
      content: payload.content,
      type: payload.type as any,
      fileUrl: payload.fileUrl,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    this.messages = [...this.messages, optimisticMsg];
    this.cdr.detectChanges();

    if (this.wsConnected) {
      // Gửi qua WebSocket (real-time)
      if (this.activeTarget.type === 'user') {
        this.wsService.sendPrivate(this.activeTarget.user.id, payload.content, payload.type, payload.fileUrl);
      } else {
        this.wsService.sendGroup(this.activeTarget.group.id, payload.content, payload.type, payload.fileUrl);
      }
    } else {
      // Fallback: WebSocket chưa kết nối -> gửi qua HTTP API
      console.warn('[Chat] WebSocket chưa kết nối, dùng fallback HTTP...');
      const obs = this.activeTarget.type === 'user'
        ? this.chatService.sendPrivateMessage(this.activeTarget.user.id, payload.content, payload.type, payload.fileUrl)
        : this.chatService.sendGroupMessage(this.activeTarget.group.id, payload.content, payload.type, payload.fileUrl);

      obs.subscribe({
        error: (err: any) => console.error('[Chat] Gửi tin fallback HTTP lỗi:', err)
      });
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
    const isForCurrentChat =
      this.activeTarget &&
      ((this.activeTarget.type === 'user' &&
        ((msg.senderId === this.activeTarget.user.id && msg.receiverId === this.me.userId) ||
         (msg.senderId === this.me.userId && msg.receiverId === this.activeTarget.user.id))) ||
      (this.activeTarget.type === 'group' && msg.groupId === this.activeTarget.group.id));

    if (isForCurrentChat) {
      // Tin nhắn cho chat đang mở -> hiển thị ngay
      if (msg.senderId === this.me.userId) {
        const optIdx = this.messages.findIndex(m =>
          m.senderId === this.me.userId && m.content === msg.content && m.id !== msg.id
        );
        if (optIdx >= 0) {
          this.messages[optIdx] = msg;
          this.messages = [...this.messages];
        } else if (!this.messages.some(m => m.id === msg.id)) {
          this.messages = [...this.messages, msg];
        }
      } else {
        const exists = this.messages.some(m => m.id === msg.id);
        if (!exists) {
          this.messages = [...this.messages, msg];
        }
      }
      this.cdr.detectChanges();
    } else if (msg.senderId !== this.me.userId && !msg.groupId) {
      // Tin nhắn đến từ người khác, không phải chat đang mở -> đánh dấu unread
      const sender = this.users.find(u => u.id === msg.senderId);
      if (sender) {
        // User đã có trong danh sách -> đánh dấu in đậm và đẩy lên đầu
        sender.hasUnread = true;
        this.users = [sender, ...this.users.filter(u => u.id !== sender.id)];
        this.cdr.detectChanges();
      } else {
        // User mới chưa có trong danh sách -> reload toàn bộ danh sách từ server
        this.chatService.getUsers().subscribe({
          next: (freshUsers) => {
            // Cập nhật lại toàn bộ danh sách, giữ nguyên hasUnread của các user cũ
            const merged = freshUsers.map(fresh => {
              const existing = this.users.find(u => u.id === fresh.id);
              return existing ? { ...fresh, hasUnread: existing.hasUnread } : fresh;
            });
            // Đánh dấu hasUnread cho sender mới
            const newSender = merged.find(u => u.id === msg.senderId);
            if (newSender) newSender.hasUnread = true;
            // Sắp xếp: unread lên đầu
            this.users = [
              ...merged.filter(u => u.hasUnread),
              ...merged.filter(u => !u.hasUnread && u.online),
              ...merged.filter(u => !u.hasUnread && !u.online)
            ];
            this.cdr.detectChanges();
          }
        });
      }
    }
  }

  /** Polling: kiểm tra tin nhắn mới mỗi 3 giây */
  private startPolling() {
    this.pollTimer = setInterval(() => {
      if (!this.activeTarget) return;

      // Lấy ID tin nhắn mới nhất hiện có (bỏ qua tin optimistic có ID > 1 tỷ)
      const realMessages = this.messages.filter(m => m.id < 1_000_000_000_000);
      const latestId = realMessages.length > 0
        ? Math.max(...realMessages.map(m => m.id))
        : 0;

      const obs = this.activeTarget.type === 'user'
        ? this.chatService.getPrivateHistory(this.activeTarget.user.id)
        : this.chatService.getGroupHistory(this.activeTarget.group.id);

      obs.subscribe({
        next: (batch) => {
          // Chỉ thêm những tin nhắn mới (ID lớn hơn tin cuối cùng)
          const newMsgs = batch.filter(m =>
            m.id > latestId && !this.messages.some(existing => existing.id === m.id)
          );
          if (newMsgs.length > 0) {
            // Loại bỏ tin nhắn optimistic đã có bản thật từ server
            this.messages = this.messages.filter(m => {
              if (m.id >= 1_000_000_000_000) {
                // Đây là tin optimistic, kiểm tra xem server đã trả bản thật chưa
                return !newMsgs.some(nm =>
                  nm.senderId === m.senderId && nm.content === m.content
                );
              }
              return true;
            });
            this.messages = [...this.messages, ...newMsgs];
            this.cdr.detectChanges();
            console.log('[Poll] Nhận', newMsgs.length, 'tin nhắn mới');
          }
        }
      });
    }, 1000);
  }

  /** Polling: cập nhật trạng thái online và hasUnread mỗi 5 giây */
  private startUserPolling() {
    setInterval(() => {
      this.chatService.getUsers().subscribe({
        next: (freshUsers) => {
          // Cập nhật user đã có trong danh sách
          freshUsers.forEach(fresh => {
            const existing = this.users.find(u => u.id === fresh.id);
            if (existing) {
              existing.online = fresh.online;
              // Chỉ đồng bộ hasUnread từ server nếu user đó chưa được báo trước đó
              if (fresh.hasUnread && !existing.hasUnread) {
                existing.hasUnread = true;
              }
            }
          });
          // Thêm các user mới chưa có trong danh sách (ví dụ: user mới đăng ký)
          const newUsers = freshUsers.filter(
            fresh => !this.users.some(u => u.id === fresh.id)
          );
          if (newUsers.length > 0) {
            this.users = [...this.users, ...newUsers];
          }
          // Sắp xếp lại: unread lên đầu, sau đó online
          this.users = [
            ...this.users.filter(u => u.hasUnread),
            ...this.users.filter(u => !u.hasUnread && u.online),
            ...this.users.filter(u => !u.hasUnread && !u.online)
          ];
          this.cdr.detectChanges();
        }
      });
    }, 5000);
  }

  logout() { this.authService.logout(); }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
    this.wsService.disconnect();
    if (this.pollTimer) clearInterval(this.pollTimer);
  }
}
