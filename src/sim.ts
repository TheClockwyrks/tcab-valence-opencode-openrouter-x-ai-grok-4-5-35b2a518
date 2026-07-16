import {
  TOWERS,
  PRIORITIES,
  TICK_DT,
  FOOTPRINT,
  PATH_CLEARANCE,
  BOARD,
  type TowerKind,
  type Priority,
  type Branch,
  type DamageType,
  type MatterKind,
  type TowerDef,
} from "./constants";
import { MAPS, posOnPath, distToPaths, type MapDef, type PathDef, type Pt } from "./maps";
import { audio } from "./audio";
import { FxManager } from "./fx";

export type GameState =
  | "title"
  | "mapSelect"
  | "howTo"
  | "play"
  | "paused"
  | "victory"
  | "failed";

export interface Unit {
  id: number;
  kind: MatterKind;
  pathId: number;
  dist: number;
  x: number;
  y: number;
  // atoms: electrons; isotopes: shells; bonded: bondPool currently
  shells: number;
  maxShells: number;
  bondPool: number;
  maxBond: number;
  atomsLeft: number;
  electronCount: number;
  maxElectrons: number;
  bonded: boolean;
  heavy: boolean;
  inert: boolean;
  revealed: boolean;
  revealTimer: number;
  speed: number;
  baseSpeed: number;
  energy: number;
  leak: number;
  markedTimer: number;
  brittleExtra: number;
  slowMul: number;
  decaySteps: string[];
  decayIndex: number;
  spawnRound: number;
}

export interface Tower {
  id: number;
  kind: TowerKind;
  x: number;
  y: number;
  tier: number;
  branch: Branch;
  priority: Priority;
  inertPriority: boolean;
  spent: number;
  placedThisBuild: boolean;
  angle: number;
  cooldown: number;
  fireAnim: number;
  def: TowerDef;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  damageType: DamageType;
  towerId: number;
  targetId: number | null;
  splash: number;
  pierce: number;
  pierced: number[];
  bondMul: number;
  vsHeavyBonus: number;
  impactSlow: number;
  arc: boolean;
  mark: boolean;
  speed: number;
  ttl: number;
  ox: number;
  oy: number;
}

export interface Fallout {
  x: number;
  y: number;
  r: number;
  ttl: number;
  dps: number;
}

export interface WaveEntry {
  kind: MatterKind;
  electrons?: number;
  t: number;
}

let nextId = 1;
const nid = () => nextId++;

export class Game {
  state: GameState = "title";
  map: MapDef = MAPS[0];
  energy = 500;
  integrity = 100;
  maxIntegrity = 100;
  round = 0;
  score = 0;
  phase: "build" | "wave" = "build";
  buildTimer = 0;
  openingBuild = true;
  speedMul = 1;
  inPlacePause = false;
  menuIndex = 0;
  selectedTowerId: number | null = null;
  buildKind: TowerKind | null = null;
  hoverShop: TowerKind | null = null;
  mouse = { x: 0, y: 0 };
  units: Unit[] = [];
  towers: Tower[] = [];
  projectiles: Projectile[] = [];
  fallouts: Fallout[] = [];
  waveQueue: WaveEntry[] = [];
  waveTime = 0;
  spawnCursor = 0;
  unitsSpawned = 0;
  unitsAlive = 0;
  pathRR = 0;
  animT = 0;
  fx = new FxManager();
  lastLeakFlash = 0;
  message = "";
  messageT = 0;
  branchPickId: number | null = null;

  startCampaign(map: MapDef) {
    this.map = map;
    this.energy = 500;
    this.integrity = 100;
    this.maxIntegrity = 100;
    this.round = 0;
    this.score = 0;
    this.phase = "build";
    this.buildTimer = 0;
    this.openingBuild = true;
    this.units = [];
    this.towers = [];
    this.projectiles = [];
    this.fallouts = [];
    this.waveQueue = [];
    this.selectedTowerId = null;
    this.buildKind = null;
    this.inPlacePause = false;
    this.state = "play";
    this.prepNextRoundPreview();
  }

  restart() {
    this.startCampaign(this.map);
  }

  prepNextRoundPreview() {
    // next round number is round+1
  }

  nextRoundNumber() {
    return this.round + 1;
  }

