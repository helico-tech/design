import { Dropzone } from '@helico-tech/ui';
import * as React from 'react';
import { Scene } from '../../kit/scene';
import { ForceLook, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

export default function DropzoneKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Drop area"
        rows={['md', 'xs', 'sm', 'lg']}
        columns={['rest', 'hover', 'focus', 'disabled', 'invalid', 'target']}
      >
        {(size, state) => (
          <Specimen width={240}>
            <ForceLook look={state === 'target' ? 'inside' : 'rest'} slot="dropzone">
              <ForceLook look={lookOf(state) ?? 'rest'} slot="button">
                <Dropzone
                  size={size}
                  accept="image/*"
                  tabIndex={size === 'md' && state === 'rest' ? 0 : undefined}
                  data-look={state === 'target' ? 'target' : lookOf(state)}
                  disabled={state === 'disabled'}
                  invalid={state === 'invalid'}
                />
              </ForceLook>
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Page target">
        <Scene id="dropzone/page" height={240} />
      </Panel>
    </>
  );
}

function PageTarget(): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const zone = ref.current;
    if (!zone) return;
    const frame = requestAnimationFrame(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['A report'], 'report.txt', { type: 'text/plain' }));
      zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
      zone.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <Dropzone ref={ref} scope="page" accept="image/*" />;
}

export const scenes = { page: PageTarget };
