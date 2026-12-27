import { Component, input } from '@angular/core';

// Outline icons from Flowbite Icons (MIT), https://github.com/themesberg/flowbite-icons
@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.css',
})
export class Icon {
  name = input.required<string>();
}
