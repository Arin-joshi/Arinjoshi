import * as THREE from "three";
import type { VendorKind } from "@/lib/stage";
import { VENDORS, metresTo, type Vendor } from "./vendors";
import { clamp01, damp, easeOut, lerp, smooth, span } from "@/lib/motion";

const BLOCK = 0.62;
const LAMPS: Record<Vendor["kind"], string> = {
  chai: "#ffb347",
  snacks: "#63e6a4",
  tailor: "#7fb0ff",
  mechanic: "#ff7452",
};

function noise(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** The Sabarmati, which splits Ahmedabad in two. */
const riverZ = (x: number) => -(x * 0.35 + 1.72 + Math.sin(x * 1.3) * 0.14);
const BRIDGES = [-2, 1];

/**
 * Adds light to whatever is behind the canvas. Three's own additive mode also raises the
 * canvas's opacity, which would leave dark patches over the page's background.
 */
export const GLOW = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
  transparent: true,
  depthWrite: false,
} as const;

/** A soft round glow, for lamps and the sun. */
export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.45, "rgba(255,255,255,.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** Streets, lamps and parks, seen from above at dusk. */
function groundTexture(size: number, half: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const px = size / (half * 2);
  ctx.translate(size / 2, size / 2);
  ctx.fillStyle = "#1c100a";
  ctx.fillRect(-size / 2, -size / 2, size, size);
  const n = Math.ceil(half / BLOCK);
  const lines = (width: number, style: string) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width * px;
    ctx.beginPath();
    for (let i = -n; i <= n; i++) {
      ctx.moveTo(i * BLOCK * px, -size / 2);
      ctx.lineTo(i * BLOCK * px, size / 2);
      ctx.moveTo(-size / 2, i * BLOCK * px);
      ctx.lineTo(size / 2, i * BLOCK * px);
    }
    ctx.stroke();
  };
  lines(0.2, "rgba(255,132,44,.1)");
  lines(0.13, "#33200f");
  lines(0.1, "#24160d");
  ctx.setLineDash([0.035 * px, 0.05 * px]);
  lines(0.006, "rgba(255,206,140,.5)");
  ctx.setLineDash([]);
  for (let i = -n; i <= n; i++) {
    for (let k = -n * 4; k <= n * 4; k++) {
      const at = (k / 4) * BLOCK * px;
      const side = (k % 2 ? 1 : -1) * 0.058 * px;
      for (const [x, y] of [[i * BLOCK * px + side, at], [at, i * BLOCK * px + side]]) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 0.075 * px);
        g.addColorStop(0, "rgba(255,190,104,.85)");
        g.addColorStop(0.16, "rgba(255,150,60,.32)");
        g.addColorStop(1, "rgba(255,120,30,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 0.075 * px, y - 0.075 * px, 0.15 * px, 0.15 * px);
      }
    }
  }
  // The square the visitor stands in.
  ctx.fillStyle = "#3a2414";
  ctx.strokeStyle = "rgba(255,196,120,.75)";
  ctx.lineWidth = 0.008 * px;
  for (const r of [0.42, 0.3]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createRadialGradient(0, 0, size * 0.27, 0, 0, size * 0.49);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "transparent");
  ctx.fillStyle = fade;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Lit windows drawn in the shader, so thousands of them cost nothing extra. */
const WINDOWS = `
  if (abs(vSide.y) < 0.5) {
    vec2 cell = vec2(abs(vSide.x) > 0.5 ? vSpot.z : vSpot.x, vSpot.y) * vec2(21.0, 17.0) + vec2(0.5, 0.0);
    vec2 id = floor(cell) + floor(vSeed * 97.0);
    vec2 f = fract(cell);
    vec2 aa = clamp(fwidth(cell), 0.001, 0.5);
    vec2 pane = smoothstep(vec2(0.26) - aa, vec2(0.26) + aa, f) * (1.0 - smoothstep(vec2(0.74) - aa, vec2(0.74) + aa, f));
    float pick = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5453);
    float lit = step(0.66, pick);
    vec3 warm = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.8, 0.46), fract(pick * 7.3));
    totalEmissiveRadiance += warm * lit * pane.x * pane.y * vNear * (pick * pick * 1.9);
    totalEmissiveRadiance += vec3(1.0, 0.38, 0.1) * exp(-vSpot.y * 17.0) * 0.26 * vNear;
  }`;

