import { Component, ElementRef, OnDestroy, effect, inject, signal, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Icon } from '../../shared/icon/icon';
import { BotIcon } from '../../shared/bot-icon/bot-icon';

interface Reply {
  text: string;
  chips: string[];
  products: { id: string; name: string; pricePaise: number; image: string | null }[];
  link: { label: string; path: string } | null;
}
type Message = { mine: true; text: string } | ({ mine: false } & Reply);

// The shopping assistant: a small panel that talks to chat-service over a WebSocket
@Component({
  selector: 'app-chat',
  imports: [CurrencyPipe, RouterLink, Icon, BotIcon],
  templateUrl: './chat.html',
  styleUrl: './chat.css',
})
export class Chat implements OnDestroy {
  private auth = inject(Auth);
  private log = viewChild<ElementRef<HTMLElement>>('log');
  private socket?: WebSocket;
  open = signal(false);
  offline = signal(false);
  messages = signal<Message[]>([]);

  constructor() {
    // keep the newest message in view
    effect(() => {
      this.messages();
      const box = this.log()?.nativeElement;
      if (box) requestAnimationFrame(() => (box.scrollTop = box.scrollHeight));
    });
  }

  start() {
    this.open.set(true);
    if (!this.socket || this.socket.readyState > WebSocket.OPEN) this.connect();
  }

  connect() {
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${scheme}://${location.host}/ws/chat`);
    this.socket = socket;
    this.offline.set(false);
    this.messages.set([]); // a new connection is a new conversation
    socket.onmessage = (e) =>
      this.messages.update((list) => [...list, { mine: false, ...(JSON.parse(e.data) as Reply) }]);
    socket.onclose = () => this.offline.set(true);
  }

  send(text: string) {
    if (!text.trim() || this.socket?.readyState !== WebSocket.OPEN) return;
    this.messages.update((list) => [...list, { mine: true, text: text.trim() }]);
    this.socket.send(JSON.stringify({ text: text.trim(), token: this.auth.current() }));
  }

  // On a phone the panel covers the page, so close it to show where the link went
  navigated() {
    if (matchMedia('(max-width: 480px)').matches) this.open.set(false);
  }

  ngOnDestroy() {
    this.socket?.close();
  }
}
