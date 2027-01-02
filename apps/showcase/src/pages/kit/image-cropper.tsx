import { ImageCropper } from '@helico-tech/ui';
import { harbourAfter } from '../../data/file-demo';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => {};

export default function ImageCropperKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Crop frames"
        rows={['free', 'square', 'circle']}
        columns={['rest', 'focus', 'dragging', 'loading']}
      >
        {(shape, state) => (
          <Specimen width={320}>
            <ForceLook look={state} slot="crop-frame image-cropper">
              <ImageCropper
                shape={shape}
                src={harbourAfter.src}
                alt={harbourAfter.alt}
                onCrop={nothing}
                zoom={1.35}
                data-look={state}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Image unavailable">
        {/* The HTML loads successfully but cannot be decoded as an image. */}
        <ImageCropper src="/index.html" onCrop={nothing} />
      </Panel>
    </>
  );
}
