import { Component, Output, EventEmitter, OnDestroy } from '@angular/core';
import { ChatService } from '../../../data/services/chat.service';

@Component({
  selector: 'app-chat-input',
  templateUrl: './chat-input.component.html',
  styleUrls: ['./chat-input.component.css']
})
export class ChatInputComponent implements OnDestroy {

  @Output() send   = new EventEmitter<{ content: string; type: string; fileUrl?: string }>();
  @Output() typing = new EventEmitter<void>();

  text = '';
  uploading = false;
  private typingTimer: any;

  constructor(private chatService: ChatService) {}

  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendText();
    } else {
      this.typing.emit();
      // Debounce typing event
      clearTimeout(this.typingTimer);
      this.typingTimer = setTimeout(() => {}, 3000);
    }
  }

  sendText() {
    const content = this.text.trim();
    if (!content) return;
    this.send.emit({ content, type: 'TEXT' });
    this.text = '';
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    // Validate 20MB
    if (file.size > 20 * 1024 * 1024) {
      alert('File vượt quá giới hạn 20MB');
      return;
    }

    this.uploading = true;
    this.chatService.uploadFile(file).subscribe({
      next: (res) => {
        const type = file.type.startsWith('image/') ? 'IMAGE' : 'FILE';
        this.send.emit({ content: file.name, type, fileUrl: res.url });
        this.uploading = false;
      },
      error: () => {
        alert('Upload thất bại');
        this.uploading = false;
      }
    });
  }

  ngOnDestroy() { clearTimeout(this.typingTimer); }
}
