import { BOARD } from "./constants";

export type Pt = { x: number; y: number };

export interface PathDef {
  id: number;
  points: Pt[];
  lengths: number[];
  total: number;
}

export interface MapDef {
  id: string;
  name: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topology: "single" | "branching" | "multiple";
  style: "curved" | "straight";
  paths: PathDef[];
  sharedInlets?: boolean;
  sharedCollectors?: boolean;
}

function cumlen(pts: Pt[]): PathDef {
  const lengths = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    total += Math.hypot(dx, dy);
    lengths.push(total);
  }
  return { id: 0, points: pts, lengths, total };
}

function sampleBezier(
  p0: Pt,
  p1: Pt,
  p2: Pt,
  p3: Pt,
  steps: number
): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push({
      x:
        u * u * u * p0.x +
        3 * u * u * t * p1.x +
        3 * u * t * t * p2.x +
        t * t * t * p3.x,
      y:
        u * u * u * p0.y +
        3 * u * u * t * p1.y +
        3 * u * t * t * p2.y +
        t * t * t * p3.y,
    });
  }
  return out;
}

function curvedSerpentine(): Pt[] {
  // Single smooth S-curve across board
  const y0 = BOARD.y + 80;
  const y1 = BOARD.y + BOARD.h - 80;
  const mid = BOARD.y + BOARD.h / 2;
  const a = sampleBezier(
    { x: 30, y: mid },
    { x: 200, y: y0 },
    { x: 350, y: y0 },
    { x: 500, y: mid },
    40
  );
  const b = sampleBezier(
    { x: 500, y: mid },
    { x: 650, y: y1 },
    { x: 800, y: y1 },
    { x: 970, y: mid },
    40
  );
  return [...a, ...b.slice(1)];
}

function branchFork(): PathDef[] {
  // Shared trunk then fork into two lanes and rejoin
  const trunk: Pt[] = [
    { x: 40, y: 360 },
    { x: 220, y: 360 },
    { x: 340, y: 360 },
  ];
  const upper: Pt[] = [
    { x: 340, y: 360 },
    { x: 420, y: 200 },
    { x: 560, y: 160 },
    { x: 700, y: 200 },
    { x: 780, y: 360 },
  ];
  const lower: Pt[] = [
    { x: 340, y: 360 },
    { x: 420, y: 520 },
    { x: 560, y: 560 },
    { x: 700, y: 520 },
    { x: 780, y: 360 },
  ];
  const tail: Pt[] = [
    { x: 780, y: 360 },
    { x: 900, y: 360 },
    { x: 970, y: 360 },
  ];
  // Densify with curves
  const dense = (pts: Pt[]) => {
    const out: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      for (let s = 0; s < 12; s++) {
        const t = s / 12;
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const p0 = cumlen([...dense(trunk), ...dense(upper).slice(1), ...dense(tail).slice(1)]);
  const p1 = cumlen([...dense(trunk), ...dense(lower).slice(1), ...dense(tail).slice(1)]);
  p0.id = 0;
  p1.id = 1;
  return [p0, p1];
}

function multiStraight(): PathDef[] {
  // Three independent right-angle tracks
  const make = (y: number, id: number): PathDef => {
    const pts: Pt[] = [
      { x: 40, y },
      { x: 180, y },
      { x: 180, y: y + (id === 1 ? 0 : id === 0 ? 50 : -50) },
      { x: 400, y: y + (id === 1 ? 0 : id === 0 ? 50 : -50) },
      { x: 400, y },
      { x: 620, y },
      { x: 620, y: y + (id === 1 ? 0 : id === 0 ? -40 : 40) },
      { x: 820, y: y + (id === 1 ? 0 : id === 0 ? -40 : 40) },
      { x: 820, y },
      { x: 970, y },
    ];
    // densify axis-aligned
    const dense: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1];
      const steps = Math.max(2, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 12));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    dense.push(pts[pts.length - 1]);
    const p = cumlen(dense);
    p.id = id;
    return p;
  };
  return [make(180, 0), make(360, 1), make(540, 2)];
}

export const MAPS: MapDef[] = [
  {
    id: "helix",
    name: "HELIX RUN",
    difficulty: "Easy",
    topology: "single",
    style: "curved",
    paths: (() => {
      const p = cumlen(curvedSerpentine());
      p.id = 0;
      return [p];
    })(),
  },
  {
    id: "fork",
    name: "FISSION FORK",
    difficulty: "Medium",
    topology: "branching",
    style: "curved",
    paths: branchFork(),
  },
  {
    id: "lattice",
    name: "LATTICE GRID",
    difficulty: "Hard",
    topology: "multiple",
    style: "straight",
    paths: multiStraight(),
  },
];

export function posOnPath(path: PathDef, dist: number): Pt {
  const d = Math.max(0, Math.min(dist, path.total));
  for (let i = 1; i < path.lengths.length; i++) {
    if (d <= path.lengths[i]) {
      const seg = path.lengths[i] - path.lengths[i - 1];
      const t = seg > 0 ? (d - path.lengths[i - 1]) / seg : 0;
      const a = path.points[i - 1];
      const b = path.points[i];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
  }
  return { ...path.points[path.points.length - 1] };
}

/** Min distance from point to any path polyline. */
export function distToPaths(paths: PathDef[], x: number, y: number): number {
  let best = Infinity;
  for (const path of paths) {
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1];
      const b = path.points[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      let t = len2 > 0 ? ((x - a.x) * dx + (y - a.y) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      best = Math.min(best, Math.hypot(x - px, y - py));
    }
  }
  return best;
}
