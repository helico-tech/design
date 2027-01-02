import { Attachment, AttachmentGroup } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => {};
const image =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 80%22%3E%3Cpath d=%22M0 75 40 15 100 75Z%22/%3E%3C/svg%3E';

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
              src={status === 'ready' ? image : undefined}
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
