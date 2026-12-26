import type { Page } from 'playwright';
import { PNG } from 'pngjs';
import type { Shot } from './capture.ts';
import type { Image, Score } from './score.ts';

/** Empty ground around a control in the captures, less what a focus ring and a shadow need. Device px. */
const margin = 26;

function picture({ data, width, height }: Image): string {
  const w = width - 2 * margin;
  const h = height - 2 * margin;
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    const start = ((y + margin) * width + margin) * 4;
    png.data.set(data.subarray(start, start + w * 4), y * w * 4);
  }
  return `data:image/png;base64,${PNG.sync.write(png).toString('base64')}`;
}

/** Black is equal, and every step of colour counts eight times. A masked part is green. */
function difference({ native, ours, masks }: Shot): Image {
  const data = new Uint8Array(native.data.length).fill(255);
  for (let i = 0; i < data.length; i++) {
    if (i % 4 !== 3) data[i] = Math.min(255, Math.abs((native.data[i] ?? 0) - (ours.data[i] ?? 0)) * 8);
  }
  for (const { x, y, w, h } of masks) {
    for (let row = Math.floor(y); row < y + h; row++) {
      for (let column = Math.floor(x); column < x + w; column++) {
        data.set([0, 90, 60], (row * native.width + column) * 4);
      }
    }
  }
  return { ...native, data };
}

/** Native, ours and the difference of each case, enlarged without smoothing. */
export async function writeSheet(page: Page, file: string, rows: readonly (Shot & { result: Score })[]): Promise<void> {
  const widest = Math.max(...rows.map(({ native }) => native.width)) - 2 * margin;
  const zoom = Math.max(2, Math.min(4, Math.floor(660 / widest)));
  const cells = rows.map((shot) => {
    const { score, errors, native, ours } = shot.result;
    const width = (shot.native.width - 2 * margin) * zoom;
    const numbers = Object.entries(errors).map(([axis, value]) => `${axis} ${value.toFixed(2)}`);
    return `<p><b>${score.toFixed(1)}</b> ${shot.key}<br>${numbers.join(' · ')}<br>native ${native}<br>ours ${ours}${shot.case.flaw ? `<br><i>Flaw in the capture: ${shot.case.flaw}</i>` : ''}</p>
      ${[shot.native, shot.ours, difference(shot)].map((image) => `<img width="${width}" src="${picture(image)}">`).join('')}`;
  });
  await page.setContent(`<!doctype html><style>
      body { display: grid; grid-template-columns: 300px repeat(3, ${widest * zoom}px); gap: 6px 10px; margin: 0;
        padding: 14px; inline-size: max-content; background: #8a8f98; color: #fff; font: 12px/1.45 ui-monospace, monospace; }
      img { image-rendering: pixelated; } p { margin: 0; overflow-wrap: anywhere; } b { font-size: 20px; }
    </style><span></span><b>native</b><b>ours</b><b>difference x8</b>${cells.join('')}`);
  await page.locator('body').screenshot({ path: file, scale: 'css' });
}
