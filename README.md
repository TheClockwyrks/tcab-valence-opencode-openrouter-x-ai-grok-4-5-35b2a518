# Valence

Chemistry-themed **tower defense** in the browser. Unstable matter streams from inlets along path conduits toward collectors; freestanding towers strip electron shells with energy, kinetic, and nuclear damage while stackable traits (bonded, heavy, inert) demand layered defenses.

## Install

```bash
npm ci
```

## Development

```bash
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

## Production build

```bash
npm run build
```

Static output lands in `dist/`. Serve that folder with any static file server (works under a sub-path — asset URLs are page-relative).

```bash
npx vite preview --base ./
# or: python -m http.server -d dist
```

## Controls

| Input | Action |
| --- | --- |
| Mouse | Place / select towers, menus |
| `1`–`7` | Build Emitter … Moderator |
| Click board | Place held tower (legal spots only) |
| `U` / `S` | Upgrade / sell selected |
| `T` / `I` | Cycle targeting · inert priority |
| `Space` | Start/send round · in-place pause mid-round |
| `Esc` | Cancel build/select · pause menu |
| `F` | Cycle speed 1× / 2× / 3× |
| `M` | Mute |

## Campaign

**CONTAINMENT** → map select (Easy single curved path, Medium branching fork, Hard multi straight tracks) → 20 rounds, 500 energy, 100 integrity. Clear round 20 to win; integrity 0 fails containment.

## Assets

Sprites, animations, particle systems (`assets/fx/*/system.json` via `@test-cabinet/particle-runtime`), SFX, and music under `assets/` were produced with the case asset tools (`draw`, `draw-sheet`, `particle-2d`, `sfx-synth`, `sfx-sample`, `music`). `npm run build` only bundles committed files — it does not invoke those tools.
