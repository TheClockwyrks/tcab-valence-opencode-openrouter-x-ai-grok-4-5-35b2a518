export const W = 1280;
export const H = 720;
export const BOARD = { x: 0, y: 56, w: 1000, h: 664 };
export const PANEL_X = 1000;
export const BAR_H = 56;
export const FOOTPRINT = 28;
export const PATH_CLEARANCE = 22;
export const TICK_DT = 1 / 60;

export const PAL = {
  void: "#090d13",
  substrate: "#10171f",
  path: "#22303e",
  flow: "#3d6b8c",
  place: "#2b3d4e",
  energy: "#ffcf4a",
  integrity: "#46d6e6",
  atomI: "#7fe0a0",
  atomII: "#6cb6ff",
  shells: "#eaf3ff",
  bond: "#93a6ba",
  inert: "#c4cbd6",
  heavy: "#c7e14a",
  boss: "#a45cff",
  energyDmg: "#4aa6ff",
  emitter: "#8fb9ff",
  kinetic: "#ff8646",
  nuclear: "#ff5470",
  beam: "#c9f24a",
  catalyst: "#e267c8",
  moderator: "#46d6c2",
  alert: "#ff5a52",
  panel: "#121821",
  text: "#e8eef5",
  text2: "#93a2b2",
  text3: "#5d6b7a",
};

export type DamageType = "energy" | "kinetic" | "nuclear";
export type TowerKind =
  | "emitter"
  | "ionizer"
  | "cleaver"
  | "reactor"
  | "beam"
  | "catalyst"
  | "moderator";
export type Priority =
  | "first"
  | "last"
  | "nearest"
  | "farthest"
  | "strongest"
  | "weakest";
export type Branch = "A" | "B" | null;
export type MatterKind =
  | "atom"
  | "dimer"
  | "polymer"
  | "noble"
  | "isotope"
  | "chelate"
  | "shroud"
  | "macromass"
  | "alpha"
  | "beta";

export interface TowerDef {
  kind: TowerKind;
  name: string;
  cost: number;
  range: number;
  fireRate: number;
  damage: number;
  damageType: DamageType | null;
  support: boolean;
  detectsNative: boolean;
  desc: string;
  branchA: string;
  branchB: string;
  branchADesc: string;
  branchBDesc: string;
}

export const TOWERS: TowerDef[] = [
  {
    kind: "emitter",
    name: "Emitter",
    cost: 70,
    range: 100,
    fireRate: 1.8,
    damage: 1,
    damageType: "energy",
    support: false,
    detectsNative: false,
    desc: "Cheap energy stripper. Chips bonds; blind to heavies.",
    branchA: "CHARGED",
    branchB: "SPREAD",
    branchADesc: "+2 dmg, energy splash r30",
    branchBDesc: "Hits up to 3 targets, +25 range",
  },
  {
    kind: "ionizer",
    name: "Ionizer",
    cost: 105,
    range: 110,
    fireRate: 3.0,
    damage: 1,
    damageType: "energy",
    support: false,
    detectsNative: false,
    desc: "Rapid energy. Swarm eater.",
    branchA: "ARRAY",
    branchB: "OVERCHARGE",
    branchADesc: "×1.5 rate, +20 range, detects inert",
    branchBDesc: "+1 dmg, arc to nearby atom",
  },
  {
    kind: "cleaver",
    name: "Cleaver",
    cost: 150,
    range: 88,
    fireRate: 1.2,
    damage: 2,
    damageType: "kinetic",
    support: false,
    detectsNative: false,
    desc: "Kinetic. ×2 vs bonds; cracks heavies.",
    branchA: "REND",
    branchB: "IMPACTOR",
    branchADesc: "Pierce 2 more; bond ×3",
    branchBDesc: "+3 vs heavy, splash, slow",
  },
  {
    kind: "reactor",
    name: "Reactor",
    cost: 240,
    range: 118,
    fireRate: 0.6,
    damage: 2,
    damageType: "nuclear",
    support: false,
    detectsNative: false,
    desc: "Nuclear area burst. Hits heavies.",
    branchA: "CHAIN",
    branchB: "FALLOUT",
    branchADesc: "Blast radius +34 (→74)",
    branchBDesc: "Irradiated zone reveals + DPS",
  },
  {
    kind: "beam",
    name: "Beam",
    cost: 300,
    range: 200,
    fireRate: 0.85,
    damage: 4,
    damageType: "energy",
    support: false,
    detectsNative: true,
    desc: "Long lance. Sees inert natively.",
    branchA: "LANCE",
    branchB: "DISRUPTOR",
    branchADesc: "Pierce whole lane, +1 dmg",
    branchBDesc: "Hurts heavies + marks for +1",
  },
  {
    kind: "catalyst",
    name: "Catalyst",
    cost: 165,
    range: 120,
    fireRate: 0,
    damage: 0,
    damageType: null,
    support: true,
    detectsNative: true,
    desc: "Reveals inert; +1 dmg taken in field.",
    branchA: "BROAD",
    branchB: "REAGENT",
    branchADesc: "+30 range, linger 4s",
    branchBDesc: "Excite +2 per hit",
  },
  {
    kind: "moderator",
    name: "Moderator",
    cost: 150,
    range: 120,
    fireRate: 0,
    damage: 0,
    damageType: null,
    support: true,
    detectsNative: false,
    desc: "Slows matter (heavies resist; boss immune).",
    branchA: "CRYOSTAT",
    branchB: "CONTAINMENT",
    branchADesc: "Deeper slow; grips heavies",
    branchBDesc: "Slow + brittle (+1 dmg)",
  },
];

export const PRIORITIES: Priority[] = [
  "first",
  "last",
  "nearest",
  "farthest",
  "strongest",
  "weakest",
];
