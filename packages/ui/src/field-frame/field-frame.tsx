import * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { type FieldAppearance, FieldContext } from '../field/field-context';
import { InputGroupContext } from './input-group-context';

/** What every text-like field lets an app set on its frame. */
export interface FieldFrameOptions {
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /** Leave it out to follow the `Field`. */
  appearance?: FieldAppearance;
  /** Marks it as wrong without a `Field` around it. */
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /** For the frame around the input. All other props go to the input itself. */
  className?: string;
  style?: React.CSSProperties;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}

export interface FieldFrameProps extends FieldFrameOptions {
  /** `tags` grows with what is chosen in it. `code` is a box for one character. */
  kind: 'area' | 'code' | 'number' | 'search' | 'tags' | 'text';
  /** A press next to the text gives it the focus. */
  input: HTMLElement | null;
  children: React.ReactNode;
}

/** The text cursor goes to the side of the text where the press was, as in the empty part of an input. */
function focusFrom(input: HTMLElement | null, { clientX }: React.PointerEvent): void {
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
  // An email field has no selection. A second press leaves what people have selected.
  if (input !== document.activeElement && input.selectionStart !== null) {
    const { left, width } = input.getBoundingClientRect();
    const isAfter = clientX > left + width / 2 === (getComputedStyle(input).direction === 'ltr');
    const place = isAfter ? input.value.length : 0;
    input.setSelectionRange(place, place);
  }
  input.focus();
}

/**
 * The box of every field with text in it, so that a design draws it once. In an `InputGroup` the box is that of the group,
 * and there is no second one. Not for apps.
 */
export function FieldFrame({
  kind,
  input,
  size,
  appearance,
  invalid,
  disabled,
  readOnly,
  className,
  style,
  'data-look': look,
  children,
}: FieldFrameProps): React.ReactElement {
  const field = React.useContext(FieldContext);
  const controlSize = useControlSize(size);
  const blocked = useDisabled(disabled || field?.disabled);
  const report = React.useContext(InputGroupContext)?.report;
  React.useLayoutEffect(() => {
    if (!report) return;
    report({ kind, input, invalid, disabled, readOnly, 'data-look': look });
    return () => report(null);
  }, [report, kind, input, invalid, disabled, readOnly, look]);
  if (report) return <>{children}</>;
  return (
    <div
      className={className}
      style={style}
      data-slot="field-frame"
      data-kind={kind}
      data-appearance={appearance ?? field?.appearance ?? 'form'}
      data-size={controlSize}
      data-disabled={blocked ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-look={look}
      // The unit or the count in it is as disabled as the input, and only this says so.
      aria-disabled={blocked || undefined}
      onPointerDown={(event) => {
        // React also brings presses in a dialog that was opened from inside. They are not in this frame.
        if (!(event.target instanceof Element && event.currentTarget.contains(event.target))) return;
        // The frame belongs to the field: a press next to the text must not take the focus away from it.
        if (event.target.closest('input, textarea, button, a, [data-slot="number-field-scrub"]')) return;
        event.preventDefault();
        focusFrom(input, event);
      }}
    >
      {children}
    </div>
  );
}
