// Built-in starter fish, drawn on an offscreen canvas, and the pipeline
// that turns an uploaded image into a fish sprite.

export function cartoonFish(body: string, fin: string, stripe?: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 120;
  c.height = 84;
  const ctx = c.getContext('2d');
  if (ctx === null) throw new Error('Canvas 2D is not supported');

  // Tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(88, 42);
  ctx.quadraticCurveTo(112, 20, 118, 14);
  ctx.quadraticCurveTo(108, 42, 118, 70);
  ctx.quadraticCurveTo(112, 64, 88, 42);
  ctx.fill();

  // Body
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(54, 42, 40, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stripe
  if (stripe !== undefined) {
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.ellipse(64, 42, 9, 25, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dorsal and belly fins
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(44, 20);
  ctx.quadraticCurveTo(58, 4, 70, 22);
  ctx.quadraticCurveTo(56, 16, 44, 20);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(48, 64);
  ctx.quadraticCurveTo(58, 78, 68, 62);
  ctx.quadraticCurveTo(58, 68, 48, 64);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(34, 36, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2430';
  ctx.beginPath();
  ctx.arc(33, 37, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = 'rgba(28, 36, 48, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(18, 48, 5, 0.3, Math.PI - 0.3);
  ctx.stroke();

  return c;
}

export function starterSprites(): HTMLCanvasElement[] {
  return [
    cartoonFish('#ff7a2f', '#e85f1d', '#fff3e4'),
    cartoonFish('#3f8fd2', '#2f6ea8'),
    cartoonFish('#f5c542', '#d9a520'),
    cartoonFish('#9b6bd3', '#7d4fb8'),
  ];
}

// --- uploads ---

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file);
  } catch {
    // Fallback for SVGs without an intrinsic size and formats createImageBitmap refuses.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

// Crop away the transparent margin so the fish fills its sprite.
function trim(c: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = c.getContext('2d');
  if (ctx === null) return c;
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  let minX = c.width;
  let minY = c.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if ((data[(y * c.width + x) * 4 + 3] ?? 0) > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return c; // fully transparent: nothing to crop
  const pad = 2;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(c.width - 1, maxX + pad);
  maxY = Math.min(c.height - 1, maxY + pad);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  if (w === c.width && h === c.height) return c;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d');
  if (outCtx === null) return c;
  outCtx.drawImage(c, minX, minY, w, h, 0, 0, w, h);
  return out;
}

export async function fileToSprite(file: File): Promise<HTMLCanvasElement> {
  const source = await loadBitmap(file);
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(source.width, source.height));
  const w = Math.max(1, Math.round(source.width * scale));
  const h = Math.max(1, Math.round(source.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx === null) throw new Error('Canvas 2D is not supported');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  if (source instanceof ImageBitmap) source.close();
  return trim(c);
}
