import {
  Button,
  categoryNames,
  DesignProvider,
  Field,
  IconButton,
  Select,
  Stack,
  Text,
  TextField,
} from '@helico-tech/ui';
import { Bold } from 'lucide-react';
import { useAllStyles } from '../../designs';
import { Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';
import { useShowcase } from '../../settings';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

function Sample({ name }: { name: string }): React.ReactElement {
  return (
    <Stack>
      <Text variant="heading" render={<p />}>
        {name}
      </Text>
      <Stack direction="row" gap="sm" align="center">
        <Button variant="primary">Save</Button>
        <Button>Cancel</Button>
        <IconButton label="Bold" icon={<Bold />} pressed />
      </Stack>
      <Field label="Port">
        <Select items={ports} defaultValue="sundholm" />
      </Field>
      <Field label="Ship" description="As painted on the bow.">
        <TextField defaultValue="Meridiaan" />
      </Field>
    </Stack>
  );
}

export default function DesignRootKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Scheme and density inside each other"
        note="Each box is a scope. Open the lists: they keep the look of the box they belong to."
        rows={['light', 'dark']}
        columns={['compact', 'regular', 'relaxed']}
      >
        {(scheme, density) => (
          <DesignProvider scheme={scheme} density={density}>
            <Specimen width={240}>
              <Sample name={`${scheme}, ${density}`} />
            </Specimen>
          </DesignProvider>
        )}
      </Matrix>
      <Matrix title="Local accent" rows={categoryNames} columns={['light', 'dark']}>
        {(accent, scheme) => (
          <DesignProvider scheme={scheme} accent={accent}>
            <Specimen>
              <Stack direction="row" gap="sm" align="center">
                <Button variant="primary">{accent}</Button>
                <Text tone="accent">Text</Text>
              </Stack>
            </Specimen>
          </DesignProvider>
        )}
      </Matrix>
      <Panel title="A design in a design in a design" note="No style may leak, in either direction.">
        <Scene id="design-root/nested" height={1080} />
      </Panel>
    </>
  );
}

/** In a frame of its own, or everything else on the page has the CSS of all designs to go through. */
function Nested(): React.ReactElement {
  useAllStyles();
  const { designs } = useShowcase();
  return (
    <>
      {designs.map((outer) => (
        <DesignProvider key={outer.id} design={outer.definition}>
          <Specimen>
            <Stack direction="row" gap="lg" wrap>
              <Specimen width={240}>
                <Sample name={outer.definition.name} />
              </Specimen>
              {designs
                .filter((inner) => inner !== outer)
                .map((inner) => (
                  <DesignProvider key={inner.id} design={inner.definition}>
                    <Specimen>
                      <Stack direction="row" gap="lg" wrap>
                        <Specimen width={240}>
                          <Sample name={`${inner.definition.name} in ${outer.definition.name}`} />
                        </Specimen>
                        <DesignProvider design={outer.definition}>
                          <Specimen width={240}>
                            <Sample name={`${outer.definition.name} again`} />
                          </Specimen>
                        </DesignProvider>
                      </Stack>
                    </Specimen>
                  </DesignProvider>
                ))}
            </Stack>
          </Specimen>
        </DesignProvider>
      ))}
    </>
  );
}

export const scenes = { nested: Nested };
