// The team's bats and accessories as small 3D models, built in code from the team colours and crest.
import * as THREE from 'three';

export interface Colours {
  main: string; dark: string; trim: string; ink: string; accent: string;
  city: string; nick: string; crestPath: string;
}
export interface Item {
  object: THREE.Object3D;
  /** The angle it is first shown at. */
  start?: number;
  /** Things that move on their own, such as a flag. */
  move?: (seconds: number) => void;
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** How bright a #rrggbb colour is, for picking a print that can be read on it. */
function light(hex: string) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}

export function readable(background: string, ...choices: string[]) {
  const contrast = (colour: string) => {
    const [low, high] = [light(colour), light(background)].sort((a, b) => a - b);
    return (high + .05) / (low + .05);
  };
  return choices.find(c => contrast(c) >= 3)
    ?? [...choices, '#ffffff', '#101830'].sort((a, b) => contrast(b) - contrast(a))[0];
}

export function crest(g: CanvasRenderingContext2D, c: Colours, x: number, y: number, size: number, on: string) {
  const path = new Path2D(c.crestPath);
  g.save();
  g.translate(x, y);
  g.scale(size / 88, size / 88);
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.strokeStyle = readable(on, c.accent, c.ink) === c.dark ? '#ffffff' : c.dark;
  g.stroke(path);
  g.fillStyle = readable(on, c.accent, c.ink);
  g.fill(path);
  g.restore();
}

