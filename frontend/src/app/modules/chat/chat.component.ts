import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../data/services/auth.service';
import { WebSocketService } from '../../data/services/websocket.service';
import { ChatService } from '../../data/services/chat.service';
import { User, AuthResponse } from '../../data/models/user.model';
import { Message } from '../../data/models/message.model';
import { Group } from '../../data/models/message.model';
import { ModalMode } from './group-modal/group-modal.component';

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
  isRemovedFromCurrentGroup = false;
  hasMoreMessages = true;
  wsConnected = false;

  // Modal state
  modalMode: ModalMode = null;
  modalGroup: Group | null = null;

  private subs: Subscription[] = [];
  private pollTimer: any = null;
  private groupPollTimer: any = null;
  private knownGroupIds = new Set<number>();
  hiddenGroupIds = new Set<number>();

  constructor(
    private authService: AuthService,
    private wsService: WebSocketService,
    private chatService: ChatService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.me = this.authService.getCurrentUser()!;

    // Load hidden groups
    const savedHidden = localStorage.getItem('hiddenGroups_' + this.me.userId);
    if (savedHidden) {
      try {
        this.hiddenGroupIds = new Set(JSON.parse(savedHidden));
      } catch (e) {}
    }

    // Kết nối WebSocket
    this.wsService.connect();

    // Theo dõi trạng thái kết nối WebSocket
    this.subs.push(
      this.wsService.connected$.subscribe(status => {
        this.wsConnected = status;
        console.log('[Chat] WebSocket connected:', status);
        if (status) {
          this.subscribeToAllGroups();
        }
      })
    );

    // Tải danh sách users và groups
    this.loadUsers();
    this.chatService.getMyGroups().subscribe({
      next: g => {
        this.groups = this.sortGroups(g);
        this.groups.forEach(gr => this.knownGroupIds.add(Number(gr.id)));
        this.subscribeToAllGroups();
      },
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

    // Polling: kiểm tra nhóm mới mỗi 5 giây (đảm bảo nhóm mới luôn xuất hiện)
    this.startGroupPolling();
  }

  private subscribeToAllGroups() {
    if (this.wsConnected && this.groups && this.groups.length > 0) {
      this.groups.forEach(g => this.wsService.subscribeToGroup(g.id));
    }
  }

  loadUsers() {
    this.chatService.getUsers().subscribe({
      next: users => {
        this.users = this.sortUsers(users);
      },
      error: err => console.error('[Chat] Lỗi tải users:', err)
    });
  }

  /** Sắp xếp: tin nhắn gần nhất lên đầu */
  private sortUsers(users: User[]): User[] {
    return [...users].sort((a, b) => {
      const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
      const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
      return bTime - aTime; // Mới nhất lên đầu
    });
  }

  private sortGroups(groups: Group[]): Group[] {
    return [...groups].sort((a, b) => {
      const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
      const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
      return bTime - aTime; // Mới nhất lên đầu
    });
  }

  openUserChat(user: User) {
    this.activeTarget = { type: 'user', user };
    this.isRemovedFromCurrentGroup = false;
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
    this.isRemovedFromCurrentGroup = false;
    this.messages = [];
    this.hasMoreMessages = true;
    if (group.hasUnread) {
      group.hasUnread = false;
    }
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
        
        batch.forEach(m => {
          if (m.type === 'SYSTEM') {
            try {
              const sysData = JSON.parse(m.content || '');
              if (sysData.action === 'REMOVE' && sysData.targetId === this.me?.userId) {
                if (this.activeTarget?.type === 'group' && this.activeTarget.group.id === m.groupId) {
                  this.isRemovedFromCurrentGroup = true;
                }
              } else if (sysData.action === 'ADD' && sysData.targetId === this.me?.userId) {
                if (this.activeTarget?.type === 'group' && this.activeTarget.group.id === m.groupId) {
                  this.isRemovedFromCurrentGroup = false;
                }
              }
              m.content = sysData.text;
            } catch (e) { }
          }
        });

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
    
    // Gọi onNewMessage để xử lý thêm vào mảng và đẩy người này lên đầu sidebar
    this.onNewMessage(optimisticMsg);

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
    if (msg.type === 'SYSTEM') {
      try {
        const sysData = JSON.parse(msg.content || '');
        if (sysData.action === 'REMOVE' && sysData.targetId === this.me.userId) {
          // Hủy đăng ký WebSocket để không nhận thông báo (dấu chấm xanh) nữa
          this.wsService.unsubscribeFromGroup(msg.groupId!);
          
          if (this.activeTarget?.type === 'group' && this.activeTarget.group.id === msg.groupId) {
            this.isRemovedFromCurrentGroup = true;
          }
        } else if (sysData.action === 'ADD' && sysData.targetId === this.me.userId) {
          // Nếu được thêm lại, mở khóa UI
          if (this.activeTarget?.type === 'group' && this.activeTarget.group.id === msg.groupId) {
            this.isRemovedFromCurrentGroup = false;
          }
        }
        msg.content = sysData.text;
      } catch (e) {
        // Không phải dạng JSON thì giữ nguyên msg.content
      }
    }

    const isForCurrentChat =
      this.activeTarget &&
      ((this.activeTarget.type === 'user' &&
        ((msg.senderId === this.activeTarget.user.id && msg.receiverId === this.me.userId) ||
         (msg.senderId === this.me.userId && msg.receiverId === this.activeTarget.user.id))) ||
      (this.activeTarget.type === 'group' && msg.groupId === this.activeTarget.group.id));

    // 1. Cập nhật giao diện mảng tin nhắn nếu đang mở đoạn chat đó
    if (isForCurrentChat) {
      // Nếu đã bị xóa khỏi nhóm hiện tại, KHÔNG append thêm tin nhắn nào gửi sau đó
      if (this.activeTarget?.type === 'group' && this.isRemovedFromCurrentGroup && msg.type !== 'SYSTEM') {
        return;
      }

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
    }

    // 2. Cập nhật Sidebar khi có tin nhắn P2P
    if (!msg.groupId) {
      const partnerId = Number(msg.senderId) === Number(this.me.userId) ? Number(msg.receiverId) : Number(msg.senderId);
      if (partnerId) {
        const partnerIdx = this.users.findIndex(u => Number(u.id) === partnerId);
        const timestamp = msg.createdAt || new Date().toISOString();

        if (partnerIdx >= 0) {
          // Xoá khỏi vị trí hiện tại, nhét vào đầu danh sách
          const partner = { ...this.users[partnerIdx] };
          partner.lastMessageAt = timestamp;
          if (Number(msg.senderId) !== Number(this.me.userId) && !isForCurrentChat) {
            partner.hasUnread = true;
          }
          const rest = this.users.filter((_, i) => i !== partnerIdx);
          this.users = [partner, ...rest];
          this.cdr.detectChanges();
        } else {
          // Partner mới chưa có trong list -> reload từ server rồi nhét vào đầu
          this.chatService.getUsers().subscribe({
            next: (freshUsers) => {
              const newPartner = freshUsers.find(u => Number(u.id) === partnerId);
              if (newPartner) {
                newPartner.lastMessageAt = timestamp;
                if (Number(msg.senderId) !== Number(this.me.userId) && !isForCurrentChat) {
                  newPartner.hasUnread = true;
                }
                // Giữ danh sách hiện tại, chỉ thêm partner mới vào đầu
                this.users = [newPartner, ...this.users.filter(u => Number(u.id) !== partnerId)];
              }
              this.cdr.detectChanges();
            }
          });
        }
      }
    } else {
      // 3. Cập nhật Sidebar khi có tin nhắn Group
      const groupIdx = this.groups.findIndex(g => Number(g.id) === Number(msg.groupId));
      const timestamp = msg.createdAt || new Date().toISOString();

      // Nếu nhóm đang bị ẩn thì hiện lại
      if (this.hiddenGroupIds.has(Number(msg.groupId))) {
        this.hiddenGroupIds.delete(Number(msg.groupId));
        this.saveHiddenGroups();
      }

      if (groupIdx >= 0) {
        console.log('[Chat] Cập nhật Group ĐÃ CÓ trong list:', msg.groupId);
        const group = { ...this.groups[groupIdx] };
        group.lastMessageAt = timestamp;
        if (Number(msg.senderId) !== Number(this.me.userId) && !isForCurrentChat) {
          group.hasUnread = true;
        }
        const rest = this.groups.filter((_, i) => i !== groupIdx);
        this.groups = [group, ...rest];
        this.cdr.detectChanges();
      } else {
        console.log('[Chat] Group MỚI, chờ 500ms để reload từ server:', msg.groupId);
        // Group mới chưa có trong list -> reload từ server (delay 500ms để chờ Backend DB commit transaction)
        setTimeout(() => {
          this.chatService.getMyGroups().subscribe({
            next: (freshGroups) => {
              const newGroup = freshGroups.find(g => Number(g.id) === Number(msg.groupId));
              console.log('[Chat] Kết quả tìm newGroup trong freshGroups:', newGroup);
              if (newGroup) {
                newGroup.lastMessageAt = timestamp;
                if (Number(msg.senderId) !== Number(this.me.userId) && !isForCurrentChat) {
                  newGroup.hasUnread = true;
                }
                this.groups = [newGroup, ...this.groups.filter(g => Number(g.id) !== Number(msg.groupId))];
                this.wsService.subscribeToGroup(newGroup.id);
                console.log('[Chat] Đã đẩy newGroup lên đầu và đánh dấu hasUnread=', newGroup.hasUnread);
              }
              this.cdr.detectChanges();
            }
          });
        }, 500);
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

  /** Polling danh sách: cập nhật online, hasUnread và tự động sort lại nếu có thay đổi */
  private startUserPolling() {
    setInterval(() => {
      this.chatService.getUsers().subscribe({
        next: (freshUsers) => {
          let changed = false;
          freshUsers.forEach(fresh => {
            const existing = this.users.find(u => Number(u.id) === Number(fresh.id));
            if (existing) {
              if (existing.online !== fresh.online) {
                existing.online = fresh.online;
                changed = true;
              }
              if (existing.hasUnread !== fresh.hasUnread) {
                existing.hasUnread = fresh.hasUnread;
                changed = true;
              }
              if (existing.lastMessageAt !== fresh.lastMessageAt) {
                existing.lastMessageAt = fresh.lastMessageAt;
                changed = true;
              }
            } else {
              // User mới chưa có -> thêm vào danh sách
              this.users = [...this.users, fresh];
              changed = true;
            }
          });
          
          if (changed) {
            // Sắp xếp lại dựa trên lastMessageAt mới nhất
            this.users = this.sortUsers(this.users);
            this.cdr.detectChanges();
          }
        }
      });
    }, 5000);
  }

  /** Polling nhóm: phát hiện nhóm mới mỗi 5 giây */
  private startGroupPolling() {
    // Lưu danh sách group IDs hiện tại
    this.groups.forEach(g => this.knownGroupIds.add(Number(g.id)));

    this.groupPollTimer = setInterval(() => {
      this.chatService.getMyGroups().subscribe({
        next: (freshGroups) => {
          let changed = false;

          freshGroups.forEach(fresh => {
            const freshId = Number(fresh.id);
            const existing = this.groups.find(g => Number(g.id) === freshId);

            if (!existing && !this.knownGroupIds.has(freshId)) {
              // Nhóm MỚI hoàn toàn → thêm vào đầu danh sách, đánh dấu unread
              console.log('[GroupPoll] 🆕 Phát hiện nhóm mới:', fresh.groupName, fresh.id);
              fresh.hasUnread = true;
              fresh.lastMessageAt = new Date().toISOString();
              this.groups = [fresh, ...this.groups];
              this.knownGroupIds.add(freshId);
              // Subscribe WebSocket cho nhóm mới
              if (this.wsConnected) {
                this.wsService.subscribeToGroup(fresh.id);
              }
              changed = true;
            } else if (!existing && this.knownGroupIds.has(freshId)) {
              // Nhóm đã biết nhưng không còn trong list (có thể bị xóa rồi thêm lại)
              // Không cần xử lý thêm
            }
          });

          if (changed) {
            this.cdr.detectChanges();
          }
        }
      });
    }, 5000);
  }

  /** Lấy timestamp mới nhất trong 2 ISO string */
  private maxDate(a?: string, b?: string): string | undefined {
    if (!a) return b;
    if (!b) return a;
    return a > b ? a : b;
  }

  // ===== Group Modal handlers =====
  onCreateGroup() {
    this.modalMode = 'create';
    this.modalGroup = null;
  }

  onManageGroup(group: Group) {
    this.modalMode = 'manage';
    this.modalGroup = group;
  }

  onModalClosed() {
    this.modalMode = null;
    this.modalGroup = null;
  }

  onGroupCreated(newGroup: Group) {
    this.groups = [newGroup, ...this.groups];
    this.knownGroupIds.add(Number(newGroup.id));
    if (this.wsConnected) {
      this.wsService.subscribeToGroup(newGroup.id);
    }
  }

  saveHiddenGroups() {
    localStorage.setItem('hiddenGroups_' + this.me.userId, JSON.stringify(Array.from(this.hiddenGroupIds)));
  }

  onHideGroup(groupId: number) {
    this.hiddenGroupIds.add(groupId);
    this.saveHiddenGroups();
    this.groups = [...this.groups]; // trigger change detection for sidebar
    if (this.activeTarget?.type === 'group' && this.activeTarget.group.id === groupId) {
      this.activeTarget = null;
    }
  }

  logout() { this.authService.logout(); }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
    this.wsService.disconnect();
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this.groupPollTimer) clearInterval(this.groupPollTimer);
  }
}
