export interface User {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
  online: boolean;
  hasUnread?: boolean;
  lastMessageAt?: string; // ISO-8601, null nếu chưa có tin nhắn
}

export interface AuthResponse {
  token: string;
  userId: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
}
