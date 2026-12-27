import { BulkActionBar, everything, only, ToolbarButton } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const placements = ['floating', 'inline'] as const;

export default function BulkActionBarKit(): React.ReactElement {
  return (
    <>
      {placements.map((placement) => (
        <Panel key={placement} title={placement}>
          <Specimen width={720}>
            <BulkActionBar
              placement={placement}
              selection={placement === 'floating' ? only('1', '2', '3') : everything}
              total={5000}
              elsewhere={placement === 'floating' ? 1 : 0}
              onClear={nothing}
              onSelectAll={nothing}
            >
              <ToolbarButton onClick={nothing}>Send invoice</ToolbarButton>
              <ToolbarButton onClick={nothing}>Block</ToolbarButton>
            </BulkActionBar>
          </Specimen>
        </Panel>
      ))}
      <Panel title="A danger, and actions without room" note="What does not fit is in the menu.">
        <Specimen width={480}>
          <BulkActionBar selection={only('1')} total={5000} onClear={nothing} onSelectAll={nothing}>
            <ToolbarButton onClick={nothing}>Send invoice</ToolbarButton>
            <ToolbarButton onClick={nothing}>Change terms</ToolbarButton>
            <ToolbarButton onClick={nothing}>Move to another terminal</ToolbarButton>
            <ToolbarButton tone="danger" onClick={nothing}>
              Delete
            </ToolbarButton>
          </BulkActionBar>
        </Specimen>
      </Panel>
      <Panel title="On a phone">
        <Specimen width={320}>
          <BulkActionBar selection={only('1', '2')} total={5000} elsewhere={2} onClear={nothing} onSelectAll={nothing}>
            <ToolbarButton onClick={nothing}>Send invoice</ToolbarButton>
            <ToolbarButton onClick={nothing}>Block</ToolbarButton>
          </BulkActionBar>
        </Specimen>
      </Panel>
    </>
  );
}
