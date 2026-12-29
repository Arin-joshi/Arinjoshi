import * as THREE from "three";

/** Coin geometry is one unit in radius, faces along +Z (heads) and -Z (tails). */
const HALF = 0.085;
const FACE = 0.925;
const FONT = '"Anybody Variable", "Arial Black", sans-serif';
const EDGE_TEXT = "REACT ✦ NEXT.JS ✦ TYPESCRIPT ✦ NODE.JS ✦ WEBSOCKETS ✦ LARAVEL ✦ POSTGRES ✦ ";

/** Two metals, like a ten-rupee coin: a pale core inside a gold ring. */
const SILVER = new THREE.Color("#eceef1");
const GOLD = new THREE.Color("#f0b859");
/** Where the core meets the ring, as a share of the face radius. */
const CORE = 0.698;
const PORTRAIT_CORE = 0.8;

export interface Ghost {
  mesh: THREE.Group;
  /** 0 is invisible, 1 is solid. */
  opacity: { value: number };
}
export interface CoinKit {
  mesh: THREE.Group;
  /** Lower-detail see-through copy for the strobe trail. Lower orders are drawn first. */
  ghost: (order: number) => Ghost;
  /** 0 is two metals, 1 is solid gold. */
  setGold: (t: number) => void;
  /** Swaps the tails side for the portrait. Only call it while that side is hidden. */
  setPortrait: (on: boolean) => void;
  /** 0 is engraved metal, 1 is the photograph. */
  reveal: { value: number };
  /** Resolves once the portrait has loaded. */
  ready: Promise<void>;
  /** Colour the dark reflections pick up from the studio wall. */
  bounce: THREE.Color;
  dispose: () => void;
}

function ring(ctx: CanvasRenderingContext2D, c: number, r: number, w: number, tone: string) {
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.lineWidth = w;
  ctx.strokeStyle = tone;
  ctx.stroke();
}

function textOnCircle(ctx: CanvasRenderingContext2D, text: string, c: number, r: number, size: number) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width + size * 0.1);
  const total = widths.reduce((a, b) => a + b, 0);
  let angle = -Math.PI / 2 - Math.PI;
  chars.forEach((ch, i) => {
    const step = (widths[i] / total) * Math.PI * 2;
    const mid = angle + step / 2;
    ctx.save();
    ctx.translate(c + Math.cos(mid) * r, c + Math.sin(mid) * r);
    ctx.rotate(mid + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    angle += step;
  });
}

/** Paints one face. The same artwork makes the relief (height) and the finish (roughness). */
function paintFace(size: number, side: "heads" | "tails" | "portrait", tone: { field: string; ray: string; relief: string }) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  ctx.fillStyle = tone.field;
  ctx.fillRect(0, 0, size, size);

  const portrait = side === "portrait";
  ctx.strokeStyle = tone.ray;
  ctx.lineWidth = size * 0.0032;
  const rays = portrait ? 0 : 144;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const inner = side === "heads" ? 0.045 : 0.2 + 0.035 * (i % 2);
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * size * inner, c + Math.sin(a) * size * inner);
    ctx.lineTo(c + Math.cos(a) * size * 0.335, c + Math.sin(a) * size * 0.335);
    ctx.stroke();
  }

  ring(ctx, c, size * (portrait ? PORTRAIT_CORE : CORE) / 2, size * 0.007, tone.relief);
  ctx.fillStyle = tone.relief;
  const beads = 132;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * size * 0.478, c + Math.sin(a) * size * 0.478, size * 0.0072, 0, Math.PI * 2);
    ctx.fill();
  }
  textOnCircle(
    ctx,
    {
      heads: "ARIN JOSHI ✦ SOFTWARE ENGINEER ✦ AHMEDABAD ✦ ",
      tails: "ONE HUNDRED MILLISECONDS ✦ THE LIMIT OF INSTANT ✦ ",
      portrait: "ARIN JOSHI ✦ FACE VALUE 100 MS ✦ STRUCK IN AHMEDABAD ✦ ARIN JOSHI ✦ SOFTWARE ENGINEER ✦ ",
    }[side],
    c,
    size * (portrait ? 0.4345 : 0.41),
    size * (portrait ? 0.042 : 0.064)
  );
  if (portrait) return canvas;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const big = (text: string, y: number, px: number, stretch: number) => {
    ctx.save();
    ctx.translate(c, c + y);
    ctx.scale(stretch, 1);
    ctx.font = `900 ${px}px ${FONT}`;
    // A gap of bare field around the letters separates them from the rays.
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.03;
    ctx.strokeStyle = tone.field;
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  if (side === "heads") {
    big("AJ", size * 0.02, size * 0.36, 1.18);
  } else {
    big("100", -size * 0.025, size * 0.24, 1.12);
    big("MS", size * 0.135, size * 0.085, 1.25);
  }
  return canvas;
}

