'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { type ColorFormat, ColorPicker } from '../color-picker/color-picker';
import { colorText, parseColor } from '../color-picker/color';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { IconButton } from '../icon-button/icon-button';
import { InputGroup, InputGroupAddon } from '../input-group/input-group';
import { Popover } from '../popover/popover';
import type { Swatch } from '../swatch-picker/swatch-picker';
import { TextField, type TextFieldProps } from '../text-field/text-field';

export interface ColorFieldProps extends Omit<
  TextFieldProps,
  'value' | 'defaultValue' | 'onValueChange' | 'prefix' | 'suffix' | 'type'
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  format?: ColorFormat;
  alpha?: boolean;
  swatches?: readonly Swatch[];
  eyedropper?: boolean;
  /** Initial visibility. This does not open the picker again on form reset. */
  defaultOpen?: boolean;
}

/** One colour in a form. Bad text is never silently replaced by another colour. */
export function ColorField({
  value: valueProp,
  defaultValue,
  onValueChange,
  format = 'hex',
  alpha = false,
  swatches,
  eyedropper,
  defaultOpen,
  invalid,
  disabled,
  readOnly,
  appearance,
  size,
  className,
  style,
  'data-look': look,
  ref,
  onBlur,
  onKeyDown,
  'aria-describedby': describedBy,
  ...props
}: ColorFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const field = React.useContext(FieldContext);
  const blocked = useDisabled(disabled || field?.disabled);
  const [stored, setStored, reset] = useFormValue(valueProp, defaultValue, '', onValueChange);
  const parsed = parseColor(stored);
  const value = parsed ? colorText(parsed.rgb, format, alpha, parsed.lch) : stored;
  const [draft, setDraft] = React.useState<{ base: string; text: string }>();
  const [open, setOpen] = React.useState(defaultOpen ?? false);
  const [input, setInput] = useOwnElement(ref);
  useFormReset(input, () => {
    setDraft(undefined);
    reset();
  });
  const text = draft?.base === value ? draft.text : value;
  const duringEdit = parseColor(text);
  const wrong = text.trim() !== '' && !duringEdit;
  const errorId = React.useId();
  const color = duringEdit ?? parsed;
  const swatch = useCssVariables<HTMLSpanElement>({
    '--ui-swatch-color': color ? colorText(color.rgb, 'oklch', alpha, color.lch) : null,
  });
  React.useLayoutEffect(() => {
    if (input instanceof HTMLInputElement) input.setCustomValidity(wrong ? strings.colorInvalid : '');
  }, [input, wrong, strings.colorInvalid]);
  const nextColor = (next: string): void => {
    setDraft(undefined);
    if (next !== value) setStored(next);
  };
  const commit = (next: string): void => {
    if (next.trim() === '') nextColor('');
    else {
      const match = parseColor(next);
      if (match) nextColor(colorText(match.rgb, format, alpha, match.lch));
    }
  };
  return (
    <div data-slot="color-field" data-open={open && !blocked && !readOnly ? '' : undefined}>
      <InputGroup
        size={size}
        appearance={appearance}
        className={className}
        style={style}
        disabled={blocked}
        data-look={look}
      >
        <TextField
          {...props}
          aria-label={props['aria-label'] ?? (field ? undefined : strings.colorValue)}
          aria-describedby={[describedBy, wrong ? errorId : undefined].filter(Boolean).join(' ') || undefined}
          ref={setInput}
          dir={props.dir ?? 'ltr'}
          spellCheck={false}
          invalid={invalid || wrong}
          disabled={blocked}
          readOnly={readOnly}
          value={text}
          onValueChange={(next) => setDraft({ base: value, text: next })}
          onBlur={(event) => {
            onBlur?.(event);
            if (!event.defaultPrevented && !readOnly) commit(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (
              event.defaultPrevented ||
              event.nativeEvent.isComposing ||
              event.key !== 'Enter' ||
              readOnly ||
              text === value
            )
              return;
            if (!wrong) flushSync(() => commit(text));
          }}
        />
        <InputGroupAddon>
          <Popover
            aria-label={strings.colorChoose}
            open={open && !blocked && !readOnly}
            onOpenChange={setOpen}
            trigger={
              <IconButton
                label={strings.colorChoose}
                disabled={blocked || readOnly}
                tooltip={false}
                icon={<span {...swatch} data-slot="color-field-swatch" data-empty={color ? undefined : ''} />}
              />
            }
          >
            <ColorPicker
              value={parsed && !wrong ? value : ''}
              onValueChange={nextColor}
              format={format}
              alpha={alpha}
              swatches={swatches}
              eyedropper={eyedropper}
            />
          </Popover>
        </InputGroupAddon>
      </InputGroup>
      {wrong && (
        <span id={errorId} data-slot="color-field-error">
          {strings.colorInvalid}
        </span>
      )}
    </div>
  );
}
