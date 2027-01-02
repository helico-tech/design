'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Button } from '../button/button';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useHydrated } from '../core/use-hydrated';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { FieldContext, useFieldControl } from '../field/field-context';
import { Slider } from '../slider/slider';
import { type Swatch, SwatchPicker } from '../swatch-picker/swatch-picker';
import { TextField } from '../text-field/text-field';
import {
  black,
  clamp,
  type ColorFormat,
  colorText,
  formattedColor,
  fromHsv,
  type Hsv,
  parseColor,
  toHsv,
} from './color';

export type { ColorFormat } from './color';

export interface ColorPickerProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  format?: ColorFormat;
  alpha?: boolean;
  /** Use absolute hex, rgb, hsl or oklch values. Other swatches cannot be edited and are disabled here. */
  swatches?: readonly Swatch[];
  eyedropper?: boolean;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}

type EyeDropper = new () => { open(options: { signal: AbortSignal }): Promise<{ sRGBHex: string }> };
const eyeIn = (): EyeDropper | undefined => (window as Window & { EyeDropper?: EyeDropper }).EyeDropper;

/** Changes absolute CSS colours. The sliders give keyboard access to both coordinates of the pointer area. */
export function ColorPicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  format = 'hex',
  alpha = false,
  swatches,
  eyedropper = true,
  name,
  required,
  disabled,
  ref,
  ...props
}: ColorPickerProps): React.ReactElement {
  const { strings } = useDesign();
  const field = useFieldControl('group');
  const blocked = useDisabled(disabled || field?.disabled);
  const hydrated = useHydrated();
  const [stored, setStored, reset] = useFormValue(
    valueProp,
    defaultValue,
    colorText(black, format, alpha),
    onValueChange,
  );
  const parsedValue = parseColor(stored);
  const value = parsedValue ? colorText(parsedValue.rgb, format, alpha, parsedValue.lch) : '';
  const [element, setElement] = React.useState<HTMLDivElement | null>(null);
  const attach = React.useCallback(
    (node: HTMLDivElement | null) => {
      setElement(node);
      if (typeof ref === 'function') return ref(node);
      if (ref) ref.current = node;
    },
    [ref],
  );
  const [draft, setDraft] = React.useState<{ base: string; text: string }>();
  const [positions, setPositions] = React.useState<{ base: string; hsv: Hsv }>();
  const [dragging, setDragging] = React.useState(false);
  const pointer = React.useRef<number | null>(null);
  const eyeRequest = React.useRef<AbortController | null>(null);
  const cancelEye = (): void => {
    eyeRequest.current?.abort();
    eyeRequest.current = null;
  };
  React.useLayoutEffect(() => cancelEye, [value, blocked]);
  useFormReset(element, () => {
    cancelEye();
    setDraft(undefined);
    setPositions(undefined);
    reset();
  });
  const rgb = parseColor(value)?.rgb ?? black;
  const [h, s, v, a] = positions?.base === value ? positions.hsv : toHsv(rgb);
  const area = useCssVariables<HTMLDivElement>({
    '--ui-color-hue': colorText(fromHsv([h, 1, 1, 1]), 'rgb', false),
    '--ui-color-x': s,
    '--ui-color-y': 1 - v,
    '--ui-color-value': value,
  });
  const commit = (text: string): void => {
    const parsed = parseColor(text);
    if (!parsed) return;
    cancelEye();
    setDraft(undefined);
    setPositions(undefined);
    const next = colorText(parsed.rgb, format, alpha, parsed.lch);
    if (next !== value || !parsedValue) setStored(next);
  };
  const setHsv = (next: Hsv): void => {
    cancelEye();
    setDraft(undefined);
    const text = colorText(fromHsv(next), format, alpha);
    setPositions({ base: text, hsv: next });
    if (text !== value || !parsedValue) setStored(text);
  };
  const input = draft?.base === value ? draft.text : parsedValue ? value : stored;
  const wrong = input.trim() !== '' && !parseColor(input);
  const [textElement, setTextElement] = useOwnElement<HTMLElement>(undefined);
  React.useLayoutEffect(() => {
    if (textElement instanceof HTMLInputElement) textElement.setCustomValidity(wrong ? strings.colorInvalid : '');
  }, [textElement, wrong, strings.colorInvalid]);
  const errorId = React.useId();
  const fromPointer = (event: React.PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = clamp((event.clientX - box.left) / box.width);
    const y = clamp((event.clientY - box.top) / box.height);
    setHsv([h, x, 1 - y, a]);
  };
  const Eye = hydrated && eyedropper ? eyeIn() : undefined;
  const pick = async (): Promise<void> => {
    if (!Eye) return;
    cancelEye();
    const request = new AbortController();
    eyeRequest.current = request;
    try {
      const result = await new Eye().open({ signal: request.signal });
      if (eyeRequest.current === request) commit(result.sRGBHex);
    } catch {
      // The chooser closes without a colour on Escape or when superseded.
    } finally {
      if (eyeRequest.current === request) eyeRequest.current = null;
    }
  };

  return (
    <div
      {...props}
      ref={attach}
      role={field ? 'group' : props.role}
      aria-labelledby={props['aria-labelledby'] ?? field?.labelId}
      aria-describedby={[props['aria-describedby'], field?.describedBy].filter(Boolean).join(' ') || undefined}
      aria-invalid={field?.invalid || wrong || undefined}
      data-slot="color-picker"
      data-format={format}
      data-dragging={dragging ? '' : undefined}
    >
      <div
        {...area}
        data-slot="color-area"
        role="presentation"
        dir="ltr"
        onPointerDown={(event) => {
          if (blocked || event.button !== 0 || pointer.current !== null) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pointer.current = event.pointerId;
          setDragging(true);
          fromPointer(event);
        }}
        onPointerMove={(event) => {
          if (!blocked && event.pointerId === pointer.current) fromPointer(event);
        }}
        onLostPointerCapture={(event) => {
          if (event.pointerId === pointer.current) {
            pointer.current = null;
            setDragging(false);
          }
        }}
      >
        <span data-slot="color-area-point" />
      </div>
      <div data-slot="color-sliders">
        <Field label={strings.colorHue}>
          <Slider
            disabled={blocked}
            min={0}
            max={359}
            unit="°"
            showValue
            value={Math.min(359, Math.round(h))}
            onValueChange={(next) => setHsv([next, s, v, a])}
          />
        </Field>
        <Field label={strings.colorSaturation}>
          <Slider
            disabled={blocked}
            max={1}
            format={{ style: 'percent' }}
            showValue
            value={Math.round(s * 100) / 100}
            onValueChange={(next) => setHsv([h, next, v, a])}
          />
        </Field>
        <Field label={strings.colorBrightness}>
          <Slider
            disabled={blocked}
            max={1}
            format={{ style: 'percent' }}
            showValue
            value={Math.round(v * 100) / 100}
            onValueChange={(next) => setHsv([h, s, next, a])}
          />
        </Field>
        {alpha && (
          <Field label={strings.colorOpacity}>
            <Slider
              disabled={blocked}
              max={1}
              format={{ style: 'percent' }}
              showValue
              value={Math.round(a * 100) / 100}
              onValueChange={(next) => setHsv([h, s, v, next])}
            />
          </Field>
        )}
      </div>
      <BaseField.Root
        render={() => (
          <TextField
            ref={setTextElement}
            aria-label={strings.colorValue}
            invalid={wrong}
            aria-describedby={wrong ? errorId : undefined}
            disabled={blocked}
            dir="ltr"
            spellCheck={false}
            value={input}
            onValueChange={(text) => {
              cancelEye();
              setDraft({ base: value, text });
            }}
            onBlur={(event) => {
              if (draft?.base === value) commit(event.currentTarget.value);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              commit(event.currentTarget.value);
            }}
          />
        )}
      />
      {wrong && (
        <span id={errorId} data-slot="color-picker-error">
          {strings.colorInvalid}
        </span>
      )}
      {swatches?.length ? (
        <BaseField.Root
          render={() => (
            <FieldContext value={null}>
              <SwatchPicker
                aria-label={strings.colorSwatches}
                colors={swatches.map(({ value: paint, label, disabled: off }) => ({
                  value: paint,
                  label,
                  disabled: off || !parseColor(paint),
                }))}
                disabled={blocked}
                value={
                  swatches.find((one) => parseColor(one.value) && formattedColor(one.value, format, alpha) === value)
                    ?.value ?? null
                }
                onValueChange={(next) => {
                  if (next !== null) commit(next);
                }}
              />
            </FieldContext>
          )}
        />
      ) : null}
      {Eye && (
        <Button
          disabled={blocked}
          onClick={() => {
            void pick();
          }}
        >
          {strings.colorEyedropper}
        </Button>
      )}
      {(name || field || required) && (
        <BaseField.Control
          name={name}
          value={value}
          disabled={blocked}
          required={required ?? field?.required}
          tabIndex={-1}
          aria-hidden="true"
          data-visually-hidden=""
          readOnly={false}
          onFocus={() => textElement?.focus()}
        />
      )}
    </div>
  );
}