export function createCity(light: boolean) {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T) => {
    disposables.push(thing);
    return thing;
  };
  const reach = light ? 4 : 5;
  const RADIUS = reach * BLOCK * 0.98;

  type Building = { x: number; z: number; w: number; d: number; h: number; dist: number };
  const buildings: Building[] = [];
  for (let bx = -reach; bx < reach; bx++) {
    for (let bz = -reach; bz < reach; bz++) {
      for (let i = 0; i < 2; i++) {
        for (let k = 0; k < 2; k++) {
          const x = (bx + 0.29 + i * 0.42) * BLOCK;
          const z = (bz + 0.29 + k * 0.42) * BLOCK;
          const dist = Math.hypot(x, z);
          const n = noise(bx * 2 + i, bz * 2 + k);
          if (dist > RADIUS || dist < 0.62 || Math.abs(z - riverZ(x)) < 0.36 || n < 0.08) continue;
          const tall = noise(bx + 9, bz - 4) > 0.78 ? 2.5 : 1;
          buildings.push({
            x,
            z,
            w: BLOCK * (0.22 + n * 0.15),
            d: BLOCK * (0.22 + noise(bz + k, bx + i) * 0.15),
            h: (0.09 + n * n * 0.36) * tall,
            dist,
          });
          // A smaller storey on top breaks up the plain boxes.
          const b = buildings[buildings.length - 1];
          if (!light && b.h > 0.24) buildings.push({ x: x + 0.012, z: z - 0.01, w: b.w * 0.6, d: b.d * 0.62, h: b.h * 1.2, dist });
        }
      }
    }
  }

  const box = keep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const walls = keep(new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05, envMapIntensity: 0.4 }));
  walls.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot; varying vec3 vSide; varying float vSeed; varying float vNear;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           vSpot = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
           vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
           vNear = 1.0 - smoothstep(${(RADIUS * 0.5).toFixed(2)}, ${(RADIUS * 1.02).toFixed(2)}, length(instanceMatrix[3].xz));
         #endif
         vSide = normal;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot; varying vec3 vSide; varying float vSeed; varying float vNear;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(0.012, 0.006, 0.004), diffuseColor.rgb, vNear);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${WINDOWS}`);
  };
  const blocks = keep(new THREE.InstancedMesh(box, walls, buildings.length));
  blocks.frustumCulled = false;
  const tint = new THREE.Color();
  buildings.forEach((b, i) => blocks.setColorAt(i, tint.set(["#7a5648", "#8a6654", "#644a4a", "#9c7258"][i % 4])));
  blocks.castShadow = blocks.receiveShadow = true;
  group.add(blocks);

  const half = RADIUS * 1.22;
  const map = keep(groundTexture(light ? 1024 : 2048, half));
  const ground = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2)),
    keep(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.75, roughness: 0.6, envMapIntensity: 0.25, transparent: true, depthWrite: false }))
  );
  ground.receiveShadow = true;
  group.add(ground);

  // The river: a polished ribbon that mirrors the sky and fades out at the city limits.
  const steps = 64;
  const spots: number[] = [];
  const tones: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = lerp(-RADIUS * 1.12, RADIUS * 1.12, i / steps);
    const z = riverZ(x);
    const shore = 1 - smooth(span(Math.hypot(x, z), RADIUS * 0.72, RADIUS * 1.1));
    spots.push(x, 0.004, z - 0.27, x, 0.004, z + 0.27);
    tones.push(1, 1, 1, shore, 1, 1, 1, shore);
    if (i < steps) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const ribbon = keep(new THREE.BufferGeometry());
  ribbon.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  ribbon.setAttribute("color", new THREE.Float32BufferAttribute(tones, 4));
  ribbon.setIndex(faces);
  ribbon.computeVertexNormals();
  const water = new THREE.Mesh(ribbon, keep(new THREE.MeshStandardMaterial({ color: "#4f7391", metalness: 1, roughness: 0.2, envMapIntensity: 0.75, vertexColors: true, transparent: true, depthWrite: false })));
  water.receiveShadow = true;
  water.renderOrder = 1;
  group.add(water);
  const deck = keep(new THREE.BoxGeometry(0.12, 0.022, 0.78));
  const stone = keep(new THREE.MeshStandardMaterial({ color: "#7d5a40", roughness: 0.6, emissive: "#ff9a3d", emissiveIntensity: 0.12 }));
  BRIDGES.forEach((n) => {
    const bridge = new THREE.Mesh(deck, stone);
    bridge.position.set(n * BLOCK, 0.03, riverZ(n * BLOCK));
    bridge.castShadow = true;
    group.add(bridge);
  });

  // Traffic, as light trails: what headlights leave on a slow exposure.
  type Car = { along: "x" | "z"; street: number; from: number; speed: number };
  const cars: Car[] = Array.from({ length: light ? 44 : 96 }, (_, i) => ({
    along: i % 2 ? "x" : "z",
    street: (Math.floor(noise(i, 3) * (reach * 2 - 1)) - reach + 1) * BLOCK,
    from: noise(i, 7) * RADIUS * 2,
    speed: (noise(i, 11) > 0.5 ? 1 : -1) * (0.22 + noise(i, 5) * 0.3),
  }));
  const streak = keep(new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 0.008, 0.012)), keep(new THREE.MeshBasicMaterial({ toneMapped: false })), cars.length));
  streak.frustumCulled = false;
  cars.forEach((c, i) => streak.setColorAt(i, tint.set(c.speed > 0 ? "#ffdc9c" : "#ff4a26")));
  group.add(streak);

  const radar = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)),
    keep(
      new THREE.ShaderMaterial({
        uniforms: { turn: { value: 0 } },
        ...GLOW,
        vertexShader: "varying vec2 at; void main(){ at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec2 at; uniform float turn;
          void main(){
            float r = length(at);
            float aa = fwidth(r);
            float rim = smoothstep(0.985 - aa, 0.99, r) * (1.0 - smoothstep(1.0 - aa, 1.0, r));
            float angle = fract((atan(at.y, at.x) + turn) / 6.2831853);
            float sweep = pow(angle, 5.0) * (1.0 - smoothstep(0.97, 1.0, r));
            float fill = (1.0 - smoothstep(0.98, 1.0, r)) * 0.05 * r;
            gl_FragColor = vec4(vec3(1.0, 0.68, 0.3) * (rim * 0.85 + sweep * 0.3 + fill), 1.0);
          }`,
      })
    )
  );
  radar.position.y = 0.014;
  radar.renderOrder = 2;
  group.add(radar);

  const glow = keep(glowTexture());
  const stem = keep(new THREE.CylinderGeometry(0.009, 0.009, 1, 8).translate(0, 0.5, 0));
  const lamp = keep(new THREE.SphereGeometry(0.052, 24, 16));
  const canopy = keep(new THREE.ConeGeometry(0.115, 0.06, 8));
  const post = keep(new THREE.MeshStandardMaterial({ color: "#e9d2ae", metalness: 1, roughness: 0.3 }));
  const pins = VENDORS.map((v) => {
    const pin = new THREE.Group();
    const color = new THREE.Color(LAMPS[v.kind]);
    const line = new THREE.Mesh(stem, post);
    line.scale.y = 0.6;
    const cloth = new THREE.Mesh(canopy, keep(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.6, flatShading: true })));
    cloth.position.y = 0.5;
    cloth.castShadow = true;
    const ball = new THREE.Mesh(lamp, keep(new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color("#fff"), 0.45), toneMapped: false })));
    ball.position.y = 0.6;
    const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color, ...GLOW, opacity: 0.8 })));
    halo.position.y = 0.6;
    halo.scale.setScalar(0.62);
    const pool = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ map: glow, color, ...GLOW, opacity: 0.55 })));
    pool.position.y = 0.016;
    pool.renderOrder = 3;
    pin.add(line, cloth, ball, halo, pool);
    pin.position.set(v.at[0] * BLOCK, 0, v.at[1] * BLOCK);
    group.add(pin);
    return { pin, grow: { x: 0, v: 0 }, dist: Math.hypot(v.at[0], v.at[1]) * BLOCK };
  });

  // Walking route: along one street, then the other.
  const path = keep(new THREE.MeshBasicMaterial({ color: "#fff0d2", toneMapped: false }));
  const leg = keep(new THREE.BoxGeometry(1, 0.008, 0.024).translate(0.5, 0, 0));
  const legs = [new THREE.Mesh(leg, path), new THREE.Mesh(leg, path)];
  legs.forEach((l) => {
    l.position.y = 0.024;
    group.add(l);
  });

  const matrix = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const upright = new THREE.Quaternion();
  const sideways = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  let raised = -1;
  let routeKey = "";
  let route = 0;

  return {
    group,
    pins,
    update(p: number, filter: VendorKind, dt: number, time: number) {
      const rise = span(p, -0.35, 0.36);
      if (Math.abs(rise - raised) > 0.0005) {
        raised = rise;
        buildings.forEach((b, i) => {
          const g = easeOut(clamp01(rise * 2.1 - (b.dist / RADIUS) * 1.05));
          at.set(b.x, 0, b.z);
          size.set(b.w, Math.max(0.0001, b.h * g), b.d);
          blocks.setMatrixAt(i, matrix.compose(at, upright, size));
        });
        blocks.instanceMatrix.needsUpdate = true;
      }
      cars.forEach((c, i) => {
        const run = (((c.from + c.speed * time) % (RADIUS * 2)) + RADIUS * 2) % (RADIUS * 2) - RADIUS;
        const lane = c.speed > 0 ? 0.024 : -0.024;
        const x = c.along === "x" ? run : c.street + lane;
        const z = c.along === "x" ? c.street + lane : run;
        const far = Math.hypot(x, z);
        const wet = Math.abs(z - riverZ(x)) < 0.4 && !(c.along === "z" && BRIDGES.some((n) => Math.abs(c.street - n * BLOCK) < 0.01));
        const seen = wet ? 0 : (1 - span(far, RADIUS * 0.75, RADIUS)) * span(far, 0.45, 0.6) * rise;
        at.set(x, wet ? 0 : 0.05, z);
        size.set(0.03 + seen * (0.05 + Math.abs(c.speed) * 0.22), Math.max(0.0001, seen), Math.max(0.0001, seen));
        streak.setMatrixAt(i, matrix.compose(at, c.along === "x" ? upright : sideways, size));
      });
      streak.instanceMatrix.needsUpdate = true;

      const radius = Math.max(0.001, smooth(span(p, 0.2, 0.62)) * 4.35 * BLOCK);
      radar.scale.setScalar(radius);
      radar.material.uniforms.turn.value = time * 1.1;
      pins.forEach((pin, i) => {
        const found = radius > pin.dist && (filter === "all" || filter === VENDORS[i].kind);
        // A little overshoot, so stalls pop up instead of fading in.
        const steps = Math.max(1, Math.ceil(dt / 0.008));
        for (let k = 0; k < steps; k++) {
          pin.grow.v += (((found ? 1 : 0) - pin.grow.x) * 170 - pin.grow.v * 15) * (dt / steps);
          pin.grow.x += pin.grow.v * (dt / steps);
        }
        pin.pin.scale.setScalar(Math.max(0.0001, pin.grow.x));
        pin.pin.visible = pin.grow.x > 0.01;
      });

      let nearest = -1;
      VENDORS.forEach((v, i) => {
        if ((filter === "all" || v.kind === filter) && radius > pins[i].dist && (nearest < 0 || metresTo(v) < metresTo(VENDORS[nearest]))) nearest = i;
      });
      const key = `${filter}:${nearest}`;
      if (key !== routeKey) {
        routeKey = key;
        route = 0;
      }
      route = lerp(route, nearest < 0 ? 0 : 1, damp(5, dt));
      const [vx, vz] = nearest < 0 ? [0, 0] : VENDORS[nearest].at;
      const total = Math.abs(vx) + Math.abs(vz) || 1;
      const walked = route * total;
      const first = Math.min(walked, Math.abs(vx));
      const second = Math.max(0, walked - Math.abs(vx));
      legs[0].scale.x = Math.max(0.0001, first * BLOCK);
      legs[0].rotation.y = vx < 0 ? Math.PI : 0;
      legs[1].position.x = vx * BLOCK;
      legs[1].scale.x = Math.max(0.0001, second * BLOCK);
      legs[1].rotation.y = vz < 0 ? Math.PI / 2 : -Math.PI / 2;
      legs[0].visible = first > 0.01;
      legs[1].visible = second > 0.01;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
