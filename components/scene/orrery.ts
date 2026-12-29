import * as THREE from "three";
import { moonLongitude, orbitLongitude, RASHIS } from "@/lib/ephemeris";
import { clamp01, lerp, span, TAU } from "@/lib/motion";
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
    c = mix(c, [232, 240, 247], span(Math.abs(y) + (dry - 0.5) * 0.12, 0.92, 0.96));
    return mix(c, [255, 255, 255], span(cloud(x * 2.6 + 20, y * 4.4, z * 2.6), 0.52, 0.7) * 0.9);
  },
  mars: (x, y, z) => {
    const dust = cloud(x * 2.6 + 2, y * 2.6, z * 2.6);
    return mix(mix([96, 36, 20], [226, 122, 66], dust), [236, 222, 210], span(y + (dust - 0.5) * 0.1, 0.965, 0.99));
  },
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

function skinTexture(jobs: Jobs, paint: Skin, w: number) {
  const h = w / 2;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const rows = w > 256 ? 4 : 8;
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

/** tilt in radians, day is how fast it turns for show, air the colour and strength of its atmosphere. */
const PLANETS: { body: Body; r: number; size: number; tilt: number; day: number; air: [string, number]; trail: string }[] = [
  { body: "mercury", r: 0.45, size: 0.042, tilt: 0, day: 0.2, air: ["#c9b8a4", 0.12], trail: "#d8c6ae" },
  { body: "venus", r: 0.65, size: 0.066, tilt: 0.05, day: -0.15, air: ["#ffdf9e", 0.75], trail: "#ffdc9a" },
  { body: "earth", r: 0.89, size: 0.076, tilt: 0.41, day: 0.7, air: ["#62acff", 1], trail: "#7fbcff" },
  { body: "mars", r: 1.12, size: 0.056, tilt: 0.44, day: 0.65, air: ["#ff9a68", 0.45], trail: "#ff9d70" },
  { body: "jupiter", r: 1.42, size: 0.158, tilt: 0.05, day: 0.9, air: ["#ffd2a2", 0.34], trail: "#f5c79a" },
  { body: "saturn", r: 1.77, size: 0.118, tilt: 0.47, day: 0.8, air: ["#ffe3ae", 0.3], trail: "#f0d8a0" },
];

/** Every planet has a day side and a night side. The studio lights are for the coin, not for them. */
const planetMaterial = (map: THREE.Texture, sun: { value: THREE.Vector3 }) => {
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.82, envMapIntensity: 0.07 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSun = sun;
    shader.vertexShader = `uniform vec3 uSun;\nvarying float vDay;\n${shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec3 centre = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vDay = dot(normalize(mat3(modelMatrix) * normal), normalize(uSun - centre));`
    )}`;
    shader.fragmentShader = `varying float vDay;\n${shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `outgoingLight *= mix(vec3(0.1, 0.1, 0.16), vec3(1.25, 1.18, 1.08), smoothstep(-0.3, 0.5, vDay));
      #include <opaque_fragment>`
    )}`;
  };
  return material;
};

/** A thin halo of air: brightest at the planet's edge, on the side that faces the sun. */
const airMaterial = (color: string, strength: number, sun: { value: THREE.Vector3 }) =>
  new THREE.ShaderMaterial({
    ...GLOW,
    side: THREE.BackSide,
    uniforms: { uColor: { value: new THREE.Color(color).convertLinearToSRGB() }, uStrength: { value: strength }, uSun: sun },
    vertexShader: `
      uniform vec3 uSun;
      varying float vEdge;
      varying float vDay;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        vEdge = -dot(normalize(normalMatrix * normal), normalize(-at.xyz));
        vec3 centre = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vDay = dot(normalize(mat3(modelMatrix) * normal), normalize(uSun - centre));
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength;
      varying float vEdge;
      varying float vDay;
      void main() {
        float glow = pow(clamp(vEdge / 0.56, 0.0, 1.0), 2.4);
        gl_FragColor = vec4(uColor, glow * uStrength * mix(0.06, 1.0, smoothstep(-0.35, 0.7, vDay)));
      }`,
  });

/** Light on an orbit: bright at the planet and fading behind it, so you can see it travel. */
const trailMaterial = (color: string, r: number, half: number, long: number, strength: number) =>
  new THREE.ShaderMaterial({
    ...GLOW,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color).convertLinearToSRGB() },
      uAt: { value: 0 },
      uWay: { value: 1 },
      uShape: { value: new THREE.Vector4(r, half, long, strength) },
    },
    vertexShader: `
      varying vec2 vAt;
      void main() {
        vAt = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uAt;
      uniform float uWay;
      uniform vec4 uShape;
      varying vec2 vAt;
      void main() {
        float behind = mod(uWay * (uAt - atan(-vAt.y, vAt.x)), 6.2831853) / 6.2831853;
        float across = 1.0 - smoothstep(0.0, 1.0, abs(length(vAt) - uShape.x) / uShape.y);
        // Fades in over the first degree, so the front end is never a hard cut.
        float along = pow(1.0 - behind, uShape.z) * smoothstep(0.0, 0.004, behind);
        // A thin bright core inside a wide soft glow.
        float glow = across * across * 0.42 + pow(across, 7.0) * 0.58;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.45 * pow(across, 9.0)), glow * along * uShape.w);
      }`,
  });

/** The sun's corona: soft streamers that slowly drift outwards. Always faces the viewer, behind the coin. */
const coronaMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vAt;
      void main() {
        vAt = position.xy;
        vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float size = length(modelMatrix[0].xyz);
        at.xy += position.xy * size;
        gl_Position = projectionMatrix * at;
        // Keep its place on screen, but count as just behind the coin.
        vec4 back = projectionMatrix * vec4(at.xy, at.z - size * 0.26, 1.0);
        gl_Position.z = back.z / back.w * gl_Position.w;
      }`,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vAt;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      void main() {
        float d = length(vAt);
        vec2 way = vAt / max(d, 0.0001);
        float streams = noise(vec3(way * 2.6, d * 3.2 - uTime * 0.22)) * 0.6 + noise(vec3(way * 6.5, d * 5.0 - uTime * 0.36)) * 0.4;
        float reach = exp(-max(0.0, d - 0.22) * mix(10.0, 3.4, streams));
        float end = 1.0 - smoothstep(0.5, 0.95, d);
        float heat = exp(-max(0.0, d - 0.16) * 6.0);
        vec3 color = mix(vec3(0.93, 0.34, 0.1), mix(vec3(1.0, 0.66, 0.24), vec3(1.0, 0.95, 0.78), smoothstep(0.5, 1.0, heat)), smoothstep(0.0, 0.6, heat));
        gl_FragColor = vec4(color, reach * end * mix(0.5 + 0.42 * streams, 0.96, smoothstep(0.6, 1.0, heat)));
      }`,
  });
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
    keep(new THREE.MeshBasicMaterial({ map: keep(zodiacTexture(light ? 1536 : 2048)), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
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
  const trail = (color: string, r: number, half: number, long: number, strength: number) => {
    const material = keep(trailMaterial(color, r, half, long, strength));
    const mesh = new THREE.Mesh(keep(new THREE.RingGeometry(r - half, r + half, light ? 160 : 288, 1).rotateX(-Math.PI / 2)), material);
    group.add(mesh);
    return material.uniforms;
  };
  const sunAt = { value: new THREE.Vector3() };
  const planets = PLANETS.map((source) => {
    // On a phone the disc is small, so the small planets are drawn a little larger.
    const p = { ...source, size: source.size * (light && source.r < 1.3 ? 1.28 : 1) };
    hoop(p.r, 0.0042, wire);
    const path = trail(p.trail, p.r, light ? 0.04 : 0.034, 2.6, 1);
    const wide = p.size > 0.1 && !light ? 512 : 256;
    const mesh = new THREE.Mesh(ball, keep(planetMaterial(keep(skinTexture(jobs, SKINS[p.body], wide)), sunAt)));
    mesh.scale.setScalar(p.size);
    const air = new THREE.Mesh(ball, keep(airMaterial(p.air[0], p.air[1], sunAt)));
    air.scale.setScalar(p.size * 1.2);
    const holder = new THREE.Group();
    holder.rotation.z = p.tilt;
    holder.add(mesh, air);
    const place = new THREE.Group();
    place.add(holder);
    group.add(place);
    return { ...p, mesh, holder, place, path };
  });
  // A slow glint that runs around the brass rim.
  const glint = trail("#ffe9bd", OUTER - 0.012, 0.045, 14, 1);

  // The asteroid belt, between Mars and Jupiter.
  const rocks = light ? 260 : 560;
  const places = new Float32Array(rocks * 3);
  const shades = new Float32Array(rocks * 3);
  for (let i = 0; i < rocks; i++) {
    const a = hash(i, 11, 0) * TAU;
    const r = 1.225 + (hash(i, 12, 0) + hash(i, 13, 0) - 1) * 0.05;
    places.set([Math.cos(a) * r, (hash(i, 14, 0) - 0.5) * 0.035, Math.sin(a) * r], i * 3);
    const b = 0.4 + hash(i, 15, 0) * 0.6;
    shades.set([b, b * 0.86, b * 0.7], i * 3);
  }
  const belt = new THREE.Points(
    keep(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(places, 3)).setAttribute("color", new THREE.BufferAttribute(shades, 3))),
    keep(new THREE.PointsMaterial({ size: light ? 0.05 : 0.042, map: keep(glowTexture()), vertexColors: true, ...GLOW, opacity: 0.9 }))
  );
  group.add(belt);

  const ringSize = 2.35;
  const rings = new THREE.Mesh(
    keep(new THREE.RingGeometry(1.28, ringSize, 128, 1).rotateX(-Math.PI / 2)),
    keep(new THREE.MeshStandardMaterial({ map: keep(ringTexture(jobs, 1.28 / ringSize)), side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 0.9, emissive: "#6b5a3a", emissiveIntensity: 0.35, envMapIntensity: 0.4 }))
  );
  rings.scale.setScalar(PLANETS[5].size);
  planets[5].holder.add(rings);
  const moon = new THREE.Mesh(ball, keep(new THREE.MeshStandardMaterial({ map: planets[0].mesh.material.map, color: "#e6e9f2", roughness: 0.95, envMapIntensity: 0.16 })));
  moon.scale.setScalar(light ? 0.027 : 0.021);
  group.add(moon);

  // The coin sits here as the sun; this is its light.
  const halo = keep(glowTexture());
  const flare = (size: number, color: string, opacity: number) => {
    const sprite = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: halo, color, opacity, ...GLOW, depthTest: false })));
    sprite.scale.setScalar(size);
    sprite.renderOrder = -1;
    group.add(sprite);
  };
  flare(1.9, "#ff9a3d", 0.2);
  flare(4.4, "#7a5cff", 0.22);
  const corona = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.9, 1.9)), keep(coronaMaterial()));
  corona.renderOrder = -1;
  corona.frustumCulled = false;
  group.add(corona);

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
  const stars = keep(new THREE.PointsMaterial({ size: 0.036, map: halo, vertexColors: true, ...GLOW, opacity: 0 }));
  const twinkle = { value: 0 };
  stars.onBeforeCompile = (shader) => {
    shader.uniforms.uTwinkle = twinkle;
    // Each star brightens and dims at its own pace.
    shader.vertexShader = `uniform float uTwinkle;\n${shader.vertexShader.replace(
      "#include <color_vertex>",
      `#include <color_vertex>
      float own = fract(sin(dot(position.xy, vec2(12.9898, 78.233))) * 43758.5453);
      vColor.rgb *= 0.62 + 0.38 * sin(uTwinkle * (0.5 + own * 1.7) + own * 6.2831853);`
    )}`;
  };
  const sky = new THREE.Points(dust, stars);

  const put = (thing: THREE.Object3D, degrees: number, r: number) => {
    const a = (degrees * Math.PI) / 180;
    thing.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r);
  };

  let last = 0;
  let way = 1;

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
      // Trails always point away from where the planet is heading, also when time runs backwards.
      if (jd !== last) way = jd > last ? 1 : -1;
      last = jd;
      planets.forEach((p) => {
        const degrees = orbitLongitude(p.body, jd);
        put(p.place, degrees, p.r);
        p.mesh.rotation.y = time * p.day;
        p.path.uAt.value = (degrees * Math.PI) / 180;
        p.path.uWay.value = way;
      });
      sunAt.value.copy(group.position);
      put(moon, moonLongitude(jd), light ? 0.16 : 0.13);
      moon.position.add(planets[2].place.position);
      belt.rotation.y = (((jd - 2451545) * 0.22) % 360) * (Math.PI / 180);
      glint.uAt.value = (time * 0.55) % TAU;
      corona.material.uniforms.uTime.value = time;
      twinkle.value = time;
      sky.rotation.z = time * 0.006;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
