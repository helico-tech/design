'use client';

import * as React from 'react';
import { Button } from '../button/button';
import type { ChoiceOption } from '../core/choice-option';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Popover } from '../popover/popover';
import { SegmentedControl } from '../segmented-control/segmented-control';
import { Select } from '../select/select';
import { Tag } from '../tag/tag';

/** Plain data that fits in the address. What is not in it is as the app made it. */
export interface DisplayValue {
  layout?: string;
  /** `null`: no groups. */
  group?: string | null;
  order?: { by: string; direction: 'ascending' | 'descending' };
  /** The ids of what shows. */
  properties?: readonly string[];
}

type Choices = readonly Pick<ChoiceOption, 'icon' | 'label' | 'value'>[];

export interface DisplayOptionsProps {
  value: DisplayValue;
  onValueChange: (value: DisplayValue) => void;
  /** Two to five, such as a list and a board. */
  layouts?: Choices;
  groupings?: Choices;
  orders?: Choices;
  properties?: Choices;
  /** Adds the button "Reset". */
  onReset?: () => void;
  /** In place of the button with an icon. */
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** No id of an app can be this, because `Select` has no word for nothing. */
const noGroup = '\u0000';

/** How a list looks: as rows or a board, in groups, in what order, and with which facts. Which things are in it is for `FilterBar`. */
export function DisplayOptions({
  value,
  onValueChange,
  layouts,
  groupings,
  orders,
  properties,
  onReset,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
}: DisplayOptionsProps): React.ReactElement {
  const { strings } = useDesign();
  const change = (part: DisplayValue): void => onValueChange({ ...value, ...part });
  const shown = value.properties ?? properties?.map((one) => one.value) ?? [];
  const order = value.order ?? { by: orders?.[0]?.value ?? '', direction: 'ascending' as const };
  return (
    <Popover
      title={strings.displayOptions}
      align="end"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      trigger={trigger ?? <IconButton label={strings.displayOptions} icon={<Icon name="display" />} />}
      footer={
        onReset ? (
          <Button size="sm" onClick={onReset}>
            {strings.resetAll}
          </Button>
        ) : undefined
      }
    >
      <div data-slot="display-options">
        {layouts ? (
          <Row label={strings.displayLayout}>
            {(id) => (
              <div>
                <SegmentedControl
                  size="sm"
                  showLabels
                  aria-labelledby={id}
                  items={layouts}
                  value={value.layout ?? layouts[0]?.value ?? ''}
                  onValueChange={(layout) => change({ layout })}
                />
              </div>
            )}
          </Row>
        ) : null}
        {groupings ? (
          <Row label={strings.displayGroup}>
            {(id) => (
              <div>
                <Select
                  size="sm"
                  aria-labelledby={id}
                  items={[{ value: noGroup, label: strings.displayNone }, ...groupings]}
                  value={value.group ?? noGroup}
                  onValueChange={(group) => change({ group: group === noGroup ? null : group })}
                />
              </div>
            )}
          </Row>
        ) : null}
        {orders ? (
          <Row label={strings.displayOrder}>
            {(id) => (
              <div>
                <Select
                  size="sm"
                  aria-labelledby={id}
                  items={orders}
                  value={order.by}
                  onValueChange={(by) => change({ order: { ...order, by } })}
                />
                <IconButton
                  size="sm"
                  label={order.direction === 'ascending' ? strings.displayAscending : strings.displayDescending}
                  icon={<Icon name={order.direction === 'ascending' ? 'sortAscending' : 'sortDescending'} />}
                  onClick={() =>
                    change({
                      order: { ...order, direction: order.direction === 'ascending' ? 'descending' : 'ascending' },
                    })
                  }
                />
              </div>
            )}
          </Row>
        ) : null}
        {properties ? (
          <Row label={strings.displayProperties}>
            {(id) => (
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
              <div role="group" aria-labelledby={id} data-slot="display-options-properties">
                {properties.map((property) => {
                  const isShown = shown.includes(property.value);
                  return (
                    <Tag
                      key={property.value}
                      size="sm"
                      icon={property.icon}
                      selected={isShown}
                      onClick={() =>
                        // In the order of the app, or the same choice would be two addresses.
                        change({
                          properties: properties
                            .map((one) => one.value)
                            .filter((one) => (one === property.value ? !isShown : shown.includes(one))),
                        })
                      }
                    >
                      {property.label}
                    </Tag>
                  );
                })}
              </div>
            )}
          </Row>
        ) : null}
      </div>
    </Popover>
  );
}

function Row({ label, children }: { label: string; children: (id: string) => React.ReactNode }): React.ReactElement {
  const id = React.useId();
  return (
    <div data-slot="display-options-row">
      <span id={id} data-slot="display-options-label">
        {label}
      </span>
      {children(id)}
    </div>
  );
}
