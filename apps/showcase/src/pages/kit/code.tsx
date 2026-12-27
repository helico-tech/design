import { Code, CodeBlock, Text } from '@helico-tech/ui';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const program = `$ tide --port skarholm --from 05:00
05:00  1.2 m  falling
06:00  0.9 m  falling, wind 17 m/s from the west, gusts of 24 m/s, visibility good
07:00  0.7 m  low`;

export default function CodeKit(): React.ReactElement {
  return (
    <>
      <Panel title="In a sentence">
        <Text>
          Run <Code>tide --port skarholm</Code> an hour before the ship leaves.
        </Text>
      </Panel>
      <Matrix title="Several lines" rows={['with a title', 'without', 'not to copy']} columns={['scrolls', 'wraps']}>
        {(row, column) => (
          <Specimen width={320}>
            <CodeBlock
              code={program}
              title={row === 'with a title' ? 'tide.log' : undefined}
              copyable={row !== 'not to copy'}
              wrap={column === 'wraps'}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="With colours" note="The app gives them. What is copied is the text.">
        <Specimen width={320}>
          <CodeBlock code="tide --port skarholm" title="betriebsgenehmigung/liegeplatzverlegung/tide.log">
            <strong>tide</strong> --port <em>skarholm</em>
          </CodeBlock>
        </Specimen>
      </Panel>
      <Panel title="With the focus">
        <ForceLook look="focus" slot="code-block-body">
          <Specimen width={320}>
            <CodeBlock code={program} />
          </Specimen>
        </ForceLook>
      </Panel>
    </>
  );
}
