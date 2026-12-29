import * as THREE from "three";
import { moonLongitude, orbitLongitude, RASHIS } from "@/lib/ephemeris";
import { clamp01, lerp, span } from "@/lib/motion";
import { GLOW, glowTexture } from "./city";

type Body = Parameters<typeof orbitLongitude>[0];
type RGB = [number, number, number];
/** Returns the surface colour at a point on the unit sphere. */
type Skin = (x: number, y: number, z: number) => RGB;

const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function value(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t));
  const row = (b: number, c: number) => lerp(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
}
/** Layered noise, 0 to 1. */
function cloud(x: number, y: number, z: number, layers = 4) {
  let sum = 0;
  let size = 0.5;
  for (let i = 0; i < layers; i++) {
    sum += value(x, y, z) * size;
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    size *= 0.5;
  }
  return sum / (1 - size * 2);
}
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const bands = (stops: RGB[], at: number): RGB => {
  const f = clamp01(at) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(f));
  return mix(stops[i], stops[i + 1], f - i);
};

const JUPITER: RGB[] = [[122, 92, 72], [196, 160, 124], [236, 218, 190], [168, 104, 68], [242, 228, 204], [186, 122, 80], [238, 214, 178], [150, 98, 70], [214, 186, 152], [118, 90, 74]];
const SATURN: RGB[] = [[150, 128, 92], [204, 178, 128], [232, 210, 160], [214, 186, 134], [240, 222, 178], [198, 168, 116], [160, 136, 98]];

const SKINS: Record<Body, Skin> = {
  mercury: (x, y, z) => mix([92, 84, 78], [196, 182, 166], cloud(x * 5, y * 5, z * 5)),
  venus: (x, y, z) => mix([186, 134, 70], [250, 232, 190], cloud(x * 1.6 + 4, y * 4.5 + cloud(x * 2, y * 2, z * 2) * 1.6, z * 1.6)),
  earth: (x, y, z) => {
    const land = cloud(x * 1.9 + 7, y * 1.9 + 3, z * 1.9);
    const dry = cloud(x * 4, y * 4, z * 4 + 9);
    let c: RGB = land > 0.53 ? mix([54, 98, 50], [178, 146, 92], dry) : mix([8, 34, 92], [26, 92, 158], span(land, 0.36, 0.53));
    if (Math.abs(y) > 0.86) c = [236, 242, 248];
    return mix(c, [255, 255, 255], span(cloud(x * 2.6 + 20, y * 4.4, z * 2.6), 0.52, 0.7) * 0.9);
  },
  mars: (x, y, z) => (y > 0.93 ? [244, 236, 228] : mix([112, 44, 22], [226, 122, 66], cloud(x * 2.6 + 2, y * 2.6, z * 2.6))),
  jupiter: (x, y, z) => {
    const swirl = cloud(x * 3, y * 9, z * 3) - 0.5;
    const spot = Math.hypot((y + 0.36) * 2.1, Math.atan2(z, x) - 0.9);
    const c = bands(JUPITER, y * 0.5 + 0.5 + swirl * 0.07);
    return mix([176, 70, 40], c, span(spot, 0.2, 0.32));
  },
  saturn: (x, y, z) => bands(SATURN, y * 0.5 + 0.5 + (cloud(x * 2, y * 8, z * 2) - 0.5) * 0.03),
};

/** Paint jobs that wait until the coin is on screen. Each one takes a few milliseconds. */
type Jobs = (() => void)[];

