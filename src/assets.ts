import type { ParticleSystem } from "@test-cabinet/particle-runtime";
import type { TowerKind, DamageType } from "./constants";

const pngUrls = import.meta.glob("../assets/**/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const wavUrls = import.meta.glob("../assets/**/*.wav", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const jsonUrls = import.meta.glob("../assets/**/system.json", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

function keyPath(path: string): string {
  return path.replace(/^\.\.\/assets\//, "").replace(/\\/g, "/");
}

const images = new Map<string, HTMLImageElement>();
const audioBuffers = new Map<string, AudioBuffer>();
const particleSystems = new Map<string, ParticleSystem>();

export async function loadAssets(ctx?: AudioContext): Promise<void> {
  const imgEntries = Object.entries(pngUrls);
  await Promise.all(
    imgEntries.map(
      ([path, url]) =>
        new Promise<void>((res, rej) => {
          const img = new Image();
          img.onload = () => {
            images.set(keyPath(path), img);
            res();
          };
          img.onerror = () => rej(new Error("img " + path));
          img.src = url;
        })
    )
  );

  // particle systems
  await Promise.all(
    Object.entries(jsonUrls).map(async ([path, url]) => {
      const r = await fetch(url);
      const sys = (await r.json()) as ParticleSystem;
      const k = keyPath(path).replace(/\/system\.json$/, "");
      particleSystems.set(k, sys);
    })
  );

  if (ctx) {
    await Promise.all(
      Object.entries(wavUrls).map(async ([path, url]) => {
        const r = await fetch(url);
        const ab = await r.arrayBuffer();
        const buf = await ctx.decodeAudioData(ab.slice(0));
        audioBuffers.set(keyPath(path).replace(/^audio\//, "").replace(/\.wav$/, ""), buf);
      })
    );
  }
}

export function img(path: string): HTMLImageElement | undefined {
  return images.get(path);
}

export function particleSys(name: string): ParticleSystem | undefined {
  return particleSystems.get("fx/" + name) ?? particleSystems.get(name);
}

export function towerBase(kind: TowerKind): HTMLImageElement | undefined {
  if (kind === "catalyst" || kind === "moderator") return undefined;
  return img(`towers/${kind}/base.png`);
}

export function towerHead(
  kind: TowerKind,
  tier: number,
  branch: "A" | "B" | null
): HTMLImageElement | undefined {
  if (kind === "catalyst" || kind === "moderator") {
    if (tier >= 3 && branch === "A") return img(`towers/${kind}/t3a.png`);
    if (tier >= 3 && branch === "B") return img(`towers/${kind}/t3b.png`);
    if (tier >= 2) return img(`towers/${kind}/t2.png`);
    return img(`towers/${kind}/t1.png`);
  }
  if (tier >= 3 && branch === "A") return img(`towers/${kind}/head_t3a.png`);
  if (tier >= 3 && branch === "B") return img(`towers/${kind}/head_t3b.png`);
  if (tier >= 2) return img(`towers/${kind}/head_t2.png`);
  return img(`towers/${kind}/head_t1.png`);
}

export function projSprite(dt: DamageType): HTMLImageElement | undefined {
  return img(`projectiles/${dt}.png`);
}

export function getAudioBuffer(name: string): AudioBuffer | undefined {
  return audioBuffers.get(name);
}

export function electronFrame(i: number): HTMLImageElement | undefined {
  return img(`matter/electrons/frame_0${i % 4}.png`);
}

export function bossFrame(i: number): HTMLImageElement | undefined {
  return img(`matter/boss/frame_0${i % 4}.png`);
}

export { pngUrls, wavUrls };
