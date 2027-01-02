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
  'data-look': look,
  ref,
  ...props
}: CompareSliderProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const blocked = useDisabled(disabled);
  const [shown, setShown, reset] = useFormValue(value, defaultValue, 50, onValueChange);
  const [element, attach] = useOwnElement(ref);
  useFormReset(element, reset);
  const part = partOf(shown, 0, 100);
  const layer = useCssVariables<HTMLImageElement>({ '--ui-compare-reveal': part });
  return (
    <BaseSlider.Root
      {...props}
      ref={attach}
      data-slot="compare-slider"
      value={part * 100}
      disabled={blocked}
      orientation={orientation}
      onValueChange={(next) => setShown(next as number)}
    >
      <img {...before} data-slot="compare-before" draggable={false} />
      <img {...after} {...layer} data-slot="compare-after" draggable={false} />
      <BaseSlider.Control data-slot="compare-control">
        <BaseSlider.Track data-slot="compare-track">
          <BaseSlider.Thumb
            data-slot="compare-thumb"
            data-look={look}
            aria-label={labelledBy ? undefined : (label ?? strings.compareImages)}
            aria-labelledby={labelledBy}
            getAriaValueText={(_formatted, percent) =>
              numberFormatter(locale, { style: 'percent' }).format(percent / 100)
            }
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
