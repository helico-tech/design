import { Button, type ChoiceOption, Select, Stack, ToggleGroup } from '@helico-tech/ui';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Underline } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const letters: ChoiceOption[] = [
  { value: 'bold', label: 'Bold', icon: <Bold /> },
  { value: 'italic', label: 'Italic', icon: <Italic /> },
  { value: 'underline', label: 'Underline', icon: <Underline /> },
];
const alignment: ChoiceOption[] = [
  { value: 'left', label: 'Left', icon: <AlignLeft /> },
  { value: 'centre', label: 'Centre', icon: <AlignCenter /> },
  { value: 'right', label: 'Right', icon: <AlignRight /> },
];
const layers: ChoiceOption[] = [
  { value: 'tide', label: 'Tide' },
  { value: 'wind', label: 'Wind' },
  { value: 'ice', label: 'Ice' },
  { value: 'traffic', label: 'Traffic' },
];
const berths: ChoiceOption[] = [
  { value: '1', label: 'Berth 1' },
  { value: '2', label: 'Berth 2' },
  { value: '3', label: 'Berth 3' },
];
const days: ChoiceOption[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const oneClosed = berths.map(({ value, label }) => ({ value, label, disabled: value === '2' }));
const sizes = ['xs', 'sm', 'md', 'lg'] as const;
const variants = ['secondary', 'ghost'] as const;

export default function ToggleGroupKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Icons" note="Several can be on, or none." rows={sizes} columns={variants}>
        {(size, variant) => (
          <ToggleGroup
            label={`Style, ${size} ${variant}`}
            items={letters}
            multiple
            defaultValue={['bold', 'italic']}
            size={size}
            variant={variant}
          />
        )}
      </Matrix>
      <Matrix title="Words" rows={sizes} columns={variants}>
        {(size, variant) => (
          <ToggleGroup
            label={`Layers of the map, ${size} ${variant}`}
            items={layers}
            multiple
            defaultValue={['tide', 'ice']}
            size={size}
            variant={variant}
          />
        )}
      </Matrix>
      <Matrix title="Icons with their names" note="Only one can be on." rows={['md', 'lg']} columns={variants}>
        {(size, variant) => (
          <ToggleGroup
            label={`Alignment, ${size} ${variant}`}
            items={alignment}
            showLabels
            defaultValue={['centre']}
            size={size}
            variant={variant}
          />
        )}
      </Matrix>
      <Matrix
        title="States"
        rows={['secondary', 'secondary, on', 'ghost', 'ghost, on']}
        columns={[...looks, 'one disabled', 'disabled']}
      >
        {(kind, state) => (
          <ForceLook look={state} slot="toggle" only={1}>
            <ToggleGroup
              label={`Berths, ${kind} ${state}`}
              items={state === 'one disabled' ? oneClosed : berths}
              defaultValue={[kind.endsWith('on') ? '2' : '1']}
              disabled={state === 'disabled'}
              variant={kind.startsWith('ghost') ? 'ghost' : 'secondary'}
            />
          </ForceLook>
        )}
      </Matrix>
      <Panel
        title="In a list, and with little room"
        note="As wide as its buttons. Without room for them the words give way."
      >
        <Specimen width={320}>
          <Stack>
            <ToggleGroup label="Style" items={letters} multiple defaultValue={['bold']} />
            <ToggleGroup label="Days" items={days} multiple defaultValue={['monday', 'friday']} />
            <ToggleGroup label="Open on" items={days} multiple defaultValue={['tuesday']} variant="ghost" />
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Beside other controls">
        {sizes.map((size) => (
          <Stack key={size} direction="row" align="center" gap="sm">
            <Button size={size}>Print list</Button>
            <ToggleGroup label={`Layers, ${size}`} items={layers} multiple defaultValue={['wind']} size={size} />
            <ToggleGroup label={`Letters, ${size}`} items={letters} multiple defaultValue={['bold']} size={size} />
            <Select
              aria-label={`Port, ${size}`}
              items={[{ value: 'sundholm', label: 'Sundholm' }]}
              defaultValue="sundholm"
              size={size}
            />
          </Stack>
        ))}
      </Panel>
    </>
  );
}