function paintEdge(tone: { field: string; relief: string }) {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = tone.field;
  ctx.fillRect(0, 0, 4096, 160);
  ctx.fillStyle = tone.relief;
  ctx.textBaseline = "middle";
  ctx.font = `800 104px ${FONT}`;
  const fit = 4096 / ctx.measureText(EDGE_TEXT).width;
  ctx.save();
  ctx.scale(fit, 1);
  ctx.fillText(EDGE_TEXT, 0, 86);
  ctx.restore();
  return canvas;
}

/**
 * Turns a height image into a tangent-space normal map on the GPU.
 * dish: struck coins are very slightly concave. That is what makes light sweep across
 * the face as it turns, instead of the whole disc flashing at once.
 */
export function toNormalMap(renderer: THREE.WebGLRenderer, height: HTMLCanvasElement, strength: number, dish = 0) {
  const source = new THREE.CanvasTexture(height);
  source.colorSpace = THREE.NoColorSpace;
  source.generateMipmaps = false;
  source.minFilter = THREE.LinearFilter;
  source.wrapS = THREE.RepeatWrapping;
  const target = new THREE.WebGLRenderTarget(height.width, height.height, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  target.texture.wrapS = THREE.RepeatWrapping;
  target.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const material = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: source },
      px: { value: new THREE.Vector2(1 / height.width, 1 / height.height) },
      strength: { value: strength },
      dish: { value: dish },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D map; uniform vec2 px; uniform float strength; uniform float dish;
      float h(vec2 o){ return texture2D(map, vUv + o * px).r; }
      void main(){
        vec2 g = vec2(0.0);
        for (int k = 1; k <= 3; k++) {
          float d = float(k) * 1.3;
          g.x += h(vec2(d,0.)) - h(vec2(-d,0.)) + .5*(h(vec2(d,d)) - h(vec2(-d,d)) + h(vec2(d,-d)) - h(vec2(-d,-d)));
          g.y += h(vec2(0.,d)) - h(vec2(0.,-d)) + .5*(h(vec2(d,d)) - h(vec2(d,-d)) + h(vec2(-d,d)) - h(vec2(-d,-d)));
        }
        gl_FragColor = vec4(normalize(vec3(-g * strength - (vUv - 0.5) * 2.0 * dish, 1.0)) * 0.5 + 0.5, 1.0);
      }`,
    depthTest: false,
    toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  const scene = new THREE.Scene();
  scene.add(quad);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(previous);
  quad.geometry.dispose();
  material.dispose();
  source.dispose();
  return target;
}

function roughnessTexture(canvas: HTMLCanvasElement, scratches: number) {
  const ctx = canvas.getContext("2d")!;
  // Hairlines: the fine handling marks that stop metal looking computer-made.
  for (let i = 0; i < scratches; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const a = Math.random() * Math.PI;
    const l = canvas.width * (0.02 + Math.random() * 0.1);
    ctx.strokeStyle = `rgba(150,150,150,${0.05 + Math.random() * 0.16})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/**
 * The portrait side. It starts as an engraving, the way banknotes draw a face: lines that
 * swell where the photo is dark. uReveal then opens the real photograph from the centre out.
 */
const PORTRAIT_SHADER = `
  {
    vec2 at = (vNormalMapUv - 0.5) / ${PORTRAIT_CORE.toFixed(3)} + 0.5;
    float inside = 1.0 - smoothstep(${(PORTRAIT_CORE - 0.018).toFixed(3)}, ${(PORTRAIT_CORE - 0.01).toFixed(3)}, radius);
    vec3 shot = texture2D(uPhoto, at).rgb;
    float tone = smoothstep(0.004, 0.62, dot(shot, vec3(0.3, 0.59, 0.11)));
    float row = (at.y + 0.011 * sin(at.x * 11.0) + 0.02 * tone * (at.x - 0.5)) * 118.0;
    float line = abs(fract(row) - 0.5) * 2.0;
    float soft = max(fwidth(row) * 1.6, 0.04);
    float cut = smoothstep(tone * 1.1 - soft, tone * 1.1 + soft, line + 0.02);
    vec3 engraved = mix(outgoingLight * 1.12 + 0.05, vec3(0.018, 0.012, 0.045) + outgoingLight * 0.05, cut);
    vec3 glossy = shot * 1.06 + outgoingLight * 0.045;
    float open = smoothstep(0.0, 0.22, uReveal * 1.25 - radius - 0.03 * sin(row * 0.6));
    outgoingLight = mix(outgoingLight, mix(engraved, glossy, open), inside);
  }`;

export function createCoin(renderer: THREE.WebGLRenderer, light: boolean): CoinKit {
  const size = light ? 1024 : 2048;
  const height = { field: "#4a4a4a", ray: "#6e6e6e", relief: "#e6e6e6" };
  const finish = { field: "#242424", ray: "#3a3a3a", relief: "#6c6c6c" };
  const bounce = new THREE.Color(0, 0, 0);
  const bounceUniform = { value: bounce };
  const disposables: { dispose: () => void }[] = [];

  const gold = { value: 0 };
  const reveal = { value: 0 };
  const photo = { value: null as THREE.Texture | null };
  const blank = new THREE.DataTexture(new Uint8Array([40, 40, 44, 255]), 1, 1);
  blank.needsUpdate = true;
  photo.value = blank;
  disposables.push(blank);
  const ready = new THREE.TextureLoader().loadAsync("/work/portrait.webp").then(
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      disposables.push(texture);
      photo.value = texture;
    },
    // Without the photo the coin still works; that side just stays dark.
    () => undefined
  );

  type Part = "face" | "portrait" | "ring";
  const metal = (part: Part, normal?: THREE.WebGLRenderTarget, rough?: THREE.Texture, roughness = 0.2) => {
    const material = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      metalness: 1,
      roughness: rough ? 1 : roughness,
      normalMap: normal?.texture ?? null,
      roughnessMap: rough ?? null,
      envMapIntensity: 1.2,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uBounce: bounceUniform, uGold: gold, uReveal: reveal, uPhoto: photo, uSilver: { value: SILVER }, uRing: { value: GOLD } });
      const core = part === "portrait" ? PORTRAIT_CORE : CORE;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform vec3 uBounce; uniform vec3 uSilver; uniform vec3 uRing;
           uniform float uGold; uniform float uReveal; uniform sampler2D uPhoto;`
        )
        .replace(
          "#include <color_fragment>",
          part === "ring"
            ? "diffuseColor.rgb = uRing;"
            : `vec2 fromCentre = (vNormalMapUv - 0.5) * 2.0;
               float radius = length(fromCentre);
               diffuseColor.rgb = mix(mix(uSilver, uRing, uGold), uRing, smoothstep(${(core - 0.004).toFixed(3)}, ${(core + 0.004).toFixed(3)}, radius));`
        )
        .replace(
          "#include <opaque_fragment>",
          `float metalLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
           // The bounce is the room's colour. The second part is a soft light from the upper left that
           // keeps the metal's own colour, and its relief, where it would otherwise turn black.
           float fill = 0.018 + 0.11 * smoothstep(-0.35, 1.0, dot(normal, vec3(-0.45, 0.8, 0.4)));
           outgoingLight += (uBounce + diffuseColor.rgb * fill) * (1.0 - smoothstep(0.0, 0.6, metalLum));
           ${part === "portrait" ? PORTRAIT_SHADER : ""}
           #include <opaque_fragment>`
        );
    };
    material.customProgramCacheKey = () => `coin-${part}`;
    disposables.push(material);
    if (normal) disposables.push(normal);
    if (rough) disposables.push(rough);
    return material;
  };

  const strength = light ? 1.1 : 0.75;
  const struck = (side: "heads" | "tails" | "portrait") =>
    metal(
      side === "portrait" ? "portrait" : "face",
      toNormalMap(renderer, paintFace(size, side, height), strength, 0.2),
      roughnessTexture(paintFace(size, side, finish), 260)
    );
  const heads = struck("heads");
  const tails = struck("tails");
  const portrait = struck("portrait");
  const edgeNormal = toNormalMap(renderer, paintEdge({ field: "#4a4a4a", relief: "#d8d8d8" }), 0.8);
  const edgeRough = roughnessTexture(paintEdge({ field: "#303030", relief: "#5a5a5a" }), 90);
  edgeNormal.texture.repeat.set(2, 1);
  edgeRough.repeat.set(2, 1);
  const edge = metal("ring", edgeNormal, edgeRough);
  const rim = metal("ring", undefined, undefined, 0.16);

  const build = (segments: number) => {
    const face = new THREE.CircleGeometry(FACE, segments);
    const lip = HALF - 0.016;
    const profile = [
      [FACE, lip], [FACE + 0.008, HALF - 0.004], [FACE + 0.016, HALF], [0.972, HALF],
      [0.988, HALF - 0.004], [0.997, HALF - 0.012], [1, HALF - 0.022],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    // Lathe surfaces face outward when the profile runs from bottom to top.
    const top = new THREE.LatheGeometry([...profile].reverse(), segments).rotateX(Math.PI / 2);
    const bottom = new THREE.LatheGeometry(profile.map((v) => new THREE.Vector2(v.x, -v.y)), segments).rotateX(Math.PI / 2);
    const band = new THREE.CylinderGeometry(1, 1, (HALF - 0.022) * 2, segments, 1, true).rotateX(Math.PI / 2);
    disposables.push(face, top, bottom, band);
    return { face, top, bottom, band, lip };
  };
  const fine = build(light ? 128 : 224);
  const coarse = build(72);

  type Skin = { heads: THREE.Material; tails: THREE.Material; edge: THREE.Material; rim: THREE.Material };
  const assemble = (g: ReturnType<typeof build>, skin: Skin, shadow: boolean) => {
    const group = new THREE.Group();
    const front = new THREE.Mesh(g.face, skin.heads);
    front.position.z = g.lip;
    const back = new THREE.Mesh(g.face, skin.tails);
    back.position.z = -g.lip;
    back.rotation.x = Math.PI;
    group.add(front, back, new THREE.Mesh(g.top, skin.rim), new THREE.Mesh(g.bottom, skin.rim), new THREE.Mesh(g.band, skin.edge));
    if (shadow) group.children.forEach((m) => (m.castShadow = true));
    return group;
  };

  const solid: Skin = { heads, tails, edge, rim };
  const fade = (m: THREE.MeshStandardMaterial) => {
    const clone = m.clone();
    clone.onBeforeCompile = m.onBeforeCompile;
    clone.customProgramCacheKey = m.customProgramCacheKey;
    // Blended, but still drawn in the solid pass, where the drawing order is ours to choose.
    clone.blending = THREE.CustomBlending;
    clone.blendSrc = THREE.SrcAlphaFactor;
    clone.blendDst = THREE.OneMinusSrcAlphaFactor;
    clone.blendSrcAlpha = THREE.OneFactor;
    clone.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    disposables.push(clone);
    return clone;
  };
  let faded: Skin | null = null;

  const mesh = assemble(fine, solid, true);
  const reverse = mesh.children[1] as THREE.Mesh;

  return {
    mesh,
    ghost: (order) => {
      faded ??= { heads: fade(heads), tails: fade(tails), edge: fade(edge), rim: fade(rim) };
      const opacity = { value: 0 };
      const group = assemble(coarse, faded, false);
      group.children.forEach((child, k) => {
        const part = child as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
        part.renderOrder = -1000 + order * 10 + k;
        part.onBeforeRender = () => (part.material.opacity = opacity.value);
        // Each coin forgets the one behind it, so two that cross never slice into each other.
        if (k === group.children.length - 1) part.onAfterRender = () => renderer.clearDepth();
      });
      return { mesh: group, opacity };
    },
    setGold: (t) => (gold.value = t),
    setPortrait: (on) => (reverse.material = on ? portrait : tails),
    reveal,
    ready,
    bounce,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * The studio reflections, ready made. Filtering them live holds the page for about a second on
 * every visit and always gives the same result, so public/work/studio.bin holds what
 * createStudio() below returns: RGB9E5 texels split into four byte planes, delta coded, gzipped.
 * After changing the lights, bake that file again. Without it the reflections are made live.
 */
export async function loadStudio(renderer: THREE.WebGLRenderer): Promise<{ texture: THREE.Texture; dispose: () => void }> {
  try {
    const response = await fetch("/work/studio.bin");
    if (!response.ok || !response.body) throw new Error("No baked studio");
    const planes = new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const [w, h] = [336, 256];
    const count = w * h;
    if (planes.length !== count * 4) throw new Error("Unexpected studio size");
    const bytes = new Uint8Array(count * 4);
    for (let plane = 0; plane < 4; plane++) {
      let last = 0;
      for (let k = 0; k < count; k++) bytes[k * 4 + plane] = last = (last + planes[plane * count + k]) & 255;
    }
    const texture = new THREE.DataTexture(new Uint32Array(bytes.buffer), w, h, THREE.RGBFormat, THREE.UnsignedInt5999Type);
    texture.mapping = THREE.CubeUVReflectionMapping;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return { texture, dispose: () => texture.dispose() };
  } catch {
    return createStudio(renderer);
  }
}

/** Softboxes on a dark stage: what the metal reflects. */
export function createStudio(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const paint = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  // A lamp behind diffusion cloth: bright in the middle, soft at the edges.
  const gradient = paint(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 90);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, "#bdbdbd");
    g.addColorStop(1, "#3c3c3c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const dome = paint(4, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#b9bec6");
    g.addColorStop(0.3, "#777d86");
    g.addColorStop(0.5, "#33373e");
    g.addColorStop(0.72, "#101215");
    g.addColorStop(1, "#33363b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  });
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 24),
    new THREE.MeshBasicMaterial({ map: dome, side: THREE.BackSide })
  );
  scene.add(room);
  type Triple = [number, number, number];
  const WARM: Triple = [1, 0.93, 0.84];
  const COOL: Triple = [0.84, 0.92, 1];
  const box = (w: number, h: number, power: number, pos: Triple, [r, g, b]: Triple = [1, 1, 1]) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: gradient, color: new THREE.Color(power * r, power * g, power * b), side: THREE.DoubleSide })
    );
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  box(6, 4.5, 4, [-7, 9, 7], WARM);
  box(1.4, 13, 7, [11, 2, 5], COOL);
  box(16, 0.8, 2.4, [0, -7, 10], COOL);
  box(7, 1.2, 3.6, [5, 11, 4]);
  box(1, 10, 5.5, [-12, 0, 1], COOL);
  box(9, 6, 1.7, [4, 5, 13], WARM);
  box(3, 8, 1.3, [-8, -1, 12], COOL);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 64 });
  pmrem.dispose();
  gradient.dispose();
  dome.dispose();
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return target;
}