  waveComposition(r: number): WaveEntry[] {
    const entries: WaveEntry[] = [];
    const count = Math.round(8 + 2 * r) + (r >= 14 ? Math.floor((r - 13) * 1.5) : 0);
    let t = 0;
    const spacing = Math.max(0.35, 1.1 - r * 0.03);

    const eWindow = (rr: number): [number, number] => {
      if (rr <= 3) return [1, 2];
      if (rr <= 6) return [1, 3];
      if (rr <= 10) return [2, 4];
      if (rr <= 14) return [3, 5];
      return [4, 6];
    };
    const [elo, ehi] = eWindow(r);

    for (let i = 0; i < count; i++) {
      let kind: MatterKind = "atom";
      const roll = Math.random();
      if (r >= 18 && roll < 0.08) kind = "shroud";
      else if (r >= 15 && roll < 0.1) kind = "chelate";
      else if (r >= 8 && roll < 0.12) kind = "isotope";
      else if (r >= 5 && roll < 0.14) kind = "noble";
      else if (r >= 6 && roll < 0.22) kind = "polymer";
      else if (r >= 3 && roll < 0.28) kind = "dimer";
      else kind = "atom";

      const electrons =
        kind === "atom"
          ? Math.min(6, Math.max(1, Math.round(elo + Math.random() * (ehi - elo))))
          : undefined;
      entries.push({ kind, electrons, t });
      t += spacing * (0.7 + Math.random() * 0.6);
    }

    if (r === 10 || r === 20) {
      entries.push({ kind: "macromass", t: t * 0.45 });
      entries.sort((a, b) => a.t - b.t);
    }
    return entries;
  }

  startRound() {
    if (this.phase !== "build") return;
    if (this.round >= 20) return;
    // early send bonus
    if (!this.openingBuild && this.buildTimer > 0) {
      this.energy += Math.floor(this.buildTimer);
    }
    this.round += 1;
    this.openingBuild = false;
    this.phase = "wave";
    this.waveQueue = this.waveComposition(this.round);
    this.waveTime = 0;
    this.spawnCursor = 0;
    this.unitsSpawned = 0;
    this.inPlacePause = false;
    for (const tw of this.towers) tw.placedThisBuild = false;
  }

  clearRound() {
    const bonus = 20 + 5 * this.round;
    this.energy += bonus;
    this.score += 100 * this.round;
    if (this.round >= 20) {
      this.score += 250 * this.integrity;
      this.state = "victory";
      return;
    }
    this.phase = "build";
    this.buildTimer = 15;
    // interest
    const interest = Math.min(50, Math.floor(this.energy * 0.05));
    this.energy += interest;
    this.selectedTowerId = null;
  }

  tick(dt: number) {
    if (this.state !== "play" || this.inPlacePause) {
      this.animT += dt;
      this.fx.update(dt);
      return;
    }
    const steps = Math.max(1, Math.round(this.speedMul));
    const stepDt = TICK_DT;
    // accumulate real time into multiple ticks based on speed
    this._acc = (this._acc || 0) + dt * this.speedMul;
    while (this._acc >= stepDt) {
      this._acc -= stepDt;
      this.simStep(stepDt);
    }
    this.animT += dt;
    this.fx.update(dt);
    if (this.messageT > 0) this.messageT -= dt;
  }
  _acc = 0;

  simStep(dt: number) {
    if (this.phase === "build") {
      if (!this.openingBuild) {
        this.buildTimer -= dt;
        if (this.buildTimer <= 0) this.startRound();
      }
      this.updateAuras(dt);
      return;
    }

    // spawn
    this.waveTime += dt;
    while (
      this.spawnCursor < this.waveQueue.length &&
      this.waveQueue[this.spawnCursor].t <= this.waveTime
    ) {
      this.spawnUnit(this.waveQueue[this.spawnCursor]);
      this.spawnCursor++;
    }

    this.updateAuras(dt);
    this.updateUnits(dt);
    this.updateTowers(dt);
    this.updateProjectiles(dt);
    this.updateFallouts(dt);

    // round clear?
    if (
      this.spawnCursor >= this.waveQueue.length &&
      this.units.length === 0 &&
      this.projectiles.length === 0
    ) {
      this.clearRound();
    }

    if (this.integrity <= 0) {
      this.integrity = 0;
      this.state = "failed";
    }
  }

  pickPath(): PathDef {
    const paths = this.map.paths;
    const p = paths[this.pathRR % paths.length];
    this.pathRR++;
    return p;
  }

  spawnUnit(e: WaveEntry, at?: { pathId: number; dist: number }) {
    const path = at
      ? this.map.paths.find((p) => p.id === at.pathId) || this.pickPath()
      : this.pickPath();
    const u = this.makeUnit(e.kind, e.electrons ?? 2, this.round);
    u.pathId = path.id;
    u.dist = at?.dist ?? 0;
    const pos = posOnPath(path, u.dist);
    u.x = pos.x;
    u.y = pos.y;
    this.units.push(u);
  }

