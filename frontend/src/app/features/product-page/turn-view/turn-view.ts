import { httpResource } from '@angular/common/http';
import {
  Component, DestroyRef, ElementRef, computed, effect, inject, input, output, signal, untracked, viewChild,
} from '@angular/core';
import { ProductDetail } from '../../../core/catalogue.models';
import { LeagueTeam } from '../../../core/league.models';
import type { Turntable } from '../../../player3d/turntable';

/** The four pictures taken from the 3D model. */
export const ANGLES = [
  { name: 'Front', turn: 0 },
  { name: 'Right side', turn: -Math.PI / 2 },
  { name: 'Back', turn: Math.PI },
  { name: 'Left side', turn: Math.PI / 2 },
];

@Component({
  selector: 'app-turn-view',
  templateUrl: './turn-view.html',
  styleUrl: './turn-view.css',
})
export class TurnView {
  readonly product = input.required<ProductDetail>();
  /** Sends one picture for each of ANGLES once the model is on screen, or none if it cannot be shown. */
  readonly pictures = output<string[]>();
  readonly failed = output<void>();

  private readonly league = httpResource<LeagueTeam[]>(() => '/api/v1/league');
  private readonly team = computed(() =>
    this.league.hasValue() ? this.league.value().find((t) => t.code === this.product().team_code) : undefined,
  );
  readonly state = signal<'loading' | 'ready' | 'unavailable'>('loading');
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private view?: Turntable;
  private wanted = 0;

  constructor() {
    effect(() => {
      const host = this.host().nativeElement, product = this.product(), team = this.team();
      if (team) untracked(() => void this.load(host, product, team));
    });
    inject(DestroyRef).onDestroy(() => {
      this.wanted++;
      this.view?.dispose();
    });
  }

  face(angle: number) {
    this.view?.face(angle);
  }

  turn(direction: number) {
    this.view?.turnBy((direction * Math.PI) / 4);
  }

  private async load(host: HTMLElement, product: ProductDetail, team: LeagueTeam) {
    const mine = ++this.wanted;
    this.view?.dispose();
    this.view = undefined;
    host.replaceChildren();
    this.state.set('loading');
    this.pictures.emit([]);
    try {
      // the picture's file name says what kind of thing this is: /gear/tide-mug.svg
      const kind = /\/gear\/\w+-(\w+)\.svg$/.exec(product.images[0]?.url ?? '')?.[1];
      if (!kind) throw new Error('no model');
      // three.js is only downloaded when a product is opened
      const { createTurntable, itemSubject, wearerSubject } = await import('../../../player3d/turntable');
      const words = team.name.split(' ');
      const colours = {
        main: team.primary_colour, dark: team.dark_colour, trim: team.trim_colour, ink: team.ink_colour,
        accent: team.accent_colour, crestPath: team.crest_path,
        city: words.slice(0, -1).join(' ').toUpperCase(), nick: words.at(-1)!.toUpperCase(),
      };
      let subject = itemSubject(kind, colours);
      if (!subject) {
        const get = async (file: string) => {
          const response = await fetch(`/players/${file}`);
          if (!response.ok) throw new Error(file);
          return response;
        };
        const [meta, data] = await Promise.all([
          get(`${team.body}.json`).then((r) => r.json()),
          get(`${team.body}.bin`).then((r) => r.arrayBuffer()),
        ]);
        const player = team.players[0];
        subject = wearerSubject(kind, colours, meta, data, {
          primary: team.primary_colour, second: team.second_colour, dark: team.dark_colour, trim: team.trim_colour,
          sleeve: team.sleeve_colour, collar: team.collar_colour, ink: team.ink_colour, accent: team.accent_colour,
          skin: player.skin_colour, hair: player.hair_colour, eye: player.eye_colour,
          shortName: colours.city, crestPath: team.crest_path,
        });
      }
      if (mine !== this.wanted) return;
      if (!subject) throw new Error('no model');
      const canvas = host.appendChild(document.createElement('canvas'));
      canvas.setAttribute('aria-label', `${product.name} in 3D. Drag to turn it.`);
      canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab';
      this.view = createTurntable(canvas, subject);
      this.state.set('ready');
      // the face and print pictures arrive a moment after the model
      setTimeout(() => {
        if (mine === this.wanted) this.pictures.emit(this.view!.pictures(ANGLES.map((a) => a.turn)));
      }, 600);
    } catch {
      if (mine !== this.wanted) return;
      this.state.set('unavailable');
      this.failed.emit();
    }
  }
}
