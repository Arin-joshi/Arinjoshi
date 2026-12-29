import type { ChapterId } from "./chapters";

export type VendorKind = "all" | "chai" | "snacks" | "tailor" | "mechanic";
export type Side = "heads" | "tails";

/** Seconds the coin spends in the air in the playable chapter. */
export const TOSS = 1.45;

/**
 * Shared, non-React state between the page and the 3D scene.
 * The scene reads it every frame, so writes here never trigger a render.
 */
export const stage = {
  /** Smoothed scroll position in CSS pixels. */
  scroll: 0,
  reduced: false,
  pointer: { x: 0, y: 0 },
  vendor: "all" as VendorKind,
  /** Stamps on the Laavo card, and when the last one was pressed. */
  stamps: 0,
  stampedAt: -10,
  /** Julian date the orrery should show. */
  jd: 0,
  /** When a message was last sent, so the coin can celebrate. */
  sentAt: -10,
  /** The playable toss: when it started, and which side was and will be up. */
  toss: { at: -10, from: "heads" as Side, to: "heads" as Side },
  /** Where the coin is on screen, in CSS pixels, for the Pixi effects around it. */
  coin: { x: 0, y: 0, r: 0 },
  /** Labels the scene should pin to vendors on the Paassly map. */
  vendorLabels: [] as (HTMLElement | null)[],
};

export const STAMP_GOAL = 10;
export const now = () => performance.now() / 1000;

/** Emitted on window when the visible chapter changes. */
export const CHAPTER_EVENT = "stage:chapter";
export const READY_EVENT = "stage:ready";
export const FALLBACK_EVENT = "stage:fallback";

export interface ChapterChange {
  id: ChapterId;
}
