// Shows one thing that turns by itself and can be turned by hand: a bat, an accessory or a dressed player.
import * as THREE from 'three';
import { Item, makeItem, Colours } from './items';
import { outfit } from './garments';
import { Kit, PlayerMeta, createPlayer } from './player3d';

export type Turntable = ReturnType<typeof createTurntable>;

export interface Subject extends Item {
  /** What the camera has to fit in: centre height, half height and half width. */
  middle: number; tall: number; wide: number;
  dispose?: () => void;
}

export function itemSubject(kind: string, colours: Colours): Subject | undefined {
  const item = makeItem(kind, colours);
  if (!item) return undefined;
  // centre the model on the spot it turns about, and fit it at any angle
  const box = new THREE.Box3().setFromObject(item.object);
  const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  const holder = new THREE.Group();
  item.object.position.sub(centre);
  holder.add(item.object);
  return { object: holder, move: item.move, start: item.start, middle: 0, tall: size.y / 2, wide: Math.hypot(size.x, size.z) / 2 };
}

export function wearerSubject(kind: string, colours: Colours, meta: PlayerMeta, data: ArrayBuffer, kit: Kit): Subject | undefined {
  const clothes = outfit(kind, colours);
  if (!clothes) return undefined;
  const player = createPlayer(meta, data, { ...kit, ...clothes.kit });
  const [from, to] = clothes.view;
  const bell = (time: number, every: number, at: number, long: number) => {
    const t = ((time % every) - at) / long;
    return t > 0 && t < 1 ? Math.sin(t * Math.PI) ** 2 : 0;
  };
  const move = (s: number) => player.pose({
    fold: 0, // arms down, so the whole garment is in view
    breath: Math.sin(s * 1.5),
    blink: bell(s, 3.7, 1.2, .19),
    smile: .45,
    nod: .012 * Math.sin(s * .6),
  });
  move(0);
  return { object: player.object, move, middle: (from + to) / 2, tall: (to - from) / 2, wide: 5, dispose: player.dispose };
}

export function createTurntable(canvas: HTMLCanvasElement, subject: Subject) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, .5, 300);
  scene.add(new THREE.HemisphereLight('#fff6ee', '#3a3358', 1.35));
  const lamp = (colour: string, strength: number, x: number, y: number, z: number) => {
    const l = new THREE.DirectionalLight(colour, strength);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  lamp('#fff1e2', 2, -12, 24, 22);
  lamp('#cfd8ff', .8, 18, 10, 12);
  lamp('#ffffff', 1.1, 10, 18, -20);
  lamp('#ffe4d2', .6, 2, 12, 28);
  scene.add(subject.object);

  let yaw = subject.start ?? 0, pitch = 0, spin = 0, frame = 0, last = 0, held = 0, idle = 0;
  let drag: { x: number; y: number } | null = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fit = (aspect: number) => {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const half = Math.max(subject.tall, subject.wide / aspect) * 1.1;
    const distance = half / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + subject.wide;
    camera.position.set(0, subject.middle + distance * .1, distance);
    camera.lookAt(0, subject.middle, 0);
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    fit(w / h);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const draw = () => {
    subject.object.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
  };
  const loop = (now: number) => {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now;
    held += dt;
    if (!drag) {
      idle += dt;
      yaw += spin * dt;
      spin *= Math.exp(-4 * dt);
      // turns by itself, and takes up again a little after being let go
      if (!calm && idle > 3) yaw += .6 * dt * Math.min(1, idle - 3);
    }
    if (!calm) subject.move?.(held);
    draw();
    frame = requestAnimationFrame(loop);
  };
  idle = 3;
  frame = requestAnimationFrame(loop);

  canvas.style.touchAction = 'pan-y';
  canvas.onpointerdown = e => {
    drag = { x: e.clientX, y: e.clientY };
    spin = 0;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (!drag) return;
    const turned = (e.clientX - drag.x) / 100;
    yaw += turned;
    spin = THREE.MathUtils.clamp(turned * 60, -8, 8);
    // accessories can be tipped a little; a player stays upright
    if (!subject.middle) pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) / 200, -.6, .7);
    drag = { x: e.clientX, y: e.clientY };
    idle = 0;
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = null;
    idle = 0;
  };

  return {
    /** Turn to an angle and hold it there for a while. */
    face(angle: number) {
      yaw = angle;
      pitch = 0;
      spin = 0;
      idle = -4;
    },
    turnBy(angle: number) {
      this.face(yaw + angle);
    },
    /** A small picture from each angle. */
    pictures(angles: number[]) {
      const kept = [yaw, pitch];
      renderer.setPixelRatio(1);
      renderer.setSize(200, 200, false);
      fit(1);
      const out = angles.map(angle => {
        [yaw, pitch] = [angle, 0];
        draw();
        return canvas.toDataURL('image/png');
      });
      [yaw, pitch] = kept;
      resize();
      draw();
      return out;
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      subject.dispose?.();
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const material of [m.material].flat() as (THREE.MeshStandardMaterial | undefined)[]) {
          material?.map?.dispose();
          material?.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss(); // browsers allow only a few live 3D canvases
    },
  };
}
