import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ChatComponent } from './chat.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { MessageListComponent } from './message-list/message-list.component';
import { ChatInputComponent } from './chat-input/chat-input.component';
import { AuthGuard } from '../../core/auth.guard';

@NgModule({
  declarations: [
    ChatComponent,
    SidebarComponent,
    MessageListComponent,
    ChatInputComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild([
      { path: '', component: ChatComponent, canActivate: [AuthGuard] }
    ])
  ]
})
export class ChatModule {}
