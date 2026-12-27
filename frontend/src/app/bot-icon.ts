import { Component } from '@angular/core';

// The assistant's own mark: a robot's head inside a speech bubble
@Component({
  selector: 'app-bot-icon',
  template: `
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <path fill="#fff" d="M32 4C15.4 4 3 15.2 3 30c0 6.6 2.5 12.500 6.800 17.100L7 59.500c-.3 1.4 1.1 2.500 2.400 1.900l13.200-6.1c3 .8 6.1 1.2 9.400 1.200 16.600 0 29-11.200 29-26.500S48.600 4 32 4Z"/>
      <path stroke="#3B2FB8" stroke-width="3" stroke-linecap="round" d="M32 19v-5"/>
      <circle cx="32" cy="12" r="3.500" fill="#00B8D9"/>
      <rect x="11" y="26" width="6" height="12" rx="3" fill="#3B2FB8"/>
      <rect x="47" y="26" width="6" height="12" rx="3" fill="#3B2FB8"/>
      <rect x="15" y="19" width="34" height="27" rx="11" fill="#3B2FB8"/>
      <rect x="20" y="24" width="24" height="14" rx="7" fill="#10163A"/>
      <g class="eyes" fill="#4DF0FF"><circle cx="27" cy="31" r="3"/><circle cx="37" cy="31" r="3"/></g>
      <path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="M27 41q5 3 10 0"/>
    </svg>
  `,
  styles: `:host { display:block; flex:none; } .eyes { transform-origin:32px 31px; }`,
})
export class BotIcon {}
