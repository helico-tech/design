import { Avatar, EmptyState, IconButton, only } from '@helico-tech/ui';
import { List, type ListProps } from '@helico-tech/ui/list';
import { Archive } from 'lucide-react';
import { type Customer, makeCustomers } from '../../data/customers';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const idOf = ({ id }: Customer): string => id;
const nothing = (): void => undefined;
const customers = makeCustomers(500);
const few = customers.slice(0, 4);
const show: ListProps<Customer>['renderItem'] = (customer) => ({
  media: <Avatar name={customer.contact} color="auto" size="sm" />,
  title: customer.contact,
  description: `${customer.name}, ${customer.city}. ${customer.route}`,
  meta: customer.lastCrossing,
  unread: customer.status === 'late',
});
/** Words between the bridge and the quay. The last ones are the newest. */
const talk = [
  ['Ines Achterberg', 'Meridiaan, are you on time for Sundholm?', '08:02'],
  ['Bram Dekker', 'Ten minutes late. There is fog in front of the lighthouse.', '08:04'],
  ['Ines Achterberg', 'Then quay 2 stays free for you.', '08:05'],
  ['Bram Dekker', 'Thank you. We have 212 people and 48 cars.', '08:06'],
  ['Ines Achterberg', 'Two cars must leave first, they are for the hospital.', '08:11'],
  ['Bram Dekker', 'They stand in front, on deck 3.', '08:12'],
  ['Ines Achterberg', 'See you at 08:40.', '08:13'],
] as const;
const shared = { label: 'Messages', items: few, getKey: idOf, renderItem: show };

export default function ListKit(): React.ReactElement {
  return (
    <>
      <Panel title="Many items" note="The arrows choose, Shift chooses more.">
        <Specimen width={320} height={420}>
          <List
            {...shared}
            items={customers}
            selectionMode="multiple"
            defaultSelection={only(customers[1]!.id)}
            getText={({ contact }) => contact}
            lines="3"
            fill
          />
        </Specimen>
      </Panel>
      {(['1', '2', '3'] as const).map((lines) => (
        <Panel key={lines} title={`Lines: ${lines}`}>
          <Specimen width={480}>
            <List {...shared} lines={lines} onItemPress={nothing} current={few[2]!.id} />
          </Specimen>
        </Panel>
      ))}
      <Panel title="Boxes, actions and states">
        <Specimen width={480}>
          <List
            {...shared}
            renderItem={(customer) => ({
              ...show(customer),
              actions: <IconButton size="sm" label="Archive" icon={<Archive />} />,
              tone: customer === few[2] ? 'danger' : customer === few[1] ? 'warning' : 'neutral',
              ...(customer === few[2] ? { struck: 'Cancelled' } : {}),
            })}
            isDisabled={(customer) => customer === few[3]}
            selectionMode="multiple"
            boxes
            defaultSelection={only(few[1]!.id)}
            onItemPress={nothing}
          />
        </Specimen>
      </Panel>
      <Panel title="German, in 320 pixels" note="The title and the buttons stay, whatever the facts at the end say.">
        <Specimen width={320} lang="de">
          <List
            label="Nachrichten"
            items={few.slice(0, 2)}
            getKey={idOf}
            renderItem={(customer) => ({
              media: <Avatar name={customer.contact} color="auto" size="sm" />,
              title: 'Betriebsunterbrechungsversicherung verlängern',
              description: 'Die Geschwindigkeitsbegrenzung vor der Hafeneinfahrt gilt bis Donnerstagabend.',
              meta: 'vorgestern Vormittag, 08:30 Uhr',
              actions: <IconButton size="sm" label="Archivieren" icon={<Archive />} />,
              unread: customer === few[0],
            })}
            selectionMode="multiple"
            boxes
            onItemPress={nothing}
          />
        </Specimen>
      </Panel>
      <Panel title="A conversation" note="It starts at its end, and stays there when something new comes.">
        <Specimen width={320} height={160}>
          <List
            label="Bridge and quay"
            items={talk}
            getKey={([, , time]) => time}
            renderItem={([title, description, meta]) => ({ title, description, meta })}
            lines="3"
            fill
            follow
          />
        </Specimen>
      </Panel>
      <Panel title="Groups">
        <Specimen width={480}>
          <List
            {...shared}
            groups={{ of: ({ city }) => city, collapsible: true }}
            defaultOpen={{ mode: 'exclude', ids: new Set([few[1]!.city]) }}
          />
        </Specimen>
      </Panel>
      <Panel title="Groups that stay open">
        <Specimen width={480}>
          <List {...shared} groups={{ of: ({ city }) => city, label: (city, items) => `${city}: ${items.length}` }} />
        </Specimen>
      </Panel>
      <Matrix title="States of an item" rows={['chosen', 'other'] as const} columns={looks}>
        {(row, look) => (
          <Specimen width={240}>
            <ForceLook look={look} slot="list-item" only={0}>
              <List
                {...shared}
                items={few.slice(0, 1)}
                selectionMode="single"
                {...(row === 'chosen' ? { defaultSelection: only(few[0]!.id) } : {})}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="First time">
        <Specimen width={320}>
          <List {...shared} items={[]} loading />
        </Specimen>
      </Panel>
      <Panel title="New items on their way">
        <Specimen width={320}>
          <List {...shared} loading />
        </Specimen>
      </Panel>
      <Panel title="Nothing">
        <Specimen width={320}>
          <List {...shared} items={[]} empty={<EmptyState title="No messages" />} />
        </Specimen>
      </Panel>
      {(['ready', 'loading', 'failed'] as const).map((more) => (
        <Panel key={more} title={`More: ${more}`}>
          <Specimen width={320}>
            <List {...shared} items={few.slice(0, 2)} more={more} onMore={nothing} total={5000} />
          </Specimen>
        </Panel>
      ))}
    </>
  );
}
