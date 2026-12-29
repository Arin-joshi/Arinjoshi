import { Application, Container, Sprite, Texture } from "pixi.js";
import { now, stage, TOSS } from "@/lib/stage";

const FLECKS = 34;

function fleck() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(16, 16, 9, 16, 16, 15);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return Texture.from(canvas, true);
}

/**
 * Fine gold flecks that fall from the rim when the coin lands in the playable chapter.
 * Nothing is drawn on or around the coin itself: it is the real 3D one and needs no glow.
 */
export async function createSparks(host: HTMLElement) {
  const app = new Application();
  await app.init({
    resizeTo: host,
    backgroundAlpha: 0,
    antialias: false,
    autoDensity: true,
    resolution: Math.min(Math.max(devicePixelRatio, 1.5), 2.5),
    preference: "webgl",
    autoStart: false,
  });
  host.appendChild(app.canvas);

  const dot = fleck();
  const layer = new Container();
  app.stage.addChild(layer);
  const flecks = Array.from({ length: FLECKS }, (_, i) => {
    const s = new Sprite(dot);
    s.anchor.set(0.5);
    s.tint = [0xf0c47a, 0xd9a24a, 0xffe2ab][i % 3];
    s.alpha = 0;
    layer.addChild(s);
    return { s, vx: 0, vy: 0, life: 0, size: 1, spin: 0 };
  });

  let seen = stage.toss.at;
  const fall = (x: number, y: number, r: number) =>
    flecks.forEach((p) => {
      // From the lower half of the rim, outwards and slightly up.
      const a = Math.PI * (0.02 + Math.random() * 0.96);
      const v = r * (0.5 + Math.random() * 1.5);
      p.vx = Math.cos(a) * v;
      p.vy = -r * (0.4 + Math.random() * 1.3);
      p.life = 0.55 + Math.random() * 0.55;
      p.size = 1.8 + Math.random() * 3;
      p.spin = 7 + Math.random() * 12;
      p.s.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.96);
    });

  app.ticker.add((ticker) => {
    const dt = Math.min(0.05, ticker.deltaMS / 1000);
    const { x, y, r } = stage.coin;
    const landed = now() - stage.toss.at >= TOSS;
    if (landed && seen !== stage.toss.at) {
      seen = stage.toss.at;
      if (!stage.reduced) fall(x, y, r);
    }
    flecks.forEach((p) => {
      if (p.life <= 0) return;
      p.life -= dt;
      p.vx *= Math.exp(-dt * 1.6);
      p.vy += r * 6.5 * dt;
      p.s.x += p.vx * dt;
      p.s.y += p.vy * dt;
      // Turning over in the air, a flat fleck catches the light and loses it again.
      p.s.width = p.size;
      p.s.height = p.size * (0.25 + 0.75 * Math.abs(Math.cos(p.life * p.spin)));
      p.s.alpha = Math.max(0, Math.min(0.9, p.life * 2.4));
    });
  });

  // Draw everything once now, out of sight, so the first toss has nothing left to set up.
  flecks.forEach((p) => (p.s.alpha = 0.01));
  app.render();
  flecks.forEach((p) => (p.s.alpha = 0));
  app.render();

  return {
    setRunning: (on: boolean) => (on ? app.start() : app.stop()),
    destroy: () => {
      app.destroy(true, { children: true });
      dot.destroy(true);
    },
  };
}
export type Sparks = Awaited<ReturnType<typeof createSparks>>;
