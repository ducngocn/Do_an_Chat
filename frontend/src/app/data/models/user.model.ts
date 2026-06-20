export interface User {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
  online: boolean;
  hasUnread?: boolean;
}

export interface AuthResponse {
  token: string;
  userId: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
}
