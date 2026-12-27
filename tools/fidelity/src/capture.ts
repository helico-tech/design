import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import react from '@vitejs/plugin-react';
import { type Browser, type Page, webkit } from 'playwright';
import { PNG } from 'pngjs';
import { createServer, defaultClientConditions, type ViteDevServer } from 'vite';
import { baseUiParts } from '../../design-build/src/base-ui.ts';
import { toLab } from './color.ts';
import { measureFace, part, type Rect } from './face.ts';
import { type Reference, readReference, root, type Scheme, schemes } from './references.ts';
import type { Image } from './score.ts';

export type { Rect } from './face.ts';

export interface PageCase {
  native: string;
  component: string;
  origin?: { x: number; y: number };
  placeLike?: string;
  flaw?: string;
  face?: Rect;
}

/** One case at one place of the page. CSS px. */
export interface Stage {
  key: string;
  native: string;
  scheme: Scheme;
  background: string;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the control starts in its stage. */
  x: number;
  y: number;
}

export interface Shown {
  key: string;
  masks: Rect[];
}

export interface Shot {
  key: string;
  scheme: Scheme;
  case: PageCase;
  native: Reference;
  ours: Image;
  /** Device pixels. */
  masks: Rect[];
  /** Device pixels. */
  face?: Rect | undefined;
}

/** What AppKit paints behind the controls in the captures: NSColor.windowBackgroundColor. */
const ground = { light: '#ececec', dark: '#323232' } as const;
const scale = 2;
const pageWidth = 1500;

function crop(from: Image, stage: Stage): Image {
  const width = stage.width * scale;
  const height = stage.height * scale;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const start = ((stage.top * scale + y) * from.width + stage.left * scale) * 4;
    data.set(from.data.subarray(start, start + width * 4), y * width * 4);
  }
  return { data, width, height };
}

const inDevicePixels = (face: Rect | undefined): Rect | undefined =>
  face && { x: face.x * scale, y: face.y * scale, w: face.w * scale, h: face.h * scale };

/** With `inside`, the place is counted from there. Both pictures have the same one, so the way between them is right. */
function faceOf({ data, width, height }: Image, inside: Rect | undefined): Rect {
  const lab = toLab(data);
  return inside ? measureFace(...part(lab, width, height, inside)) : measureFace(lab, width, height);
}

const alike = (stage: Stage, native = stage.native): Stage => ({ ...stage, native });
const at = (stage: Stage, x: number, y: number): Stage => ({ ...stage, x, y });
/** The way between two places in CSS pixels, by whole device pixels. */
const move = (from: number, to: number): number => Math.round(to - from) / scale;

/** On a Mac, WebKit sometimes never opens its first page, and Playwright waits for that without a limit. */
async function openPage(tries = 3): Promise<{ browser: Browser; page: Page }> {
  const browser = await webkit.launch();
  const opened = browser.newPage({
    deviceScaleFactor: scale,
    reducedMotion: 'reduce',
    viewport: { width: pageWidth, height: 1000 },
  });
  const page = await Promise.race([opened.catch(() => undefined), setTimeout(10_000, undefined, { ref: false })]);
  if (page) return { browser, page };
  await browser.close();
  if (tries <= 1) throw new Error('WebKit did not open a page.');
  return openPage(tries - 1);
}

export class Camera {
  readonly cases: readonly PageCase[];
  readonly page: Page;
  readonly #browser: Browser;
  readonly #server: ViteDevServer;

  private constructor(server: ViteDevServer, browser: Browser, page: Page, cases: readonly PageCase[]) {
    this.#server = server;
    this.#browser = browser;
    this.page = page;
    this.cases = cases;
  }

