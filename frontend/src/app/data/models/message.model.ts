export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';

export interface Message {
  id: number;
  senderId: number;
  senderName: string;
  senderAvatar?: string;
  receiverId?: number;
  groupId?: number;
  content?: string;
  type: MessageType;
  fileUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface MessagePayload {
  receiverId?: number;
  groupId?: number;
  content?: string;
  type: MessageType;
  fileUrl?: string;
}

export interface Group {
  id: number;
  groupName: string;
  adminId: number;
  lastMessageAt?: string;
  hasUnread?: boolean;
}
