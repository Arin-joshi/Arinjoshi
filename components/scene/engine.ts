import * as THREE from "three";
import { CHAPTERS, type ChapterId } from "@/lib/chapters";
import { CHAPTER_EVENT, STAMP_GOAL, stage, TOSS } from "@/lib/stage";
import { approach, careerTrack, clamp01, damp, easeOutExpo, lerp, smooth, span, spring, TAU } from "@/lib/motion";
import { land, play } from "@/lib/sound";
import { createCoin, loadStudio, type Ghost } from "./coin";
import { createCity } from "./city";
import { createCard, slot } from "./card";
import { createOrrery } from "./orrery";
import { measureRoll, type Roll, type RollPose } from "./roll";

const FOV = 28;
const DISTANCE = 10;
const JOBS = 3;
const GHOSTS = 6;

interface Pose {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  s: number;
  gold: number;
  wall: number;
}
interface Metric {
  id: ChapterId;
  top: number;
  height: number;
  pin: number;
  /** Portrait only: the gap between lettering and text, as world-space centre and height. */
  gap: { y: number; h: number };
  /** Face only: the height of the pattern's centre. */
  rose: number;
}

const pose = (): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, gold: 0, wall: 0 });
const euler = new THREE.Euler();
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const va = new THREE.Vector3();
const vb = new THREE.Vector3();
const vc = new THREE.Vector3();
const turn = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(euler.set(x, y, z, "YXZ"));
/** For things lying on a surface: spin about their own upright axis, then tip towards the viewer. */
const lay = (q: THREE.Quaternion, pitch: number, yaw: number) => q.setFromEuler(euler.set(pitch, yaw, 0, "XYZ"));

interface Feel {
  /** Whole extra flips the coin makes on its way into the chapter. */
  flips: number;
  /** How far it swings towards the viewer on the way, so it passes in front of things, not through them. */
  arc: number;
  /** How much wall colour its dark reflections pick up. */
  bounce: number;
  /** Idle sway and scroll momentum, 0 to 1. The coin is never completely still. */
  alive: number;
  /** Strength and colour of the main light. */
  key: number;
  tint: string;
}
const FEEL: Record<ChapterId, Feel> = {
  intro: { flips: 0, arc: 0, bounce: 0.5, alive: 1, key: 2.6, tint: "#fff1e2" },
  face: { flips: 1, arc: 1.4, bounce: 0.04, alive: 0.55, key: 2.3, tint: "#ffffff" },
  career: { flips: 1, arc: 1.6, bounce: 0.9, alive: 0.9, key: 2.5, tint: "#eef4ff" },
  paassly: { flips: 2, arc: 2.2, bounce: 0.9, alive: 0.35, key: 1.5, tint: "#ffb98a" },
  laavo: { flips: 1, arc: 3.4, bounce: 0.9, alive: 0.75, key: 2.4, tint: "#fff3de" },
  gyaniastro: { flips: 1, arc: 3.2, bounce: 0.9, alive: 0.4, key: 0.35, tint: "#b9b4ff" },
  games: { flips: 1, arc: 2.6, bounce: 1.1, alive: 0.8, key: 2.6, tint: "#e8eeff" },
  work: { flips: 1, arc: 1, bounce: 0.1, alive: 0, key: 3.3, tint: "#fff4e4" },
  skills: { flips: 0, arc: 0, bounce: 0.9, alive: 0, key: 2.4, tint: "#eef4ff" },
  contact: { flips: 2, arc: 0.6, bounce: 0.6, alive: 0, key: 2.6, tint: "#fff1e2" },
};
/** Chapters where the visitor can grab the coin and throw it. */
const GRABBABLE = new Set<ChapterId>(["intro", "face", "career", "games"]);

const IDENTITY = new THREE.Quaternion();

/** Hands the main thread back for a moment, so scrolling and typing keep working during loading. */
const pause = () => new Promise<void>((done) => setTimeout(done));
/** Seconds the planets take to reach a newly chosen day. */
const TRAVEL = 2.4;
/** Waits for a gap between frames, for work that must not disturb the animation. */
const idle = () => new Promise<void>((done) => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 100 }) : setTimeout(done, 16)));

export type Engine = Awaited<ReturnType<typeof createEngine>>;