  /** WebKit, because it draws text with the same system code as AppKit. Chromium cannot come closer than its glyphs. */
  static async open(): Promise<Camera> {
    const server = await createServer({
      configFile: false,
      root: path.join(root, 'tools/fidelity/page'),
      cacheDir: path.join(root, 'tools/fidelity/node_modules/.vite'),
      logLevel: 'warn',
      plugins: [react()],
      // The page has no way to reload, so it would wait for ever.
      optimizeDeps: { include: [...baseUiParts] },
      resolve: { conditions: ['@helico-tech/source', ...defaultClientConditions], dedupe: ['react', 'react-dom'] },
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, fs: { allow: [root] } },
    });
    await server.listen();
    const address = server.httpServer?.address();
    if (!address || typeof address === 'string') throw new Error('The page server gave no port.');
    const { browser, page } = await openPage();
    page.on('pageerror', (error) => console.error(`The page: ${error.message}`));
    await page.goto(`http://127.0.0.1:${address.port}/`);
    await page.waitForFunction(() => 'fidelity' in globalThis);
    const cases = await page.evaluate(() => globalThis.fidelity.cases);
    return new Camera(server, browser, page, cases);
  }

  async close(): Promise<void> {
    await this.#browser.close();
    await this.#server.close();
  }

  async #photograph(stages: readonly Stage[]): Promise<{ shown: Shown[]; images: Image[] }> {
    const shown = await this.page.evaluate(async (list) => globalThis.fidelity.show(list), stages);
    const height = Math.max(...stages.map((stage) => stage.top + stage.height));
    const png = PNG.sync.read(
      await this.page.screenshot({
        clip: { x: 0, y: 0, width: pageWidth, height },
        fullPage: true,
        animations: 'disabled',
      }),
    );
    return { shown, images: stages.map((stage) => crop(png, stage)) };
  }

  /**
   * One picture of all cases, cut into pieces. A capture has its control at any place, so the face of ours is first
   * put where the native one is, by whole pixels. Everything else has to be right by itself.
   */
  async shoot(cases: readonly PageCase[], only: readonly Scheme[] = schemes): Promise<Shot[]> {
    const wanted = only.flatMap((scheme) =>
      cases.map((item) => ({ item, scheme, native: readReference(item.native, scheme) })),
    );
    let [left, top, row] = [0, 0, 0];
    const stages = wanted.map(({ item, scheme, native }): Stage => {
      const width = native.width / scale;
      const height = native.height / scale;
      if (left + width > pageWidth) [left, top, row] = [0, top + row, 0];
      const { x, y } = item.origin ?? { x: 20, y: 20 };
      const stage = {
        key: `${scheme}/${item.native}`,
        native: item.native,
        scheme,
        background: ground[scheme],
        left,
        top,
        width,
        height,
        x,
        y,
      };
      left += width;
      row = Math.max(row, height);
      return stage;
    });
    // A focus ring hides where the face starts, so such a case goes where the same control without a ring goes.
    const plain = stages.map((stage, index) => alike(stage, wanted[index]?.item.placeLike));
    const first = await this.#photograph(plain);
    const placed = stages.map((stage, index): Stage => {
      const image = first.images[index];
      if (!image || wanted[index]?.item.origin) return stage;
      const inside = inDevicePixels(wanted[index]?.item.face);
      const theirs = faceOf(readReference(plain[index]?.native ?? stage.native, stage.scheme), inside);
      const ours = faceOf(image, inside);
      return at(stage, stage.x + move(ours.x, theirs.x), stage.y + move(ours.y, theirs.y));
    });
    const { shown, images } = await this.#photograph(placed);
    return wanted.map(({ item, scheme, native }, index) => ({
      key: `${scheme}/${item.native}`,
      scheme,
      case: item,
      native,
      ours: images[index] as Image,
      // One CSS pixel wider, for the soft edge of the drawing.
      masks: (shown[index]?.masks ?? []).map(({ x, y, w, h }) => ({
        x: (x - 1) * scale,
        y: (y - 1) * scale,
        w: (w + 2) * scale,
        h: (h + 2) * scale,
      })),
      face: inDevicePixels(item.face),
    }));
  }
}
