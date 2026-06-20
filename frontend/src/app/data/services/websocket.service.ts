import { Injectable, OnDestroy, NgZone } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { BehaviorSubject, Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class WebSocketService implements OnDestroy {

  private client!: Client;
  private groupSubs = new Map<number, StompSubscription>();

  // Trạng thái kết nối (observable để component có thể theo dõi)
  connected$ = new BehaviorSubject<boolean>(false);

  // Streams
  messageReceived$ = new Subject<any>();
  typingReceived$  = new Subject<any>();
  readReceived$    = new Subject<any>();
  presence$        = new Subject<any>();

  constructor(
    private authService: AuthService,
    private ngZone: NgZone
  ) {}

  connect() {
    const token = this.authService.getToken();
    if (!token || this.connected$.value) return;

    console.log('[WS] Bắt đầu kết nối WebSocket tới:', environment.wsUrl);

    this.client = new Client({
      webSocketFactory: () => new SockJS(environment.wsUrl) as any,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,

      debug: (msg: string) => {
        // Chỉ log các sự kiện quan trọng, bỏ qua heartbeat
        if (!msg.includes('heart-beat')) {
          console.log('[STOMP]', msg);
        }
      },

      onConnect: () => {
        this.ngZone.run(() => {
          console.log('[WS] ✅ Kết nối STOMP thành công!');
          this.connected$.next(true);
        });

        // Subscribe vào inbox cá nhân
        this.client.subscribe('/user/queue/messages', (msg: IMessage) => {
          this.ngZone.run(() => {
            console.log('[WS] 📩 Nhận tin nhắn:', msg.body);
            this.messageReceived$.next(JSON.parse(msg.body));
          });
        });

        this.client.subscribe('/user/queue/typing', (msg: IMessage) => {
          this.ngZone.run(() => this.typingReceived$.next(JSON.parse(msg.body)));
        });

        this.client.subscribe('/user/queue/read', (msg: IMessage) => {
          this.ngZone.run(() => this.readReceived$.next(JSON.parse(msg.body)));
        });

        this.client.subscribe('/topic/presence', (msg: IMessage) => {
          this.ngZone.run(() => this.presence$.next(JSON.parse(msg.body)));
        });
      },

      onStompError: (frame) => {
        this.ngZone.run(() => {
          console.error('[WS] ❌ STOMP Error:', frame.headers['message'], frame.body);
          this.connected$.next(false);
        });
      },

      onWebSocketError: (event) => {
        this.ngZone.run(() => {
          console.error('[WS] ❌ WebSocket Error:', event);
          this.connected$.next(false);
        });
      },

      onDisconnect: () => {
        this.ngZone.run(() => {
          console.log('[WS] 🔌 Ngắt kết nối');
          this.connected$.next(false);
        });
      }
    });

    this.client.activate();
  }

  subscribeToGroup(groupId: number) {
    if (!this.connected$.value) {
      console.warn('[WS] Chưa kết nối, không thể subscribe group', groupId);
      return;
    }
    // Tránh subscribe trùng
    if (this.groupSubs.has(groupId)) return;

    const sub = this.client.subscribe(`/topic/group.${groupId}`, (msg: IMessage) => {
      this.ngZone.run(() => {
        console.log('[WS] 📩 Group msg:', msg.body);
        this.messageReceived$.next(JSON.parse(msg.body));
      });
    });
    this.groupSubs.set(groupId, sub);
  }

  unsubscribeFromGroup(groupId: number) {
    if (this.groupSubs.has(groupId)) {
      this.groupSubs.get(groupId)?.unsubscribe();
      this.groupSubs.delete(groupId);
      console.log('[WS] Đã hủy đăng ký nhóm', groupId);
    }
  }

  sendPrivate(receiverId: number, content: string, type = 'TEXT', fileUrl?: string) {
    if (!this.connected$.value) {
      console.error('[WS] Không thể gửi tin - chưa kết nối WebSocket!');
      return;
    }
    this.client.publish({
      destination: '/app/chat.private',
      body: JSON.stringify({ receiverId, content, type, fileUrl })
    });
  }

  sendGroup(groupId: number, content: string, type = 'TEXT', fileUrl?: string) {
    if (!this.connected$.value) {
      console.error('[WS] Không thể gửi tin nhóm - chưa kết nối WebSocket!');
      return;
    }
    this.client.publish({
      destination: '/app/chat.group',
      body: JSON.stringify({ groupId, content, type, fileUrl })
    });
  }

  sendTyping(receiverId?: number, groupId?: number) {
    if (!this.connected$.value) return;
    this.client.publish({
      destination: '/app/chat.typing',
      body: JSON.stringify({ receiverId, groupId })
    });
  }

  sendRead(partnerId: number) {
    if (!this.connected$.value) return;
    this.client.publish({
      destination: '/app/chat.read',
      body: JSON.stringify({ partnerId })
    });
  }

  disconnect() {
    this.groupSubs.forEach(sub => sub.unsubscribe());
    this.groupSubs.clear();
    this.client?.deactivate();
    this.connected$.next(false);
  }

  ngOnDestroy() { this.disconnect(); }
}
