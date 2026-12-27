import { Accordion, type AccordionItem } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const items: readonly AccordionItem[] = [
  { value: 'late', title: 'What if I am late?', content: 'Your ticket is also good for the next crossing.' },
  { value: 'dog', title: 'Can my dog come along?', meta: 'Yes', content: 'On deck 5, on a lead.' },
  { value: 'storm', title: 'What happens in a storm?', content: 'We send a message two hours before.' },
  { value: 'bus', title: 'Is there a bus?', content: 'Not on this day.', disabled: true },
];

export default function AccordionKit(): React.ReactElement {
  return (
    <>
      <Panel title="One at a time">
        <Specimen width={320}>
          <Accordion items={items} defaultValue={['late']} level={4} />
        </Specimen>
      </Panel>
      <Panel title="Several">
        <Specimen width={320}>
          <Accordion items={items} defaultValue={['late', 'dog']} multiple level={4} />
        </Specimen>
      </Panel>
    </>
  );
}
