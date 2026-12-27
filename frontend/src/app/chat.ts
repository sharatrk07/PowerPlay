import { Component, ElementRef, OnDestroy, effect, inject, signal, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auth } from './auth';
import { Icon } from './icon';
import { BotIcon } from './bot-icon';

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
  template: `
    @if (open()) {
      <section class="chat panel" aria-label="Shopping assistant" (keydown.escape)="open.set(false)">
        <div class="top">
          <span class="who"><app-bot-icon class="small" /><strong>Shop assistant</strong></span>
          <button class="icon-button" aria-label="Close chat" (click)="open.set(false)"><app-icon name="close" /></button>
        </div>
        <div class="log" #log aria-live="polite">
          @for (m of messages(); track $index) {
            <div class="bubble" [class.mine]="m.mine">{{ m.text }}</div>
            @if (!m.mine) {
              @for (p of m.products; track p.id) {
                <a class="hit" [routerLink]="['/products', p.id]" (click)="navigated()">
                  @if (p.image) { <img [src]="p.image" alt=""> }
                  <span>{{ p.name }}<br><strong>{{ p.pricePaise / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</strong></span>
                </a>
              }
              @if (m.link) { <a class="go" [routerLink]="m.link.path" (click)="navigated()">{{ m.link.label }}</a> }
              @if ($last) {
                <div class="chips">
                  @for (c of m.chips; track c) { <button (click)="send(c)">{{ c }}</button> }
                </div>
              }
            }
          }
          @if (offline()) {
            <div class="bubble">The assistant is offline. <button (click)="connect()">Try again</button></div>
          }
        </div>
        <form (submit)="$event.preventDefault(); send(box.value); box.value = ''">
          <input #box maxlength="300" placeholder="Ask about products or orders" aria-label="Message">
          <button class="primary" [disabled]="offline()">Send</button>
        </form>
      </section>
    } @else {
      <button class="chat-toggle" aria-label="Open shop assistant" (click)="start()">
        <app-bot-icon />
        <span class="tip" aria-hidden="true">Ask me</span>
      </button>
    }
  `,
  styles: `
    .chat-toggle { position:fixed; right:18px; bottom:18px; z-index:30; width:64px; height:64px; border-radius:50%; padding:10px;
      background:linear-gradient(144deg, #AF40FF, #5B42F3 50%, #00A9C4); border:2px solid #fff; box-shadow:0 8px 22px #0006; cursor:pointer; }
    /* the same colours on hover, so the robot never fades: it grows, glows and shows its label */
    .chat-toggle:not(:disabled):hover, .chat-toggle:focus-visible { border-color:#fff; transform:scale(1.1); box-shadow:0 0 0 5px #5B42F366, 0 10px 26px #0007; }
    .tip { position:absolute; right:calc(100% + 12px); top:50%; translate:0 -50%; white-space:nowrap; padding:7px 12px; border-radius:10px;
      background:#151A2D; color:#fff; border:1px solid #ffffff55; font-weight:600; font-size:.85rem; opacity:0; pointer-events:none; transition:opacity .15s; }
    .chat-toggle:hover .tip, .chat-toggle:focus-visible .tip { opacity:1; }
    .who { display:flex; align-items:center; gap:10px; }
    app-bot-icon.small { width:36px; height:36px; padding:4px; border-radius:50%; background:linear-gradient(144deg, #AF40FF, #5B42F3 50%, #00A9C4); }
    .chat { position:fixed; right:18px; bottom:18px; z-index:30; width:360px; height:min(560px, calc(100dvh - 36px));
      display:flex; flex-direction:column; gap:10px; padding:14px; margin:0; box-shadow:0 12px 40px #0007; }
    @media (max-width: 480px) { .chat { inset:0; width:auto; height:100dvh; border-radius:0; } }
    .top { display:flex; justify-content:space-between; align-items:center; }
    .log { flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:8px; overscroll-behavior:contain; }
    .bubble { align-self:flex-start; max-width:90%; background:var(--raised); border-radius:14px; padding:9px 12px; white-space:pre-line; }
    .bubble.mine { align-self:flex-end; background:var(--brand); color:#fff; }
    .hit { display:flex; gap:10px; align-items:center; border:1px solid var(--line); border-radius:12px; padding:6px; flex:none; }
    .hit img { width:56px; height:56px; border-radius:8px; }
    .go { color:var(--link); font-weight:600; text-decoration:underline; }
    .chips { display:flex; flex-wrap:wrap; gap:6px; }
    .chips button { padding:6px 12px; border-radius:999px; font-size:.85rem; cursor:pointer; }
    form { display:flex; gap:8px; }
    form input { flex:1; min-width:0; }
  `,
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
      if (box) requestAnimationFrame(() => box.scrollTop = box.scrollHeight);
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
    socket.onmessage = e => this.messages.update(list => [...list, { mine: false, ...JSON.parse(e.data) as Reply }]);
    socket.onclose = () => this.offline.set(true);
  }

  send(text: string) {
    if (!text.trim() || this.socket?.readyState !== WebSocket.OPEN) return;
    this.messages.update(list => [...list, { mine: true, text: text.trim() }]);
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
