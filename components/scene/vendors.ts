import type { VendorKind } from "@/lib/stage";

export interface Vendor {
  name: string;
  kind: Exclude<VendorKind, "all">;
  /** Street-corner coordinates in blocks from the visitor. */
  at: [number, number];
}

/** Sample stalls for the demo map. One block is about 60 metres. */
export const VENDORS: Vendor[] = [
  { name: "Chai stall", kind: "chai", at: [2, -1] },
  { name: "Vada pav", kind: "snacks", at: [-1, 2] },
  { name: "Tailor", kind: "tailor", at: [-3, -1] },
  { name: "Cycle repair", kind: "mechanic", at: [1, 3] },
  { name: "Cutting chai", kind: "chai", at: [-2, -3] },
  { name: "Pani puri", kind: "snacks", at: [3, 2] },
  { name: "Alterations", kind: "tailor", at: [3, -3] },
];
export const metresTo = (v: Vendor) => (Math.abs(v.at[0]) + Math.abs(v.at[1])) * 60;
