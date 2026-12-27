import { Button, ButtonGroup, ButtonGroupText, IconButton } from '@helico-tech/ui';
import { AlignCenter, AlignLeft, AlignRight, Minus, Plus } from 'lucide-react';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

export default function ButtonGroupKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <ButtonGroup label="Zoom">
          <IconButton variant="secondary" label="Smaller" icon={<Minus />} />
          <ButtonGroupText>100%</ButtonGroupText>
          <IconButton variant="secondary" label="Larger" icon={<Plus />} />
        </ButtonGroup>
      </Panel>
      <Matrix title="Orientation" rows={['attached', 'apart']} columns={['horizontal', 'vertical']}>
        {(row, orientation) => (
          <ButtonGroup label={`${row} ${orientation}`} orientation={orientation} attached={row === 'attached'}>
            <Button>Earlier</Button>
            <Button>Today</Button>
            <Button disabled>Later</Button>
          </ButtonGroup>
        )}
      </Matrix>
      <Panel title="No room">
        {[true, false].map((attached) => (
          <Specimen key={String(attached)} width={320} lang="de">
            <ButtonGroup label="Überfahrt" attached={attached}>
              <Button>Früher abfahren</Button>
              <Button>Überfahrt stornieren</Button>
              <Button>Drucken</Button>
            </ButtonGroup>
          </Specimen>
        ))}
      </Panel>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['words', 'icons']}>
        {(size, kind) => (
          <ButtonGroup label={`${size} ${kind}`}>
            {kind === 'words' ? (
              <>
                <Button size={size}>Print</Button>
                <Button size={size}>Send</Button>
              </>
            ) : (
              <>
                <IconButton size={size} variant="secondary" label="Left" icon={<AlignLeft />} />
                <IconButton size={size} variant="secondary" label="Middle" icon={<AlignCenter />} />
                <IconButton size={size} variant="secondary" label="Right" icon={<AlignRight />} />
              </>
            )}
          </ButtonGroup>
        )}
      </Matrix>
    </>
  );
}
