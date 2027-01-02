'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { type ControlSize, ControlSizeProvider, useControlSize } from '../core/control-size';
import { DisabledContext, useDisabled } from '../core/disabled-context';
import { useOwnElement } from '../core/use-own-element';
import { FieldContext, type FieldContextValue } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { type GroupedField, InputGroupContext } from '../field-frame/input-group-context';
import type { inputGroupSpec } from './input-group.spec';

/** Takes the element of a text that is about the field. Returns the function that takes it back. */
const DescribeContext = React.createContext<((text: HTMLElement) => () => void) | null>(null);

/** In an addon the `Field` around the group is out of sight: its label and its name are for the input. */
const noField: FieldContextValue = {
  appearance: 'plain',
  required: false,
  disabled: false,
  name: undefined,
  registerControl: () => () => undefined,
};

/** A button stands inside the edge of the field, so it is one step smaller. */
const smaller: Readonly<Record<ControlSize, ControlSize>> = { lg: 'md', md: 'sm', sm: 'xs', xs: 'xs' };

export interface InputGroupProps extends Omit<FieldFrameOptions, 'invalid' | 'readOnly'> {
  /**
   * One field: `TextField`, `NumberField`, `TextArea`, `Combobox` and so on. Around it, in the order in which people read,
   * `InputGroupText`s and `InputGroupAddon`s. Say `invalid` and `readOnly` on the field itself.
   */
  children: React.ReactNode;
}

const inOrder = (a: Element, b: Element): number =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * A field with words, icons, buttons or a `Select` inside its edge. In a `Field` the label names the field in the middle. For
 * one icon or unit `prefix` and `suffix` of `TextField` are enough.
 */
export function InputGroup({
  size,
  disabled: ownDisabled,
  'data-look': look,
  children,
  ...props
}: InputGroupProps): React.ReactElement {
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled);
  const [field, setField] = React.useState<GroupedField | null>(null);
  const [texts, setTexts] = React.useState<readonly HTMLElement[]>([]);
  const describe = React.useCallback((text: HTMLElement) => {
    setTexts((all) => [...all, text].toSorted(inOrder));
    return () => setTexts((all) => all.filter((other) => other !== text));
  }, []);
  // Texts with a `key` can change places without a new one among them.
  React.useLayoutEffect(() => {
    const sorted = texts.toSorted(inOrder);
    // oxlint-disable-next-line react/set-state-in-effect -- Only the page knows the order, and it seldom changes.
    if (sorted.some((text, index) => text !== texts[index])) setTexts(sorted);
  }, [children, texts]);
  const describedBy = texts.map(({ id }) => id).join(' ');
  const context = React.useMemo(() => ({ report: setField, describedBy }), [describedBy]);
  return (
    <FieldFrame
      {...props}
      kind={field?.kind ?? 'text'}
      input={field?.input ?? null}
      size={controlSize}
      disabled={disabled || field?.disabled}
      readOnly={field?.readOnly}
      invalid={field?.invalid}
      data-look={look ?? field?.['data-look']}
    >
      <ControlSizeProvider size={controlSize}>
        <DisabledContext value={disabled}>
          <DescribeContext value={describe}>
            <InputGroupContext value={context}>{children}</InputGroupContext>
          </DescribeContext>
        </DisabledContext>
      </ControlSizeProvider>
    </FieldFrame>
  );
}

export interface InputGroupAddonProps extends Omit<React.ComponentProps<'div'>, 'color'> {
  /** An icon, one or two `Button`s or `IconButton`s, or a `Select` with an `aria-label`. */
  children: React.ReactNode;
  /** `block` takes a line of its own, above or below the input, for example for the actions of a long text. */
  placement?: (typeof inputGroupSpec.axes.placement)[number];
}

/** What people press or see in an `InputGroup`. A `Select` in it has a name and a value of its own in the form. */
export function InputGroupAddon({
  placement = 'inline',
  children,
  ...props
}: InputGroupAddonProps): React.ReactElement {
  const size = useControlSize();
  const disabled = useDisabled();
  return (
    // A field of its own, or a `Select` in it would take the label of the input and hide its value from the form.
    <BaseField.Root {...props} disabled={disabled} data-slot="input-group-addon" data-placement={placement}>
      <ControlSizeProvider size={smaller[size]}>
        <FieldContext value={noField}>
          <InputGroupContext value={null}>{children}</InputGroupContext>
        </FieldContext>
      </ControlSizeProvider>
    </BaseField.Root>
  );
}

export type InputGroupTextProps = React.ComponentProps<'span'>;

/** A few words in an `InputGroup`, such as "per month". People who hear the page hear them after the name of the field. */
export function InputGroupText({ id: ownId, ref, ...props }: InputGroupTextProps): React.ReactElement {
  const ownDescribe = React.useContext(DescribeContext);
  const generated = React.useId();
  const [text, setText] = useOwnElement(ref);
  const id = ownId ?? generated;
  React.useLayoutEffect(() => (text ? ownDescribe?.(text) : undefined), [text, id, ownDescribe]);
  return <span {...props} ref={setText} id={id} data-slot="input-group-text" />;
}
