import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Message, Group } from '../models/message.model';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class ChatService {

  constructor(private http: HttpClient) {}

  getUsers() {
    return this.http.get<User[]>(`${environment.apiUrl}/users/online`);
  }

  getMe() {
    return this.http.get<User>(`${environment.apiUrl}/users/me`);
  }

  getPrivateHistory(partnerId: number, beforeId?: number) {
    const params = beforeId ? `?before=${beforeId}` : '';
    return this.http.get<Message[]>(`${environment.apiUrl}/messages/${partnerId}${params}`);
  }

  getGroupHistory(groupId: number, beforeId?: number) {
    const params = beforeId ? `?before=${beforeId}` : '';
    return this.http.get<Message[]>(`${environment.apiUrl}/messages/groups/${groupId}${params}`);
  }

  uploadFile(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>(`${environment.apiUrl}/files/upload`, form);
  }

  getMyGroups() {
    return this.http.get<Group[]>(`${environment.apiUrl}/groups?t=${new Date().getTime()}`);
  }

  getGroupMembers(groupId: number) {
    return this.http.get<{id: number; username: string; fullName: string; avatarUrl?: string}[]>(
      `${environment.apiUrl}/groups/${groupId}/members`
    );
  }

  markRead(partnerId: number) {
    return this.http.post<void>(`${environment.apiUrl}/messages/${partnerId}/read`, {});
  }

  createGroup(groupName: string) {
    return this.http.post<Group>(`${environment.apiUrl}/groups`, { groupName });
  }

  addMember(groupId: number, userId: number) {
    return this.http.post(`${environment.apiUrl}/groups/${groupId}/members/${userId}`, {});
  }

  removeMember(groupId: number, userId: number) {
    return this.http.delete(`${environment.apiUrl}/groups/${groupId}/members/${userId}`);
  }

  sendPrivateMessage(receiverId: number, content: string, type: string, fileUrl?: string) {
    return this.http.post<Message>(`${environment.apiUrl}/messages/private`, {
      receiverId, content, type, fileUrl
    });
  }

  sendGroupMessage(groupId: number, content: string, type: string, fileUrl?: string) {
    return this.http.post<Message>(`${environment.apiUrl}/messages/group`, {
      groupId, content, type, fileUrl
    });
  }
}
