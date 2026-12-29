/** Seconds the coin takes to fill at normal speed. The same number as in the fill-* animations in globals.css. */
const FILL = 30;

/** When this animation starts moving, in ms. */
const lead = (a: Animation) => Number(a.effect?.getTiming().delay ?? 0);

/** Calls back once the browser draws without gaps again, after 1.2 seconds at the latest. */
function whenCalm(then: () => void) {
  let frame = 0;
  let last = 0;
  let good = 0;
  const cancel = () => {
    cancelAnimationFrame(frame);
    clearTimeout(late);
  };
  const go = () => {
    cancel();
    then();
  };
  const late = window.setTimeout(go, 1200);
  const look = (now: number) => {
    good = last && now - last < 45 ? good + 1 : 0;
    last = now;
    if (good > 3) go();
    else frame = requestAnimationFrame(look);
  };
  frame = requestAnimationFrame(look);
  return cancel;
}

/**
 * Steers the unfinished coin (see CoinWait and Loader). The rim fills with plain CSS animations
 * that the graphics card runs by itself, so it never stutters while the page is busy. Only their
 * speed changes here: it aims for the next finished download and slows down as it gets close.
 *
 * On a first visit the browser prepares its drawing code, and for a moment nothing on screen can
 * move. A coin that has not started yet waits for that to pass, so it never jerks.
 */
export function trackLoading() {
  const moves = [...document.querySelectorAll<HTMLElement>(".coin-wait")]
    .flatMap((coin) => coin.getAnimations({ subtree: true }))
    .filter((a): a is CSSAnimation => a instanceof CSSAnimation && a.animationName !== "wait-in");
  const fills = moves.filter((a) => a.animationName.startsWith("fill-"));
  const still = moves.filter((a) => Number(a.currentTime ?? 0) < lead(a));
  still.forEach((a) => a.pause());

  let done = 0.35;
  let timer = 0;
  const reached = () => (fills[0] ? Math.min(1, Math.max(0, Number(fills[0].currentTime ?? 0) - lead(fills[0])) / (FILL * 1000)) : 1);
  /** Speed as the share of the coin filled per second. */
  const pace = (speed: number) => fills.forEach((a) => a.updatePlaybackRate(speed * FILL));
  const steer = () => pace(Math.min(0.55, Math.max(0.003, (done + (0.97 - done) * 0.7 - reached()) / 1.8)));
  const begin = () => {
    if (timer) return;
    still.forEach((a) => {
      a.currentTime = lead(a);
      a.play();
    });
    steer();
    timer = window.setInterval(steer, 180);
  };
  const cancel = whenCalm(begin);
  const stop = () => {
    cancel();
    clearInterval(timer);
  };
  return {
    /** Follows one download that makes up this share of the whole. */
    step<T>(share: number, job: Promise<T>) {
      return job.then((result) => {
        done += share;
        return result;
      });
    },
    /** Runs the rest of the way to 100 and resolves when it is there. */
    finish() {
      begin();
      stop();
      if (!fills.length) return Promise.resolve();
      pace(Math.max(0.6, (1 - reached()) / 0.5));
      const there = fills[0].finished.then(() => undefined, () => undefined);
      return Promise.race([there, new Promise<void>((late) => setTimeout(late, 900))]);
    },
    stop,
  };
}
