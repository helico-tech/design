import { DesignIcons } from '../../kit/design-icons';
import { Panel } from '../../kit/matrix';

export default function IconKit(): React.ReactElement {
  return (
    <>
      <Panel title="In text size">
        <DesignIcons />
      </Panel>
      <Panel title="Large" note="To judge the drawing. The app never shows them at this size.">
        <DesignIcons large />
      </Panel>
    </>
  );
}
