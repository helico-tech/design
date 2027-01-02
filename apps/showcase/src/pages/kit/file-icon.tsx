import { FileIcon } from '@helico-tech/ui';
import { Matrix, Specimen } from '../../kit/matrix';

export default function FileIconKit(): React.ReactElement {
  return (
    <Matrix
      title="File kinds"
      rows={['unknown', 'folder', 'picture', 'sound', 'video', 'text', 'table', 'slides', 'code', 'archive', 'font']}
      columns={['md', 'xs', 'sm', 'lg', 'xl']}
    >
      {(kind, size) => (
        <Specimen>
          <FileIcon kind={kind} size={size} />
        </Specimen>
      )}
    </Matrix>
  );
}
