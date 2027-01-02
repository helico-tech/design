import { FileButton } from '@helico-tech/ui';
import { Matrix, Specimen, lookOf } from '../../kit/matrix';

export default function FileButtonKit(): React.ReactElement {
  return (
    <Matrix
      title="File chooser"
      rows={['Files', 'Folder']}
      columns={['rest', 'hover', 'active', 'focus', 'disabled', 'loading']}
    >
      {(kind, state) => (
        <Specimen>
          <FileButton
            folder={kind === 'Folder'}
            multiple
            data-look={lookOf(state)}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          >
            Choose {kind.toLowerCase()}
          </FileButton>
        </Specimen>
      )}
    </Matrix>
  );
}