  makeUnit(kind: MatterKind, electrons: number, r: number): Unit {
    const bondBonus = Math.floor((r - 1) / 3);
    const heavyBonus = Math.floor((r - 1) / 3);
    const extraAtoms = Math.floor((r - 1) / 7);

    const base: Unit = {
      id: nid(),
      kind,
      pathId: 0,
      dist: 0,
      x: 0,
      y: 0,
      shells: 0,
      maxShells: 0,
      bondPool: 0,
      maxBond: 0,
      atomsLeft: 0,
      electronCount: 0,
      maxElectrons: 0,
      bonded: false,
      heavy: false,
      inert: false,
      revealed: false,
      revealTimer: 0,
      speed: 60,
      baseSpeed: 60,
      energy: 2,
      leak: 1,
      markedTimer: 0,
      brittleExtra: 0,
      slowMul: 1,
      decaySteps: [],
      decayIndex: 0,
      spawnRound: r,
    };

    switch (kind) {
      case "atom": {
        const e = Math.max(1, Math.min(6, electrons));
        base.electronCount = e;
        base.maxElectrons = e;
        base.shells = e;
        base.maxShells = e;
        base.speed = 112 - (e - 1) * 11;
        base.baseSpeed = base.speed;
        base.energy = 1 + e;
        base.leak = e;
        break;
      }
      case "alpha": {
        base.kind = "atom";
        base.electronCount = 6;
        base.maxElectrons = 6;
        base.shells = 6;
        base.maxShells = 6;
        base.speed = 50;
        base.baseSpeed = 50;
        base.energy = 7;
        base.leak = 6;
        break;
      }
      case "beta": {
        base.kind = "atom";
        base.electronCount = 2;
        base.maxElectrons = 2;
        base.shells = 2;
        base.maxShells = 2;
        base.speed = 100;
        base.baseSpeed = 100;
        base.energy = 3;
        base.leak = 2;
        break;
      }
      case "dimer": {
        base.bonded = true;
        base.atomsLeft = 2 + (extraAtoms > 0 ? 0 : 0);
        base.bondPool = 4 + bondBonus;
        base.maxBond = base.bondPool;
        base.shells = base.bondPool;
        base.maxShells = base.bondPool;
        base.speed = 50;
        base.baseSpeed = 50;
        base.energy = 5;
        base.leak = 1;
        base.electronCount = Math.min(6, 2 + Math.floor(r / 5));
        base.maxElectrons = base.electronCount;
        break;
      }
      case "polymer": {
        base.bonded = true;
        base.atomsLeft = 4 + extraAtoms;
        base.bondPool = 10 + bondBonus + extraAtoms * 2;
        base.maxBond = base.bondPool;
        base.shells = base.bondPool;
        base.maxShells = base.bondPool;
        base.speed = 40;
        base.baseSpeed = 40;
        base.energy = 10;
        base.leak = 2;
        base.electronCount = Math.min(6, 3 + Math.floor(r / 4));
        base.maxElectrons = base.electronCount;
        break;
      }
      case "noble": {
        base.inert = true;
        base.electronCount = 3;
        base.maxElectrons = 3;
        base.shells = 3;
        base.maxShells = 3;
        base.speed = 60;
        base.baseSpeed = 60;
        base.energy = 6;
        base.leak = 3;
        break;
      }
      case "isotope": {
        base.heavy = true;
        base.shells = 5 + heavyBonus;
        base.maxShells = base.shells;
        base.speed = 36;
        base.baseSpeed = 36;
        base.energy = 12;
        base.leak = 3;
        base.decaySteps = ["alpha", "beta"];
        break;
      }
      case "chelate": {
        base.bonded = true;
        base.inert = true;
        base.atomsLeft = 3 + Math.floor(extraAtoms / 2);
        base.bondPool = 8 + bondBonus;
        base.maxBond = base.bondPool;
        base.shells = base.bondPool;
        base.maxShells = base.bondPool;
        base.speed = 48;
        base.baseSpeed = 48;
        base.energy = 12;
        base.leak = 2;
        base.electronCount = Math.min(6, 3 + Math.floor(r / 5));
        base.maxElectrons = base.electronCount;
        break;
      }
      case "shroud": {
        base.heavy = true;
        base.inert = true;
        base.shells = 5 + heavyBonus;
        base.maxShells = base.shells;
        base.speed = 40;
        base.baseSpeed = 40;
        base.energy = 16;
        base.leak = 3;
        base.decaySteps = ["alpha", "beta"];
        break;
      }
      case "macromass": {
        base.heavy = true;
        const bossShells = 26 + (r >= 20 ? 6 : 0);
        base.shells = bossShells;
        base.maxShells = bossShells;
        base.speed = 28;
        base.baseSpeed = 28;
        base.energy = 140;
        base.leak = 12;
        const steps = 6 + (r >= 20 ? 3 : 0);
        base.decaySteps = [];
        for (let i = 0; i < steps; i++) {
          base.decaySteps.push(i % 2 === 0 ? "beta" : "alpha");
        }
        break;
      }
    }
    return base;
  }

