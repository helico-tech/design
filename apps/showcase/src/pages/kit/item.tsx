import { Avatar, Badge, Checkbox, IconButton, Item, ItemGroup, StatusIcon, TextField } from '@helico-tech/ui';
import { Anchor, Flag, Ship, Trash2, Wrench } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const sizes = ['sm', 'md', 'lg'] as const;
const variants = ['plain', 'outline', 'muted'] as const;

export default function ItemKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Size and variant" rows={sizes} columns={variants}>
        {(size, variant) => (
          <Specimen width={320}>
            <ItemGroup title="Today" size={size} variant={variant}>
              <Item
                media={<Ship />}
                title="Meridiaan"
                description={size === 'lg' ? 'Veldhaven to Sundholm' : undefined}
                meta="16:40"
                onClick={nothing}
              />
              <Item
                media={<Ship />}
                title="Noorderlicht"
                description={size === 'lg' ? 'Veldhaven to Kråkvik' : undefined}
                meta="17:05"
                onClick={nothing}
                selected
              />
              <Item
                media={<Ship />}
                title="Tij"
                description={size === 'lg' ? 'Veldhaven to Oosterbaai' : undefined}
                meta="17:30"
                onClick={nothing}
              />
            </ItemGroup>
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="States of a row"
        note="A row that is no link and no button does not answer to the pointer."
        rows={['row', 'selected', 'without an action']}
        columns={[...looks, 'disabled']}
      >
        {(kind, state) => (
          <Specimen width={160}>
            <ForceLook look={state} slot={state === 'focus' ? 'item-link' : 'item-row'}>
              <ItemGroup aria-label={`${kind} ${state}`}>
                <Item
                  media={<Anchor />}
                  title="Sundholm"
                  meta="6"
                  onClick={kind === 'without an action' ? undefined : nothing}
                  selected={kind === 'selected'}
                  disabled={state === 'disabled'}
                />
              </ItemGroup>
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="A person, a badge and a status">
        <Specimen width={320}>
          <ItemGroup title="On duty tonight">
            <Item
              media={<Avatar name="Tomasz Wilk" size="sm" color="auto" decorative />}
              title="Tomasz Wilk"
              description="Captain of Tij"
              meta={<StatusIcon status="active">Boarding</StatusIcon>}
              onClick={nothing}
              selected
            />
            <Item
              media={<Avatar name="Yuki Hoshino" size="sm" color="auto" decorative />}
              title="Yuki Hoshino"
              description="Captain of Noorderlicht"
              meta={<Badge tone="warning">Late</Badge>}
              onClick={nothing}
            />
          </ItemGroup>
        </Specimen>
      </Panel>
      <Panel title="Media, facts and actions" note="The whole row is a link. The box and the buttons keep working.">
        <Specimen width={480}>
          <ItemGroup title="Before the next crossing">
            <Item
              media={<Checkbox aria-label="Done: check the oil" />}
              title="Check the oil of the main engine"
              description="Noorderlicht, engine room"
              meta="14:00"
              actions={
                <>
                  <IconButton size="sm" label="Mark" icon={<Flag />} />
                  <IconButton size="sm" label="Delete" icon={<Trash2 />} />
                </>
              }
              href="#oil"
            />
            <Item
              media={<Checkbox aria-label="Done: test the bow door" defaultChecked />}
              title="Test the bow door"
              description="Meridiaan, with the harbour master"
              meta="15:30"
              actions={
                <>
                  <IconButton size="sm" label="Mark" icon={<Flag />} />
                  <IconButton size="sm" label="Delete" icon={<Trash2 />} />
                </>
              }
              href="#door"
              selected
            />
          </ItemGroup>
        </Specimen>
      </Panel>
      <Panel title="Two levels, and words that people edit in place">
        {variants.map((variant) => (
          <Specimen key={variant} width={320}>
            <ItemGroup title="Winter service" variant={variant}>
              <Item media={<Checkbox aria-label="Done: dry dock" />} title="Dry dock for Zilvermeeuw" meta="3 of 7">
                <ItemGroup aria-label="Steps of the dry dock">
                  <Item
                    media={<Checkbox aria-label="Done: hull" defaultChecked />}
                    title={<TextField aria-label="Step 1" appearance="plain" defaultValue="Clean the hull" />}
                    meta="Monday"
                  />
                  <Item
                    media={<Checkbox aria-label="Done: rudder" />}
                    title={<TextField aria-label="Step 2" appearance="plain" defaultValue="Grease the rudder" />}
                    meta="Tuesday"
                  />
                </ItemGroup>
              </Item>
              <Item media={<Checkbox aria-label="Done: life boats" />} title="Life boats" meta="Friday" />
            </ItemGroup>
          </Specimen>
        ))}
      </Panel>
      <Panel title="Long words" note="The title wraps, the facts do not.">
        <Specimen width={320}>
          <ItemGroup title="Messages" variant="outline" size="lg">
            <Item
              media={<Wrench />}
              title="Fahrplanabweichungsbenachrichtigungseinstellungen wurden geändert"
              description="By Sofie Lindqvist-Børgesen, for every crossing between Veldhaven and Kråkvik"
              meta="Yesterday"
              onClick={nothing}
            />
            <Item media={<Ship />} title="ليلى حداد" description="رحلة جديدة" meta="17:30" onClick={nothing} />
          </ItemGroup>
        </Specimen>
      </Panel>
    </>
  );
}
