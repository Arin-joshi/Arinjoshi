import { stage } from "./stage";

/**
 * Sound, off until the visitor turns it on. All clips live in one small file that is only
 * downloaded at that moment. They are cut from recordings released under CC0 (no credit needed):
 * coins and the spinning coin from bigsoundbank.com (0193, 0194, 2697), the rest from kenney.nl.
 */
const FILE = "/work/sounds.mp3";
/** Start and length of each clip in the file, in seconds. */
const CLIPS = {
  ring: [0.09, 0.91],
  landA: [1.2, 0.62],
  landB: [2.02, 0.55],
  landC: [2.77, 0.55],
  stamp: [3.52, 0.28],
  done: [4.0, 0.54],
  tap: [4.74, 0.09],
  tick: [5.03, 0.03],
  open: [5.25, 0.36],
  close: [5.81, 0.3],
  spin: [6.31, 2.46],
} as const;
type Clip = keyof typeof CLIPS;

const KEY = "sound";
let on = false;
let audio: AudioContext | null = null;
let dry: GainNode;
/** The switch itself: everything passes through it on the way out. */
let master: GainNode;
let clips: AudioBuffer | null = null;
let file: Promise<ArrayBuffer> | null = null;
/** Counts switches, so a slow start never answers an older press. */
let turnOn = 0;
/** A ring is owed: the visitor has just switched sound on and should hear it. */
let greeting = false;
const playing = new Set<AudioBufferSourceNode>();

/** A short, soft room. Every clip goes through it, so sounds from different recordings belong together. */
function room(ctx: AudioContext) {
  const length = Math.floor(ctx.sampleRate * 0.5);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < length; i++) {
      soft += ((Math.random() * 2 - 1) - soft) * 0.35;
      data[i] = soft * Math.pow(1 - i / length, 3.2);
    }
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;
  return convolver;
}

function build() {
  audio = new AudioContext({ latencyHint: "interactive" });
  dry = audio.createGain();
  dry.gain.value = 0.5;
  const wet = audio.createGain();
  wet.gain.value = 0.16;
  const limiter = audio.createDynamicsCompressor();
  master = audio.createGain();
  dry.connect(limiter);
  dry.connect(room(audio)).connect(wet).connect(limiter);
  limiter.connect(master).connect(audio.destination);
}

const download = () =>
  (file ??= fetch(FILE).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.arrayBuffer();
  }));

async function start() {
  const mine = ++turnOn;
  if (!audio) build();
  try {
    await audio!.resume();
    // Decoding empties the data it is given, so it gets a copy.
    clips ??= await audio!.decodeAudioData((await download()).slice(0));
  } catch {
    // Without the file the page is simply silent, and the next switch tries again.
    file = null;
    return;
  }
  if (!on || mine !== turnOn) return;
  master.gain.cancelScheduledValues(audio!.currentTime);
  master.gain.setTargetAtTime(1, audio!.currentTime, 0.01);
  if (greeting) ring(0.7);
  greeting = false;
}

function stop() {
  turnOn++;
  greeting = false;
  if (!audio) return;
  // A very short fade, because cutting a sound dead makes a click. Nothing is left to carry on later.
  const end = audio.currentTime + 0.08;
  master.gain.cancelScheduledValues(audio.currentTime);
  master.gain.setTargetAtTime(0, audio.currentTime, 0.015);
  playing.forEach((source) => source.stop(end));
  setTimeout(() => {
    if (!on) audio!.suspend();
  }, 160);
}

interface Options {
  gain?: number;
  /** Speed and pitch. */
  rate?: number;
  /** -1 is left, 1 is right. */
  pan?: number;
  delay?: number;
}
/** Plays a clip and returns a function that fades it out early. */
export function play(clip: Clip, { gain = 1, rate = 1, pan = 0, delay = 0 }: Options = {}) {
  if (!on || !clips || audio?.state !== "running" || document.hidden) return () => {};
  const [from, length] = CLIPS[clip];
  const source = audio.createBufferSource();
  const level = audio.createGain();
  const side = audio.createStereoPanner();
  source.buffer = clips;
  source.playbackRate.value = rate;
  level.gain.value = gain;
  side.pan.value = pan;
  source.connect(level).connect(side).connect(dry);
  source.start(audio.currentTime + delay, from, length);
  playing.add(source);
  source.onended = () => playing.delete(source);
  return () => {
    level.gain.setTargetAtTime(0, audio!.currentTime, 0.08);
    source.stop(audio!.currentTime + 0.5);
  };
}

/** The same sound twice in a row is what makes an interface sound cheap, so coins always vary a little. */
const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;
const LANDINGS: Clip[] = ["landA", "landB", "landC"];
let turn = 0;
/** Coin sounds come from where the coin is on screen. */
const coinSide = () => Math.max(-0.45, Math.min(0.45, (stage.coin.x / innerWidth - 0.5) * 0.9));

/** The coin leaves a thumb. */
export const ring = (strength = 1) => void play("ring", { gain: 0.55 * strength, rate: vary(0.03), pan: coinSide() });
/** The coin touches down. */
export const land = (strength = 1) => void play(LANDINGS[turn++ % LANDINGS.length], { gain: 0.7 * strength, rate: vary(0.04), pan: coinSide() });

export function setSound(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {
    // Private windows can refuse storage. The choice then lasts for this visit.
  }
  greeting = on;
  if (on) start();
  else stop();
}

let watching = false;
/** Restores the visitor's earlier choice and tells whether sound is on. */
export function restoreSound() {
  if (!watching) {
    watching = true;
    // Browsers only allow sound after a finished tap, click or key, and phones can pause it again
    // after a call or a locked screen. So the next touch always wakes it.
    const wake = () => {
      if (on && audio?.state !== "running") start();
    };
    ["pointerup", "touchend", "click", "keydown"].forEach((type) => addEventListener(type, wake));
  }
  if (on) return true;
  try {
    on = localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
  if (on) download().catch(() => (file = null));
  return on;
}

/** A quiet tap for every ordinary control. Those with their own sound carry data-sounds. */
export function listenForTaps() {
  const tap = (e: MouseEvent) => {
    const control = (e.target as Element).closest?.("a, button, select, summary");
    if (control && !control.closest("[data-sounds]")) play("tap", { gain: 0.5 });
  };
  document.addEventListener("click", tap);
  return () => document.removeEventListener("click", tap);
}