  updateAuras(dt: number) {
    for (const u of this.units) {
      u.slowMul = 1;
      u.brittleExtra = 0;
      let excite = 0;
      let bestSlow = 1;
      let inCatalyst = false;
      let linger = 2;

      for (const tw of this.towers) {
        const d = Math.hypot(u.x - tw.x, u.y - tw.y);
        const range = this.towerRange(tw);
        if (d > range) continue;

        if (tw.kind === "catalyst") {
          inCatalyst = true;
          linger = tw.tier >= 3 && tw.branch === "A" ? 4 : 2;
          excite = Math.max(excite, tw.tier >= 3 && tw.branch === "B" ? 2 : 1);
          if (u.inert && !u.revealed) {
            u.revealed = true;
            this.fx.spawn("reveal_pulse", u.x, u.y);
            audio.play("reveal", 0.5);
          }
          u.revealTimer = Math.max(u.revealTimer, linger);
        }
        if (tw.kind === "moderator") {
          if (u.kind === "macromass") continue;
          let mul = 0.55;
          if (tw.tier >= 3 && tw.branch === "A") mul = u.heavy ? 0.6 : 0.4;
          else if (tw.tier >= 3 && tw.branch === "B") {
            mul = 0.48;
            u.brittleExtra = Math.max(u.brittleExtra, 1);
          } else if (u.heavy) mul = 0.78;
          bestSlow = Math.min(bestSlow, mul);
        }
      }

      // fallout reveal
      for (const f of this.fallouts) {
        if (Math.hypot(u.x - f.x, u.y - f.y) <= f.r) {
          if (u.inert && !u.revealed) {
            u.revealed = true;
            this.fx.spawn("reveal_pulse", u.x, u.y);
            audio.play("reveal", 0.4);
          }
          u.revealTimer = Math.max(u.revealTimer, 1);
        }
      }

      if (u.revealTimer > 0) {
        u.revealTimer -= dt;
        if (u.revealTimer <= 0 && u.inert) {
          // check still in field
          let still = false;
          for (const tw of this.towers) {
            if (tw.kind !== "catalyst") continue;
            if (Math.hypot(u.x - tw.x, u.y - tw.y) <= this.towerRange(tw)) still = true;
          }
          for (const f of this.fallouts) {
            if (Math.hypot(u.x - f.x, u.y - f.y) <= f.r) still = true;
          }
          if (!still) u.revealed = false;
        }
      }

      u.slowMul = bestSlow;
      u._excite = excite;
      if (u.markedTimer > 0) u.markedTimer -= dt;
    }
  }

  updateUnits(dt: number) {
    const dead: number[] = [];
    for (const u of this.units) {
      const path = this.map.paths.find((p) => p.id === u.pathId)!;
      const spd = u.baseSpeed * u.slowMul;
      u.speed = spd;
      u.dist += spd * dt;
      if (u.dist >= path.total) {
        this.leakUnit(u);
        dead.push(u.id);
        continue;
      }
      const pos = posOnPath(path, u.dist);
      u.x = pos.x;
      u.y = pos.y;
    }
    if (dead.length) this.units = this.units.filter((u) => !dead.includes(u.id));
  }

  leakUnit(u: Unit) {
    let cost = u.leak;
    if (!u.bonded && !u.heavy) cost = u.electronCount || u.shells || u.leak;
    this.integrity -= cost;
    this.lastLeakFlash = 0.4;
    this.fx.spawn("strip_spark", u.x, u.y);
    audio.play("leak", 0.7);
  }

  towerRange(tw: Tower): number {
    let r = tw.def.range;
    if (tw.tier >= 2) r += tw.def.support ? 14 : 12;
    if (tw.tier >= 3) {
      if (tw.kind === "emitter" && tw.branch === "B") r += 25;
      if (tw.kind === "ionizer" && tw.branch === "A") r += 20;
      if (tw.kind === "catalyst" && tw.branch === "A") r += 30;
    }
    return r;
  }

