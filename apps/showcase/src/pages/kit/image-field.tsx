import { ImageField } from '@helico-tech/ui';
import * as React from 'react';
import { harbourBefore } from '../../data/file-demo';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

export default function ImageFieldKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Image fields"
        rows={['square', 'circle', 'wide']}
        columns={['empty', 'filled', 'focus', 'target', 'hover', 'disabled', 'invalid', 'loading']}
      >
        {(shape, state) => (
          <Specimen width={240}>
            <ForceLook
              look={state === 'target' ? 'inside' : state}
              slot={state === 'target' ? 'dropzone' : 'button'}
              only={0}
            >
              <ImageField
                shape={shape}
                alt={harbourBefore.alt}
                defaultValue={state === 'empty' ? null : harbourBefore.src}
                disabled={state === 'disabled'}
                invalid={state === 'invalid'}
                loading={state === 'loading'}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Crop">
        <Scene id="image-field/crop" height={640} />
      </Panel>
    </>
  );
}

function CropScene(): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[data-slot="image-field-actions"] button')?.click();
  }, []);
  return <ImageField ref={ref} crop={{ shape: 'circle' }} defaultValue={harbourBefore.src} shape="circle" />;
}

export const scenes = { crop: CropScene };
