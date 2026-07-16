import { W, H, PANEL_X, BAR_H, TOWERS } from "./constants";
import { MAPS } from "./maps";
import { loadAssets } from "./assets";
import { audio } from "./audio";
import { Game } from "./sim";
import { fitCanvas, screenToLogical, render, hitShop } from "./render";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const game = new Game();

async function boot() {
  fitCanvas(canvas);
  window.addEventListener("resize", () => fitCanvas(canvas));
  // silent asset load first (images/particles)
  await loadAssets();
  // then re-load audio after user gesture via ensure
  requestAnimationFrame(loop);
}

let last = performance.now();
function loop(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.tick(dt);
  render(ctx, game);
  requestAnimationFrame(loop);
}

function unlockAudio() {
  audio.ensure().then(() => loadAssets(audio.ctx!)).then(() => {
    if (game.state === "play" || game.state === "mapSelect") audio.startMusic();
  });
}

canvas.addEventListener("mousemove", (e) => {
  const p = screenToLogical(canvas, e.clientX, e.clientY);
  game.mouse = p;
  if (p.x >= PANEL_X) {
    game.hoverShop = hitShop(p.y);
  } else {
    game.hoverShop = null;
  }
});

canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  game.buildKind = null;
  game.selectedTowerId = null;
});

canvas.addEventListener("mousedown", async (e) => {
  unlockAudio();
  const p = screenToLogical(canvas, e.clientX, e.clientY);
  game.mouse = p;
  if (e.button === 2) {
    game.buildKind = null;
    return;
  }

  // menus
  if (game.state === "title") {
    const items = 2;
    // click regions
    if (p.y > 318 && p.y < 362) game.menuIndex = 0;
    if (p.y > 374 && p.y < 418) game.menuIndex = 1;
    confirmMenu();
    return;
  }
  if (game.state === "mapSelect") {
    for (let i = 0; i < MAPS.length; i++) {
      const x = 80 + i * 380;
      if (p.x > x && p.x < x + 340 && p.y > 140 && p.y < 560) {
        game.menuIndex = i;
        confirmMenu();
        return;
      }
    }
    if (p.y > 580 && p.y < 620) {
      game.menuIndex = MAPS.length;
      confirmMenu();
    }
    return;
  }
  if (game.state === "howTo") {
    confirmMenu();
    return;
  }
  if (game.state === "victory" || game.state === "failed") {
    if (p.y > 430 && p.y < 470) game.menuIndex = 0;
    if (p.y > 480 && p.y < 520) game.menuIndex = 1;
    confirmMenu();
    return;
  }
  if (game.state === "paused") {
    if (p.y > 320 && p.y < 360) game.menuIndex = 0;
    if (p.y > 362 && p.y < 402) game.menuIndex = 1;
    if (p.y > 404 && p.y < 444) game.menuIndex = 2;
    confirmMenu();
    return;
  }

  // HUD buttons
  if (p.y < BAR_H) {
    if (p.x >= 1040 && p.x < 1096) {
      game.speedMul = game.speedMul === 1 ? 2 : game.speedMul === 2 ? 3 : 1;
      return;
    }
    if (p.x >= 1108 && p.x < 1164) {
      if (game.phase === "wave" || game.phase === "build") game.inPlacePause = !game.inPlacePause;
      return;
    }
    if (p.x >= 1176 && p.x < 1248) {
      audio.toggleMute();
      return;
    }
  }

  // panel
  if (p.x >= PANEL_X) {
    const shop = hitShop(p.y);
    if (shop) {
      game.buildKind = shop;
      game.selectedTowerId = null;
      return;
    }
    const selected = game.towers.find((t) => t.id === game.selectedTowerId);
    const iy = BAR_H + 36 + 7 * 46 + 12;
    if (selected) {
      // tgt
      if (!selected.def.support) {
        if (p.x >= PANEL_X + 20 && p.x < PANEL_X + 130 && p.y >= iy + 70 && p.y < iy + 94) {
          game.cyclePriority(selected);
          return;
        }
        if (p.x >= PANEL_X + 140 && p.x < PANEL_X + 250 && p.y >= iy + 70 && p.y < iy + 94) {
          selected.inertPriority = !selected.inertPriority;
          return;
        }
      }
      if (selected.tier === 1) {
        if (p.x >= PANEL_X + 20 && p.x < PANEL_X + 130 && p.y >= iy + 120 && p.y < iy + 148) {
          game.upgradeTower(selected);
          return;
        }
      } else if (selected.tier === 2 || game.branchPickId === selected.id) {
        if (p.y >= iy + 122 && p.y < iy + 150) {
          if (p.x >= PANEL_X + 20 && p.x < PANEL_X + 130) {
            game.upgradeTower(selected, "A");
            return;
          }
          if (p.x >= PANEL_X + 140 && p.x < PANEL_X + 250) {
            game.upgradeTower(selected, "B");
            return;
          }
        }
      }
      if (p.x >= PANEL_X + 140 && p.x < PANEL_X + 250 && p.y >= iy + 120 && p.y < iy + 148) {
        game.sellTower(selected);
        return;
      }
    }
    // start button
    if (p.y >= H - 70 && p.y < H - 30 && p.x >= PANEL_X + 20 && p.x < PANEL_X + 260) {
      if (game.phase === "build") game.startRound();
      return;
    }
    return;
  }

  // board click
  if (game.buildKind) {
    if (game.placeTower(game.buildKind, p.x, p.y)) {
      // keep build mode
    }
    return;
  }
  // select tower
  let hit = null as number | null;
  for (const tw of game.towers) {
    if (Math.hypot(tw.x - p.x, tw.y - p.y) < 20) hit = tw.id;
  }
  game.selectedTowerId = hit;
  game.branchPickId = null;
});