  towerDamage(tw: Tower): number {
    let d = tw.def.damage;
    if (tw.tier >= 2) d += 1;
    if (tw.tier >= 3) {
      if (tw.kind === "emitter" && tw.branch === "A") d += 2;
      if (tw.kind === "ionizer" && tw.branch === "B") d += 1;
      if (tw.kind === "beam" && tw.branch === "A") d += 1;
    }
    return d;
  }

  towerFireRate(tw: Tower): number {
    let f = tw.def.fireRate;
    if (tw.tier >= 2) f *= 1.15;
    if (tw.tier >= 3 && tw.kind === "ionizer" && tw.branch === "A") f *= 1.5;
    return f;
  }

  towerDetects(tw: Tower): boolean {
    if (tw.def.detectsNative) return true;
    if (tw.kind === "ionizer" && tw.tier >= 3 && tw.branch === "A") return true;
    return false;
  }

  canSee(tw: Tower, u: Unit): boolean {
    if (!u.inert) return true;
    if (u.revealed) return true;
    if (this.towerDetects(tw)) return true;
    // standing in fallout
    for (const f of this.fallouts) {
      if (Math.hypot(u.x - f.x, u.y - f.y) <= f.r) return true;
    }
    return false;
  }

  canDamage(tw: Tower, u: Unit): boolean {
    if (!u.heavy) return true;
    const dt = this.effectiveDamageType(tw);
    if (dt === "kinetic" || dt === "nuclear") return true;
    if (tw.kind === "beam" && tw.tier >= 3 && tw.branch === "B") return true;
    return false;
  }

  effectiveDamageType(tw: Tower): DamageType {
    if (tw.kind === "beam" && tw.tier >= 3 && tw.branch === "B") return "kinetic";
    return tw.def.damageType || "energy";
  }

  remainingHP(u: Unit): number {
    if (u.bonded) return u.bondPool + u.atomsLeft * u.electronCount;
    return u.shells;
  }

  chooseTarget(tw: Tower): Unit | null {
    const range = this.towerRange(tw);
    let cands = this.units.filter((u) => {
      if (Math.hypot(u.x - tw.x, u.y - tw.y) > range) return false;
      if (!this.canSee(tw, u)) return false;
      if (!this.canDamage(tw, u)) return false;
      return true;
    });
    if (!cands.length) return null;
    if (tw.inertPriority) {
      const inert = cands.filter((u) => u.inert);
      if (inert.length) cands = inert;
    }
    const path = (u: Unit) => this.map.paths.find((p) => p.id === u.pathId)!;
    const sortKey = (u: Unit): number => {
      switch (tw.priority) {
        case "first":
          return -u.dist / path(u).total;
        case "last":
          return u.dist / path(u).total;
        case "nearest":
          return Math.hypot(u.x - tw.x, u.y - tw.y);
        case "farthest":
          return -Math.hypot(u.x - tw.x, u.y - tw.y);
        case "strongest":
          return -this.remainingHP(u);
        case "weakest":
          return this.remainingHP(u);
      }
    };
    cands.sort((a, b) => {
      const d = sortKey(a) - sortKey(b);
      if (Math.abs(d) > 1e-6) return d;
      return b.dist - a.dist;
    });
    return cands[0];
  }

  updateTowers(dt: number) {
    for (const tw of this.towers) {
      if (tw.def.support) continue;
      tw.cooldown -= dt;
      if (tw.fireAnim > 0) tw.fireAnim -= dt;
      if (tw.cooldown > 0) continue;

      // multi-target for spread
      const targets: Unit[] = [];
      const first = this.chooseTarget(tw);
      if (!first) continue;
      targets.push(first);
      if (tw.kind === "emitter" && tw.tier >= 3 && tw.branch === "B") {
        const range = this.towerRange(tw);
        const more = this.units
          .filter(
            (u) =>
              u.id !== first.id &&
              Math.hypot(u.x - tw.x, u.y - tw.y) <= range &&
              this.canSee(tw, u) &&
              this.canDamage(tw, u)
          )
          .sort((a, b) => b.dist - a.dist)
          .slice(0, 2);
        targets.push(...more);
      }

      for (const tgt of targets) {
        this.fireAt(tw, tgt);
      }
      tw.cooldown = 1 / this.towerFireRate(tw);
      tw.fireAnim = 0.2;
    }
  }