export function words(g: CanvasRenderingContext2D, c: Colours, x: number, y: number, text: string,
    size: number, on: string, width = 400) {
  g.font = `700 ${size}px Impact, 'Arial Narrow', 'Arial Black', sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = readable(on, c.ink, c.accent);
  g.fillText(text, x, y, width);
}

function paint(w: number, h: number, draw: Draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const fill = (g: CanvasRenderingContext2D, colour: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
};

const cloth = (colour: string, roughness = .7, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color: colour, roughness, metalness, side: THREE.DoubleSide });
const printed = (map: THREE.Texture, roughness = .6) =>
  new THREE.MeshStandardMaterial({ map, roughness, side: THREE.DoubleSide });

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], parent: THREE.Object3D,
    x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** A flat print laid just over a surface. */
function decal(parent: THREE.Object3D, w: number, h: number, draw: Draw, x: number, y: number, z: number, back = false) {
  const map = paint(Math.round(256 * w / Math.max(w, h)) * 2, Math.round(256 * h / Math.max(w, h)) * 2, draw);
  const m = mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }),
    parent, x, y, z);
  m.castShadow = false;
  if (back) m.rotation.y = Math.PI;
  return m;
}

function outline(points: (g: THREE.Shape) => void) {
  const shape = new THREE.Shape();
  points(shape);
  return shape;
}

const rounded = (w: number, h: number, r: number) => outline(s => {
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
});

/** A soft-edged block centred on the middle; `depth` includes the rounded edges. */
function slab(shape: THREE.Shape, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 24,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

const tube = (parent: THREE.Object3D, points: [number, number, number][], radius: number, material: THREE.Material) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 64, radius, 14),
    material, parent);

const ring = (parent: THREE.Object3D, radius: number, thick: number, material: THREE.Material,
    x: number, y: number, z: number, arc = Math.PI * 2) =>
  mesh(new THREE.TorusGeometry(radius, thick, 12, 64, arc), material, parent, x, y, z);

/** Wraps a print round a turned shape, with the middle of the print facing the front. */
function wrapped(geometry: THREE.BufferGeometry, parent: THREE.Object3D, map: THREE.Texture, y = 0, roughness = .5) {
  const m = mesh(geometry, printed(map, roughness), parent, 0, y, 0);
  m.rotation.y = Math.PI;
  return m;
}

/** A sheet of cloth whose lettering reads correctly from both sides. */
function twoSided(geometry: THREE.BufferGeometry, map: THREE.Texture, parent: THREE.Object3D, x = 0, y = 0) {
  const front = mesh(geometry, printed(map, .9), parent, x, y);
  (front.material as THREE.Material).side = THREE.FrontSide;
  const behind = map.clone();
  behind.wrapS = THREE.RepeatWrapping;
  behind.repeat.x = -1;
  const back = mesh(geometry, printed(behind, .9), parent, x, y);
  (back.material as THREE.Material).side = THREE.BackSide;
}

/** Crest and name on the front of a wrapped print, and the crest again on the back. */
function around(g: CanvasRenderingContext2D, c: Colours, w: number, crestY: number, size: number,
    text: string, textY: number, on: string) {
  crest(g, c, w / 2, crestY, size, on);
  words(g, c, w / 2, textY, text, size * .34, on, w / 3);
  crest(g, c, 0, crestY, size * .8, on);
  crest(g, c, w, crestY, size * .8, on);
}

function mug(c: Colours): Item {
  const o = new THREE.Group();
  const map = paint(1024, 356, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    fill(g, c.trim, 0, 26, w, 24);
    around(g, c, w, 166, 180, c.city, 302, c.main);
  });
  wrapped(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 64, 1, true), o, map, 0, .25);
  const china = cloth('#f4f2ee', .25);
  mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.55, 64, 1, true), china, o);
  mesh(new THREE.CircleGeometry(1.2, 64), cloth(c.dark), o, 0, -1.3, 0).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(1.1, 64), cloth('#3a1f10', .2), o, 0, .9, 0).rotation.x = -Math.PI / 2;
  ring(o, 1.15, .07, china, 0, 1.3, 0).rotation.x = Math.PI / 2;
  ring(o, .75, .17, cloth(c.main, .25), 1.2, 0, 0, Math.PI).rotation.z = -Math.PI / 2;
  return { object: o };
}

function bottle(c: Colours): Item {
  const o = new THREE.Group();
  const profile = [[0, -2], [.8, -2], [.92, -1.85], [.92, .9], [.82, 1.25], [.5, 1.6], [.46, 1.85], [0, 1.85]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const map = paint(1024, 680, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    fill(g, c.trim, 0, h * .3, w, 20);
    fill(g, c.trim, 0, h * .84, w, 20);
    around(g, c, w, h * .5, 180, c.nick, h * .7, c.main);
  });
  const body = new THREE.LatheGeometry(profile, 64);
  // place the print by height, not by the profile's unevenly spaced points
  const at = body.getAttribute('position'), uv = body.getAttribute('uv');
  for (let i = 0; i < at.count; i++) uv.setY(i, (at.getY(i) + 2) / 3.85);
  wrapped(body, o, map, 0, .2);
  mesh(new THREE.CylinderGeometry(.55, .55, .55, 48), cloth(c.dark, .35), o, 0, 2.1, 0);
  mesh(new THREE.CylinderGeometry(.18, .24, .38, 24), cloth(c.trim, .35), o, 0, 2.55, 0);
  return { object: o };
}

function balls(c: Colours): Item {
  const o = new THREE.Group();
  const map = paint(1024, 512, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 16;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) g.lineTo(x, h / 2 + Math.sin(x / w * Math.PI * 4) * h * .27);
    g.stroke();
    crest(g, c, w / 2, h / 2 - 90, 110, c.main);
    crest(g, c, 0, h / 2 + 90, 110, c.main);
    crest(g, c, w, h / 2 + 90, 110, c.main);
  });
  [[0, .95, 0], [-.95, -.7, .1], [.95, -.7, -.1]].forEach(([x, y, z], i) => {
    const b = mesh(new THREE.SphereGeometry(.92, 48, 32), printed(map, .9), o, x, y, z);
    b.rotation.set(0, -Math.PI / 2 + i * .35, i * .25);
  });
  return { object: o };
}

function bat(c: Colours, kind: string): Item {
  const o = new THREE.Group();
  const wood = kind === 'tennisbat' ? '#c99a5b' : kind === 'kashmirbat' ? '#e0ba84' : '#efd7ab';
  const blade = outline(s => {
    s.moveTo(-.62, -2.3);
    s.quadraticCurveTo(0, -2.55, .62, -2.3);
    s.lineTo(.6, .75);
    s.quadraticCurveTo(.55, 1.1, .2, 1.3);
    s.lineTo(-.2, 1.3);
    s.quadraticCurveTo(-.55, 1.1, -.6, .75);
    s.closePath();
  });
  mesh(slab(blade, .44, .14), cloth(wood, .5), o);
  // the raised spine down the back of the blade
  mesh(slab(rounded(.34, 2.9, .17), .3, .12), cloth(wood, .5), o, 0, -.75, -.2);
  mesh(new THREE.CylinderGeometry(.17, .19, 1.7, 24), cloth(c.dark, .8), o, 0, 2.05, 0);
  for (let i = 0; i < 12; i++) ring(o, .185, .022, cloth(c.trim, .8), 0, 1.35 + i * .13, 0).rotation.x = Math.PI / 2 + .15;
  mesh(new THREE.CylinderGeometry(.22, .22, .12, 24), cloth(c.dark), o, 0, 2.95, 0);
  decal(o, 1.1, 2.4, (g, w, h) => {
    g.fillStyle = c.main;
    g.beginPath();
    if (kind === 'kashmirbat') {
      g.moveTo(0, h * .28); g.lineTo(w, h * .1); g.lineTo(w, h * .7); g.lineTo(0, h * .88);
    } else if (kind === 'tennisbat') g.rect(0, h * .2, w, h * .55);
    else g.rect(0, h * .05, w, h * .84);
    g.closePath();
    g.fill();
    if (kind === 'probat') {
      fill(g, c.accent, w * .4, h * .05, w * .2, h * .84);
      g.strokeStyle = '#d4af37';
      g.lineWidth = 8;
      g.strokeRect(10, h * .06, w - 20, h * .82);
    }
    crest(g, c, w / 2, h * .42, w * .66, c.main);
    words(g, c, w / 2, h * .67, kind === 'tennisbat' ? 'TENNIS' : kind === 'kashmirbat' ? 'KASHMIR' : 'PRO', 62, c.main, w * .9);
  }, 0, -.75, .23);
  const ball = kind === 'tennisbat' ? '#c9e636' : '#a81822';
  mesh(new THREE.SphereGeometry(.34, 32, 24), cloth(ball, kind === 'tennisbat' ? .95 : .35), o, 1.15, -2.15, .2);
  ring(o, .343, .02, cloth('#ffffff'), 1.15, -2.15, .2).rotation.set(1.2, .4, 0);
  o.rotation.z = -.16;
  const turn = new THREE.Group();
  turn.add(o);
  return { object: turn };
}

function cap(c: Colours, flat: boolean): Item {
  const o = new THREE.Group();
  const map = paint(1024, 256, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    g.strokeStyle = c.dark;
    g.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const x = w / 6 * i + w / 12;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    fill(g, c.trim, 0, h - 24, w, 10);
    crest(g, c, w / 2, h * .62, 112, c.main);
    if (flat) words(g, c, w / 4, h * .74, c.nick, 40, c.main, 200);
  });
  const crown = wrapped(new THREE.SphereGeometry(1.5, 64, 32, -Math.PI / 2, Math.PI * 2, 0, Math.PI / 2), o, map, 0, .85);
  crown.rotation.y = 0;
  crown.scale.set(1, .92, 1.08);
  mesh(new THREE.SphereGeometry(.14, 20, 12), cloth(c.trim), o, 0, 1.39, 0);
  const peak = outline(s => {
    const half = flat ? 1.42 : 1.3, long = flat ? 1.45 : 1.3;
    s.moveTo(-half, 0);
    if (flat) {
      s.lineTo(-half * .9, long * .8);
      s.quadraticCurveTo(0, long * 1.12, half * .9, long * .8);
    } else s.bezierCurveTo(-half, long * 1.25, half, long * 1.25, half, 0);
    s.lineTo(half, 0);
    s.quadraticCurveTo(0, long * .42, -half, 0);
  });
  const g = slab(peak, .12, .05);
  g.rotateX(Math.PI / 2);
  if (!flat) {
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) - .2 * at.getX(i) ** 2 - .05 * at.getZ(i));
    g.computeVertexNormals();
  }
  mesh(g, cloth(c.dark, .8), o, 0, flat ? .06 : .14, 1.12);
  o.rotation.x = .16;
  const turn = new THREE.Group();
  turn.add(o);
  return { object: turn, start: -.6 };
}

function band(c: Colours, radius: number, height: number, label: boolean) {
  const o = new THREE.Group();
  // the print has the same shape as the band, so the crest is not squashed
  const wide = 1024, tall = Math.round(wide * height / (Math.PI * 2 * radius));
  const map = paint(wide * 2, tall * 2, (g) => {
    const w = wide, h = tall;
    g.scale(2, 2);
    fill(g, c.main, 0, 0, w, h);
    fill(g, c.trim, 0, h * .1, w, h * .09);
    fill(g, c.trim, 0, h * .81, w, h * .09);
    crest(g, c, w / 2, h / 2, h * .54, c.main);
    if (label) {
      words(g, c, w * .28, h / 2, c.city, h * .42, c.main, 210);
      words(g, c, w * .72, h / 2, c.nick, h * .42, c.main, 210);
    }
  });
  wrapped(new THREE.CylinderGeometry(radius, radius, height, 64, 1, true), o, map, 0, .95);
  mesh(new THREE.CylinderGeometry(radius * .9, radius * .9, height, 64, 1, true), cloth(c.main, .95), o);
  for (const y of [height / 2, -height / 2]) {
    const edge = mesh(new THREE.RingGeometry(radius * .9, radius, 64), cloth(c.dark, .95), o, 0, y, 0);
    edge.rotation.x = Math.PI / 2;
  }
  return o;
}

function headband(c: Colours): Item {
  const o = band(c, 1.7, .75, true);
  const turn = new THREE.Group();
  o.rotation.x = .25;
  turn.add(o);
  return { object: turn };
}

function wristbands(c: Colours): Item {
  const o = new THREE.Group();
  for (const side of [-1, 1]) {
    const one = band(c, .82, 1.5, false);
    one.position.x = side;
    one.rotation.x = .22;
    o.add(one);
  }
  return { object: o };
}

function socks(c: Colours): Item {
  const o = new THREE.Group();
  const map = paint(1024, 64, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    fill(g, c.dark, 0, 0, w * .1, h);
    for (const x of [.14, .2]) fill(g, c.trim, w * x, 0, w * .035, h);
    fill(g, c.dark, w * .62, 0, w * .11, h);
    fill(g, c.dark, w * .88, 0, w * .12, h);
  });
  for (const side of [-1, 1]) {
    const one = new THREE.Group();
    tube(one, [[0, 2, 0], [0, .8, 0], [0, -.4, 0], [0, -1, .2], [0, -1.35, .75], [0, -1.45, 1.45]], .48, printed(map, .95));
    mesh(new THREE.SphereGeometry(.48, 32, 16), cloth(c.dark, .95), one, 0, -1.45, 1.45);
    ring(one, .45, .07, cloth(c.dark, .95), 0, 2, 0).rotation.x = Math.PI / 2;
    decal(one, .6, .6, (g, w, h) => crest(g, c, w / 2, h / 2, w * .72, c.main), 0, .5, .5);
    one.position.set(side * .75, 0, side * -.15);
    one.rotation.y = side * .12;
    o.add(one);
  }
  return { object: o };
}

function flag(c: Colours): Item {
  const o = new THREE.Group();
  mesh(new THREE.CylinderGeometry(.09, .09, 5.2, 20), cloth('#8a6a44', .6), o, -1.8, -.4, 0);
  mesh(new THREE.SphereGeometry(.18, 24, 16), cloth('#d4af37', .3, .8), o, -1.8, 2.28, 0);
  const map = paint(768, 512, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    fill(g, c.trim, 0, h * .76, w, h * .1);
    crest(g, c, w / 2, h * .28, 210, c.main);
    words(g, c, w / 2, h * .61, c.nick, 100, c.main, w * .86);
  });
  const geometry = new THREE.PlaneGeometry(3.5, 2.3, 48, 24);
  const still = geometry.getAttribute('position').clone();
  twoSided(geometry, map, o, 0, .95);
  const move = (seconds: number) => {
    const at = geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const x = still.getX(i) + 1.75; // from the pole
      at.setZ(i, Math.sin(x * 2.2 - seconds * 4) * .09 * x);
    }
    at.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  move(0);
  return { object: o, move };
}

function scarf(c: Colours): Item {
  const o = new THREE.Group();
  const map = paint(1024, 192, (g, w, h) => {
    fill(g, c.main, 0, 0, w, h);
    for (const y of [0, h - 26]) fill(g, c.trim, 0, y, w, 26);
    for (const x of [.17, .81]) fill(g, c.trim, w * x, 0, 20, h);
    crest(g, c, w * .085, h / 2, 100, c.main);
    crest(g, c, w * .915, h / 2, 100, c.main);
    words(g, c, w / 2, h / 2, `${c.city} ${c.nick}`, 90, c.main, w * .58);
  });
  const geometry = new THREE.PlaneGeometry(6, 1.15, 96, 8);
  const at = geometry.getAttribute('position');
  const depth = (x: number) => Math.sin(x * 1.5) * .32;
  const lift = (x: number) => -.06 * x * x + .25 * Math.cos(x * 1.1);
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    at.setXYZ(i, x, at.getY(i) + lift(x), depth(x));
  }
  geometry.computeVertexNormals();
  twoSided(geometry, map, o);
  const thread = cloth(c.trim, .9);
  for (const x of [-3, 3]) for (let i = 0; i < 10; i++) {
    const y = -.52 + i * .116 + lift(x);
    tube(o, [[x, y, depth(x)], [x + Math.sign(x) * .38, y - .05, depth(x)]], .022, thread);
  }
  o.rotation.z = .2;
  const turn = new THREE.Group();
  turn.add(o);
  return { object: turn };
}

function keychain(c: Colours): Item {
  const o = new THREE.Group();
  const steel = cloth('#c3cad6', .25, .9);
  ring(o, .72, .09, steel, 0, 2.05, 0);
  ring(o, .2, .055, steel, 0, 1.2, 0).rotation.y = Math.PI / 2;
  ring(o, .2, .055, steel, 0, .88, 0);
  const shape = outline(s => {
    s.moveTo(0, .7);
    s.bezierCurveTo(.8, .7, 1.3, .25, 1.3, -.45);
    s.bezierCurveTo(1.3, -1.25, .7, -1.75, 0, -1.9);
    s.bezierCurveTo(-.7, -1.75, -1.3, -1.25, -1.3, -.45);
    s.bezierCurveTo(-1.3, .25, -.8, .7, 0, .7);
  });
  mesh(slab(shape, .32, .1), cloth(c.main, .3, .2), o);
  ring(o, .13, .045, steel, 0, .5, .17);
  for (const back of [false, true])
    decal(o, 2.1, 2.1, (g, w, h) => {
      crest(g, c, w / 2, h * .43, w * .56, c.main);
      words(g, c, w / 2, h * .8, c.city, 56, c.main, w * .6);
    }, 0, -.5, back ? -.175 : .175, back);
  return { object: o };
}

/** Three round stickers or pin badges. */
function discs(c: Colours, pins: boolean): Item {
  const o = new THREE.Group();
  const faces: [number, number, number, string, string][] = [
    [-.9, .85, 0, c.main, ''], [.95, .5, .15, c.dark, c.nick], [-.1, -.95, .3, c.main, c.city],
  ];
  for (const [x, y, z, colour, text] of faces) {
    const map = paint(512, 512, (g, w, h) => {
      fill(g, pins ? '#aab4c4' : '#ffffff', 0, 0, w, h);
      g.fillStyle = colour;
      g.beginPath(); g.arc(w / 2, h / 2, w * .43, 0, Math.PI * 2); g.fill();
      if (!text) crest(g, c, w / 2, h / 2, w * .56, colour);
      else if (text === c.city) {
        words(g, c, w / 2, h * .42, text, 90, colour, w * .7);
        crest(g, c, w / 2, h * .66, w * .24, colour);
      } else words(g, c, w / 2, h / 2, text, 110, colour, w * .7);
    });
    const one = new THREE.Group();
    const thick = pins ? .22 : .04;
    const rim = cloth(pins ? '#aab4c4' : '#ffffff', pins ? .3 : .7, pins ? .8 : 0);
    const body = mesh(new THREE.CylinderGeometry(1, 1, thick, 64),
      [rim, pins ? rim : printed(map, .5), cloth(pins ? '#8f9aab' : '#d9dde6', .6)], one);
    body.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    if (pins) {
      // a domed glossy face, with the pin behind
      const dome = new THREE.SphereGeometry(1.6, 64, 24, 0, Math.PI * 2, 0, Math.asin(1 / 1.6));
      dome.rotateX(Math.PI / 2);
      const at = dome.getAttribute('position'), uv = dome.getAttribute('uv');
      for (let i = 0; i < at.count; i++) uv.setXY(i, .5 + at.getX(i) / 2, .5 + at.getY(i) / 2);
      mesh(dome, printed(map, .15), one, 0, 0, thick / 2 - 1.6 * Math.cos(Math.asin(1 / 1.6)));
      tube(one, [[-.6, .1, -.15], [-.3, .1, -.26], [.6, .1, -.2]], .03, cloth('#c3cad6', .25, .9));
    }
    one.position.set(x, y, z);
    o.add(one);
  }
  return { object: o };
}

function backpack(c: Colours): Item {
  const o = new THREE.Group();
  const main = cloth(c.main, .85), dark = cloth(c.dark, .85), trim = cloth(c.trim, .7);
  mesh(slab(rounded(3, 3.7, 1.15), 1.5, .45), main, o);
  mesh(slab(rounded(2.35, 1.55, .4), .5, .18), dark, o, 0, -.85, .82);
  tube(o, [[-.95, -.25, 1.09], [0, -.18, 1.11], [.95, -.25, 1.09]], .045, trim);
  tube(o, [[-1.05, .95, .74], [0, 1.45, .76], [1.05, .95, .74]], .045, trim);
  ring(o, .42, .11, dark, 0, 1.82, -.1, Math.PI);
  for (const x of [-.75, .75]) tube(o, [[x, 1.6, -.65], [x * 1.25, .7, -1.25], [x * 1.3, -.7, -1.15], [x * 1.1, -1.55, -.7]], .17, dark);
  decal(o, 1.5, 1.5, (g, w, h) => crest(g, c, w / 2, h / 2, w * .72, c.main), 0, .7, .77);
  decal(o, 2, .6, (g, w, h) => words(g, c, w / 2, h / 2, c.nick, h * .7, c.dark, w * .9), 0, -.9, 1.09);
  return { object: o };
}

function kitbag(c: Colours): Item {
  const o = new THREE.Group();
  const main = cloth(c.main, .85), dark = cloth(c.dark, .85), trim = cloth(c.trim, .7);
  mesh(slab(rounded(4.8, 2.2, 1), 2, .55), main, o);
  mesh(slab(rounded(4.7, .7, .3), 2.06, .3), dark, o, 0, -.82, 0);
  for (const x of [-2.36, 2.36]) mesh(slab(rounded(.3, 1.5, .15), 1.7, .14), dark, o, x, .05, 0);
  for (const z of [.55, -.55]) {
    tube(o, [[-1.1, .9, z], [-.85, 1.75, z * .7], [0, 2, z * .5], [.85, 1.75, z * .7], [1.1, .9, z]], .13, dark);
    for (const x of [-1.1, 1.1]) mesh(new THREE.BoxGeometry(.34, 1.3, .06), dark, o, x, .45, z * 1.84);
  }
  tube(o, [[-1.9, 1.11, 0], [0, 1.13, 0], [1.9, 1.11, 0]], .05, trim);
  for (const back of [false, true]) {
    const z = back ? -1.02 : 1.02;
    decal(o, 1.2, 1.2, (g, w, h) => crest(g, c, w / 2, h / 2, w * .74, c.main), 0, .28, z, back);
    decal(o, 2.6, .5, (g, w, h) => words(g, c, w / 2, h / 2, c.city, h * .76, c.main, w * .9), 0, -.42, z, back);
  }
  return { object: o };
}

const MAKERS: Record<string, (c: Colours) => Item> = {
  tennisbat: c => bat(c, 'tennisbat'), kashmirbat: c => bat(c, 'kashmirbat'), probat: c => bat(c, 'probat'),
  stickers: c => discs(c, false), badges: c => discs(c, true), cap: c => cap(c, false), snapback: c => cap(c, true),
  keychain, headband, wristbands, balls, socks, mug, flag, bottle, scarf, backpack, kitbag,
};

/** The model for a kind of product, or nothing if it is not one of the items (clothes are worn by a player). */
export const makeItem = (kind: string, colours: Colours): Item | undefined => MAKERS[kind]?.(colours);
