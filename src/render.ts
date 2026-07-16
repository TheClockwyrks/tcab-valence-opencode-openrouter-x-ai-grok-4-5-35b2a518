import {
  W,
  H,
  BOARD,
  PANEL_X,
  BAR_H,
  PAL,
  TOWERS,
  FOOTPRINT,
  type TowerKind,
} from "./constants";
import { MAPS, posOnPath, type MapDef } from "./maps";
import {
  img,
  towerBase,
  towerHead,
  projSprite,
  electronFrame,
  bossFrame,
} from "./assets";
import { Game, type Tower, type Unit } from "./sim";

const FONT = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

export function fitCanvas(canvas: HTMLCanvasElement) {
  const ww = window.innerWidth;
  const wh = window.innerHeight;
  const scale = Math.min(ww / W, wh / H);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}

export function screenToLogical(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H,
  };
}

export function render(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PAL.void;
  ctx.fillRect(0, 0, W, H);

  if (g.state === "title") return renderTitle(ctx, g);
  if (g.state === "mapSelect") return renderMapSelect(ctx, g);
  if (g.state === "howTo") return renderHowTo(ctx, g);
  if (g.state === "victory") return renderEnd(ctx, g, true);
  if (g.state === "failed") return renderEnd(ctx, g, false);

  // play / paused
  renderBoard(ctx, g);
  renderHud(ctx, g);
  if (g.state === "paused") renderPauseMenu(ctx, g);
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "left"
) {
  ctx.font = `${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function renderTitle(ctx: CanvasRenderingContext2D, g: Game) {
  // dim board backdrop
  ctx.fillStyle = PAL.substrate;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.35;
  drawPathPreview(ctx, MAPS[0], 40, 80, 0.55);
  ctx.globalAlpha = 1;

  ctx.fillStyle = "rgba(9,13,19,0.72)";
  ctx.fillRect(0, 0, W, H);

  drawText(ctx, "VALENCE", W / 2, 200, 64, PAL.energy, "center");
  drawText(
    ctx,
    "contain the matter · break it down · hold the line",
    W / 2,
    255,
    16,
    PAL.text2,
    "center"
  );

  const items = ["CONTAINMENT", "HOW TO PLAY"];
  items.forEach((label, i) => {
    const y = 340 + i * 56;
    const sel = g.menuIndex === i;
    ctx.fillStyle = sel ? PAL.panel : "transparent";
    if (sel) {
      ctx.strokeStyle = PAL.integrity;
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 160, y - 22, 320, 44);
      ctx.fillStyle = "rgba(70,214,230,0.08)";
      ctx.fillRect(W / 2 - 160, y - 22, 320, 44);
    }
    drawText(ctx, sel ? `▸ ${label}` : `  ${label}`, W / 2, y, 22, sel ? PAL.text : PAL.text2, "center");
  });

  drawText(ctx, "Enter / click to select · mouse or ↑↓", W / 2, 660, 14, PAL.text3, "center");
}

function drawPathPreview(
  ctx: CanvasRenderingContext2D,
  map: MapDef,
  ox: number,
  oy: number,
  s: number
) {
  ctx.strokeStyle = PAL.path;
  ctx.lineWidth = 10 * s;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const path of map.paths) {
    ctx.beginPath();
    path.points.forEach((p, i) => {
      const x = ox + p.x * s;
      const y = oy + (p.y - BOARD.y) * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.strokeStyle = PAL.flow;
    ctx.lineWidth = 4 * s;
    ctx.stroke();
    ctx.strokeStyle = PAL.path;
    ctx.lineWidth = 10 * s;
  }
}

function renderMapSelect(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.fillStyle = PAL.void;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, "MAP SELECT", W / 2, 48, 32, PAL.text, "center");
  drawText(ctx, "Choose a containment field", W / 2, 86, 14, PAL.text2, "center");

  MAPS.forEach((m, i) => {
    const x = 80 + i * 380;
    const y = 140;
    const sel = g.menuIndex === i;
    ctx.fillStyle = PAL.panel;
    ctx.fillRect(x, y, 340, 420);
    ctx.strokeStyle = sel ? PAL.integrity : PAL.path;
    ctx.lineWidth = sel ? 3 : 1;
    ctx.strokeRect(x, y, 340, 420);

    drawText(ctx, m.name, x + 170, y + 30, 18, PAL.energy, "center");
    drawText(
      ctx,
      `${m.difficulty.toUpperCase()} · ${m.topology.toUpperCase()} · ${m.style.toUpperCase()}`,
      x + 170,
      y + 58,
      12,
      PAL.text2,
      "center"
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 20, y + 80, 300, 260);
    ctx.clip();
    ctx.fillStyle = PAL.substrate;
    ctx.fillRect(x + 20, y + 80, 300, 260);
    drawPathPreview(ctx, m, x + 30, y + 90, 0.28);
    ctx.restore();

    drawText(
      ctx,
      i === 0 ? "One conduit" : i === 1 ? "Forking lanes" : "Three separate tracks",
      x + 170,
      y + 380,
      13,
      PAL.text3,
      "center"
    );
  });

  const backSel = g.menuIndex === MAPS.length;
  drawText(
    ctx,
    backSel ? "▸ BACK" : "  BACK",
    W / 2,
    600,
    18,
    backSel ? PAL.text : PAL.text2,
    "center"
  );
}

function renderHowTo(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.fillStyle = PAL.void;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, "HOW TO PLAY", W / 2, 48, 28, PAL.text, "center");
  const lines = [
    "Matter streams from inlets toward collectors. Neutralize it before it leaks.",
    "Every unit has hit points (electron shells). Three damage types strip them:",
    "  ENERGY (blue) · KINETIC (orange) · NUCLEAR (red)",
    "",
    "Traits gate what works — and they STACK late in the run:",
    "  BONDED  — outer bond pool any tower chips (kinetic fastest). Sheds free atoms.",
    "  HEAVY   — radioactive isotope; energy does NOTHING. Kinetic/nuclear only; decays.",
    "  INERT   — untargetable until detected (Catalyst, Fallout, Array Ionizer, Beam).",
    "",
    "Freely place towers beside paths (not on them). 1–7 place · U upgrade · S sell · T target · I inert-prio",
    "Space: start round / in-place pause · Esc: cancel or pause menu · F: speed · M: mute",
    "Economy: neutralize bounty · round clear · interest · early-send. Integrity hits 0 → fail.",
    "Survive 20 rounds. Bosses at rounds 10 and 20 fountain alpha/beta as they decay.",
  ];
  lines.forEach((ln, i) => {
    drawText(ctx, ln, 80, 110 + i * 28, 14, PAL.text2, "left");
  });
  drawText(ctx, g.menuIndex === 0 ? "▸ BACK" : "  BACK", W / 2, 660, 18, PAL.text, "center");
}

function renderEnd(ctx: CanvasRenderingContext2D, g: Game, win: boolean) {
  ctx.fillStyle = PAL.void;
  ctx.fillRect(0, 0, W, H);
  // tint
  ctx.fillStyle = win ? "rgba(70,214,230,0.06)" : "rgba(255,90,82,0.08)";
  ctx.fillRect(0, 0, W, H);

  drawText(
    ctx,
    win ? "CONTAINMENT HELD" : "CONTAINMENT FAILED",
    W / 2,
    200,
    40,
    win ? PAL.integrity : PAL.alert,
    "center"
  );
  drawText(ctx, `SCORE  ${g.score}`, W / 2, 280, 24, PAL.energy, "center");
  if (win) {
    drawText(ctx, `ROUNDS  20 / 20`, W / 2, 330, 18, PAL.text, "center");
    drawText(ctx, `INTEGRITY  ${g.integrity}`, W / 2, 370, 18, PAL.integrity, "center");
  } else {
    drawText(ctx, `ROUND REACHED  ${g.round} / 20`, W / 2, 330, 18, PAL.text, "center");
  }

  const items = win ? ["PLAY AGAIN", "MENU"] : ["TRY AGAIN", "MENU"];
  items.forEach((label, i) => {
    const y = 450 + i * 50;
    const sel = g.menuIndex === i;
    drawText(ctx, sel ? `▸ ${label}` : `  ${label}`, W / 2, y, 20, sel ? PAL.text : PAL.text2, "center");
  });
}

function renderPauseMenu(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.fillStyle = "rgba(9,13,19,0.7)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PAL.panel;
  ctx.fillRect(W / 2 - 180, 220, 360, 280);
  ctx.strokeStyle = PAL.integrity;
  ctx.strokeRect(W / 2 - 180, 220, 360, 280);
  drawText(ctx, "PAUSED", W / 2, 270, 28, PAL.text, "center");
  ["RESUME", "RESTART", "QUIT TO MENU"].forEach((label, i) => {
    const sel = g.menuIndex === i;
    drawText(
      ctx,
      sel ? `▸ ${label}` : `  ${label}`,
      W / 2,
      340 + i * 42,
      18,
      sel ? PAL.text : PAL.text2,
      "center"
    );
  });
}

function renderBoard(ctx: CanvasRenderingContext2D, g: Game) {
  // board fill
  ctx.fillStyle = PAL.substrate;
  ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);

  // paths
  for (const path of g.map.paths) {
    // conduit
    ctx.strokeStyle = PAL.path;
    ctx.lineWidth = 28;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    path.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    // flow glow
    ctx.strokeStyle = PAL.flow;
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.7;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // flow dashes
    ctx.strokeStyle = "#5a9cc4";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 14]);
    ctx.lineDashOffset = -((g.animT * 40) % 22);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // inlets / collectors
  const inn = img("board/inlet.png");
  const col = img("board/collector.png");
  for (const path of g.map.paths) {
    const a = path.points[0];
    const b = path.points[path.points.length - 1];
    if (inn) ctx.drawImage(inn, a.x - 20, a.y - 20, 40, 40);
    if (col) ctx.drawImage(col, b.x - 20, b.y - 20, 40, 40);
  }

  // range ghost
  if (g.buildKind && g.mouse.x < PANEL_X) {
    const def = TOWERS.find((t) => t.kind === g.buildKind)!;
    const valid = g.canPlace(g.mouse.x, g.mouse.y) && g.energy >= def.cost;
    ctx.strokeStyle = valid ? "rgba(70,214,230,0.45)" : "rgba(255,90,82,0.5)";
    ctx.fillStyle = valid ? "rgba(43,61,78,0.25)" : "rgba(255,90,82,0.12)";
    ctx.beginPath();
    ctx.arc(g.mouse.x, g.mouse.y, def.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(g.mouse.x, g.mouse.y, FOOTPRINT / 2, 0, Math.PI * 2);
    ctx.strokeStyle = valid ? PAL.integrity : PAL.alert;
    ctx.stroke();
    const head = towerHead(g.buildKind, 1, null);
    const base = towerBase(g.buildKind);
    if (base) ctx.drawImage(base, g.mouse.x - 14, g.mouse.y - 14, 28, 28);
    if (head) {
      ctx.save();
      ctx.translate(g.mouse.x, g.mouse.y);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(head, -head.width / 2, -head.height / 2);
      ctx.restore();
    } else if (g.buildKind) {
      const support = towerHead(g.buildKind, 1, null);
      if (support) {
        ctx.globalAlpha = 0.85;
        ctx.drawImage(support, g.mouse.x - 20, g.mouse.y - 20, 40, 40);
        ctx.globalAlpha = 1;
      }
    }
  }

  // selected range
  const sel = g.towers.find((t) => t.id === g.selectedTowerId);
  if (sel) {
    ctx.strokeStyle = "rgba(70,214,230,0.4)";
    ctx.beginPath();
    ctx.arc(sel.x, sel.y, g.towerRange(sel), 0, Math.PI * 2);
    ctx.stroke();
  }

  // fallouts
  for (const f of g.fallouts) {
    ctx.fillStyle = "rgba(255,84,112,0.15)";
    ctx.strokeStyle = "rgba(199,225,74,0.5)";
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // towers
  for (const tw of g.towers) drawTower(ctx, g, tw);

  // units
  for (const u of g.units) drawUnit(ctx, g, u);

  // projectiles
  for (const p of g.projectiles) {
    const spr = projSprite(p.damageType);
    const ang = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    if (spr) ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
    else {
      ctx.fillStyle =
        p.damageType === "energy"
          ? PAL.energyDmg
          : p.damageType === "kinetic"
            ? PAL.kinetic
            : PAL.nuclear;
      ctx.fillRect(-6, -3, 12, 6);
    }
    ctx.restore();
  }

  // particles
  g.fx.draw(ctx);

  // leak flash
  if (g.lastLeakFlash > 0) {
    g.lastLeakFlash -= 0.016;
    ctx.fillStyle = `rgba(255,90,82,${Math.max(0, g.lastLeakFlash)})`;
    ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, 4);
  }
}

function drawTower(ctx: CanvasRenderingContext2D, g: Game, tw: Tower) {
  const base = towerBase(tw.kind);
  const head = towerHead(tw.kind, tw.tier, tw.branch);
  if (base) ctx.drawImage(base, tw.x - base.width / 2, tw.y - base.height / 2);
  if (tw.def.support) {
    if (head) ctx.drawImage(head, tw.x - head.width / 2, tw.y - head.height / 2);
    // aura hint
    ctx.strokeStyle =
      tw.kind === "catalyst" ? "rgba(226,103,200,0.2)" : "rgba(70,214,194,0.2)";
    ctx.beginPath();
    ctx.arc(tw.x, tw.y, g.towerRange(tw), 0, Math.PI * 2);
    ctx.stroke();
  } else if (head) {
    ctx.save();
    ctx.translate(tw.x, tw.y);
    ctx.rotate(tw.angle);
    ctx.drawImage(head, -head.width / 2, -head.height / 2);
    ctx.restore();
  }
  // tier pips
  for (let i = 0; i < tw.tier; i++) {
    ctx.fillStyle = tw.branch === "A" ? PAL.energy : tw.branch === "B" ? PAL.catalyst : PAL.text2;
    ctx.fillRect(tw.x - 8 + i * 7, tw.y + 16, 5, 3);
  }
}

function drawUnit(ctx: CanvasRenderingContext2D, g: Game, u: Unit) {
  const t = g.animT;
  if (u.kind === "macromass") {
    const fr = bossFrame(Math.floor(t * 6));
    if (fr) ctx.drawImage(fr, u.x - 24, u.y - 24, 48, 48);
    else {
      ctx.fillStyle = PAL.boss;
      ctx.beginPath();
      ctx.arc(u.x, u.y, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    drawArc(ctx, u.x, u.y, 26, u.shells / u.maxShells, PAL.boss);
  } else if (u.heavy) {
    const h = img("matter/heavy.png");
    if (h) ctx.drawImage(h, u.x - 14, u.y - 14, 28, 28);
    drawArc(ctx, u.x, u.y, 18, u.shells / u.maxShells, PAL.heavy);
  } else if (u.bonded) {
    // ball-and-stick
    const n = Math.min(4, Math.max(2, u.atomsLeft));
    const bond = img("matter/bond_stick.png");
    const nuc = img(u.inert ? "matter/inert.png" : "matter/nucleus_i.png");
    for (let i = 0; i < n; i++) {
      const ox = (i - (n - 1) / 2) * 14;
      if (i > 0 && bond) ctx.drawImage(bond, u.x + ox - 17, u.y - 4, 20, 8);
      if (nuc) ctx.drawImage(nuc, u.x + ox - 10, u.y - 10, 20, 20);
    }
    drawArc(ctx, u.x, u.y - 18, 16, u.bondPool / Math.max(1, u.maxBond), PAL.bond);
  } else {
    // free atom
    const body =
      u.inert && !u.revealed
        ? img("matter/inert.png")
        : img(u.electronCount % 2 === 0 ? "matter/nucleus_ii.png" : "matter/nucleus_i.png");
    if (body) ctx.drawImage(body, u.x - 12, u.y - 12, 24, 24);
    // electron shells
    const e = Math.max(0, Math.round(u.electronCount));
    const inner = Math.min(2, e);
    const outer = Math.max(0, e - 2);
    ctx.strokeStyle = "rgba(234,243,255,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(u.x, u.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    if (outer || e > 2) {
      ctx.beginPath();
      ctx.arc(u.x, u.y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    const efr = electronFrame(Math.floor(t * 8 + u.id));
    for (let i = 0; i < inner; i++) {
      const ang = t * 2.5 + (i * Math.PI * 2) / Math.max(1, inner);
      const ex = u.x + Math.cos(ang) * 14;
      const ey = u.y + Math.sin(ang) * 14;
      if (efr) ctx.drawImage(efr, ex - 5, ey - 5, 10, 10);
      else {
        ctx.fillStyle = PAL.shells;
        ctx.beginPath();
        ctx.arc(ex, ey, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < outer; i++) {
      const ang = -t * 1.8 + (i * Math.PI * 2) / Math.max(1, outer);
      const ex = u.x + Math.cos(ang) * 20;
      const ey = u.y + Math.sin(ang) * 20;
      if (efr) ctx.drawImage(efr, ex - 5, ey - 5, 10, 10);
      else {
        ctx.fillStyle = PAL.shells;
        ctx.beginPath();
        ctx.arc(ex, ey, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // inert cloak / reveal
  if (u.inert) {
    if (!u.revealed) {
      ctx.strokeStyle = "rgba(196,203,214,0.7)";
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(u.x, u.y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = PAL.catalyst;
      ctx.beginPath();
      ctx.arc(u.x, u.y, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (u.markedTimer > 0) {
    ctx.strokeStyle = PAL.beam;
    ctx.beginPath();
    ctx.arc(u.x, u.y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  frac: number,
  color: string
) {
  ctx.strokeStyle = "rgba(93,107,122,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, frac)));
  ctx.stroke();
}

function renderHud(ctx: CanvasRenderingContext2D, g: Game) {
  // status bar
  ctx.fillStyle = PAL.panel;
  ctx.fillRect(0, 0, W, BAR_H);
  ctx.strokeStyle = PAL.path;
  ctx.beginPath();
  ctx.moveTo(0, BAR_H);
  ctx.lineTo(W, BAR_H);
  ctx.stroke();

  const eIcon = img("icons/energy.png");
  const iIcon = img("icons/integrity.png");
  if (eIcon) ctx.drawImage(eIcon, 16, 20, 16, 16);
  drawText(ctx, `${Math.floor(g.energy)}`, 40, 28, 18, PAL.energy, "left");
  if (iIcon) ctx.drawImage(iIcon, 160, 20, 16, 16);
  const iCol = g.integrity <= 30 ? PAL.alert : PAL.integrity;
  drawText(ctx, `${Math.max(0, Math.floor(g.integrity))}`, 184, 28, 18, iCol, "left");

  let roundStr = `ROUND ${g.round || 1} / 20`;
  if (g.phase === "build") {
    if (g.openingBuild) roundStr = "BUILD PHASE · OPENING";
    else roundStr = `BUILD  ${Math.ceil(g.buildTimer)}s  ·  next ${g.round + 1}`;
  } else {
    roundStr = `ROUND ${g.round} / 20`;
  }
  if (g.inPlacePause) roundStr += "  ·  PAUSED";
  drawText(ctx, roundStr, 360, 28, 16, PAL.text, "left");
  drawText(ctx, `SCORE ${g.score}`, 720, 28, 14, PAL.text2, "left");

  // controls
  const btns = [
    { label: `${g.speedMul}×`, x: 980 },
    { label: g.inPlacePause ? "▶" : "❚❚", x: 1040 },
    { label: g.state === "play" && false ? "" : "", x: 0 },
  ];
  drawBtn(ctx, 1040, 12, 56, 32, `${g.speedMul}×`, false);
  drawBtn(ctx, 1108, 12, 56, 32, g.inPlacePause ? "▶" : "❚❚", g.inPlacePause);
  // mute uses audio bus via global set later - show
  drawBtn(ctx, 1176, 12, 72, 32, "MUTE", false);

  // panel
  ctx.fillStyle = PAL.panel;
  ctx.fillRect(PANEL_X, BAR_H, W - PANEL_X, H - BAR_H);
  ctx.strokeStyle = PAL.path;
  ctx.beginPath();
  ctx.moveTo(PANEL_X, BAR_H);
  ctx.lineTo(PANEL_X, H);
  ctx.stroke();

  drawText(ctx, "SHOP", PANEL_X + 140, BAR_H + 18, 14, PAL.text2, "center");
  TOWERS.forEach((t, i) => {
    const y = BAR_H + 36 + i * 46;
    const unaffordable = g.energy < t.cost;
    const hover = g.hoverShop === t.kind;
    ctx.fillStyle = hover ? "rgba(70,214,230,0.1)" : "rgba(0,0,0,0.2)";
    ctx.fillRect(PANEL_X + 10, y, 260, 42);
    ctx.strokeStyle = hover ? PAL.integrity : PAL.path;
    ctx.strokeRect(PANEL_X + 10, y, 260, 42);
    const ic = img(`icons/${t.kind}.png`);
    if (ic) ctx.drawImage(ic, PANEL_X + 18, y + 13, 16, 16);
    drawText(
      ctx,
      `${i + 1} ${t.name}`,
      PANEL_X + 42,
      y + 21,
      13,
      unaffordable ? PAL.text3 : PAL.text,
      "left"
    );
    drawText(
      ctx,
      `${t.cost}`,
      PANEL_X + 250,
      y + 21,
      13,
      unaffordable ? PAL.text3 : PAL.energy,
      "right"
    );
  });

  // inspector
  const iy = BAR_H + 36 + 7 * 46 + 12;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(PANEL_X + 10, iy, 260, 180);
  const selected = g.towers.find((t) => t.id === g.selectedTowerId);
  if (selected) {
    drawText(ctx, selected.def.name.toUpperCase(), PANEL_X + 20, iy + 16, 14, PAL.text, "left");
    const br =
      selected.tier >= 3 && selected.branch
        ? ` · ${selected.branch === "A" ? selected.def.branchA : selected.def.branchB}`
        : "";
    drawText(
      ctx,
      `Tier ${selected.tier}${br} · ${selected.def.damageType || "support"}`,
      PANEL_X + 20,
      iy + 36,
      12,
      PAL.text2,
      "left"
    );
    if (!selected.def.support) {
      drawText(
        ctx,
        `Dmg ${g.towerDamage(selected)}  Rng ${g.towerRange(selected)|0}  Rate ${g.towerFireRate(selected).toFixed(2)}`,
        PANEL_X + 20,
        iy + 54,
        11,
        PAL.text3,
        "left"
      );
      drawBtn(ctx, PANEL_X + 20, iy + 70, 110, 24, `TGT ${selected.priority}`, false);
      drawBtn(
        ctx,
        PANEL_X + 140,
        iy + 70,
        110,
        24,
        selected.inertPriority ? "INERT ON" : "INERT OFF",
        selected.inertPriority
      );
    } else {
      drawText(ctx, selected.def.desc.slice(0, 40), PANEL_X + 20, iy + 54, 11, PAL.text3, "left");
    }
    if (selected.tier < 3) {
      if (selected.tier === 2 || g.branchPickId === selected.id) {
        drawText(ctx, "CHOOSE BRANCH", PANEL_X + 20, iy + 108, 11, PAL.energy, "left");
        drawBtn(ctx, PANEL_X + 20, iy + 122, 110, 28, selected.def.branchA, false);
        drawBtn(ctx, PANEL_X + 140, iy + 122, 110, 28, selected.def.branchB, false);
      } else {
        drawBtn(
          ctx,
          PANEL_X + 20,
          iy + 120,
          110,
          28,
          `UP ${g.upgradeCost(selected)}`,
          g.energy < g.upgradeCost(selected)
        );
      }
    }
    drawBtn(ctx, PANEL_X + 140, iy + 120, 110, 28, "SELL", false);
  } else if (g.hoverShop) {
    const t = TOWERS.find((x) => x.kind === g.hoverShop)!;
    drawText(ctx, t.name.toUpperCase(), PANEL_X + 20, iy + 16, 14, PAL.text, "left");
    drawText(ctx, t.desc, PANEL_X + 20, iy + 40, 11, PAL.text2, "left");
    drawText(
      ctx,
      t.damageType
        ? `${t.damageType} · r${t.range} · ${t.fireRate}/s · d${t.damage}`
        : `aura · r${t.range}`,
      PANEL_X + 20,
      iy + 70,
      11,
      PAL.text3,
      "left"
    );
    if (!t.support) {
      drawText(ctx, `III-A ${t.branchA}: ${t.branchADesc}`, PANEL_X + 20, iy + 100, 10, PAL.text3, "left");
      drawText(ctx, `III-B ${t.branchB}: ${t.branchBDesc}`, PANEL_X + 20, iy + 118, 10, PAL.text3, "left");
    }
  } else {
    drawText(ctx, "NEXT ROUND", PANEL_X + 20, iy + 16, 13, PAL.text, "left");
    const prev = g.previewKinds();
    prev.slice(0, 6).forEach((p, i) => {
      drawText(
        ctx,
        `${p.kind.toUpperCase()} — ${p.need}`,
        PANEL_X + 20,
        iy + 40 + i * 18,
        11,
        PAL.text2,
        "left"
      );
    });
  }

  // start round
  const by = H - 70;
  const canStart = g.phase === "build";
  drawBtn(
    ctx,
    PANEL_X + 20,
    by,
    240,
    40,
    g.phase === "wave"
      ? "ROUND LIVE"
      : g.openingBuild
        ? "START ROUND"
        : `SEND EARLY (+${Math.floor(g.buildTimer)})`,
    !canStart
  );
  drawText(ctx, "Space · F speed · Esc menu", PANEL_X + 140, by + 54, 10, PAL.text3, "center");
}

function drawBtn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  disabled: boolean
) {
  ctx.fillStyle = disabled ? "rgba(0,0,0,0.3)" : "rgba(61,107,140,0.25)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = disabled ? PAL.text3 : PAL.flow;
  ctx.strokeRect(x, y, w, h);
  drawText(ctx, label, x + w / 2, y + h / 2, 12, disabled ? PAL.text3 : PAL.text, "center");
}

export function hitShop(y: number): TowerKind | null {
  for (let i = 0; i < TOWERS.length; i++) {
    const ty = BAR_H + 36 + i * 46;
    if (y >= ty && y <= ty + 42) return TOWERS[i].kind;
  }
  return null;
}
