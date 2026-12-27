// What the 3D player wears in the shop's 360° view: one entry for each kind of clothing.
import { Kit } from './player3d';
import { Colours, crest, readable, words } from './items';

type G = CanvasRenderingContext2D;
export interface Outfit {
  kit: Partial<Kit>;
  /** The part of the player to look at, from and to, in the model's own units. */
  view: [number, number];
}

const TOP: [number, number] = [7.6, 17.4], LEGS: [number, number] = [-.3, 11.4];
const SHORT = .66, LONG = 1.85, NONE = -100, KNEE = 5.3;

// The print canvas is 512 square: the neck is at the top, the waist at the bottom.
const block = (g: G, colour: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
};
const line = (g: G, colour: string, width: number, ...points: number[]) => {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
};

export function outfit(kind: string, c: Colours): Outfit | undefined {
  const top = (cuff: number, front: (g: G) => void, back: (g: G) => void, more: Partial<Kit> = {}, hood = false): Outfit => ({
    kit: {
      primary: c.main, second: c.main, sleeve: c.main, trim: c.trim, collar: c.trim, dark: c.dark,
      ...more, wear: { cuff, hem: NONE, hood, front, back },
    },
    view: TOP,
  });
  // shorts and track pants are worn with a plain dark-and-trim team shirt
  const bottom = (hem: number, colour: string): Outfit => ({
    kit: {
      primary: '#eef0f4', second: '#eef0f4', sleeve: '#eef0f4', collar: c.main, dark: colour, accent: c.trim,
      wear: { cuff: SHORT, hem, hood: false, front: g => crest(g, { ...c, accent: c.main }, 360, 120, 90, '#eef0f4'), back: () => {} },
    },
    view: LEGS,
  });
  const name = (g: G, y: number, text: string, size: number) => words(g, c, 256, y, text, size * 1.15, c.main, 360);
  const badge = (g: G, y: number, size: number, on = c.main) => crest(g, c, 256, y, size, on);
  const nameBack = (g: G) => name(g, 150, c.city, 70);

  switch (kind) {
    case 'fanjersey':
      return top(SHORT, g => { badge(g, 110, 130); name(g, 235, c.city, 76); name(g, 310, 'FAN ARMY', 46); },
        g => { nameBack(g); name(g, 260, 'FAN ARMY', 56); }, { sleeve: c.trim, collar: c.trim });
    case 'practice':
      return top(SHORT, g => {
        block(g, c.accent, 70, 0, 46, 512); block(g, c.accent, 396, 0, 46, 512);
        badge(g, 100, 110); name(g, 230, c.nick, 70); name(g, 300, 'PRACTICE', 44);
      }, nameBack);
    case 'tee':
      return top(SHORT, g => { badge(g, 130, 170); name(g, 270, c.city, 66); name(g, 335, c.nick, 44); }, nameBack);
    case 'logotee':
      return top(SHORT, g => {
        g.fillStyle = c.dark;
        g.strokeStyle = c.trim;
        g.lineWidth = 14;
        g.beginPath(); g.arc(256, 195, 150, 0, Math.PI * 2); g.fill(); g.stroke();
        badge(g, 195, 220, c.dark);
      }, g => badge(g, 110, 90));
    case 'trainingtee':
      return top(SHORT, g => {
        for (const y of [250, 340]) { line(g, c.trim, 34, 0, y, 512, y - 130); }
        crest(g, c, 360, 90, 90, c.main);
        name(g, 410, 'TRAINING', 56);
      }, nameBack);
    case 'polo':
      return top(SHORT, g => {
        line(g, c.trim, 14, 256, 0, 256, 150);
        g.fillStyle = readable(c.main, c.ink, c.accent);
        for (const y of [30, 75, 120]) { g.beginPath(); g.arc(256, y, 9, 0, Math.PI * 2); g.fill(); }
        block(g, c.trim, 190, 0, 46, 34); block(g, c.trim, 276, 0, 46, 34);
        crest(g, c, 360, 130, 85, c.main);
        name(g, 300, c.city, 60);
      }, nameBack);
    case 'sweat':
      return top(LONG, g => { badge(g, 135, 160); name(g, 285, c.nick, 84); block(g, c.trim, 0, 462, 512, 50); }, nameBack);
    case 'hoodie':
      return top(LONG, g => {
        line(g, readable(c.main, c.ink, c.accent), 9, 222, 0, 222, 120);
        line(g, readable(c.main, c.ink, c.accent), 9, 290, 0, 290, 120);
        badge(g, 195, 140);
        name(g, 305, c.city, 54);
        line(g, c.trim, 12, 130, 480, 180, 370, 332, 370, 382, 480);
      }, g => name(g, 240, c.nick, 80), { collar: c.dark }, true);
    case 'jacket':
      return top(LONG, g => {
        line(g, c.trim, 14, 256, 0, 256, 512);
        for (const x of [150, 362]) line(g, readable(c.main, c.ink, c.accent), 9, x, 350, x + (x < 256 ? 28 : -28), 430);
        crest(g, c, 362, 120, 90, c.main);
        words(g, c, 150, 135, c.nick, 40, c.main, 160);
      }, nameBack, { collar: c.dark }, true);
    case 'shorts':
      return bottom(KNEE + .5, c.main);
    case 'matchshorts':
      return bottom(KNEE, c.main);
    case 'trackpants':
      return bottom(NONE, c.main);
    default:
      return undefined;
  }
}
