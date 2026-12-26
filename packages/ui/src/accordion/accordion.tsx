'use client';

import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import type * as React from 'react';
import { CollapsibleHeader, CollapsiblePanel } from '../collapsible/collapsible';

export interface AccordionItem {
  value: string;
  title: React.ReactNode;
  /** A short fact at the end of the title. */
  meta?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps extends Omit<
  React.ComponentProps<typeof BaseAccordion.Root>,
  'children' | 'defaultValue' | 'onValueChange' | 'render' | 'value'
> {
  items: readonly AccordionItem[];
  /** The `value`s of the open ones. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Several can be open. Without it one closes when another opens. */
  multiple?: boolean;
  /** Level of the headings. */
  level?: 2 | 3 | 4 | 5 | 6;
}

/** Titles that each open their own part, such as questions with answers. Not for steps, and not for things to compare. */
export function Accordion({
  items,
  value,
  defaultValue,
  onValueChange,
  level = 3,
  ...props
}: AccordionProps): React.ReactElement {
  return (
    <BaseAccordion.Root
      {...props}
      value={value ? [...value] : undefined}
      defaultValue={defaultValue ? [...defaultValue] : undefined}
      onValueChange={(next) => onValueChange?.(next.map(String))}
      data-slot="accordion"
    >
      {items.map((item) => (
        <BaseAccordion.Item key={item.value} value={item.value} disabled={item.disabled} data-slot="accordion-item">
          <CollapsibleHeader Trigger={BaseAccordion.Trigger} title={item.title} meta={item.meta} level={level} />
          <CollapsiblePanel Panel={BaseAccordion.Panel}>{item.content}</CollapsiblePanel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
