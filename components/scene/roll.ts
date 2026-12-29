import { clamp01, lerp, smooth, span, TAU } from "@/lib/motion";

/**
 * The coin's way through "Client work". It rolls on top of the real letters, dips into the gaps
 * between them, steps down where a line ends, falls off, bounces off a wall and lands on the next
 * heading. All of it is worked out once from the page's layout, as a function of the scroll position.
 * Everything here is in page pixels, with y pointing down.
 */
export interface RollPose {
  x: number;
  y: number;
  /** How far it has rolled, in radians, clockwise. */
  roll: number;
  /** Turned about its upright axis: a changing glimpse of the edge, and one full turn in the air. */
  yaw: number;
  /** 0 on the letters, up to 1 at the highest point of a flight, towards the viewer. */
  lift: number;
  /** Goes up by one at every knock, for the sound. */
  knocks: number;
  /** 0 to 1 while it falls off the last line and out of sight. */
  gone: number;
}
interface Line {
  /** Scroll positions where it lands here and where it leaves. */
  from: number;
  to: number;
  x: number;
  /** Heights of the coin's centre, one every STEP pixels, and the distance rolled up to there. */
  ys: number[];
  way: number[];
  roll: number;
  /** The wall it hits after leaving: where its centre is at that moment. */
  hit: { x: number; y: number };
  /** Radians it turns on the flight to the next line. */
  spin: number;
}
export interface Roll {
  radius: number;
  start: number;
  at: (scroll: number, out: RollPose) => RollPose;
}

const STEP = 3;
/** Where on the screen a line is when the coin lands on it and when it leaves, as a share of the height. */
const LAND = 0.8;
const LEAVE = 0.28;
const COLUMNS = 24;

interface Face {
  /** Shares of the text box: how far the top of a capital is below the top of the box. */
  cap: number;
  size: number;
  glyph: (letter: string) => number[];
}
const faces = new Map<string, Face>();

/** Reads the outline of capital letters: how deep the ink starts below cap height, column by column. */
function faceOf(el: Element): Face {
  const { fontFamily, fontWeight } = getComputedStyle(el);
  const id = `${fontWeight} 100px ${fontFamily}`;
  const known = faces.get(id);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 100;
  // Read back at once, so it is kept in ordinary memory.
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.font = id;
  const capital = ctx.measureText("H");
  const height = capital.actualBoundingBoxAscent;
  // Older versions of Firefox do not know the last two, so there they are estimated.
  const above = capital.fontBoundingBoxAscent ?? height * 1.3;
  const box = above + (capital.fontBoundingBoxDescent ?? height * 0.35);
  const glyphs = new Map<string, number[]>();
  const face: Face = {
    cap: (above - height) / box,
    size: 1 / box,
    glyph(letter) {
      let tops = glyphs.get(letter);
      if (tops) return tops;
      ctx.clearRect(0, 0, 200, 100);
      ctx.fillText(letter, 0, height);
      const width = Math.min(200, ctx.measureText(letter).width);
      const { data } = ctx.getImageData(0, 0, 200, 100);
      tops = Array.from({ length: COLUMNS }, (_, i) => {
        const x = Math.min(199, Math.floor(((i + 0.5) / COLUMNS) * width));
        for (let y = 0; y < height; y++) if (data[(y * 200 + x) * 4 + 3] > 110) return y;
        return Infinity;
      });
      glyphs.set(letter, tops);
      return tops;
    },
  };
  faces.set(id, face);
  return face;
}

/** How far the entrance animations have moved an element from its place in the layout. */
function shifted(el: Element | null, root: Element, seen: Map<Element, number>): number {
  if (!el || el === root) return 0;
  const known = seen.get(el);
  if (known !== undefined) return known;
  const { transform } = getComputedStyle(el);
  const own = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
  const all = own + shifted(el.parentElement, root, seen);
  seen.set(el, all);
  return all;
}
/** An element's place in the page as laid out, whatever is animating it. */
function place(el: HTMLElement) {
  let left = 0;
  let top = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    left += e.offsetLeft;
    top += e.offsetTop;
  }
  return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
}

