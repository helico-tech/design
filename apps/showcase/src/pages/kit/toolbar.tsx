import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from '@helico-tech/ui';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Printer, Trash2 } from 'lucide-react';
import { lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

export default function ToolbarKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Display and size" rows={['xs', 'sm', 'md', 'lg']} columns={['icon', 'primaryLabel', 'label']}>
        {(size, display) => (
          <Toolbar label={`Text, ${size} ${display}`} size={size} display={display}>
            <ToolbarGroup label="Style">
              <ToolbarButton icon={<Bold />} shortcut="⌘B" pressed>
                Bold
              </ToolbarButton>
              <ToolbarButton icon={<Italic />} shortcut="⌘I" pressed={false}>
                Italic
              </ToolbarButton>
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarGroup label="Alignment">
              <ToolbarButton icon={<AlignLeft />}>Left</ToolbarButton>
              <ToolbarButton icon={<AlignCenter />}>Centre</ToolbarButton>
              <ToolbarButton icon={<AlignRight />}>Right</ToolbarButton>
            </ToolbarGroup>
            <ToolbarButton icon={<Printer />} primary>
              Print
            </ToolbarButton>
          </Toolbar>
        )}
      </Matrix>
      <Matrix
        title="States of a button"
        note="With primaryLabel only the main action shows its name."
        rows={['icon', 'primaryLabel', 'label']}
        columns={[...looks, 'pressed', 'disabled', 'loading', 'primary', 'danger']}
      >
        {(display, state) => (
          <Toolbar label={`${display} ${state}`} display={display}>
            <ToolbarButton
              icon={state === 'danger' ? <Trash2 /> : <Printer />}
              data-look={lookOf(state)}
              pressed={state === 'pressed' ? true : undefined}
              disabled={state === 'disabled'}
              loading={state === 'loading'}
              primary={state === 'primary'}
              tone={state === 'danger' ? 'danger' : undefined}
            >
              {state === 'danger' ? 'Delete' : 'Print'}
            </ToolbarButton>
          </Toolbar>
        )}
      </Matrix>
      <Panel title="Little room" note="What does not fit is in the menu at the end. The main action goes last.">
        {([480, 240, 160] as const).map((width) => (
          <Specimen key={width} width={width}>
            <Toolbar label={`Crossing, ${width} px`} display="label">
              <ToolbarButton icon={<Printer />}>Print</ToolbarButton>
              <ToolbarButton icon={<Trash2 />} tone="danger">
                Cancel crossing
              </ToolbarButton>
              <ToolbarSeparator />
              <ToolbarButton primary>Add crossing</ToolbarButton>
            </Toolbar>
          </Specimen>
        ))}
      </Panel>
    </>
  );
}
