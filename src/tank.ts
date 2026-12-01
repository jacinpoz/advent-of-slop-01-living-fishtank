// The tank: an underwater scene with fish, food, bubbles, seaweed, and sand.

import { drawFish, makeFish, updateFish } from './fish';
import type { Cursor, Fish, Food } from './fish';

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
}

interface Weed {
  x: number;
  height: number;
  phase: number;
  hue: number;
  width: number;
}

interface Pebble {
  x: number;
  y: number;
  r: number;
  shade: number;
}

const SAND = 40;

export class Tank {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private readonly fish: Fish[] = [];
  private readonly food: Food[] = [];
  private readonly bubbles: Bubble[] = [];
  private readonly weeds: Weed[] = [];
  private readonly pebbles: Pebble[] = [];
  private readonly cursor: Cursor = { x: 0, y: 0, active: false };
  private last = 0;
  private bubbleClock = 0;

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;';
    parent.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d');
    if (ctx === null) throw new Error('Canvas 2D is not supported');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('pointerdown', (e) => this.feed(e.clientX, e.clientY));
    window.addEventListener('pointermove', (e) => {
      this.cursor.x = e.clientX;
      this.cursor.y = e.clientY;
      this.cursor.active = true;
    });
    document.documentElement.addEventListener('mouseleave', () => {
      this.cursor.active = false;
    });
    requestAnimationFrame((t) => this.frame(t));
  }

  get count(): number {
    return this.fish.length;
  }

  addFish(sprite: HTMLCanvasElement): void {
    this.fish.push(makeFish(sprite, this.w, this.h));
  }

  feed(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      this.food.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 8,
        vy: 22 + Math.random() * 26,
      });
    }
  }

  private resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.decorate();
  }

  private decorate(): void {
    this.weeds.length = 0;
    const count = Math.max(5, Math.round(this.w / 160));
    for (let i = 0; i < count; i++) {
      this.weeds.push({
        x: (i + 0.5) * (this.w / count) + (Math.random() - 0.5) * 30,
        height: 60 + Math.random() * 90,
        phase: Math.random() * Math.PI * 2,
        hue: 140 + Math.random() * 40,
        width: 7 + Math.random() * 6,
      });
    }
    this.pebbles.length = 0;
    for (let i = 0; i < 10; i++) {
      this.pebbles.push({
        x: Math.random() * this.w,
        y: this.h - 10 - Math.random() * (SAND - 14),
        r: 3 + Math.random() * 6,
        shade: 0.5 + Math.random() * 0.5,
      });
    }
  }

  private frame(t: number): void {
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    const time = t / 1000;
    this.update(dt, time);
    this.draw(time);
    requestAnimationFrame((tt) => this.frame(tt));
  }

  private update(dt: number, time: number): void {
    for (const f of this.fish) {
      updateFish(f, this.fish, this.food, this.cursor, this.w, this.h, dt, time);
    }

    // Eating: a fish close to a pellet eats it.
    for (let i = this.food.length - 1; i >= 0; i--) {
      const p = this.food[i];
      if (p === undefined) continue;
      for (const f of this.fish) {
        const reach = 10 + f.sprite.width * f.size * 0.2;
        if (Math.hypot(p.x - f.x, p.y - f.y) < reach) {
          this.food.splice(i, 1);
          f.boost = 1;
          for (let b = 0; b < 3; b++) {
            this.bubbles.push({
              x: p.x,
              y: p.y,
              r: 1.5 + Math.random() * 2,
              vy: 30 + Math.random() * 30,
              phase: Math.random() * Math.PI * 2,
            });
          }
          break;
        }
      }
    }

    // Pellets sink, swaying, until they reach the sand.
    const sandY = this.h - SAND;
    for (let i = this.food.length - 1; i >= 0; i--) {
      const p = this.food[i];
      if (p === undefined) continue;
      p.vy = Math.min(60, p.vy + 30 * dt);
      p.x += (p.vx + Math.sin(time * 2 + p.y * 0.05) * 6) * dt;
      p.y += p.vy * dt;
      if (p.y > sandY - 4) this.food.splice(i, 1);
    }

    // Bubbles from two aerator spots.
    this.bubbleClock += dt;
    const interval = 0.22;
    while (this.bubbleClock > interval) {
      this.bubbleClock -= interval;
      const spot = Math.random() < 0.5 ? 0.1 : 0.85;
      this.bubbles.push({
        x: this.w * spot + (Math.random() - 0.5) * 24,
        y: this.h - 30,
        r: 1.5 + Math.random() * 3.5,
        vy: 35 + Math.random() * 45,
        phase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      if (b === undefined) continue;
      b.y -= b.vy * dt;
      b.x += Math.sin(time * 2 + b.phase) * 12 * dt;
      if (b.y < b.r + 2) this.bubbles.splice(i, 1);
    }
  }

  private draw(time: number): void {
    const { ctx, w, h } = this;
    const sandY = h - SAND;

    // Water
    const water = ctx.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, '#8fd8ea');
    water.addColorStop(0.45, '#2e8bb5');
    water.addColorStop(1, '#0d3a5c');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, h);

    // Light rays
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.15 + 0.25 * i);
      const sway = Math.sin(time * 0.12 + i * 1.7) * 0.09;
      const width = 70 + i * 26;
      ctx.save();
      ctx.translate(cx, 0);
      ctx.rotate(sway);
      const ray = ctx.createLinearGradient(0, 0, 0, h * 1.1);
      ray.addColorStop(0, 'rgba(255,255,255,0.10)');
      ray.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ray;
      ctx.fillRect(-width / 2, 0, width, h * 1.1);
      ctx.restore();
    }
    ctx.restore();

    // Seaweed, swaying more toward the tips
    for (const weed of this.weeds) {
      const segs = 8;
      ctx.strokeStyle = `hsla(${weed.hue}, 45%, 26%, 0.9)`;
      ctx.lineCap = 'round';
      let px = weed.x;
      let py = sandY + 8;
      for (let i = 1; i <= segs; i++) {
        const f = i / segs;
        const sway = Math.sin(time * 0.9 + weed.phase + i * 0.55) * f * f * 16;
        const nx = weed.x + sway;
        const ny = sandY + 8 - weed.height * f;
        ctx.lineWidth = Math.max(1.5, weed.width * (1 - f * 0.85));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        px = nx;
        py = ny;
      }
    }

    // Sand and pebbles
    const sand = ctx.createLinearGradient(0, sandY - 8, 0, h);
    sand.addColorStop(0, '#d9c08a');
    sand.addColorStop(1, '#a8895a');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, sandY);
    for (let x = 0; x <= w; x += 16) {
      ctx.lineTo(x, sandY + Math.sin(x * 0.02 + 1.7) * 4);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    for (const p of this.pebbles) {
      ctx.fillStyle = `rgba(120, 100, 70, ${0.35 * p.shade})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Food pellets
    for (const p of this.food) {
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fish
    for (const f of this.fish) drawFish(ctx, f);

    // Bubbles
    for (const b of this.bubbles) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
    }
  }
}