  fireAt(tw: Tower, tgt: Unit) {
    const dx = tgt.x - tw.x;
    const dy = tgt.y - tw.y;
    tw.angle = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 420;
    const dmg = this.towerDamage(tw);
    const splash =
      tw.kind === "reactor"
        ? tw.tier >= 3 && tw.branch === "A"
          ? 74
          : 40
        : tw.kind === "emitter" && tw.tier >= 3 && tw.branch === "A"
          ? 30
          : 0;
    let pierce = 0;
    if (tw.kind === "cleaver" && tw.tier >= 3 && tw.branch === "A") pierce = 2;
    if (tw.kind === "beam" && tw.tier >= 3 && tw.branch === "A") pierce = 99;

    const bondMul =
      tw.def.damageType === "kinetic"
        ? tw.tier >= 3 && tw.branch === "A"
          ? 3
          : 2
        : 1;
    let vsHeavy = 0;
    if (tw.kind === "cleaver" && tw.tier >= 3 && tw.branch === "B") vsHeavy = 3;
    if (tw.kind === "beam" && tw.tier >= 3 && tw.branch === "B") vsHeavy = 2;

    this.projectiles.push({
      id: nid(),
      x: tw.x,
      y: tw.y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      damage: dmg,
      damageType: this.effectiveDamageType(tw),
      towerId: tw.id,
      targetId: tgt.id,
      splash,
      pierce,
      pierced: [],
      bondMul,
      vsHeavyBonus: vsHeavy,
      impactSlow: tw.kind === "cleaver" && tw.tier >= 3 && tw.branch === "B" ? 0.7 : 1,
      arc: tw.kind === "ionizer" && tw.tier >= 3 && tw.branch === "B",
      mark: tw.kind === "beam" && tw.tier >= 3 && tw.branch === "B",
      speed,
      ttl: 1.5,
      ox: tw.x,
      oy: tw.y,
    });
    this.fx.spawn("muzzle", tw.x + (dx / dist) * 16, tw.y + (dy / dist) * 16, 0.6);
    audio.play("shot", 0.25);
  }