export async function createEngine(canvas: HTMLCanvasElement) {
  const coarsePointer = matchMedia("(pointer: coarse)").matches;
  const light = coarsePointer || Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  /**
   * Drawn pixels per CSS pixel. Phones get up to 2.5 and ordinary monitors at least 1.5, so edges
   * and engraving stay crisp. The total is capped, because a wall-sized screen has far more of them.
   */
  const density = () => {
    const wanted = Math.min(Math.max(devicePixelRatio, 1.5), light ? 2.5 : 2);
    return Math.max(1, Math.min(wanted, Math.sqrt((light ? 4.5e6 : 9e6) / Math.max(1, vw * vh))));
  };
  /** What this device has shown it can keep up with. */
  let cap = 4;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  camera.position.z = DISTANCE;
  await pause();
  const environment = await loadStudio(renderer);
  await pause();
  scene.environment = environment.texture;

  const key = new THREE.DirectionalLight("#ffffff", 2.4);
  key.position.set(-4.5, 7, 9);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(light ? 1024 : 2048);
  key.shadow.radius = 2.5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  scene.add(key, key.target);

  const wallMaterial = new THREE.ShadowMaterial({ opacity: 0 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), wallMaterial);
  wall.position.z = -1.35;
  wall.receiveShadow = true;
  const floorMaterial = new THREE.ShadowMaterial({ opacity: 0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMaterial);
  floor.receiveShadow = true;
  scene.add(wall, floor);

  const coin = createCoin(renderer, light);
  scene.add(coin.mesh);

  const trail = new THREE.Group();
  scene.add(trail);
  type Exposure = Ghost & { at: number; whole: boolean };
  const exposures: Exposure[] = [];
  for (let j = 0; j < JOBS; j++) {
    exposures.push({ ...coin.ghost(exposures.length), at: j, whole: true });
    const between = light ? GHOSTS - 2 : GHOSTS;
    if (j < JOBS - 1) for (let k = 1; k <= between; k++) exposures.push({ ...coin.ghost(exposures.length), at: j + k / (between + 1), whole: false });
  }
  exposures.forEach((e) => trail.add(e.mesh));

  await pause();
  const city = createCity(light);
  const card = createCard(renderer);
  await pause();
  const orrery = createOrrery(light);
  await pause();
  scene.add(city.group, card.group, orrery.group, orrery.sun, orrery.sky);

  let vw = 1;
  let vh = 1;
  let VW = 1;
  let portrait = false;
  const VH = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
  let metrics: Metric[] = [];
  let labelWidths: number[] = [];
  const index = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id);
  let born = performance.now() / 1000;
  let current = -1;
  let settle = 0;
  let spinning: (() => void) | null = null;
  /** Whether the coin is lying still at a job, which is when its trail has faded. */
  let resting = true;
  let shownJd = 0;
  let fromJd = 0;
  let toJd = 0;
  let jdAt = 0;
  /** Laavo: 0 to 1 as the coin hops off the full card, then as the card turns over. */
  let hop = 0;
  let flipped = 0;
  /** Then as the coin comes back down to rest above the corner of the turned card. */
  let rested = 0;
  /** Which slot the coin hovers over. It glides to the next one instead of jumping. */
  const [slotX, slotY] = slot(0);
  const hover = { x: slotX, y: slotY };
  const cardFacing = new THREE.Quaternion();
  /** The transition whose turning direction is already chosen, and that direction. */
  const way = { chapter: -1, sign: 1 };
  /** The scroll position the coin reacts to. It trails the real one slightly, which gives the coin weight. */
  let trailing = 0;
  const lean = { x: 0, v: 0 };
  /** The visitor's hand: rotation and height added on top of the scripted flight. */
  const hand = { q: new THREE.Quaternion(), spin: new THREE.Vector3(), held: false, lift: 0, rising: 0 };

  /** The coin's way over the headings of "Client work". */
  let roll: Roll | null = null;
  const rolling: RollPose = { x: 0, y: 0, roll: 0, yaw: 0, lift: 0, knocks: 0, gone: 0 };
  let knocks = 0;
  let knockedAt = 0;

  /** Middle and height of that space, in page pixels. */
  const table = { y: 0, h: 1 };

  function measure() {
    // A late resize can arrive just after the page has been left.
    if (CHAPTERS.some((c) => !document.getElementById(c.anchor))) return;
    metrics = CHAPTERS.map((c) => {
      const el = document.getElementById(c.anchor)!;
      const rect = el.getBoundingClientRect();
      const pinned = el.querySelector<HTMLElement>("[data-pin]");
      const gap = { y: 0, h: VH };
      if (portrait && pinned) {
        const lettering = el.querySelector(".year, .word, .name");
        const from = lettering ? lettering.getBoundingClientRect().bottom - lettering.closest(".wall")!.getBoundingClientRect().top : 0;
        const frame = pinned.getBoundingClientRect().top;
        const copies = [...el.querySelectorAll(".copy, .intro-copy, .job > :first-child")];
        const to = Math.min(...copies.map((n) => n.getBoundingClientRect().top - frame));
        gap.y = (0.5 - (from + to) / 2 / vh) * VH;
        gap.h = Math.max(0.6, ((to - from) / vh) * VH);
      }
      const pattern = el.querySelector<HTMLElement>(".guilloche");
      const rose = pattern ? (0.5 - (pattern.offsetTop + pattern.offsetHeight / 2) / vh) * VH : 0;
      return { id: c.id, top: rect.top + scrollY, height: rect.height, pin: pinned?.offsetHeight ?? innerHeight, gap, rose };
    });
    // The free space in Contact where the coin comes to rest.
    const under = document.querySelector(portrait ? ".ch-contact .landing" : ".ch-contact .lead")?.getBoundingClientRect();
    const form = document.querySelector(".ch-contact form")?.getBoundingClientRect();
    if (under && form) {
      const top = portrait ? under.top : under.bottom;
      const bottom = portrait ? under.bottom : form.bottom;
      Object.assign(table, { y: (top + bottom) / 2 + scrollY, h: bottom - top });
    }
    labelWidths = stage.vendorLabels.map((l) => l?.offsetWidth ?? 0);
    roll = stage.reduced ? null : measureRoll(document.getElementById(CHAPTERS[index("work")].anchor)!, vh, portrait ? vw * 0.085 : Math.min(vh * 0.085, vw * 0.042));
  }

  function resize() {
    vw = canvas.clientWidth;
    vh = canvas.clientHeight;
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(density(), cap));
    renderer.setSize(vw, vh, false);
    VW = VH * camera.aspect;
    portrait = camera.aspect < 0.85;
    const reach = Math.max(VW, VH) * 0.62 + 1.6;
    Object.assign(key.shadow.camera, { left: -reach, right: reach, top: VH * 0.5 + 2.4, bottom: -VH * 0.5 - 2.4, near: 1, far: 26 });
    key.shadow.camera.updateProjectionMatrix();
    measure();
  }

  const progress = (m: Metric, y = stage.scroll) => clamp01((y - m.top) / Math.max(1, m.height - m.pin));
  /** World offset that keeps a set glued to its pinned section as it enters and leaves. */
  const pinned = (m: Metric) => {
    const y = stage.scroll;
    if (y < m.top) return (-(m.top - y) / vh) * VH;
    const end = m.top + m.height - m.pin;
    return y > end ? ((y - end) / vh) * VH : 0;
  };
  const flowing = (m: Metric) => ((stage.scroll - m.top) / vh) * VH;
  const near = (id: ChapterId) => {
    const m = metrics[index(id)];
    return stage.scroll + vh > m.top && stage.scroll < m.top + m.height;
  };

  /** Career flight path: an arc between jobs, one full flip on each. */
  function flight(at: number, out: Pose) {
    const f = at - Math.floor(at);
    const { gap } = metrics[index("career")];
    const rise = VH * (portrait ? 0.46 : 0.6) * 4 * f * (1 - f);
    out.s = portrait ? Math.min(VW * 0.29, gap.h * 0.6) : VH * 0.27;
    out.p.set(portrait ? VW * 0.12 : VW * 0.24, (portrait ? gap.y + gap.h * 0.12 : VH * 0.05) + rise, 0);
    turn(out.q, -0.5 + at * TAU + Math.floor(at + 0.001) * 0.35, 0.45 - at * 0.38, 0.22 - at * 0.2);
    out.gold = 0;
    out.wall = 0;
  }

  function placeCity(p: number, y: number) {
    const { gap } = metrics[index("paassly")];
    city.group.position.set(portrait ? 0 : VW * 0.205, (portrait ? gap.y - gap.h * 0.06 : -VH * 0.07) + y, 0);
    city.group.scale.setScalar(portrait ? Math.min(VW / 5, gap.h / 4.6) : Math.min(VH / 5.6, VW / 9.4));
    lay(city.group.quaternion, portrait ? 0.7 : 0.74, 0.34 + p * 0.62 + stage.pointer.x * 0.05);
    city.group.updateMatrixWorld();
  }
  function placeCard(y: number, p: number, time: number) {
    const sway = stage.reduced ? 0 : Math.sin(time * 0.6) * 0.035;
    const { gap } = metrics[index("laavo")];
    card.group.position.set(portrait ? 0 : VW * 0.2, (portrait ? gap.y : VH * 0.05) + y, 0);
    card.group.scale.setScalar(portrait ? Math.min((VW * 0.86) / card.width, (gap.h * 0.86) / card.height) : Math.min((VW * 0.44) / card.width, (VH * 0.58) / card.height));
    // A press rocks the card about the slot that was hit, and it settles like something with weight.
    const age = time - stage.stampedAt - 0.1;
    const give = stage.reduced || age < 0 || age > 1.2 || !stage.stamps ? 0 : Math.exp(-age * 6) * Math.sin(age * 19);
    const [px, py] = slot(Math.max(0, stage.stamps - 1));
    turn(cardFacing, -0.62 + sway + p * 0.16 - stage.pointer.y * 0.05 - (py + 0.5) * 0.09 * give, 0.42 - p * 0.3 + stage.pointer.x * 0.12 + px * 0.075 * give, 0.1 - p * 0.05);
    card.group.position.z = -0.07 * give;
    card.group.quaternion.copy(cardFacing).multiply(qb.setFromAxisAngle(Y, smooth(flipped) * Math.PI));
    card.group.updateMatrixWorld();
  }
  /**
   * Lifts the coin clear if any part of it would touch the card. Works on whichever side of
   * the card faces the viewer, for any tilt of the coin.
   */
  function clearCard(out: Pose) {
    if (!card.group.visible) return;
    const size = card.group.scale.x;
    const r = out.s / size;
    va.copy(out.p);
    card.group.worldToLocal(va);
    const over = Math.max(Math.abs(va.x) - card.width / 2, Math.abs(va.y) - card.height / 2);
    if (over >= r) return;
    vb.set(0, 0, 1).applyQuaternion(card.group.quaternion);
    const side = vb.z >= 0 ? 1 : -1;
    const level = Math.abs(vc.set(0, 0, 1).applyQuaternion(out.q).dot(vb));
    const need = r * (Math.sqrt(Math.max(0, 1 - level * level)) + 0.085 * level) + 0.05;
    if (va.z * side >= need) return;
    va.z = need * side;
    out.p.copy(card.group.localToWorld(va));
  }
  function placeOrrery(y: number, time: number) {
    const { gap } = metrics[index("gyaniastro")];
    // Phones see the disc from lower down, so it fits the wide, short gap.
    const pitch = portrait ? Math.asin(Math.min(0.8, Math.max(0.4, gap.h / (VW * 0.98)))) : 0.86;
    // The near side looks larger, so the disc sits a little high and keeps clear of the text.
    const size = portrait ? Math.min(VW * 0.98, (gap.h * 0.9) / Math.sin(pitch)) : Math.min(VH * 0.94, VW * 0.515);
    orrery.group.position.set(portrait ? 0 : VW * 0.21, (portrait ? gap.y + gap.h * 0.03 : 0) + y, 0);
    orrery.group.scale.setScalar(size / 4.64);
    // It floats: two slow swings that never line up, and a slight lean towards the pointer.
    const swing = stage.reduced ? 0 : 1;
    turn(
      orrery.group.quaternion,
      pitch + swing * Math.sin(time * 0.31) * 0.035 - stage.pointer.y * 0.04,
      swing * Math.sin(time * 0.23) * 0.07 + stage.pointer.x * 0.06,
      (portrait ? 0.05 : 0.12) + swing * Math.sin(time * 0.19 + 1) * 0.02
    );
    orrery.group.updateMatrixWorld();
  }

  /** Where the coin should be for chapter i at progress p, ignoring transitions. */
  function chapterPose(i: number, p: number, time: number, out: Pose) {
    const m = metrics[i];
    switch (CHAPTERS[i].id) {
      case "intro": {
        const { gap } = m;
        const s = portrait ? Math.min(VW * 0.33, gap.h * 0.8) : Math.min(VH * (vh < 560 ? 0.24 : 0.29), VW * 0.19);
        // On phones the coin overlaps the name but stays clear of the paragraph.
        const rest = portrait ? gap.y - gap.h / 2 + s * 1.08 : VH * (vh < 560 ? 0.13 : 0.075);
        out.p.set(VW * (portrait ? 0.14 : 0.265), rest + VH * 0.14 * Math.sin(p * Math.PI), 0);
        turn(out.q, -0.38 + p * TAU * 1.0, -0.42 + p * 0.3, 0.24);
        out.s = s;
        out.gold = 0;
        out.wall = 0.3;
        break;
      }
      case "face": {
        // The other side of the coin carries the portrait.
        const { gap } = m;
        out.s = portrait ? Math.min(VW * 0.42, gap.h * 0.5) : Math.min(VH * (vh < 560 ? 0.33 : 0.375), VW * 0.21);
        // On phones it sits in the middle of the pattern, as far as the text leaves room for that.
        const room = Math.max(0, gap.h / 2 - out.s);
        out.p.set(portrait ? 0 : VW * 0.225, portrait ? Math.min(gap.y + room, Math.max(gap.y - room, m.rose)) : 0, 0);
        turn(out.q, Math.PI - 0.1 + p * 0.16 - stage.pointer.y * 0.1, -0.5 + p * 0.72 + stage.pointer.x * 0.16, 0.03);
        out.gold = 0;
        out.wall = portrait ? 0.16 : 0.36;
        break;
      }
      case "career":
        flight(careerTrack(p, JOBS), out);
        // Keeps turning through the pauses, so it never looks stuck.
        out.q.premultiply(qb.setFromAxisAngle(Y, (0.5 - p) * 1.1));
        break;
      case "paassly": {
        const fall = smooth(span(p, 0, 0.22));
        out.p.copy(city.group.localToWorld(va.set(0, lerp(2.2, 0.62, fall), 0)));
        out.s = lerp(0.42, 0.3, fall) * city.group.scale.x;
        turn(out.q, 0.15, -0.5 + p * 5 + (stage.reduced ? 0 : time * 0.35), 0);
        out.gold = out.wall = 0;
        break;
      }
      case "laavo": {
        const age = time - stage.stampedAt;
        const pressing = age < 0.5;
        const { x, y } = hover;
        // Down hard, then up with a slight overshoot.
        const drop = pressing ? (age < 0.11 ? 1 - Math.pow(age / 0.11, 2) : 1.12 * Math.sin(span(age, 0.11, 0.5) * 2.04)) : 1;
        const bob = stage.reduced ? 0 : Math.sin(time * 1.9) * 0.03 * drop;
        // The coin leaves over the top edge before the card turns underneath it.
        const up = smooth(hop);
        // It waits low and slightly to the side, so the slot and the name above it stay readable.
        va.set(lerp(x + 0.05 * drop, 1.02, up), lerp(y - 0.07 * drop, 1.36, up), 0.06 + (0.25 + bob) * drop + up * 0.46);
        const down = smooth(rested);
        va.x += 0.16 * down;
        va.y -= 0.72 * down;
        va.z -= 0.3 * down;
        out.p.copy(va.multiplyScalar(card.group.scale.x).applyQuaternion(cardFacing)).add(card.group.position);
        out.q.copy(cardFacing).multiply(turn(qb, drop * (0.3 + bob * 2), drop * 0.24 + bob, 0));
        if (up > 0) out.q.multiply(qb.setFromAxisAngle(X, up * TAU * 2)).premultiply(qa.setFromAxisAngle(Y, up * (stage.reduced ? 0.4 : time * 0.9)));
        out.s = 0.235 * card.group.scale.x;
        out.gold = out.wall = 0;
        break;
      }
      case "gyaniastro":
        out.p.copy(orrery.group.position);
        out.s = 0.235 * orrery.group.scale.x;
        turn(out.q, -0.1, stage.reduced ? 0.3 : time * 0.55, 0.12);
        out.gold = 1;
        out.wall = 0;
        break;
      case "games": {
        const { gap } = m;
        const { at, from, to } = stage.toss;
        const t = clamp01((time - at) / TOSS);
        const flying = 4 * t * (1 - t);
        const landed = Math.max(0, time - at - TOSS);
        const rest = portrait ? gap.y - gap.h * 0.1 : -VH * 0.1;
        out.s = portrait ? Math.min(VW * 0.24, gap.h * 0.3) : VH * 0.2;
        out.p.set(portrait ? 0 : VW * 0.2, rest + flying * (portrait ? gap.h * 0.42 : VH * 0.36) + pinned(m), flying * 1.7);
        const start = from === "heads" ? 0 : Math.PI;
        const turns = (stage.reduced ? 1 : 6) * TAU + (to === "heads" ? 0 : Math.PI) - start;
        const ring = stage.reduced || landed > 3 ? 0 : Math.exp(-landed * 2.6) * Math.sin(landed * 15) * 0.42 * (landed > 0 ? 1 : 0);
        // At rest it turns gently from side to side, showing off the edge.
        const show = stage.reduced ? 0 : Math.sin(time * 1.15) * 0.42 * (1 - flying);
        turn(out.q, start + turns * t - 0.16 + ring, show + flying * 0.3, ring * 0.35);
        if (!stage.reduced) out.p.y += Math.sin(time * 1.7) * VH * 0.009;
        out.gold = out.wall = 0;
        break;
      }
      case "work": {
        out.gold = out.wall = 0;
        if (!roll) {
          // Without motion the coin waits below the screen.
          out.s = VH * 0.09;
          out.p.set(portrait ? 0 : VW * 0.2, -VH * 0.68, 0);
          turn(out.q, 0.6, 0.35, 0);
          break;
        }
        // A sudden stop lets it roll on a touch and rock back.
        const at = roll.at(trailing + lean.x * vh * 0.011, rolling);
        const unit = VH / vh;
        const fall = at.gone * at.gone;
        out.s = roll.radius * unit;
        out.p.set(lerp((at.x - vw / 2) * unit, portrait ? 0 : VW * 0.2, fall), lerp((vh / 2 - at.y + stage.scroll) * unit, -VH * 0.68, fall), at.lift * 0.9);
        // Closer to the viewer, but still over the same spot of the page.
        out.p.x *= 1 - out.p.z / DISTANCE;
        out.p.y *= 1 - out.p.z / DISTANCE;
        turn(out.q, -0.14, at.yaw, -at.roll - at.gone * 5);
        out.wall = 0.22 * (1 - at.gone);
        break;
      }
      case "skills": {
        const r = portrait ? VW * 1.25 : VW * 0.6;
        out.p.set(0, VH * (portrait ? 0.14 : 0.1) + flowing(m), -r);
        out.s = r;
        turn(out.q, -Math.PI / 2 + 0.17, 0, 0.05);
        out.q.multiply(qb.setFromAxisAngle(Z, -flowing(m) * 0.16 - (stage.reduced ? 0 : time * 0.025)));
        out.gold = out.wall = 0;
        break;
      }
      case "contact":
        contactPose(time, out);
        break;
    }
  }

  const PITCH = -0.74;
  function contactPose(time: number, out: Pose) {
    const u = settle;
    const tilt = 1.25 * Math.pow(1 - u, 0.62);
    const spin = TAU * 5.5 * (1 - Math.pow(1 - u, 0.55));
    out.s = Math.min(portrait ? VW * 0.25 : Math.min(VH * 0.2, VW * 0.13), (table.h / vh) * VH * 0.44);
    const x = portrait ? 0 : -VW * 0.27;
    // While it still spins it stands up, so it needs twice as much room above as below.
    const y = (0.5 - (table.y - stage.scroll) / vh) * VH - out.s * 0.33;
    qa.setFromAxisAngle(X, PITCH);
    // The disc stands on its edge, so the centre rises with the tilt.
    va.set(0, 0, (Math.sin(tilt) + 0.085) * out.s).applyQuaternion(qa);
    out.p.set(x, y, 0).add(va);
    out.q.copy(qa).multiply(qb.setFromAxisAngle(Z, spin)).multiply(qb.setFromAxisAngle(X, tilt)).multiply(qb.setFromAxisAngle(Z, -spin + 0.12));
    floor.position.set(x, y, 0);
    floor.quaternion.copy(qa);

    const cheer = time - stage.sentAt;
    if (cheer < 1.3 && !stage.reduced) {
      const t = cheer / 1.3;
      out.p.y += VH * 0.36 * 4 * t * (1 - t);
      out.q.multiply(qb.setFromAxisAngle(X, smooth(t) * TAU * 3));
    }
    out.gold = out.wall = 0;
  }

  function updateHover(time: number, dt: number) {
    const landing = time - stage.stampedAt < 0.13;
    const [x, y] = slot(Math.min(STAMP_GOAL - 1, landing ? Math.max(0, stage.stamps - 1) : stage.stamps));
    const share = damp(landing ? 36 : 12, dt);
    hover.x = lerp(hover.x, x, share);
    hover.y = lerp(hover.y, y, share);
  }

  /**
   * Turns from one pose to the next. An ordinary slerp always takes the shorter way round, so when
   * both ends are moving it can change its mind halfway and snap. This one keeps to its first choice.
   */
  function turnTowards(from: THREE.Quaternion, to: THREE.Quaternion, t: number, chapterIndex: number) {
    const dot = from.dot(to);
    if (way.chapter !== chapterIndex) Object.assign(way, { chapter: chapterIndex, sign: dot < 0 ? -1 : 1 });
    const cos = Math.max(-1, Math.min(1, dot * way.sign));
    const angle = Math.acos(cos);
    const sin = Math.sin(angle);
    const [u, v] = sin < 0.02 ? [1 - t, t] : [Math.sin((1 - t) * angle) / sin, Math.sin(t * angle) / sin];
    from.set(
      from.x * u + to.x * v * way.sign,
      from.y * u + to.y * v * way.sign,
      from.z * u + to.z * v * way.sign,
      from.w * u + to.w * v * way.sign
    ).normalize();
  }

  const a = pose();
  const b = pose();
  const wallColor = new THREE.Color();
  const nextColor = new THREE.Color();
  const g = pose();

  /** Lets the visitor's throw play out: friction, then a slow return to the scripted pose. */
  function updateHand(dt: number) {
    if (!hand.held) {
      const speed = hand.spin.length();
      if (speed > 0.001) {
        hand.q.premultiply(qb.setFromAxisAngle(va.copy(hand.spin).divideScalar(speed), speed * dt));
        hand.spin.multiplyScalar(Math.exp(-dt * 1.15));
      }
      hand.q.slerp(IDENTITY, damp(3.2 * (1 - clamp01(speed / 5)), dt));
      hand.rising -= VH * 2.6 * dt;
      hand.lift += hand.rising * dt;
      if (hand.lift <= 0) {
        // Back in the hand: heard, and felt as a small dip.
        if (hand.rising < -VH * 0.5) {
          land(clamp01(-hand.rising / VH / 1.6));
          lean.v += 1.6;
        }
        hand.lift = 0;
        hand.rising = 0;
      }
    } else hand.spin.multiplyScalar(Math.exp(-dt * 9));
  }

  let slow = 0;
  let spent = 0;
  let before: { spent: number; ratio: number } | null = null;
  let judged = false;
  let frames = 0;

  function update(time: number, dt: number) {
    if (!metrics.length) return true;
    const y = stage.scroll;
    const before = trailing;
    trailing = stage.reduced ? y : lerp(trailing, y, damp(11, dt));
    trailing = Math.min(y + vh * 0.7, Math.max(y - vh * 0.7, trailing));
    // Scroll speed in screens per second tips the coin forward; it rocks back when you stop.
    spring(lean, stage.reduced ? 0 : Math.max(-1.2, Math.min(1.2, ((trailing - before) / vh / dt) * 0.55)), 48, 6.5, dt);

    const locate = (at: number) => {
      let n = 0;
      while (n < metrics.length - 1 && metrics[n + 1].top <= at + 0.5) n++;
      const after = metrics[n + 1];
      return { n, e: after ? clamp01((at + vh - after.top) / vh) : 0 };
    };
    const { n: i, e } = locate(trailing);
    const p = progress(metrics[i], trailing);
    const next = metrics[i + 1];

    const real = locate(y);
    const visible = real.e > 0.5 ? real.n + 1 : real.n;
    if (visible !== current) {
      current = visible;
      dispatchEvent(new CustomEvent(CHAPTER_EVENT, { detail: { id: CHAPTERS[visible].id } }));
    }

    const landed = metrics[metrics.length - 1];
    const arriving = clamp01((y + vh - landed.top) / vh);
    if (stage.reduced) settle = arriving > 0 ? 1 : 0;
    else if (arriving > 0.82) {
      // The recording is the same coin trick at the same length: faster and faster, then still.
      if (settle < 0.05 && !spinning) spinning = play("spin", { gain: 0.5, pan: portrait ? 0 : -0.25 });
      settle = Math.min(1, settle + dt / 2.4);
    } else {
      if (arriving < 0.4) settle = Math.max(0, settle - dt / 0.6);
      spinning?.();
      spinning = null;
    }

    const full = stage.stamps >= STAMP_GOAL;
    if (full ? time - stage.stampedAt > 0.45 : flipped < 0.08) hop = approach(hop, full ? 1 : 0, dt / 0.55);
    // For a new card the coin lifts off first, then the card turns back.
    if (full || rested < 0.35) flipped = approach(flipped, full && hop > 0.85 ? 1 : 0, dt / (full ? 0.95 : 0.6));
    rested = approach(rested, full && flipped > 0.96 ? 1 : 0, dt / (full ? 0.8 : 0.4));

    const cityOn = near("paassly");
    const cardOn = near("laavo");
    const orreryOn = near("gyaniastro");
    city.group.visible = cityOn;
    card.group.visible = cardOn;
    orrery.group.visible = orreryOn;
    if (cityOn) {
      const m = metrics[index("paassly")];
      const local = y < m.top ? -clamp01((m.top - y) / vh) * 0.35 : progress(m);
      placeCity(progress(m), pinned(m));
      city.update(stage.reduced ? Math.max(local, 0.8) : local, stage.vendor, dt, stage.reduced ? 0 : time);
      city.pins.forEach((pin, k) => {
        const label = stage.vendorLabels[k];
        if (!label) return;
        va.set(0, 0.8, 0);
        pin.pin.localToWorld(va).project(camera);
        // Keep whole labels on screen when their pin is near an edge.
        const half = labelWidths[k] / 2 + 6;
        const lx = Math.min(vw - half, Math.max(half, (va.x * 0.5 + 0.5) * vw));
        label.style.transform = `translate(-50%, -100%) translate(${lx.toFixed(1)}px, ${((0.5 - va.y * 0.5) * vh).toFixed(1)}px)`;
        label.style.opacity = span(pin.grow.x, 0.6, 1).toFixed(2);
      });
    }
    if (cardOn) {
      const m = metrics[index("laavo")];
      placeCard(pinned(m), progress(m), time);
      updateHover(time, dt);
      const touched = time - stage.stampedAt - 0.11;
      card.update(touched > 0 ? stage.stamps : Math.max(0, stage.stamps - 1), touched, dt);
    }
    let night = 0;
    if (orreryOn) {
      const m = metrics[index("gyaniastro")];
      night = smooth(1 - clamp01(Math.abs(pinned(m)) / VH));
      placeOrrery(pinned(m), time);
      if (stage.jd !== toJd) {
        fromJd = shownJd || stage.jd - 420;
        toJd = stage.jd;
        jdAt = time;
      }
      // The planets travel to the chosen day and rest there a moment. Then time flows on, three
      // days every second, so each one keeps moving at its own true speed.
      const since = time - jdAt;
      if (stage.reduced) shownJd = toJd;
      else if (since < TRAVEL) shownJd = lerp(fromJd, toJd, smooth(since / TRAVEL));
      else shownJd += dt * 3 * smooth(span(since, TRAVEL + 0.7, TRAVEL + 2.6));
      orrery.update(shownJd, stage.reduced ? 0 : time);
    }
    orrery.light(night);

    const here = FEEL[CHAPTERS[i].id];
    const there = next ? FEEL[CHAPTERS[i + 1].id] : here;
    chapterPose(i, p, time, a);
    let wallShadow = a.wall;
    /** 0 to 1 as the wall behind the coin comes forward and becomes the page it rolls on. */
    let page = CHAPTERS[i].id === "work" ? 1 : 0;
    let alive = here.alive;
    if (next && e > 0) {
      chapterPose(i + 1, 0, time, b);
      const id = CHAPTERS[i + 1].id;
      // Mostly eased, but with some constant speed left in, so it never hangs at either end.
      // It has to be on the first heading by the time that one is ready to be rolled over.
      const arrival = id === "work" && roll ? clamp01((roll.start + vh - next.top) / vh) || 1 : 1;
      const along = clamp01(e / arrival);
      const t = id === "skills" ? Math.pow(smooth(e), 1.8) : lerp(along, smooth(along), 0.65);
      const swing = 4 * t * (1 - t);
      a.p.lerp(b.p, t);
      // Without motion the coin only leaves the screen here.
      const tossed = id !== "work" || roll;
      if (tossed) a.p.z += there.arc * swing;
      // Climb away from the rooftops before crossing them.
      if (CHAPTERS[i].id === "paassly") a.p.add(va.set(0, 1.1 * swing, 0).applyQuaternion(city.group.quaternion));
      // Interpolating the log of the size keeps the playhead-to-macro zoom even.
      a.s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t));
      turnTowards(a.q, b.q, t, i);
      if (tossed) a.q.multiply(qb.setFromAxisAngle(X, there.flips * TAU * t));
      a.gold = lerp(a.gold, b.gold, t);
      wallShadow = lerp(a.wall, b.wall, t);
      alive = lerp(alive, there.alive, t);
      if (id === "contact") a.p.y += VH * 1.1 * swing * 0.25;
      if (id === "work") {
        if (tossed) a.p.y += VH * 0.12 * swing;
        page = t;
      }
      if (id === "skills") page = 1 - t;
    }
    if (e === 0) way.chapter = -1;
    if (roll && (CHAPTERS[i].id === "work" || CHAPTERS[i + 1]?.id === "work")) {
      const change = rolling.knocks - knocks;
      // Only in the direction of the scroll: the little rock back after a stop is not a new knock.
      if (change && trailing !== before && change > 0 === trailing > before) {
        // On the way up a landing becomes a take-off, which is silent. The wall is hit both ways.
        if ((change === 1 || (change === -1 && knocks % 2 === 0)) && time - knockedAt > 0.12) {
          land(0.16);
          knockedAt = time;
        }
        knocks = rolling.knocks;
      }
    }
    if (alive > 0) {
      a.q.multiply(qb.setFromAxisAngle(X, lean.x * alive));
      if (!stage.reduced) a.q.premultiply(qb.setFromEuler(euler.set(Math.sin(time * 0.9) * 0.075 * alive, Math.cos(time * 0.71) * 0.1 * alive, 0)));
    }
    const facing = CHAPTERS[i].id === "face" || (CHAPTERS[i + 1]?.id === "face" && e > 0);
    coin.setPortrait(facing);
    coin.reveal.value = stage.reduced ? 1 : smooth(span(CHAPTERS[i].id === "face" ? p : 0, 0.1, 0.56));

    updateHand(dt);
    if (GRABBABLE.has(CHAPTERS[current].id)) {
      a.q.premultiply(hand.q);
      a.p.y += hand.lift;
    }

    // Opening: the coin is thrown at full speed, then time slows to a crawl.
    const age = time - born;
    if (!stage.reduced && age < 2.4) {
      const t = easeOutExpo(clamp01(age / 2.2));
      a.p.y -= VH * 1.1 * (1 - t);
      a.q.multiply(qb.setFromAxisAngle(X, -(1 - t) * TAU * 4));
    }
    if (!stage.reduced && CHAPTERS[current].id === "intro") a.q.premultiply(qb.setFromEuler(euler.set(-stage.pointer.y * 0.16, stage.pointer.x * 0.24, 0)));
    clearCard(a);

    va.copy(a.p).project(camera);
    stage.coin.x = (va.x * 0.5 + 0.5) * vw;
    stage.coin.y = (0.5 - va.y * 0.5) * vh;
    stage.coin.r = (a.s / VH) * vh * (DISTANCE / (DISTANCE - a.p.z));

    coin.mesh.position.copy(a.p);
    coin.mesh.quaternion.copy(a.q);
    coin.mesh.scale.setScalar(a.s);
    coin.setGold(a.gold);
    wallMaterial.opacity = wallShadow;
    wall.position.z = lerp(-1.35, Math.min(0, a.p.z) - a.s * 0.7, page);
    floorMaterial.opacity = i === metrics.length - 1 || CHAPTERS[i + 1]?.id === "contact" ? 0.34 * span(arriving, 0.6, 1) : 0;
    floor.visible = floorMaterial.opacity > 0.01;
    wall.visible = wallMaterial.opacity > 0.01;

    wallColor.set(CHAPTERS[i].bg).multiplyScalar(here.bounce);
    if (next) wallColor.lerp(nextColor.set(CHAPTERS[i + 1].bg).multiplyScalar(there.bounce), e);
    coin.bounce.copy(wallColor);
    key.intensity = lerp(here.key, there.key, e);
    key.color.set(here.tint).lerp(nextColor.set(there.tint), e);

    trail.visible = near("career");
    if (trail.visible) {
      const m = metrics[index("career")];
      const at = careerTrack(progress(m), JOBS);
      const lift = pinned(m);
      // The trail belongs to the flight. Once the coin rests it fades, and the page is calm to read.
      const moving = smooth(span(Math.abs(at - Math.round(at)), 0.01, 0.16));
      const rests = moving === 0;
      if (rests !== resting) {
        resting = rests;
        // A small nod as it touches down.
        if (rests) lean.v += 1.5;
      }
      exposures.forEach((x) => {
        const behind = at - x.at;
        x.opacity.value = (x.whole ? 0.36 : 0.22) * moving * smooth(span(behind, 0.05, 0.34)) * (1 - smooth(span(behind, 0.62, 1.15)));
        x.mesh.visible = x.opacity.value > 0.01;
        if (!x.mesh.visible) return;
        flight(x.at, g);
        x.mesh.position.copy(g.p);
        x.mesh.position.x += (x.at - at) * VW;
        x.mesh.position.y += lift;
        x.mesh.quaternion.copy(g.q);
        x.mesh.scale.setScalar(g.s);
      });
    }

    const size = a.s * 1.05;
    const coinOn = Math.abs(a.p.y) < VH / 2 + size && Math.abs(a.p.x) < VW / 2 + size;
    coin.mesh.visible = coinOn;
    return coinOn || trail.visible || cityOn || cardOn || orreryOn;
  }

  let blank = false;
  let disposed = false;
  /** Compiles every shader and uploads every texture up front, so nothing stalls mid-scroll. */
  /** Models that still need their first draw. One is drawn, unseen, at the start of a frame. */
  const waiting: { show: THREE.Object3D[]; pose: () => void; reset?: () => void }[] = [];

  /** Loads what the first screen needs, so the coin appears as early as possible. */
  async function prepare() {
    await coin.ready;
    const later = [city.group, card.group, orrery.group, orrery.sky, trail];
    later.forEach((o) => (o.visible = false));
    wall.visible = floor.visible = true;
    for (const portraitSide of [true, false]) {
      coin.setPortrait(portraitSide);
      coin.mesh.rotation.x = Math.PI;
      // Named one by one, because compiling the whole scene would include the hidden models.
      await Promise.all([coin.mesh, wall, floor].map((o) => renderer.compileAsync(o, camera, scene)));
      renderer.render(scene, camera);
    }
    renderer.clear();
  }

  /** Throws the coin in, after this many seconds. */
  function enter(delay: number) {
    trailing = stage.scroll;
    born = performance.now() / 1000 + delay;
  }

  let prepared = false;
  /**
   * Gets the other models ready, so none of them freezes the page when it first appears. Normally
   * between frames in the background; in a hurry, when a loading screen covers the page, at once.
   */
  async function prepareRest(hurry: boolean) {
    if (prepared) return;
    prepared = true;
    const parts = [
      { show: [trail, ...exposures.map((x) => x.mesh)], pose: () => exposures.forEach((x) => (x.opacity.value = 0.3)) },
      { show: [city.group], pose: () => city.update(1, "all", 1, 0) },
      { show: [card.group], pose: () => card.update(STAMP_GOAL, 0.2), reset: () => card.update(0, -1) },
      { show: [orrery.group, orrery.sky], pose: () => (orrery.light(1), orrery.update(2451545, 0)) },
    ];
    const compile = (part: (typeof parts)[number]) => Promise.all(part.show.filter((o) => o.parent === scene).map((o) => renderer.compileAsync(o, camera, scene)));
    // The graphics card can work on all shaders at once while the textures are being painted here.
    const early = hurry ? parts.map(compile) : [];
    let breath = performance.now();
    for (const paint of orrery.jobs) {
      if (!hurry) await idle();
      else if (performance.now() - breath > 24) {
        await pause();
        breath = performance.now();
      }
      if (disposed) return;
      paint();
    }
    for (const [i, part] of parts.entries()) {
      await (early[i] ?? compile(part));
      if (disposed) return;
      waiting.push(part);
      if (hurry) {
        firstDraw();
        await pause();
      } else await idle();
    }
    if (hurry) renderer.clear();
  }

  function firstDraw() {
    const part = waiting.shift();
    if (!part) return;
    const before = part.show.map((o) => o.visible);
    part.show.forEach((o) => (o.visible = true));
    part.pose();
    renderer.render(scene, camera);
    part.show.forEach((o, i) => (o.visible = before[i]));
    part.reset?.();
    orrery.light(0);
    blank = false;
  }

  function frame(time: number, dt: number) {
    firstDraw();
    const draw = update(time, dt);
    if (!draw && blank) return;
    renderer.render(scene, camera);
    blank = !draw;

    // Step the sharpness down if this device cannot keep up.
    if (time - born > 4 && !judged) {
      frames++;
      spent += dt;
      if (dt > 0.022) slow++;
      if (frames === 90) {
        const now = renderer.getPixelRatio();
        if (slow <= 40) before = null;
        else if (now > 1) {
          before ??= { spent, ratio: now };
          sharpen(Math.max(1, now - 0.4));
        } else {
          // Even the fewest pixels made it no faster, as on a phone saving its battery. Then give them all back.
          if (before && spent > before.spent * 0.9) sharpen(before.ratio);
          judged = true;
        }
        frames = slow = spent = 0;
      }
    }
  }
  function sharpen(ratio: number) {
    cap = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(vw, vh, false);
    // A new size starts empty, so draw again before anyone sees it.
    renderer.render(scene, camera);
  }

  resize();

  return {
    prepare,
    prepareRest,
    enter,
    frame,
    resize,
    measure,
    /** Whether the coin is under this point and can be picked up. */
    reachable: (x: number, y: number) =>
      current >= 0 && GRABBABLE.has(CHAPTERS[current].id) && performance.now() / 1000 - stage.toss.at > TOSS && Math.hypot(x - stage.coin.x, y - stage.coin.y) < stage.coin.r,
    grab() {
      hand.held = true;
      hand.spin.set(0, 0, 0);
    },
    /** Rolls the held coin under the finger. dx and dy are in CSS pixels, seconds since the last move. */
    drag(dx: number, dy: number, seconds: number) {
      const angle = Math.hypot(dx, dy) / Math.max(40, stage.coin.r);
      if (!angle) return;
      va.set(dy, dx, 0).normalize();
      hand.q.premultiply(qb.setFromAxisAngle(va, angle));
      hand.spin.lerp(va.multiplyScalar(Math.min(26, angle / Math.max(0.004, seconds))), 0.45);
    },
    /** Lets go. A flick upwards throws it. Returns how hard it was thrown, 0 to 1. */
    release(upwards: number) {
      hand.held = false;
      hand.rising = Math.min(VH * 1.7, Math.max(0, (upwards / vh) * VH * 0.55));
      return clamp01(hand.spin.length() / 14);
    },
    dispose() {
      disposed = true;
      key.dispose();
      [coin, city, card, orrery].forEach((s) => s.dispose());
      [wall, floor].forEach((m) => m.geometry.dispose());
      wallMaterial.dispose();
      floorMaterial.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
