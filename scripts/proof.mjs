/**
 * Proof-of-implementation capture for specs/proof.md
 */
import { chromium } from "playwright";
import { createServer } from "http";
import { readFileSync, existsSync, mkdirSync, statSync, copyFileSync, readdirSync } from "fs";
import { extname, join } from "path";
import { fileURLToPath } from "url";

const root = join(fileURLToPath(import.meta.url), "../..");
const dist = join(root, "dist");
const proof = join(root, "proof");
mkdirSync(proof, { recursive: true });

const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".wav": "audio/wav",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

function serve(base, port) {
  const server = createServer((req, res) => {
    let url = req.url || "/";
    if (url.includes("?")) url = url.split("?")[0];
    if (url.startsWith("/play/")) url = url.slice("/play".length);
    if (url === "/") url = "/index.html";
    const file = join(base, decodeURIComponent(url));
    if (!file.startsWith(base) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end("nope");
      return;
    }
    res.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

async function clickLogical(page, x, y) {
  const box = await page.locator("canvas").boundingBox();
  if (!box) throw new Error("no canvas");
  await page.mouse.click(box.x + (x / 1280) * box.width, box.y + (y / 720) * box.height);
}

function putUnit(g, u, dist, pathId) {
  const path = g.map.paths[pathId] || g.map.paths[0];
  u.pathId = path.id;
  u.dist = dist;
  let acc = 0;
  for (let j = 1; j < path.points.length; j++) {
    const a = path.points[j - 1];
    const b = path.points[j];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (acc + len >= dist) {
      const f = (dist - acc) / len;
      u.x = a.x + (b.x - a.x) * f;
      u.y = a.y + (b.y - a.y) * f;
      break;
    }
    acc += len;
  }
  g.units.push(u);
}

async function main() {
  const server = await serve(dist, 8765);
  const browser = await chromium.launch({
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  // title.png
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("http://127.0.0.1:8765/play/", { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(proof, "title.png") });
    console.log("title.png errors:", errors);
    await page.close();
  }

  // systems.webm
  {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: join(proof, "_vid"), size: { width: 1280, height: 720 } },
    });
    await page.goto("http://127.0.0.1:8765/play/", { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await clickLogical(page, 640, 340);
    await page.waitForTimeout(300);
    await clickLogical(page, 250, 300);
    await page.waitForTimeout(400);

    await page.evaluate(() => {
      const g = window.__valence;
      g.energy = 2000;
      const places = [
        ["emitter", 180, 280],
        ["emitter", 250, 420],
        ["ionizer", 320, 300],
        ["cleaver", 400, 250],
        ["cleaver", 450, 450],
        ["reactor", 550, 360],
        ["beam", 700, 300],
        ["catalyst", 500, 280],
        ["moderator", 350, 380],
      ];
      for (const [k, x, y] of places) g.placeTower(k, x, y);
      g.buildKind = null;
      g.phase = "wave";
      g.round = 12;
      g.waveQueue = [];
      g.spawnCursor = 0;
      g.speedMul = 2;
      g.inPlacePause = false;
      for (const tw of g.towers) {
        if (tw.kind === "cleaver") {
          tw.tier = 3;
          tw.branch = "A";
        }
        if (tw.kind === "ionizer") {
          tw.tier = 3;
          tw.branch = "A";
        }
        if (tw.kind === "reactor") {
          tw.tier = 3;
          tw.branch = "B";
        }
      }
      const put = (kind, electrons, dist) => {
        const u = g.makeUnit(kind, electrons, 12);
        const path = g.map.paths[0];
        u.pathId = 0;
        u.dist = dist;
        let acc = 0;
        for (let j = 1; j < path.points.length; j++) {
          const a = path.points[j - 1];
          const b = path.points[j];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          if (acc + len >= dist) {
            const f = (dist - acc) / len;
            u.x = a.x + (b.x - a.x) * f;
            u.y = a.y + (b.y - a.y) * f;
            break;
          }
          acc += len;
        }
        g.units.push(u);
      };
      put("polymer", 2, 180);
      put("isotope", 2, 260);
      put("noble", 2, 320);
      put("atom", 4, 140);
      put("chelate", 2, 400);
      put("shroud", 2, 360);
    });

    await page.waitForTimeout(8000);
    const vpath = await page.video()?.path();
    await page.close();
    if (vpath) {
      copyFileSync(vpath, join(proof, "systems.webm"));
      console.log("systems.webm ok");
    }
  }

  // gameplay.png
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto("http://127.0.0.1:8765/play/", { waitUntil: "networkidle" });
    await clickLogical(page, 640, 340);
    await page.waitForTimeout(200);
    await clickLogical(page, 250, 300);
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const g = window.__valence;
      g.energy = 2500;
      const places = [
        ["emitter", 160, 260],
        ["ionizer", 220, 420],
        ["cleaver", 360, 240],
        ["reactor", 520, 360],
        ["beam", 680, 320],
        ["catalyst", 420, 320],
        ["moderator", 300, 380],
      ];
      for (const [k, x, y] of places) g.placeTower(k, x, y);
      g.round = 8;
      g.phase = "wave";
      g.speedMul = 1;
      for (let i = 0; i < 12; i++) {
        const kinds = ["atom", "dimer", "noble", "isotope", "polymer", "atom"];
        const u = g.makeUnit(kinds[i % kinds.length], 2 + (i % 4), 8);
        const path = g.map.paths[0];
        u.pathId = 0;
        u.dist = 80 + i * 45;
        let acc = 0;
        for (let j = 1; j < path.points.length; j++) {
          const a = path.points[j - 1];
          const b = path.points[j];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          if (acc + len >= u.dist) {
            const f = (u.dist - acc) / len;
            u.x = a.x + (b.x - a.x) * f;
            u.y = a.y + (b.y - a.y) * f;
            break;
          }
          acc += len;
        }
        g.units.push(u);
      }
    });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: join(proof, "gameplay.png") });
    console.log("gameplay.png");
    await page.close();
  }

  // pressure.webm
  {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: join(proof, "_vid"), size: { width: 1280, height: 720 } },
    });
    await page.goto("http://127.0.0.1:8765/play/", { waitUntil: "networkidle" });
    await clickLogical(page, 640, 340);
    await page.waitForTimeout(200);
    await clickLogical(page, 630, 300);
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const g = window.__valence;
      g.energy = 3000;
      g.integrity = 22;
      g.round = 20;
      g.phase = "wave";
      g.speedMul = 2;
      for (const pos of [
        [200, 320],
        [300, 280],
        [400, 400],
        [500, 300],
        [600, 360],
        [700, 320],
        [350, 360],
        [450, 250],
      ]) {
        g.placeTower("cleaver", pos[0], pos[1]);
      }
      g.placeTower("reactor", 480, 360);
      g.placeTower("emitter", 250, 400);
      const put = (kind, electrons, dist, pathId) => {
        const u = g.makeUnit(kind, electrons, 20);
        const path = g.map.paths[pathId % g.map.paths.length];
        u.pathId = path.id;
        u.dist = dist;
        let acc = 0;
        for (let j = 1; j < path.points.length; j++) {
          const a = path.points[j - 1];
          const b = path.points[j];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          if (acc + len >= dist) {
            const f = (dist - acc) / len;
            u.x = a.x + (b.x - a.x) * f;
            u.y = a.y + (b.y - a.y) * f;
            break;
          }
          acc += len;
        }
        g.units.push(u);
      };
      put("macromass", 0, 150, 0);
      for (let i = 0; i < 20; i++) {
        put(i % 3 === 0 ? "shroud" : "atom", 5, 50 + i * 20, i % g.map.paths.length);
      }
    });
    await page.waitForTimeout(7000);
    const vpath = await page.video()?.path();
    await page.close();
    if (vpath) {
      copyFileSync(vpath, join(proof, "pressure.webm"));
      console.log("pressure.webm ok");
    }
  }

  // game-over.png
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto("http://127.0.0.1:8765/play/", { waitUntil: "networkidle" });
    await clickLogical(page, 640, 340);
    await page.waitForTimeout(200);
    await clickLogical(page, 250, 300);
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const g = window.__valence;
      g.round = 14;
      g.score = 4820;
      g.integrity = 0;
      g.state = "failed";
      g.menuIndex = 0;
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(proof, "game-over.png") });
    console.log("game-over.png");
    await page.close();
  }

  await browser.close();
  server.close();
  console.log("PROOF DONE", readdirSync(proof));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
