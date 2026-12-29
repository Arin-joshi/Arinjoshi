import * as THREE from "three";
import { STAMP_GOAL } from "@/lib/stage";
import { easeOut, smooth, span } from "@/lib/motion";
import { toNormalMap } from "./coin";

const W = 3.1;
const H = 1.95;
const PX = 512;
const DEPTH = 0.03;
const BEVEL = 0.006;
const FACE_Z = DEPTH / 2 + BEVEL + 0.0008;
const FONT = '"Anybody Variable", "Arial Black", sans-serif';
const BODY = '"Mona Sans Variable", system-ui, sans-serif';

/** Centre of stamp k in card units, origin at the middle of the card. */
export function slot(k: number): [number, number] {
  return [-1.13 + (k % 5) * 0.565, k < 5 ? 0.02 : -0.55];
}

/** One drawing, painted three times: as colour, as finish, and as relief. */
interface Inks {
  base: string;
  line: string;
  foil: string;
  well: string;
  faint: string;
}
const COLOUR: Inks = { base: "#0f4435", line: "#2c7a5e", foil: "#f2c572", well: "#0a3026", faint: "#c9a868" };
/** Green is roughness, blue is metalness. */
const FINISH: Inks = { base: "rgb(0,108,40)", line: "rgb(0,74,110)", foil: "rgb(0,58,255)", well: "rgb(0,165,10)", faint: "rgb(0,80,255)" };
const RELIEF: Inks = { base: "#808080", line: "#8c8c8c", foil: "#b4b4b4", well: "#565656", faint: "#9a9a9a" };

function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, wave: number, ink: string) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  for (let j = 0; j < 14; j++) {
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const a = (i / 260) * Math.PI * 2;
      const d = r + wave * Math.sin(a * 12 + (j / 14) * Math.PI * 2);
      ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    ctx.stroke();
  }
}

function paintFront(ctx: CanvasRenderingContext2D, ink: Inks) {
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, W * PX, H * PX);
  rosette(ctx, W * PX * 0.82, H * PX * 0.12, 0.62 * PX, 0.13 * PX, ink.line);
  rosette(ctx, W * PX * 0.82, H * PX * 0.12, 0.34 * PX, 0.09 * PX, ink.line);
  ctx.fillStyle = ink.foil;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `800 ${0.33 * PX}px ${FONT}`;
  ctx.fillText("Laavo", 0.2 * PX, 0.49 * PX);
  ctx.textAlign = "right";
  ctx.font = `560 ${0.108 * PX}px ${BODY}`;
  ctx.fillText("Ten stamps, one free chai", (W - 0.2) * PX, 0.45 * PX);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let k = 0; k < STAMP_GOAL; k++) {
    const [x, y] = slot(k);
    const cx = (x + W / 2) * PX;
    const cy = (H / 2 - y) * PX;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.225 * PX, 0, Math.PI * 2);
    ctx.fillStyle = ink.well;
    ctx.fill();
    ctx.strokeStyle = ink.faint;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = ink.faint;
    ctx.font = `600 ${0.12 * PX}px ${BODY}`;
    ctx.fillText(String(k + 1), cx, cy + 3);
  }
}

function paintBack(ctx: CanvasRenderingContext2D, ink: Inks) {
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, W * PX, H * PX);
  for (const [r, w] of [[1.25, 0.2], [0.92, 0.16], [0.6, 0.12]]) rosette(ctx, (W / 2) * PX, (H / 2) * PX, r * PX, w * PX, ink.line);
  ctx.fillStyle = ink.foil;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${0.6 * PX}px ${FONT}`;
  ctx.fillText("FREE", (W / 2) * PX, 0.68 * PX);
  ctx.fillText("CHAI", (W / 2) * PX, 1.28 * PX);
}

const MARK = 256;
/** A gold foil stamp: a raised rim and monogram on a finely struck field. */
function paintMark(ctx: CanvasRenderingContext2D, foil: string, cut: string) {
  ctx.clearRect(0, 0, MARK, MARK);
  ctx.translate(MARK / 2, MARK / 2);
  ctx.fillStyle = foil;
  ctx.beginPath();
  ctx.arc(0, 0, MARK * 0.485, 0, Math.PI * 2);
  ctx.fill();
  // The field sits lower than the rim, with rays that catch the light one after another.
  ctx.fillStyle = cut;
  ctx.beginPath();
  ctx.arc(0, 0, MARK * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = foil;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = MARK * 0.006;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * MARK * 0.29, Math.sin(a) * MARK * 0.29);
    ctx.lineTo(Math.cos(a) * MARK * 0.405, Math.sin(a) * MARK * 0.405);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = foil;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${MARK * 0.37}px ${FONT}`;
  ctx.fillText("AJ", 0, MARK * 0.02);
}

