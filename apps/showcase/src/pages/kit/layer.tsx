import { Text } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

/** The ground that all layers share. Apps never use it by itself. */
export default function LayerKit(): React.ReactElement {
  return (
    <>
      <Panel title="One ground" note="Surface, edge, shadow and motion of everything that floats above the page.">
        <Text>What differs here must differ on purpose.</Text>
      </Panel>
      <Panel title="Lists">
        <Scene id="menu/actions" height={320} />
        <Scene id="select/ports" height={240} />
        <Scene id="combobox/open" height={320} />
      </Panel>
      <Panel title="Panels">
        <Scene id="popover/facts" height={320} />
        <Scene id="info-tip/open" height={240} />
        <Scene id="hover-card/open" height={240} />
      </Panel>
      <Panel title="On the whole window">
        <Scene id="dialog/form" height={480} />
        <Scene id="drawer/end" height={480} />
        <Scene id="command-palette/open" height={480} />
      </Panel>
      <Panel title="Messages">
        <Scene id="toast/tones" height={480} />
      </Panel>
    </>
  );
}