function confirmMenu() {
  unlockAudio();
  if (game.state === "title") {
    if (game.menuIndex === 0) {
      game.state = "mapSelect";
      game.menuIndex = 0;
    } else {
      game.state = "howTo";
      game.menuIndex = 0;
    }
  } else if (game.state === "mapSelect") {
    if (game.menuIndex >= MAPS.length) {
      game.state = "title";
      game.menuIndex = 0;
    } else {
      game.startCampaign(MAPS[game.menuIndex]);
      audio.startMusic();
    }
  } else if (game.state === "howTo") {
    game.state = "title";
    game.menuIndex = 0;
  } else if (game.state === "paused") {
    if (game.menuIndex === 0) {
      game.state = "play";
      game.inPlacePause = false;
    } else if (game.menuIndex === 1) {
      game.restart();
    } else {
      game.state = "title";
      game.menuIndex = 0;
    }
  } else if (game.state === "victory" || game.state === "failed") {
    if (game.menuIndex === 0) game.restart();
    else {
      game.state = "title";
      game.menuIndex = 0;
    }
  }
}

window.addEventListener("keydown", (e) => {
  const k = e.key;
  if (["ArrowUp", "ArrowDown", " ", "Enter"].includes(k)) e.preventDefault();

  if (game.state === "title" || game.state === "mapSelect" || game.state === "howTo" || game.state === "paused" || game.state === "victory" || game.state === "failed") {
    const max =
      game.state === "title" || game.state === "victory" || game.state === "failed"
        ? 1
        : game.state === "mapSelect"
          ? MAPS.length
          : game.state === "paused"
            ? 2
            : 0;
    if (k === "ArrowUp" || k === "w" || k === "W") game.menuIndex = Math.max(0, game.menuIndex - 1);
    if (k === "ArrowDown" || k === "s" || k === "S") game.menuIndex = Math.min(max, game.menuIndex + 1);
    if (k === "Enter" || k === " ") confirmMenu();
    if (k === "Escape" && (game.state === "mapSelect" || game.state === "howTo")) {
      game.state = "title";
      game.menuIndex = 0;
    }
    if (k === "Escape" && game.state === "paused") {
      game.state = "play";
      game.inPlacePause = false;
    }
    return;
  }

  if (game.state !== "play") return;

  if (k === "Escape") {
    if (game.buildKind) {
      game.buildKind = null;
      return;
    }
    if (game.selectedTowerId != null) {
      game.selectedTowerId = null;
      return;
    }
    game.state = "paused";
    game.menuIndex = 0;
    return;
  }

  if (k === " " || k === "Spacebar") {
    if (game.phase === "build") game.startRound();
    else game.inPlacePause = !game.inPlacePause;
    return;
  }

  if (k === "f" || k === "F" || k === "+" || k === "=") {
    game.speedMul = game.speedMul === 1 ? 2 : game.speedMul === 2 ? 3 : 1;
  }
  if (k === "-" || k === "_") {
    game.speedMul = game.speedMul === 3 ? 2 : 1;
  }
  if (k === "m" || k === "M") audio.toggleMute();

  const n = parseInt(k, 10);
  if (n >= 1 && n <= 7) {
    game.buildKind = TOWERS[n - 1].kind;
    game.selectedTowerId = null;
  }

  const sel = game.towers.find((t) => t.id === game.selectedTowerId);
  if (sel) {
    if (k === "u" || k === "U") {
      if (sel.tier === 2) {
        // need branch — leave to click; auto A for hotkey? require panel
        game.branchPickId = sel.id;
      } else game.upgradeTower(sel);
    }
    if (k === "s" || k === "S") game.sellTower(sel);
    if ((k === "t" || k === "T") && !sel.def.support) game.cyclePriority(sel);
    if ((k === "i" || k === "I") && !sel.def.support) sel.inertPriority = !sel.inertPriority;
  }
});

// Proof / QA hooks (playwright)
(window as unknown as { __valence: Game }).__valence = game;

boot();