function skinTexture(jobs: Jobs, paint: Skin, w = 256) {
  const h = w / 2;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const rows = 8;
  for (let from = 0; from < h; from += rows)
    jobs.push(() => {
      const image = ctx.createImageData(w, rows);
      for (let v = 0; v < rows; v++) {
        const lat = (0.5 - (from + v + 0.5) / h) * Math.PI;
        for (let u = 0; u < w; u++) {
          const lon = (u / w) * Math.PI * 2;
          const [r, g, b] = paint(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
          image.data.set([r, g, b, 255], (v * w + u) * 4);
        }
      }
      ctx.putImageData(image, 0, from);
      if (from + rows >= h) texture.needsUpdate = true;
    });
  return texture;
}

/** Saturn's rings, with the dark Cassini gap. */
function ringTexture(jobs: Jobs, inner: number) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  jobs.push(() => {
    ctx.lineWidth = 1.6;
    for (let r = (inner * size) / 2; r < size / 2 - 1; r++) {
      const f = span(r, (inner * size) / 2, size / 2);
      const gap = f > 0.6 && f < 0.68 ? 0.06 : 1;
      const alpha = (0.35 + 0.6 * value(f * 34, 1, 1)) * gap * span(f, 0, 0.12) * (1 - span(f, 0.94, 1));
      ctx.strokeStyle = `rgba(${220 - f * 24},${196 - f * 26},${150 - f * 20},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    texture.needsUpdate = true;
  });
  return texture;
}

/** tilt in radians, day is how fast it turns for show. */
const PLANETS: { body: Body; r: number; size: number; tilt: number; day: number }[] = [
  { body: "mercury", r: 0.45, size: 0.042, tilt: 0, day: 0.2 },
  { body: "venus", r: 0.65, size: 0.066, tilt: 0.05, day: -0.15 },
  { body: "earth", r: 0.89, size: 0.076, tilt: 0.41, day: 0.7 },
  { body: "mars", r: 1.12, size: 0.056, tilt: 0.44, day: 0.65 },
  { body: "jupiter", r: 1.42, size: 0.158, tilt: 0.05, day: 0.9 },
  { body: "saturn", r: 1.77, size: 0.118, tilt: 0.47, day: 0.8 },
];
const INNER = 2.02;
const OUTER = 2.32;
const AYANAMSA = 23.853;

function zodiacTexture(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const px = c / OUTER;
  ctx.translate(c, c);
  ctx.fillStyle = "rgba(24,18,62,.72)";
  ctx.beginPath();
  ctx.arc(0, 0, (OUTER - 0.01) * px, 0, Math.PI * 2);
  ctx.arc(0, 0, INNER * px, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.strokeStyle = ctx.fillStyle = "#f3cf8f";
  for (let d = 0; d < 360; d += 2) {
    const a = (-(d + AYANAMSA) * Math.PI) / 180;
    const long = d % 30 === 0 ? OUTER - 0.012 : INNER + (d % 10 === 0 ? 0.06 : 0.03);
    ctx.lineWidth = d % 30 === 0 ? size * 0.0013 : size * 0.0008;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * INNER * px, Math.sin(a) * INNER * px);
    ctx.lineTo(Math.cos(a) * long * px, Math.sin(a) * long * px);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `620 ${0.118 * px}px "Mona Sans Variable", system-ui, sans-serif`;
  RASHIS.forEach((name, i) => {
    const a = (-(i * 30 + 15 + AYANAMSA) * Math.PI) / 180;
    ctx.save();
    ctx.translate(Math.cos(a) * 2.185 * px, Math.sin(a) * 2.185 * px);
    // Turn names on the near side so they never read upside down.
    ctx.rotate(Math.sin(a) > 0 ? a - Math.PI / 2 : a + Math.PI / 2);
    ctx.fillText(name, 0, 0);
    ctx.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createOrrery(light: boolean) {
  const group = new THREE.Group();
  const jobs: Jobs = [];
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T) => {
    disposables.push(thing);
    return thing;
  };

  const wheel = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(OUTER * 2, OUTER * 2).rotateX(-Math.PI / 2)),
    keep(new THREE.MeshBasicMaterial({ map: keep(zodiacTexture(light ? 1024 : 2048)), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
  );
  group.add(wheel);

  // Orbits and rims are turned brass, so they catch the studio lights as you scroll.
  const brass = keep(new THREE.MeshStandardMaterial({ color: "#f0b859", metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }));
  const wire = keep(new THREE.MeshStandardMaterial({ color: "#c9a6ff", metalness: 1, roughness: 0.3, envMapIntensity: 1.1 }));
  const hoop = (r: number, tube: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(keep(new THREE.TorusGeometry(r, tube, light ? 6 : 10, light ? 128 : 220).rotateX(Math.PI / 2)), material);
    group.add(mesh);
  };
  hoop(INNER, 0.011, brass);
  hoop(OUTER - 0.012, 0.017, brass);

  const ball = keep(new THREE.SphereGeometry(1, 48, 32));
  const planets = PLANETS.map((p) => {
    hoop(p.r, 0.0042, wire);
    const mesh = new THREE.Mesh(ball, keep(new THREE.MeshStandardMaterial({ map: keep(skinTexture(jobs, SKINS[p.body])), roughness: 0.85, envMapIntensity: 0.16 })));
    mesh.scale.setScalar(p.size);
    const holder = new THREE.Group();
    holder.rotation.z = p.tilt;
    holder.add(mesh);
    const place = new THREE.Group();
    place.add(holder);
    group.add(place);
    return { ...p, mesh, holder, place };
  });

  const ringSize = 2.35;
  const rings = new THREE.Mesh(
    keep(new THREE.RingGeometry(1.28, ringSize, 128, 1).rotateX(-Math.PI / 2)),
    keep(new THREE.MeshStandardMaterial({ map: keep(ringTexture(jobs, 1.28 / ringSize)), side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 0.9, emissive: "#6b5a3a", emissiveIntensity: 0.35, envMapIntensity: 0.4 }))
  );
  rings.scale.setScalar(PLANETS[5].size);
  planets[5].holder.add(rings);
  const moon = new THREE.Mesh(ball, keep(new THREE.MeshStandardMaterial({ map: planets[0].mesh.material.map, color: "#e6e9f2", roughness: 0.95, envMapIntensity: 0.16 })));
  moon.scale.setScalar(0.021);
  group.add(moon);

  // The coin sits here as the sun; this is its light.
  const halo = keep(glowTexture());
  const flare = (size: number, color: string, opacity: number) => {
    const sprite = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: halo, color, opacity, ...GLOW, depthTest: false })));
    sprite.scale.setScalar(size);
    sprite.renderOrder = -1;
    group.add(sprite);
  };
  flare(1.7, "#ffb54d", 0.6);
  flare(4.4, "#7a5cff", 0.22);

  // Lives in the scene rather than in this group: a light that comes and goes changes the
  // light count, and that makes every material on the page recompile mid-scroll.
  const sun = new THREE.PointLight("#ffe2b8", 0, 0, 1.1);

  const count = light ? 260 : 620;
  const spots = new Float32Array(count * 3);
  const tones = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    spots.set([(hash(i, 1, 0) - 0.5) * 16, (hash(i, 2, 0) - 0.5) * 8, -2 - hash(i, 3, 0) * 4], i * 3);
    const b = 0.25 + Math.pow(hash(i, 4, 0), 4) * 0.75;
    tones.set([b * lerp(0.8, 1, hash(i, 5, 0)), b * 0.9, b * lerp(1, 0.8, hash(i, 5, 0))], i * 3);
  }
  const dust = keep(new THREE.BufferGeometry());
  dust.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  dust.setAttribute("color", new THREE.BufferAttribute(tones, 3));
  const sky = new THREE.Points(dust, keep(new THREE.PointsMaterial({ size: 0.032, map: halo, vertexColors: true, ...GLOW, opacity: 0 })));

  const put = (thing: THREE.Object3D, degrees: number, r: number) => {
    const a = (degrees * Math.PI) / 180;
    thing.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r);
  };

  return {
    group,
    sun,
    sky,
    /** Paints the planets. Runs in the background, a small piece at a time. */
    jobs,
    /** share: 0 when another chapter is showing, 1 when this one fills the screen. */
    light(share: number) {
      sun.intensity = share * 5.5;
      if (share > 0) sun.position.copy(group.position);
      sky.visible = share > 0.01;
      sky.material.opacity = share;
    },
    update(jd: number, time: number) {
      planets.forEach((p) => {
        put(p.place, orbitLongitude(p.body, jd), p.r);
        p.mesh.rotation.y = time * p.day;
      });
      put(moon, moonLongitude(jd), 0.13);
      moon.position.add(planets[2].place.position);
      sky.rotation.z = time * 0.004;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
