// The little UI: a drop zone for fish drawings, a file picker, and toasts.

import type { Tank } from './tank';
import { fileToSprite } from './sprites';

export function setupUi(tank: Tank, app: HTMLElement): void {
  const panel = document.createElement('div');
  panel.style.cssText = [
    'position:fixed',
    'top:0',
    'left:0',
    'z-index:10',
    'padding:0.9rem 1.1rem',
    'font:14px/1.45 system-ui,sans-serif',
    'color:#f6ecd6',
    'text-shadow:0 1px 2px rgba(0,0,0,0.35)',
    'user-select:none',
  ].join(';');

  const title = document.createElement('h1');
  title.textContent = 'Living fishtank';
  title.style.cssText = 'margin:0 0 0.25rem;font-size:1.05rem;';

  const hint = document.createElement('p');
  hint.textContent = 'Drop a drawing of a fish anywhere, or';
  hint.style.cssText = 'margin:0;';

  const pick = document.createElement('button');
  pick.textContent = 'choose a file';
  pick.style.cssText = [
    'margin-left:0.3rem',
    'padding:0.2rem 0.6rem',
    'border:none',
    'border-radius:0.4rem',
    'background:#b8232f',
    'color:#f6ecd6',
    'font:600 0.8rem system-ui,sans-serif',
    'cursor:pointer',
  ].join(';');

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.style.display = 'none';

  const counter = document.createElement('p');
  counter.style.cssText = 'margin:0.5rem 0 0;font-size:0.8rem;opacity:0.85;';

  panel.append(title, hint, pick, input, counter);
  app.appendChild(panel);

  const refresh = (): void => {
    const n = tank.count;
    counter.textContent = n === 1 ? '1 fish in the tank' : `${n} fish in the tank`;
  };
  refresh();

  let toastTimer = 0;
  const toastEl = document.createElement('div');
  toastEl.style.cssText = [
    'position:fixed',
    'bottom:1.2rem',
    'left:50%',
    'transform:translateX(-50%)',
    'z-index:30',
    'padding:0.5rem 1rem',
    'border-radius:0.6rem',
    'background:rgba(15,59,45,0.92)',
    'color:#f6ecd6',
    'font:500 0.9rem system-ui,sans-serif',
    'opacity:0',
    'transition:opacity 0.25s',
    'pointer-events:none',
  ].join(';');
  app.appendChild(toastEl);
  const toast = (msg: string): void => {
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.style.opacity = '0';
    }, 2200);
  };

  const addFiles = async (files: FileList | File[]): Promise<void> => {
    let added = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const sprite = await fileToSprite(file);
        tank.addFish(sprite);
        added++;
      } catch {
        toast(`Could not read ${file.name}`);
      }
    }
    if (added > 0) {
      refresh();
      toast(added === 1 ? 'A new fish joined the tank' : `${added} new fish joined the tank`);
    }
  };

  pick.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    if (input.files !== null) void addFiles(input.files);
    input.value = '';
  });

  // Drag & drop over the whole window.
  const overlay = document.createElement('div');
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:20',
    'display:none',
    'align-items:center',
    'justify-content:center',
    'background:rgba(8,40,60,0.55)',
    'border:4px dashed rgba(246,236,214,0.8)',
    'font:600 1.4rem system-ui,sans-serif',
    'color:#f6ecd6',
    'pointer-events:none',
  ].join(';');
  overlay.textContent = 'Drop to release into the tank';
  app.appendChild(overlay);

  let depth = 0;
  window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer === null || !e.dataTransfer.types.includes('Files')) return;
    depth++;
    overlay.style.display = 'flex';
  });
  window.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (depth === 0) overlay.style.display = 'none';
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    overlay.style.display = 'none';
    if (e.dataTransfer !== null && e.dataTransfer.files.length > 0) {
      void addFiles(e.dataTransfer.files);
    }
  });
}
