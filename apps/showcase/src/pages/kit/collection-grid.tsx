import {
  Button,
  EmptyState,
  FileIcon,
  IconButton,
  type IdSet,
  Menu,
  MenuItem,
  only,
  Slider,
  Stack,
} from '@helico-tech/ui';
import { CollectionGrid, type CollectionGridProps } from '@helico-tech/ui/list';
import { Ellipsis } from 'lucide-react';
import * as React from 'react';
import { harbourAfter, harbourBefore } from '../../data/file-demo';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

interface Drawing {
  id: string;
  name: string;
  size: string;
  picture?: typeof harbourBefore;
  year: string;
}
const files = [
  { title: 'Quay plan', extension: 'pdf' },
  { title: 'Harbour before', extension: 'svg', picture: harbourBefore },
  { title: 'Harbour after', extension: 'svg', picture: harbourAfter },
  { title: 'Loading list for the train of Monday morning', extension: 'csv' },
];
const makeDrawings = (count: number): Drawing[] =>
  Array.from({ length: count }, (_, index) => {
    const { title, extension, picture } = files[index % files.length]!;
    return {
      id: `d${index}`,
      name: `${title} ${index + 1}.${extension}`,
      size: `${((index * 37) % 90) + 2} kB`,
      picture,
      year: index < 5 ? '2026' : '2025',
    };
  });
const many = makeDrawings(10_000);
const few = many.slice(0, 4);
const layouts = ['icons', 'tiles', 'edge'] as const;
const nameWithoutEnd = (name: string): readonly [number, number] => [0, name.lastIndexOf('.')];

function Drawings({ itemSize = 96, ...props }: Partial<CollectionGridProps<Drawing>>): React.ReactElement {
  const iconSize = itemSize < 96 ? 'md' : itemSize < 160 ? 'lg' : 'xl';
  return (
    <CollectionGrid<Drawing>
      label="Drawings"
      items={few}
      getKey={({ id }) => id}
      getName={({ name }) => name}
      renderItem={({ name, picture, size }) => ({
        media: picture ? (
          <img src={picture.src} alt={picture.alt} />
        ) : (
          <FileIcon name={name} size={iconSize} decorative />
        ),
        description: size,
        actions: (
          <Menu trigger={<IconButton label={`More actions for ${name}`} icon={<Ellipsis />} />}>
            <MenuItem>Download</MenuItem>
          </Menu>
        ),
      })}
      itemSize={itemSize}
      {...props}
    />
  );
}

function Library(): React.ReactElement {
  const [items, setItems] = React.useState(many);
  const [itemSize, setItemSize] = React.useState(112);
  const [selection, setSelection] = React.useState<IdSet>(only('d1', 'd2'));
  return (
    <Stack gap="sm">
      <Slider aria-label="Size of the pictures" min={72} max={240} value={itemSize} onValueChange={setItemSize} />
      <Specimen width={720} height={420}>
        <Drawings
          items={items}
          itemSize={itemSize}
          fill
          selectionMode="multiple"
          selection={selection}
          onSelectionChange={setSelection}
          onOpen={() => {}}
          rename={{
            onCommit: ({ id }, name) =>
              setItems(items.map((one) => (one.id === id ? Object.assign({}, one, { name }) : one))),
            validate: (_, name) => (name.trim() === '' ? 'A file needs a name' : null),
            selectRange: nameWithoutEnd,
          }}
        />
      </Specimen>
    </Stack>
  );
}

export default function CollectionGridKit(): React.ReactElement {
  return (
    <>
      <Panel
        title="Real use"
        note="10,000 files. The menu of a file shows while you are at it. Draw a box from anywhere, also past the edge. F2 gives a file another name."
      >
        <Library />
      </Panel>
      <Matrix title="States" rows={layouts} columns={['rest', 'hover', 'active', 'focus', 'disabled']}>
        {(layout, state) => (
          <Specimen width={240}>
            <ForceLook slot="collection-grid-item" look={state} only={1}>
              <Drawings layout={layout} selectionMode="multiple" isDisabled={() => state === 'disabled'} />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Chosen" rows={layouts} columns={['rest', 'hover', 'focus', 'boxes']}>
        {(layout, state) => (
          <Specimen width={240}>
            <ForceLook slot="collection-grid-item" look={state} only={1}>
              <Drawings
                layout={layout}
                selectionMode="multiple"
                boxes={state === 'boxes'}
                defaultSelection={only('d1', 'd2')}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Groups">
        <Specimen width={480}>
          <Drawings items={many.slice(0, 9)} layout="tiles" groups={{ of: ({ year }) => year }} />
        </Specimen>
      </Panel>
      <Panel title="A new name, and a box that people draw">
        <Specimen width={320}>
          <DrawnBox />
        </Specimen>
        <Scene id="collection-grid/renaming" height={240} />
      </Panel>
      <Panel title="More to come">
        <Specimen width={320}>
          <Drawings more="ready" total={40} />
        </Specimen>
        <Specimen width={320}>
          <Drawings more="loading" total={40} />
        </Specimen>
        <Specimen width={320}>
          <Drawings more="failed" total={40} />
        </Specimen>
      </Panel>
      <Panel title="Nothing in it">
        <Specimen width={320}>
          <Drawings items={[]} loading />
        </Specimen>
        <Specimen width={320}>
          <Drawings items={[]} empty={<EmptyState title="No drawings" actions={<Button>Upload</Button>} />} />
        </Specimen>
      </Panel>
    </>
  );
}

/** The box is there only while a button is down, so the page holds one. */
function DrawnBox(): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const box = document.createElement('div');
    box.setAttribute('data-slot', 'collection-grid-box');
    Object.assign(box.style, { left: '20px', top: '20px', width: '150px', height: '60px' });
    ref.current?.append(box);
    return () => box.remove();
  }, []);
  return <Drawings ref={ref} selectionMode="multiple" defaultSelection={only('d0', 'd1')} />;
}

export const scenes = {
  renaming: () => (
    <Specimen width={320}>
      <ForceLook slot="field-frame text-field-input" look="focus">
        <Drawings renaming="d1" rename={{ onCommit: () => {}, selectRange: nameWithoutEnd }} />
      </ForceLook>
    </Specimen>
  ),
};
