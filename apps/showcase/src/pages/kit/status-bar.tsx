import { Menu, MenuItem, StatusBar, StatusBarItem, StatusIcon } from '@helico-tech/ui';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;

export default function StatusBarKit(): React.ReactElement {
  const bar = (
    <StatusBar
      start={
        <>
          <StatusBarItem icon={<StatusIcon status="ok" />}>Connected</StatusBarItem>
          <StatusBarItem tone="warning">2 late</StatusBarItem>
          <StatusBarItem tone="danger">1 failed</StatusBarItem>
        </>
      }
      end={
        <>
          <StatusBarItem onClick={nothing}>214 customers</StatusBarItem>
          <Menu trigger={<StatusBarItem>English</StatusBarItem>}>
            <MenuItem>Deutsch</MenuItem>
          </Menu>
          <StatusBarItem onClick={nothing} disabled>
            No printer
          </StatusBarItem>
        </>
      }
    />
  );
  return (
    <>
      <Panel title="Facts and controls">
        <Specimen width={720}>{bar}</Specimen>
      </Panel>
      <Panel title="Too narrow for all of it">
        <Specimen width={320}>{bar}</Specimen>
      </Panel>
      <Matrix title="States of a control" rows={['neutral', 'warning', 'danger'] as const} columns={looks}>
        {(tone, look) => (
          <StatusBar
            start={
              <ForceLook look={look} slot="status-bar-item">
                <StatusBarItem tone={tone} onClick={nothing}>
                  2 late
                </StatusBarItem>
              </ForceLook>
            }
          />
        )}
      </Matrix>
    </>
  );
}