export function createCard(renderer: THREE.WebGLRenderer) {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T) => {
    disposables.push(thing);
    return thing;
  };
  const sheet = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d")!);
    return canvas;
  };
  const texture = (canvas: HTMLCanvasElement, space: THREE.ColorSpace) => {
    const t = keep(new THREE.CanvasTexture(canvas));
    t.colorSpace = space;
    t.anisotropy = 8;
    return t;
  };
  const print = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D, layer: 0 | 1 | 2) => void, strength: number, extra = {}) => {
    const finish = texture(sheet(w, h, (c) => draw(c, 1)), THREE.NoColorSpace);
    return keep(
      new THREE.MeshStandardMaterial({
        map: texture(sheet(w, h, (c) => draw(c, 0)), THREE.SRGBColorSpace),
        roughnessMap: finish,
        metalnessMap: finish,
        normalMap: keep(toNormalMap(renderer, sheet(w, h, (c) => draw(c, 2)), strength)).texture,
        metalness: 1,
        roughness: 1,
        envMapIntensity: 1.1,
        ...extra,
      })
    );
  };
  const inks = [COLOUR, FINISH, RELIEF];

  const r = 0.12;
  const outline = new THREE.Shape();
  outline.moveTo(-W / 2 + r, -H / 2);
  outline.lineTo(W / 2 - r, -H / 2).absarc(W / 2 - r, -H / 2 + r, r, -Math.PI / 2, 0, false);
  outline.lineTo(W / 2, H / 2 - r).absarc(W / 2 - r, H / 2 - r, r, 0, Math.PI / 2, false);
  outline.lineTo(-W / 2 + r, H / 2).absarc(-W / 2 + r, H / 2 - r, r, Math.PI / 2, Math.PI, false);
  outline.lineTo(-W / 2, -H / 2 + r).absarc(-W / 2 + r, -H / 2 + r, r, Math.PI, Math.PI * 1.5, false);

  // Gilt edge, like good stationery.
  const body = new THREE.Mesh(
    keep(new THREE.ExtrudeGeometry(outline, { depth: DEPTH, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -DEPTH / 2)),
    keep(new THREE.MeshStandardMaterial({ color: "#f0b859", metalness: 1, roughness: 0.24 }))
  );
  body.castShadow = true;
  const flat = keep(new THREE.ShapeGeometry(outline, 14));
  const uv = flat.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H + 0.5);
  const front = new THREE.Mesh(flat, print(W * PX, H * PX, (c, l) => paintFront(c, inks[l]), 0.9));
  front.position.z = FACE_Z;
  front.receiveShadow = true;
  const back = new THREE.Mesh(flat, print(W * PX, H * PX, (c, l) => paintBack(c, inks[l]), 0.9));
  back.position.z = -FACE_Z;
  back.rotation.y = Math.PI;
  group.add(body, front, back);

  const foil = print(
    MARK,
    MARK,
    (c, l) => paintMark(c, ["#ffdc97", "rgb(0,66,255)", "#d0d0d0"][l], ["#dca34a", "rgb(0,112,255)", "#686868"][l]),
    0.85,
    { transparent: true, alphaTest: 0.4, emissive: "#6b4513", emissiveIntensity: 0.32 }
  );
  const disc = keep(new THREE.PlaneGeometry(0.47, 0.47));
  const marks = Array.from({ length: STAMP_GOAL }, (_, k) => {
    const mark = new THREE.Mesh(disc, foil);
    const [x, y] = slot(k);
    // A little off-centre and turned, the way a hand leaves it.
    mark.position.set(x + Math.sin(k * 5.1) * 0.012, y + Math.cos(k * 3.7) * 0.011, FACE_Z + 0.002);
    mark.rotation.z = Math.sin(k * 2.3) * 0.42;
    mark.receiveShadow = true;
    mark.visible = false;
    group.add(mark);
    return mark;
  });

  // A hairline of foil that runs outwards from a fresh stamp.
  const ripple = new THREE.Mesh(
    keep(new THREE.RingGeometry(0.232, 0.239, 96)),
    keep(new THREE.MeshBasicMaterial({ color: "#f6cf86", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }))
  );
  ripple.position.z = FACE_Z + 0.004;
  ripple.visible = false;
  group.add(ripple);
  /** How much of each stamp is on the card, so a new card clears in a quick wave. */
  const shown = marks.map(() => 0);

  return {
    group,
    width: W,
    height: H,
    /** age: seconds since the newest stamp touched down. */
    update(count: number, age: number, dt = 1) {
      marks.forEach((mark, k) => {
        shown[k] = k < count ? 1 : Math.max(0, shown[k] - dt * (2.6 + (marks.length - k) * 0.5));
        mark.visible = shown[k] > 0;
        // Foil lands slightly spread, then grips the card.
        const fresh = k === count - 1 ? 0.16 * (1 - easeOut(span(age, 0, 0.3))) : 0;
        mark.scale.setScalar(Math.max(0.001, smooth(shown[k]) * (1 + fresh)));
      });
      const t = span(age, 0, 0.62);
      ripple.visible = count > 0 && age > 0 && t < 1;
      if (!ripple.visible) return;
      const [x, y] = slot(count - 1);
      ripple.position.x = x;
      ripple.position.y = y;
      ripple.scale.setScalar(1 + 0.5 * easeOut(t));
      ripple.material.opacity = 0.7 * (1 - t) * (1 - t);
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
