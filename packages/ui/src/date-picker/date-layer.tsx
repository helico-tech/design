'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { usePhone } from '../core/use-phone';
import { useDesign } from '../design/provider';
import { Drawer } from '../drawer/drawer';
import { Popover } from '../popover/popover';
import { Tooltip } from '../tooltip/tooltip';
import type { datePickerSpec } from './date-picker.spec';

export interface DateLayerPreset {
  label: string;
  /** It is the one that is chosen now. */
  isOn: boolean;
  /** Why people cannot choose it. */
  problem?: string;
  onPress: () => void;
}

export interface DateLayerProps {
  /** The button that opens it. */
  trigger: React.ReactElement;
  /** Its name, and the title of the sheet on a phone. */
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  align?: 'end' | 'start';
  presets?: readonly DateLayerPreset[];
  children: React.ReactNode;
}

const none: readonly never[] = [];

/** The selector of what gets the focus first, and else the first quick choice. */
const firstStop = '[data-slot="calendar-day"][tabindex="0"]';

/** Alt and the down arrow, as in every list that opens. Keys in the layer also come to the field, through React. */
export const isOpenKey = (event: React.KeyboardEvent): boolean =>
  event.altKey && event.key === 'ArrowDown' && event.currentTarget.contains(event.target as Node);

/** What opens from a field with a date: beside the field, or as a sheet on a phone. Not for apps. */
export function DateLayer({
  trigger,
  label,
  open,
  onOpenChange,
  align = 'end',
  presets = none,
  children,
}: DateLayerProps): React.ReactElement {
  const { strings } = useDesign();
  const isPhone = usePhone();
  const body = React.useRef<HTMLDivElement>(null);
  // Read when it opens: then the calendar knows its day.
  const [firstFocus] = React.useState(() => ({
    get current(): HTMLElement | null {
      return body.current?.querySelector<HTMLElement>(firstStop) ?? body.current?.querySelector('button') ?? null;
    },
  }));
  const content = (
    <div ref={body} data-slot={'date-picker-body' satisfies (typeof datePickerSpec.slots)[number]}>
      {presets.length > 0 ? (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own.
        <div role="group" aria-label={strings.datePresets} data-slot="date-picker-presets">
          {presets.map((preset) => (
            <Tooltip key={preset.label} content={preset.problem} disabled={!preset.problem}>
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={preset.isOn}
                disabled={Boolean(preset.problem)}
                onClick={preset.onPress}
              >
                {preset.label}
              </Button>
            </Tooltip>
          ))}
        </div>
      ) : null}
      <div data-slot="date-picker-main">{children}</div>
    </div>
  );
  if (isPhone)
    return (
      <Drawer trigger={trigger} title={label} open={open} onOpenChange={onOpenChange} initialFocus={firstFocus}>
        {content}
      </Drawer>
    );
  return (
    <Popover
      trigger={trigger}
      aria-label={label}
      size="fit"
      align={align}
      open={open}
      onOpenChange={onOpenChange}
      initialFocus={firstFocus}
    >
      {content}
    </Popover>
  );
}
