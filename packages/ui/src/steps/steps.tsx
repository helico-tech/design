'use client';

import * as React from 'react';
import type { Step } from '../core/steps';
import { useControlled } from '../core/use-controlled';
import { useDesign } from '../design/provider';
import type { stepsSpec } from './steps.spec';

export type { Step } from '../core/steps';

export interface StepsProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  steps: readonly Step[];
  /** Active step ID. Defaults to the first step if uncontrolled. */
  current?: string;
  defaultCurrent?: string;
  onStepChange?: (id: string) => void;
  orientation?: (typeof stepsSpec.axes.orientation)[number];
  layout?: (typeof stepsSpec.axes.layout)[number];
}

/** Shows where people are in a task and which stops they can go back to. */
export function Steps({
  steps,
  current,
  defaultCurrent,
  onStepChange,
  orientation = 'horizontal',
  layout = 'line',
  ...props
}: StepsProps): React.ReactElement {
  const { strings } = useDesign();
  const [active, setActive] = useControlled(current, defaultCurrent ?? steps[0]?.id, (id) => {
    if (id !== undefined) onStepChange?.(id);
  });
  // It can stop being interactive when it becomes the current one. The focus is on it, so it stays a button.
  const [chosen, setChosen] = React.useState<string>();
  const position = steps.findIndex(({ id }) => id === active);
  return (
    <div {...props} data-slot="steps" data-orientation={orientation} data-layout={layout}>
      {position >= 0 ? (
        <div data-slot="steps-summary" aria-hidden="true">
          {strings.stepProgress.replace('{step}', String(position + 1)).replace('{total}', String(steps.length))}
          {': '}
          {steps[position]?.label}
        </div>
      ) : null}
      <ol role="list" aria-label={strings.steps} data-slot="steps-list">
        {steps.map(({ id, label, href, interactive, disabled, complete, invalid }, index) => {
          const content = (
            <>
              <span data-slot="steps-number" aria-hidden="true">
                {index + 1}
              </span>{' '}
              <span data-slot="steps-label">{label}</span>
            </>
          );
          const part = {
            'data-slot': 'steps-step',
            'aria-current': id === active ? ('step' as const) : undefined,
            'aria-description':
              [complete && strings.stepComplete, invalid && strings.stepInvalid].filter(Boolean).join('. ') ||
              undefined,
            'data-selected': id === active ? '' : undefined,
            'data-disabled': disabled ? '' : undefined,
            'data-complete': complete ? '' : undefined,
            'data-invalid': invalid ? '' : undefined,
          };
          return (
            <li key={id} data-slot="steps-item">
              {disabled ? (
                <span {...part} aria-disabled="true">
                  {content}
                </span>
              ) : href !== undefined ? (
                <a {...part} href={href}>
                  {content}
                </a>
              ) : interactive || (id === active && id === chosen) ? (
                <button
                  {...part}
                  type="button"
                  onClick={() => {
                    if (id === active) return;
                    setChosen(id);
                    setActive(id);
                  }}
                >
                  {content}
                </button>
              ) : (
                <span {...part}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
