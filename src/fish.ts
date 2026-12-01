// A fish: a sprite (built-in or uploaded) that swims, wanders, schools, and chases food.

export interface Food {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Cursor {
  x: number;
  y: number;
  active: boolean;
}

export interface Fish {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  heading: number;
  speed: number;
  baseSpeed: number;
  size: number;
  phase: number;
  wiggle: number;
  turnBias: number;
  boost: number;
}

const TAU = Math.PI * 2;

export function makeFish(sprite: HTMLCanvasElement, w: number, h: number): Fish {
  const targetWidth = 56 + Math.random() * 54;
  return {
    sprite,
    x: w * (0.25 + Math.random() * 0.5),
    y: h * (0.2 + Math.random() * 0.5),
    heading: Math.random() * TAU,
    speed: 0,
    baseSpeed: 42 + Math.random() * 34,
    size: targetWidth / sprite.width,
    phase: Math.random() * TAU,
    wiggle: Math.random() * TAU,
    turnBias: (Math.random() - 0.5) * 0.8,
    boost: 0,
  };
}

function turnToward(heading: number, desired: number, maxTurn: number): number {
  let d = (desired - heading) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return heading + Math.max(-maxTurn, Math.min(maxTurn, d));
}

export function updateFish(
  fish: Fish,
  others: readonly Fish[],
  food: readonly Food[],
  cursor: Cursor,
  w: number,
  h: number,
  dt: number,
  time: number,
): void {
  const cos = Math.cos(fish.heading);
  const sin = Math.sin(fish.heading);

  // Steering vector, seeded with inertia so the fish keeps its line.
  let sx = cos * 0.6;
  let sy = sin * 0.6;

  // Wander: a slow random-walk bias plus a gentle personal drift.
  fish.turnBias = Math.max(-0.9, Math.min(0.9, fish.turnBias + (Math.random() - 0.5) * 1.6 * dt));
  const wander = fish.turnBias + Math.sin(time * 0.7 + fish.phase) * 0.3;
  sx += -sin * wander;
  sy += cos * wander;

  // Schooling: separation, alignment, cohesion over nearby fish.
  let aliX = 0;
  let aliY = 0;
  let cohX = 0;
  let cohY = 0;
  let n = 0;
  const bodyW = fish.sprite.width * fish.size;
  for (const o of others) {
    if (o === fish) continue;
    const ddx = o.x - fish.x;
    const ddy = o.y - fish.y;
    const d = Math.hypot(ddx, ddy);
    if (d < 1) continue;
    const sepR = (bodyW + o.sprite.width * o.size) * 0.7;
    if (d < sepR) {
      const f = 1 - d / sepR;
      sx -= (ddx / d) * f * 1.7;
      sy -= (ddy / d) * f * 1.7;
    }
    if (d < 170) {
      aliX += Math.cos(o.heading);
      aliY += Math.sin(o.heading);
      cohX += ddx / d;
      cohY += ddy / d;
      n++;
    }
  }
  if (n > 0) {
    sx += (aliX / n - cos) * 0.45;
    sy += (aliY / n - sin) * 0.45;
    sx += (cohX / n) * 0.3;
    sy += (cohY / n) * 0.3;
  }

  // Food: chase the nearest pellet.
  let best: Food | null = null;
  let bestD = 220;
  for (const p of food) {
    const d = Math.hypot(p.x - fish.x, p.y - fish.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best !== null) {
    const d = Math.max(1, bestD);
    sx += ((best.x - fish.x) / d) * 2.2;
    sy += ((best.y - fish.y) / d) * 2.2;
  }

  // Cursor: a finger in the glass, gently avoided.
  if (cursor.active) {
    const ddx = fish.x - cursor.x;
    const ddy = fish.y - cursor.y;
    const d = Math.hypot(ddx, ddy);
    const r = 130;
    if (d < r && d > 0.001) {
      const f = (1 - d / r) * 2.4;
      sx += (ddx / d) * f;
      sy += (ddy / d) * f;
      fish.boost = Math.max(fish.boost, (1 - d / r) * 0.6);
    }
  }

  // Walls: steer back well before the edge.
  const m = 70;
  if (fish.x < m) sx += ((m - fish.x) / m) * 2.6;
  if (fish.x > w - m) sx -= ((fish.x - (w - m)) / m) * 2.6;
  if (fish.y < m) sy += ((m - fish.y) / m) * 2.6;
  if (fish.y > h - m) sy -= ((fish.y - (h - m)) / m) * 2.6;

  fish.heading = turnToward(fish.heading, Math.atan2(sy, sx), 3.4 * dt);

  // Speed: cruise with a personal rhythm, boosted after eating or a scare.
  const target = fish.baseSpeed * (1 + 0.22 * Math.sin(time * 0.9 + fish.phase)) * (1 + fish.boost * 0.9);
  fish.speed += (target - fish.speed) * Math.min(1, 3 * dt);
  fish.boost = Math.max(0, fish.boost - 1.4 * dt);
  fish.wiggle += (5 + fish.speed * 0.14) * dt;

  fish.x += Math.cos(fish.heading) * fish.speed * dt;
  fish.y += Math.sin(fish.heading) * fish.speed * dt + Math.sin(time * 1.3 + fish.phase) * 7 * dt;
  fish.x = Math.max(6, Math.min(w - 6, fish.x));
  fish.y = Math.max(6, Math.min(h - 6, fish.y));
}

export function drawFish(ctx: CanvasRenderingContext2D, fish: Fish): void {
  // Mirror when heading left so the fish never swims upside down.
  const flip = Math.abs(fish.heading) > Math.PI / 2;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.heading);
  if (flip) ctx.scale(1, -1);
  // A slight horizontal squash reads as a tail wiggle.
  ctx.scale(fish.size * (1 + Math.sin(fish.wiggle) * 0.05), fish.size);
  ctx.drawImage(fish.sprite, -fish.sprite.width / 2, -fish.sprite.height / 2);
  ctx.restore();
}