export function measureRoll(root: HTMLElement, vh: number, radius: number): Roll | null {
  const width = document.documentElement.clientWidth;
  const r = radius;
  const seen = new Map<Element, number>();
  const range = document.createRange();

  /** The top of the ink above every third pixel of the page's width. */
  const skyline = () => ({ tops: new Array<number>(Math.ceil(width / STEP) + 1).fill(Infinity), left: Infinity, right: -Infinity });
  type Skyline = ReturnType<typeof skyline>;
  const mark = (sky: Skyline, from: number, to: number, top: (share: number) => number) => {
    for (let i = Math.max(0, Math.ceil(from / STEP)); i * STEP <= to && i < sky.tops.length; i++) {
      const y = top((i * STEP - from) / (to - from));
      if (y === Infinity) continue;
      sky.tops[i] = Math.min(sky.tops[i], y);
      sky.left = Math.min(sky.left, i * STEP);
      sky.right = Math.max(sky.right, i * STEP);
    }
  };
  /** Capital letters, one by one. */
  const letters = (sky: Skyline, el: HTMLElement) => {
    const face = faceOf(el);
    const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const node = nodes.currentNode as Text;
      const lift = shifted(node.parentElement, root, seen);
      [...node.data].forEach((letter, i) => {
        if (!letter.trim()) return;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const box = range.getBoundingClientRect();
        if (!box.width) return;
        const cap = box.top + scrollY - lift + face.cap * box.height;
        const tops = face.glyph(letter.toUpperCase());
        mark(sky, box.left, box.right, (share) => cap + tops[Math.min(COLUMNS - 1, Math.floor(share * COLUMNS))] * face.size * box.height);
      });
    }
  };
  /** The first line of a paragraph, which is small enough to count as flat. */
  const firstLine = (sky: Skyline, el: HTMLElement) => {
    range.selectNodeContents(el);
    const box = range.getClientRects()[0];
    if (!box) return;
    const cap = box.top + scrollY - shifted(el, root, seen) + faceOf(el).cap * box.height;
    mark(sky, box.left, box.right, () => cap);
  };

  const lines: Line[] = [];
  const add = (sky: Skyline, wall: number, fall: (y: number) => number) => {
    if (sky.left === Infinity) return;
    const first = Math.max(r + 2, sky.left + r * 0.9);
    const last = Math.max(first + r, Math.min(sky.right + r * 0.25, wall - r));
    // A disc resting on the skyline: its centre is as low as the ink below it allows.
    const rests = (x: number) => {
      let y = Infinity;
      for (let i = Math.max(0, Math.ceil((x - r) / STEP)); i * STEP <= x + r && i < sky.tops.length; i++) y = Math.min(y, sky.tops[i] - Math.sqrt(Math.max(0, r * r - (i * STEP - x) ** 2)));
      return y;
    };
    const count = Math.ceil((last - first) / STEP) + 1;
    const floor = Array.from({ length: count }, (_, i) => rests(first + i * STEP));
    // It never drops faster than gravity allows, so it flies off an edge instead of clinging to it.
    // The same the other way round, so it climbs out of a wide gap instead of jumping.
    let ys = floor.map((_, i) => {
      let y = Infinity;
      for (let j = 0; j < count; j++) {
        const fallen = ((i - j) * STEP) ** 2 / (2.4 * r);
        if (floor[j] + fallen < y) y = floor[j] + fallen;
      }
      return y;
    });
    // Takes the hardest corner off each bump.
    for (let n = 0; n < 2; n++) ys = ys.map((y, i) => (ys[Math.max(0, i - 1)] + y * 2 + ys[Math.min(count - 1, i + 1)]) / 4);
    const way = [0];
    for (let i = 1; i < count; i++) way.push(way[i - 1] + Math.hypot(STEP, ys[i] - ys[i - 1]));
    // It comes down hard: one clear bounce, then a small one.
    ys = ys.map((y, i) => {
      const d = i * STEP;
      const hop = (at: number, long: number, high: number) => (d > at && d < at + long ? high * 4 * ((d - at) / long) * (1 - (d - at) / long) : 0);
      return y - hop(0, r * 1.7, r * 0.3) - hop(r * 1.7, r * 0.9, r * 0.08);
    });

    const top = Math.min(...sky.tops);
    const before = lines[lines.length - 1];
    // A longer flight gets more scrolling, so the eye can follow it.
    const flight = before ? Math.max(vh * 0.22, Math.hypot(before.hit.x - first, before.hit.y - ys[0]) / 5.5) : 0;
    const from = Math.max(top - vh * LAND, before ? before.to + flight : -Infinity);
    const to = Math.max(top - vh * LEAVE, from + vh * 0.16);
    const rolled = way[count - 1] / r;
    if (before) before.spin = Math.min(TAU * 3, Math.max(TAU * 0.6, 0.7 * (before.way[before.way.length - 1] / r / (before.to - before.from)) * (from - before.to)));
    const roll = before ? before.roll + before.way[before.way.length - 1] / r + before.spin : 0;
    lines.push({ from, to, x: first, ys, way, roll, hit: { x: Math.max(last, wall - r), y: fall(ys[count - 1]) }, spin: rolled });
  };

  const [clientWork, smallTools] = root.querySelectorAll<HTMLElement>("h2");
  const heading = (el: HTMLElement) => {
    const sky = skyline();
    letters(sky, el);
    add(sky, width, (y) => y + r * 0.2);
  };
  if (!clientWork || !smallTools) return null;
  heading(clientWork);
  root.querySelectorAll<HTMLElement>(".client").forEach((client) => {
    const title = client.querySelector<HTMLElement>("h3")!;
    const sky = skyline();
    letters(sky, title);
    firstLine(sky, client.querySelector<HTMLElement>("p")!);
    // Next to a picture on its right the coin knocks against that, otherwise against the screen's edge.
    const picture = place(client.querySelector<HTMLElement>(".window")!);
    const beside = picture.left > place(title).left + r * 2;
    const floor = place(client).bottom;
    add(sky, beside ? picture.left : width, (y) => Math.max(y + r * 0.2, beside ? picture.bottom - r * 1.2 : floor + r * 0.9));
  });
  heading(smallTools);
  if (!lines.length) return null;

  const total = (line: Line) => line.way[line.way.length - 1];
  const end = lines[lines.length - 1];

  function at(scroll: number, out: RollPose) {
    let n = 0;
    while (n < lines.length - 1 && scroll >= lines[n + 1].from) n++;
    const line = lines[n];
    const last = line.ys.length - 1;
    const t = span(scroll, line.from, line.to);
    const along = lerp(t, smooth(t), 0.35) * last;
    const i = Math.min(last - 1, Math.floor(along));
    const f = along - i;
    const way = lerp(line.way[i], line.way[i + 1], f);
    out.x = line.x + along * STEP;
    out.y = lerp(line.ys[i], line.ys[i + 1], f);
    out.roll = line.roll + way / r;
    out.lift = 0;
    out.knocks = n * 2 + (scroll >= line.from ? 1 : 0);
    out.gone = line === end ? clamp01((scroll - line.to) / (vh * 0.5)) : 0;
    // Slowly shows more and less of its edge as it goes.
    const glance = (roll: number) => -0.42 + 0.24 * Math.sin(roll / 7);
    out.yaw = glance(out.roll);

    const next = lines[n + 1];
    if (!next || scroll <= line.to) return out;
    // In the air: off the edge, against the wall, and down onto the next line.
    const { hit } = line;
    const away = span(scroll, line.to, next.from);
    const down = next.ys[0] - hit.y;
    const first = Math.sqrt(Math.max(hit.y - out.y, r * 0.1));
    const second = Math.sqrt(Math.max(down, r)) + Math.sqrt(r) * 0.8;
    const knock = first / (first + second);
    if (away < knock) {
      const u = away / knock;
      out.x = lerp(out.x, hit.x, u);
      out.y = lerp(out.y, hit.y, u * u);
    } else {
      // The knock throws it up a little before it falls.
      const u = (away - knock) / (1 - knock);
      const high = r * 0.9;
      const up = 2 * high + 2 * Math.sqrt(high * high + high * Math.max(0, down));
      out.x = lerp(hit.x, next.x, u);
      out.y = hit.y - up * u + (down + up) * u * u;
      out.yaw -= TAU * smooth(u);
      out.knocks++;
    }
    out.roll = line.roll + total(line) / r + line.spin * away;
    out.yaw += glance(out.roll) - glance(line.roll + total(line) / r);
    out.lift = Math.sin(away * Math.PI);
    return out;
  }
  return { radius: r, start: lines[0].from, at };
}
