import { ParticleSimulator } from "@test-cabinet/particle-runtime";
import type { ParticleSystem, RenderParticle } from "@test-cabinet/particle-runtime";
import { particleSys } from "./assets";

export interface FxInstance {
  sim: ParticleSimulator;
  x: number;
  y: number;
  age: number;
  duration: number;
  scale: number;
}

export class FxManager {
  instances: FxInstance[] = [];

  spawn(name: string, x: number, y: number, scale = 1) {
    const sys = particleSys(name);
    if (!sys) return;
    const sim = new ParticleSimulator(sys);
    sim.reset();
    this.instances.push({
      sim,
      x,
      y,
      age: 0,
      duration: (sys.durationMs || 600) / 1000 + 0.15,
      scale,
    });
  }

  update(dt: number) {
    for (const fx of this.instances) {
      fx.age += dt;
      fx.sim.step(dt * 1000);
    }
    this.instances = this.instances.filter((f) => f.age < f.duration);
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const fx of this.instances) {
      const parts = fx.sim.capture();
      // field center is mid of system field
      const fw = fx.sim.system.field.width;
      const fh = fx.sim.system.field.height;
      const cx = fw / 2;
      const cy = fh / 2;
      for (const p of parts) {
        drawParticle(ctx, p, fx.x - cx * fx.scale + p.position[0] * fx.scale, fx.y + (cy - p.position[1]) * fx.scale, fx.scale);
      }
    }
  }
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  p: RenderParticle,
  x: number,
  y: number,
  scale: number
) {
  const r = Math.max(1, p.size * 4 * scale);
  const [cr, cg, cb] = p.color;
  const a = Math.max(0, Math.min(1, p.opacity));
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${(cr * 255) | 0},${(cg * 255) | 0},${(cb * 255) | 0},${a})`);
  g.addColorStop(1, `rgba(${(cr * 255) | 0},${(cg * 255) | 0},${(cb * 255) | 0},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
