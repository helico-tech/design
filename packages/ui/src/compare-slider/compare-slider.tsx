'use client';

import { Slider as BaseSlider } from '@base-ui/react/slider';
import type * as React from 'react';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { numberFormatter, useLocale } from '../core/locale';
import { partOf } from '../core/part';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';

export interface CompareImage {
  src: string;
  alt: string;
}

export interface CompareSliderProps extends Omit<
  React.ComponentProps<typeof BaseSlider.Root>,
  | 'children'
  | 'defaultValue'
  | 'value'
  | 'onValueChange'
  | 'onValueCommitted'
  | 'render'
  | 'min'
  | 'max'
  | 'thumbAlignment'
> {
  before: CompareImage;
  after: CompareImage;
  /** How much of the second image is visible (0 to 100). */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  'data-look'?: string;
}

/** Reveals one image over a second. Use images of the same view and aspect ratio to align details. */
export function CompareSlider({
  before,
  after,
  value,
  defaultValue = 50,
  onValueChange,
  disabled,
  orientation = 'horizontal',
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'data-look': look,
  style,
  ref,
  ...props
}: CompareSliderProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const field = useFieldControl('group');
  const blocked = useDisabled(disabled || field?.disabled);
  const labelId = labelledBy ?? (label ? undefined : field?.labelId);
  const [shown, setShown, reset] = useFormValue(value, defaultValue, 50, onValueChange);
  const [element, attach] = useOwnElement(ref);
  useFormReset(element, reset);
  const percent = Math.round(partOf(shown, 0, 100) * 100);
  const reveal = useCssVariables<HTMLDivElement>({ '--ui-compare-reveal': percent / 100 }, attach);
  return (
    <BaseSlider.Root
      {...props}
      {...reveal}
      style={(state) => ({ ...(typeof style === 'function' ? style(state) : style), ...reveal.style })}
      data-slot="compare-slider"
      value={percent}
      disabled={blocked}
      orientation={orientation}
      onValueChange={(next) => setShown(next)}
    >
      <img src={before.src} alt={before.alt} data-slot="compare-before" draggable={false} />
      <img src={after.src} alt={after.alt} data-slot="compare-after" draggable={false} />
      <BaseSlider.Control data-slot="compare-control">
        <BaseSlider.Track data-slot="compare-track">
          <BaseSlider.Thumb
            data-slot="compare-thumb"
            data-look={look}
            inputRef={(input) => input?.setAttribute('data-visually-hidden', '')}
            style={{
              position: undefined,
              insetInlineStart: undefined,
              top: undefined,
              bottom: undefined,
              left: undefined,
              translate: undefined,
            }}
            aria-label={labelId ? undefined : (label ?? strings.compareImages)}
            aria-labelledby={labelId}
            aria-describedby={describedBy ?? field?.describedBy}
            aria-invalid={field?.invalid || undefined}
            getAriaValueText={(_formatted, amount) =>
              numberFormatter(locale, { style: 'percent' }).format(amount / 100)
            }
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
