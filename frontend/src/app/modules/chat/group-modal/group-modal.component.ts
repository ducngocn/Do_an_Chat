import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ChatService } from '../../../data/services/chat.service';
import { User } from '../../../data/models/user.model';
import { Group } from '../../../data/models/message.model';

export type ModalMode = 'create' | 'manage' | null;

@Component({
  selector: 'app-group-modal',
  templateUrl: './group-modal.component.html',
  styleUrls: ['./group-modal.component.css']
})
export class GroupModalComponent implements OnChanges {
  @Input() mode: ModalMode = null;
  @Input() group: Group | null = null;
  @Input() allUsers: User[] = [];
  @Input() myId: number | undefined;

  @Output() closed       = new EventEmitter<void>();
  @Output() groupCreated = new EventEmitter<Group>();
  @Output() memberAdded  = new EventEmitter<void>();
  @Output() memberRemoved = new EventEmitter<void>();

  // Create mode
  newGroupName = '';

  // Manage mode
  members: any[] = [];
  loadingMembers = false;
  activeTab: 'members' | 'add' = 'members';
  selectedUserIds: Set<number> = new Set();

  get isOpen(): boolean { return this.mode !== null; }

  get availableToAdd(): User[] {
    const memberIds = new Set(this.members.map((m: any) => m.id));
    return this.allUsers.filter(u => !memberIds.has(u.id) && u.id !== this.myId);
  }

  constructor(private chatService: ChatService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['mode'] || changes['group']) {
      this.selectedUserIds.clear();
      if (this.mode === 'manage' && this.group) {
        this.activeTab = 'members';
        this.loadMembers();
      }
      if (this.mode === 'create') {
        this.newGroupName = '';
      }
    }
  }

  toggleSelection(userId: number) {
    if (this.selectedUserIds.has(userId)) {
      this.selectedUserIds.delete(userId);
    } else {
      this.selectedUserIds.add(userId);
    }
  }

  loadMembers() {
    if (!this.group) return;
    this.loadingMembers = true;
    this.chatService.getGroupMembers(this.group.id).subscribe({
      next: (m) => { this.members = m; this.loadingMembers = false; },
      error: () => { this.loadingMembers = false; }
    });
  }

  submitCreate() {
    if (!this.newGroupName.trim()) return;
    this.chatService.createGroup(this.newGroupName.trim()).subscribe({
      next: (g) => {
        if (this.selectedUserIds.size > 0) {
          // Thêm các thành viên được chọn vào nhóm mới
          const requests = Array.from(this.selectedUserIds).map(userId => 
            this.chatService.addMember(g.id, userId).pipe(catchError(e => of(null)))
          );
          forkJoin(requests).subscribe(() => {
            this.groupCreated.emit(g);
            this.close();
          });
        } else {
          this.groupCreated.emit(g);
          this.close();
        }
      },
      error: () => alert('Tạo nhóm thất bại!')
    });
  }

  submitAddMember() {
    if (this.selectedUserIds.size === 0 || !this.group) return;
    const requests = Array.from(this.selectedUserIds).map(userId => 
      this.chatService.addMember(this.group!.id, userId).pipe(catchError(e => of(null)))
    );
    forkJoin(requests).subscribe(() => {
      this.selectedUserIds.clear();
      this.loadMembers();
      this.memberAdded.emit();
    });
  }

  removeMember(userId: number) {
    if (!this.group) return;
    if (!confirm('Bạn có chắc muốn xóa thành viên này?')) return;
    this.chatService.removeMember(this.group.id, userId).subscribe({
      next: () => { this.loadMembers(); this.memberRemoved.emit(); },
      error: () => alert('Xóa thành viên thất bại! Bạn có phải Admin không?')
    });
  }

  close() { this.closed.emit(); }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.close();
    }
  }
}
