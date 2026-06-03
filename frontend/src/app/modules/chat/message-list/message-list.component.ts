import { Component, Input, Output, EventEmitter, AfterViewChecked, ElementRef, ViewChild, OnChanges } from '@angular/core';
import { Message } from '../../../data/models/message.model';

@Component({
  selector: 'app-message-list',
  templateUrl: './message-list.component.html',
  styleUrls: ['./message-list.component.css']
})
export class MessageListComponent implements AfterViewChecked, OnChanges {

  @Input() messages: Message[] = [];
  @Input() myId!: number;
  @Input() hasMore = true;
  @Input() loading = false;

  @Output() loadMore = new EventEmitter<void>();

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef<HTMLDivElement>;

  private shouldScrollBottom = true;
  private prevLength = 0;

  ngOnChanges() {
    if (this.messages.length > this.prevLength) {
      // Nếu là lần đầu tải (prevLength === 0) hoặc tin nhắn mới thêm vào cuối (<= 2)
      if (this.prevLength === 0 || this.messages.length - this.prevLength <= 2) {
        this.shouldScrollBottom = true;
      }
    }
    this.prevLength = this.messages.length;
  }


  ngAfterViewChecked() {
    if (this.shouldScrollBottom) {
      this.scrollToBottom();
      this.shouldScrollBottom = false;
    }
  }

  onScroll(event: Event) {
    const el = event.target as HTMLDivElement;
    if (el.scrollTop < 80 && this.hasMore && !this.loading) {
      this.loadMore.emit();
    }
  }

  scrollToBottom() {
    try {
      const el = this.scrollContainer?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    } catch {}
  }

  isMine(msg: Message): boolean { return msg.senderId === this.myId; }

  isImage(msg: Message): boolean { return msg.type === 'IMAGE'; }

  formatTime(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
}
