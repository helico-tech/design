import { BulkActionBar, everything, only, ToolbarButton } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const placements = ['floating', 'inline'] as const;

/** Group A shows every slot, axis and state here. */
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
    </>
  );
}
