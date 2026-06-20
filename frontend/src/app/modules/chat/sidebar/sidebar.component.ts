import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { User, AuthResponse } from '../../../data/models/user.model';
import { Group } from '../../../data/models/message.model';
import { ChatTarget } from '../chat.component';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  @Input() users: User[] = [];
  @Input() groups: Group[] = [];
  @Input() me!: AuthResponse;
  @Input() activeTarget: ChatTarget | null = null;

  @Input() hiddenGroupIds: Set<number> = new Set();

  @Output() userSelected  = new EventEmitter<User>();
  @Output() groupSelected = new EventEmitter<Group>();
  @Output() logout        = new EventEmitter<void>();
  @Output() createGroup   = new EventEmitter<void>();
  @Output() manageGroup   = new EventEmitter<Group>();
  @Output() hideGroup     = new EventEmitter<number>();

  searchQuery = '';
  activeTab: 'users' | 'groups' = 'users';

  get hasUnreadUsers(): boolean {
    return this.users.some(u => u.hasUnread);
  }

  get hasUnreadGroups(): boolean {
    return this.groups.some(g => g.hasUnread && !this.hiddenGroupIds.has(g.id));
  }

  get filteredUsers() {
    const q = this.searchQuery.toLowerCase();
    return this.users.filter(u =>
      u.fullName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q));
  }

  get filteredGroups() {
    const q = this.searchQuery.toLowerCase();
    return this.groups.filter(g => 
      !this.hiddenGroupIds.has(g.id) && g.groupName.toLowerCase().includes(q)
    );
  }

  isActiveUser(user: User): boolean {
    return this.activeTarget?.type === 'user' && this.activeTarget.user.id === user.id;
  }

  isActiveGroup(group: Group): boolean {
    return this.activeTarget?.type === 'group' && this.activeTarget.group.id === group.id;
  }

  getInitial(name: string): string {
    return name ? name[0].toUpperCase() : '?';
  }
}
