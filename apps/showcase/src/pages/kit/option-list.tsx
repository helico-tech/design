import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

/** The rows that people search in. `Combobox` and `CommandPalette` have the same ones. */
export default function OptionListKit(): React.ReactElement {
  return (
    <>
      <Panel title="In a field">
        <Scene id="combobox/groups" height={480} />
        <Scene id="combobox/failed" height={240} />
      </Panel>
      <Panel title="5,000 of them">
        <Scene id="combobox/many" height={320} />
        <Scene id="combobox/loading" height={240} />
      </Panel>
      <Panel title="In a palette">
        <Scene id="command-palette/open" height={480} />
        <Scene id="command-palette/loading" height={320} />
      </Panel>
    </>
  );
}
