import { cupertinoFaithful } from '@helico-tech/design-cupertino';
import '@helico-tech/design-cupertino/styles.css';
import { DesignProvider } from '@helico-tech/ui';
import '@helico-tech/ui/structure.css';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { PageCase, Rect, Shown, Stage } from '../src/capture.ts';
import { cases } from './cases';

const container = document.getElementById('app');
if (!container) throw new Error('index.html has no #app');
const root = createRoot(container);

function StageView({ stage }: { stage: Stage }): React.ReactElement {
  const current = cases.find(({ native }) => native === stage.native);
  if (!current) throw new Error(`No case "${stage.native}"`);
  return (
    <DesignProvider
      design={cupertinoFaithful}
      scheme={stage.scheme}
      data-stage={stage.key}
      style={{
        position: 'absolute',
        left: stage.left,
        top: stage.top,
        inlineSize: stage.width,
        blockSize: stage.height,
        overflow: 'hidden',
        background: stage.background,
      }}
    >
      <div style={{ position: 'absolute', left: stage.x, top: stage.y, display: 'flex' }}>{current.element}</div>
    </DesignProvider>
  );
}

function rectIn(stage: DOMRect, element: Element): Rect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x - stage.x, y: y - stage.y, w: width, h: height };
}

/** Puts every case at its place on one page, so that one picture shows all of them. */
async function show(stages: readonly Stage[]): Promise<Shown[]> {
  flushSync(() => root.render(stages.map((stage) => <StageView key={stage.key} stage={stage} />)));
  await document.fonts.ready;
  return stages.map((stage) => {
    const element = document.querySelector(`[data-stage="${stage.key}"]`);
    const current = cases.find(({ native }) => native === stage.native);
    if (!element || !current) throw new Error(`"${stage.key}" is not on the page`);
    // The provider takes the state of the window from the app frame, which these cases do not have.
    if (current.windowState) element.setAttribute('data-window', current.windowState);
    const box = element.getBoundingClientRect();
    const masked = current.mask ? [...element.querySelectorAll(current.mask)] : [];
    const masks = masked.map((part) => rectIn(box, part));
    // A forced focus shows no caret, the capture has one before the first letter.
    if (current.caret) {
      for (const input of element.querySelectorAll('input')) {
        const { x, y, h } = rectIn(box, input);
        masks.push({ x: x - 1.5, y: y - 1, w: 3.5, h: h + 2 });
      }
    }
    return { key: stage.key, masks };
  });
}

declare global {
  // oxlint-disable-next-line no-var -- The only way to type a global.
  var fidelity: { cases: PageCase[]; show: typeof show };
}

globalThis.fidelity = {
  cases: cases.map(({ native, component, origin, placeLike, flaw, face }) => ({
    native,
    component,
    origin,
    placeLike,
    flaw,
    face,
  })),
  show,
};