  updateProjectiles(dt: number) {
    const gone: number[] = [];
    for (const p of this.projectiles) {
      p.ttl -= dt;
      if (p.ttl <= 0) {
        gone.push(p.id);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // hit test units
      let hit: Unit | null = null;
      for (const u of this.units) {
        if (p.pierced.includes(u.id)) continue;
        if (Math.hypot(u.x - p.x, u.y - p.y) < 14) {
          // can this projectile affect unit?
          const tw = this.towers.find((t) => t.id === p.towerId);
          if (tw && !this.canSee(tw, u)) continue;
          if (u.heavy && p.damageType === "energy" && p.vsHeavyBonus <= 0) continue;
          hit = u;
          break;
        }
      }
      if (!hit) continue;

      this.applyDamage(hit, p);
      p.pierced.push(hit.id);

      if (p.splash > 0) {
        for (const u of this.units) {
          if (u.id === hit.id) continue;
          if (Math.hypot(u.x - hit.x, u.y - hit.y) <= p.splash) {
            if (u.heavy && p.damageType === "energy" && p.vsHeavyBonus <= 0) continue;
            this.applyDamage(u, { ...p, splash: 0, arc: false });
          }
        }
        // reactor fallout
        const tw = this.towers.find((t) => t.id === p.towerId);
        if (tw?.kind === "reactor" && tw.tier >= 3 && tw.branch === "B") {
          this.fallouts.push({ x: hit.x, y: hit.y, r: 46, ttl: 3, dps: 3 });
        }
      }

      if (p.arc) {
        const near = this.units
          .filter(
            (u) =>
              u.id !== hit!.id &&
              Math.hypot(u.x - hit!.x, u.y - hit!.y) < 80 &&
              !u.heavy
          )
          .sort(
            (a, b) =>
              Math.hypot(a.x - hit!.x, a.y - hit!.y) -
              Math.hypot(b.x - hit!.x, b.y - hit!.y)
          )[0];
        if (near) this.applyDamage(near, { ...p, arc: false, splash: 0, damage: p.damage });
      }

      if (p.pierce > 0 && p.pierced.length <= p.pierce) {
        // continue flying
      } else {
        gone.push(p.id);
      }
    }
    if (gone.length) this.projectiles = this.projectiles.filter((p) => !gone.includes(p.id));
  }

  updateFallouts(dt: number) {
    for (const f of this.fallouts) {
      f.ttl -= dt;
      for (const u of this.units) {
        if (Math.hypot(u.x - f.x, u.y - f.y) <= f.r) {
          // dps as small energy-type that still needs to respect heavy
          if (u.heavy) {
            // nuclear-ish residual
            this.damageShells(u, f.dps * dt, "nuclear", 1, 0, null);
          } else {
            this.damageShells(u, f.dps * dt, "energy", 1, 0, null);
          }
        }
      }
    }
    this.fallouts = this.fallouts.filter((f) => f.ttl > 0);
  }

  applyDamage(u: Unit, p: Projectile) {
    const tw = this.towers.find((t) => t.id === p.towerId);
    let dmg = p.damage;
    dmg += (u as Unit & { _excite?: number })._excite || 0;
    dmg += u.brittleExtra;
    if (u.markedTimer > 0) dmg += 1;
    if (u.heavy) dmg += p.vsHeavyBonus;

    if (p.mark) u.markedTimer = 2;
    if (p.impactSlow < 1 && u.kind !== "macromass") {
      u.slowMul = Math.min(u.slowMul, p.impactSlow);
    }

    this.damageShells(u, dmg, p.damageType, p.bondMul, p.vsHeavyBonus, p);
  }

  damageShells(
    u: Unit,
    dmg: number,
    dtype: DamageType,
    bondMul: number,
    vsHeavy: number,
    p: Projectile | null
  ) {
    if (u.inert && !u.revealed) {
      // only if detector (projectiles already filter mostly)
      const tw = p ? this.towers.find((t) => t.id === p.towerId) : null;
      if (tw && !this.canSee(tw, u)) return;
      if (!tw && !u.revealed) return;
    }

    if (u.heavy && dtype === "energy" && vsHeavy <= 0) return;

    if (u.bonded && u.bondPool > 0) {
      const deal = dmg * bondMul;
      const before = u.bondPool;
      u.bondPool = Math.max(0, u.bondPool - deal);
      u.shells = u.bondPool;
      this.fx.spawn("strip_spark", u.x, u.y, 0.7);
      // shed atoms as bond crosses fractions
      const max = u.maxBond;
      const atomsTotal = u.atomsLeft; // remaining including core
      if (atomsTotal > 1) {
        const thresholds = atomsTotal - 1;
        for (let i = 1; i <= thresholds; i++) {
          const th = max * (1 - i / atomsTotal);
          if (before > th && u.bondPool <= th) {
            this.shedAtom(u);
            this.fx.spawn("bond_snap", u.x, u.y);
            audio.play("bond_snap", 0.5);
          }
        }
      }
      if (u.bondPool <= 0) {
        // last atom free
        u.bonded = false;
        u.shells = u.electronCount || 2;
        u.maxShells = u.shells;
        u.maxElectrons = u.shells;
        u.electronCount = u.shells;
        u.speed = Math.min(112, u.baseSpeed * 1.15);
        u.baseSpeed = u.speed;
        u.leak = u.electronCount;
        u.energy = 1 + u.electronCount;
        u.atomsLeft = 1;
      }
      return;
    }

    // free atom / heavy shells
    const before = u.shells;
    u.shells = Math.max(0, u.shells - dmg);
    if (!u.heavy) {
      u.electronCount = Math.max(0, Math.ceil(u.shells));
      this.fx.spawn("strip_spark", u.x, u.y, 0.6);
    } else {
      this.fx.spawn("strip_spark", u.x, u.y, 0.8);
      // decay steps
      if (u.decaySteps.length) {
        const steps = u.decaySteps.length;
        for (let i = u.decayIndex; i < steps; i++) {
          const th = u.maxShells * (1 - (i + 1) / (steps + 1));
          if (before > th && u.shells <= th) {
            this.emitDecay(u, u.decaySteps[i]);
            u.decayIndex = i + 1;
          }
        }
      }
    }

    if (u.shells <= 0) {
      if (u.heavy && u.decayIndex < u.decaySteps.length) {
        // burst remaining
        for (let i = u.decayIndex; i < u.decaySteps.length; i++) {
          this.emitDecay(u, u.decaySteps[i]);
        }
        u.decayIndex = u.decaySteps.length;
      }
      this.neutralize(u);
    }
  }

  shedAtom(u: Unit) {
    if (u.atomsLeft <= 1) return;
    u.atomsLeft--;
    const e = u.electronCount || Math.min(6, 2 + Math.floor(u.spawnRound / 5));
    const child = this.makeUnit("atom", e, u.spawnRound);
    child.pathId = u.pathId;
    child.dist = u.dist;
    child.x = u.x;
    child.y = u.y;
    child.inert = u.inert; // chelate sheds inert
    child.revealed = u.revealed;
    child.revealTimer = u.revealTimer;
    child.baseSpeed = Math.min(112, u.baseSpeed * 1.2);
    child.speed = child.baseSpeed;
    this.units.push(child);
  }

  emitDecay(u: Unit, part: string) {
    const kind: MatterKind = part === "alpha" ? "alpha" : "beta";
    const child = this.makeUnit(kind, part === "alpha" ? 6 : 2, u.spawnRound);
    child.pathId = u.pathId;
    child.dist = u.dist + 6;
    child.x = u.x;
    child.y = u.y;
    child.inert = u.inert && u.kind === "shroud";
    child.revealed = u.revealed;
    this.units.push(child);
    this.fx.spawn("split_flash", u.x, u.y);
    audio.play("nuclear", 0.55);
    // cleaver impactor splash extra already elsewhere
  }

  neutralize(u: Unit) {
    this.energy += u.energy;
    this.score += u.energy;
    this.fx.spawn("neutralize", u.x, u.y);
    audio.play("neutralize", 0.45);
    this.units = this.units.filter((x) => x.id !== u.id);
  }

  // ---- placement ----
  canPlace(x: number, y: number, ignoreId?: number): boolean {
    if (x < BOARD.x + FOOTPRINT / 2 || x > BOARD.x + BOARD.w - FOOTPRINT / 2) return false;
    if (y < BOARD.y + FOOTPRINT / 2 || y > BOARD.y + BOARD.h - FOOTPRINT / 2) return false;
    if (distToPaths(this.map.paths, x, y) < PATH_CLEARANCE) return false;
    for (const tw of this.towers) {
      if (ignoreId && tw.id === ignoreId) continue;
      if (Math.hypot(tw.x - x, tw.y - y) < FOOTPRINT) return false;
    }
    return true;
  }

  placeTower(kind: TowerKind, x: number, y: number): boolean {
    const def = TOWERS.find((t) => t.kind === kind)!;
    if (this.energy < def.cost) return false;
    if (!this.canPlace(x, y)) return false;
    this.energy -= def.cost;
    this.towers.push({
      id: nid(),
      kind,
      x,
      y,
      tier: 1,
      branch: null,
      priority: "first",
      inertPriority: false,
      spent: def.cost,
      placedThisBuild: true,
      angle: 0,
      cooldown: 0,
      fireAnim: 0,
      def,
    });
    audio.play("build", 0.6);
    return true;
  }

  upgradeCost(tw: Tower): number {
    if (tw.tier === 1) return Math.floor(tw.def.cost * 1.0);
    if (tw.tier === 2) return Math.floor(tw.def.cost * 1.7);
    return 0;
  }

  upgradeTower(tw: Tower, branch?: Branch) {
    if (tw.tier >= 3) return;
    const cost = this.upgradeCost(tw);
    if (this.energy < cost) return;
    if (tw.tier === 2) {
      if (!branch) {
        this.branchPickId = tw.id;
        return;
      }
      this.energy -= cost;
      tw.spent += cost;
      tw.tier = 3;
      tw.branch = branch;
      this.branchPickId = null;
      return;
    }
    this.energy -= cost;
    tw.spent += cost;
    tw.tier = 2;
  }

  sellTower(tw: Tower) {
    const full = tw.placedThisBuild && this.phase === "build";
    const refund = full ? tw.spent : Math.floor(tw.spent * 0.7);
    this.energy += refund;
    this.towers = this.towers.filter((t) => t.id !== tw.id);
    if (this.selectedTowerId === tw.id) this.selectedTowerId = null;
  }

  cyclePriority(tw: Tower) {
    const i = PRIORITIES.indexOf(tw.priority);
    tw.priority = PRIORITIES[(i + 1) % PRIORITIES.length];
  }

  // ---- wave preview info ----
  previewKinds(): { kind: MatterKind; need: string }[] {
    const r = this.round + 1;
    if (r > 20) return [];
    const set = new Map<MatterKind, string>();
    set.set("atom", "any damage");
    if (r >= 3) set.set("dimer", "chip bonds (kinetic best)");
    if (r >= 5) set.set("noble", "detect, then any dmg");
    if (r >= 6) set.set("polymer", "chip big bond pool");
    if (r >= 8) set.set("isotope", "kinetic/nuclear (decays)");
    if (r >= 15) set.set("chelate", "detect + chip bonds");
    if (r >= 18) set.set("shroud", "detect AND kinetic/nuclear");
    if (r === 10 || r === 20) set.set("macromass", "kinetic/nuclear + cleanup");
    return [...set.entries()].map(([kind, need]) => ({ kind, need }));
  }
}

// patch unit type for excite
export type UnitEx = Unit & { _excite?: number };
