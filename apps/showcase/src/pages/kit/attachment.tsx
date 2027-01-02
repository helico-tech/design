import { Attachment, AttachmentGroup } from '@helico-tech/ui';
import { harbourAfter } from '../../data/file-demo';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => {};

export default function AttachmentKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Uploads"
        rows={['row', 'tile', 'chip']}
        columns={['ready', 'waiting', 'uploading', 'processing', 'failed']}
      >
        {(layout, status) => (
          <Specimen width={240}>
            <Attachment
              name="An exceptionally long file name for the harbour photograph.png"
              size={32000}
              src={status === 'ready' ? harbourAfter.src : undefined}
              layout={layout}
              status={status}
              progress={status === 'uploading' ? 45 : null}
              onRemove={nothing}
              onRetry={nothing}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="States">
        <AttachmentGroup aria-label="Files">
          <Attachment name="Selected.pdf" selected onRemove={nothing} />
          <Attachment name="Warning.txt" tone="warning" data-look="hover" />
          <Attachment name="Cancelled.xlsx" tone="danger" struck="Cancelled" data-look="focus" />
        </AttachmentGroup>
      </Panel>
    </>
  );
}
