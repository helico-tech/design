import { ScrollArea, Text } from '@helico-tech/ui';
import { ForceLook, looks, Panel, Specimen } from '../../kit/matrix';

const words =
  'The train from the south is late, so the crossing to Sundholm leaves later. Coffee is free on deck 5. '.repeat(6);
const line = 'Veldhaven_Sundholm_Oosterbaai_Kråkvik_'.repeat(4);

export default function ScrollAreaKit(): React.ReactElement {
  return (
    <>
      <Panel title="Which way">
        {(['vertical', 'horizontal', 'both'] as const).map((scrolls) => (
          <Specimen key={scrolls} width={240} height={160}>
            <ScrollArea scrolls={scrolls} label={`Scrolls: ${scrolls}`}>
              <Text>{scrolls === 'horizontal' ? line : words}</Text>
              {scrolls === 'both' ? <Text>{line}</Text> : null}
            </ScrollArea>
          </Specimen>
        ))}
      </Panel>
      <Panel title="Looks">
        {looks.map((look) => (
          <Specimen key={look} width={160} height={160}>
            <ForceLook
              look={look}
              slot={look === 'focus' ? 'scroll-area scroll-area-viewport' : 'scroll-area-bar scroll-area-thumb'}
            >
              <ScrollArea label={`Look: ${look}`}>
                <Text>{words}</Text>
              </ScrollArea>
            </ForceLook>
          </Specimen>
        ))}
      </Panel>
    </>
  );
}
