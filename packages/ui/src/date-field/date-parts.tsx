'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own. */
/* oxlint-disable jsx-a11y/no-noninteractive-element-interactions -- The group only hears where the focus is. */

import * as React from 'react';
import { flushSync } from 'react-dom';
import type { DatePart, Piece } from '../core/date-text';
import { fullYear, highestOf, latinDigits, lowestOf } from '../core/date-text';
import { isForInputMethod } from '../core/keys';
import { numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';
import type { dateFieldSpec } from './date-field.spec';
import { type DateParts, valueTextOf } from './use-date-parts';

export interface DatePartsInputProps extends Omit<React.ComponentProps<'div'>, 'children' | 'ref'> {
  state: DateParts;
  isDisabled: boolean;
  isReadOnly: boolean;
  isRequired: boolean;
  isInvalid: boolean;
  /** The focus leaves all parts, or comes into them. */
  onLeave?: () => void;
  onEnter?: () => void;
  /** To the other date of a range: people are done with the last part, or go past one of the ends. */
  onEdge?: (step: -1 | 1) => void;
  ref?: React.Ref<HTMLDivElement>;
}

export const inputsIn = (group: Element): HTMLInputElement[] => [
  ...group.querySelectorAll<HTMLInputElement>('[data-slot="date-field-part"]'),
];

/** Where the focus goes from outside: to the first part that is empty. */
export const focusParts = (group: Element | null): void => {
  if (!group) return;
  const inputs = inputsIn(group);
  (inputs.find(({ value }) => value === '') ?? inputs[0])?.focus();
};

/**
 * What stands together without a space, such as 9:41, is read from left to right, also in a language that is not. Returns the
 * pieces in such groups, as a text has them.
 */
function groupsOf(pieces: readonly Piece[]): Piece[][] {
  const groups: Piece[][] = [[]];
  for (const piece of pieces) {
    const isBreak = piece.part === undefined && /[\s\u200f]/.test(piece.text);
    if (isBreak) groups.push([piece], []);
    else groups.at(-1)!.push(piece);
  }
  return groups.filter((group) => group.length > 0);
}

/** The inputs of a date, without a frame around them. Not for apps. */
export function DatePartsInput({
  state,
  isDisabled,
  isReadOnly,
  isRequired,
  isInvalid,
  onLeave,
  onEnter,
  onEdge,
  ref,
  ...props
}: DatePartsInputProps): React.ReactElement {
  const { strings, direction } = useDesign();
  const locale = useLocale();
  const { layout, values } = state;
  const is12 = layout.periods !== null;
  /** What people type in a part, until it is complete. */
  const [typed, setTyped] = React.useState<{ part: DatePart; text: string; round: number } | null>(null);
  // After a reset of the form it is gone.
  const typing = typed?.round === state.round ? typed : null;
  const setTyping = (next: { part: DatePart; text: string } | null): void =>
    setTyped(next && { ...next, round: state.round });
  const zoneId = React.useId();
  const group = React.useRef<HTMLDivElement>(null);
  /** After React has drawn: the part that gets the focus, with all of its text marked. */
  const wanted = React.useRef<DatePart | 'edge' | null>(null);
  React.useImperativeHandle(ref, () => group.current!, []);
  React.useLayoutEffect(() => {
    const part = wanted.current;
    wanted.current = null;
    if (!part || !group.current) return;
    if (part === 'edge') {
      onEdge?.(1);
      return;
    }
    const input = inputsIn(group.current)[layout.parts.indexOf(part)];
    input?.focus();
    input?.select();
  });

  const write = (part: DatePart, value: number, length: number): string =>
    part === 'period'
      ? (layout.periods?.[value] ?? '')
      : numberFormatter(locale, { useGrouping: false, minimumIntegerDigits: length }).format(value);

  /** The part after this one. At the end it is the other date, or this part again. */
  const after = (part: DatePart): DatePart | 'edge' =>
    layout.parts[layout.parts.indexOf(part) + 1] ?? (onEdge ? 'edge' : part);

  /** The part is done, also when it has fewer digits than it can have. */
  const finish = (): void => {
    if (!typing) return;
    const { part, text } = typing;
    setTyping(null);
    if (part === 'period') return;
    const digits = latinDigits(text, locale).replaceAll(/\D/g, '');
    if (digits !== '')
      state.setPart(part, part === 'year' && digits.length < 3 ? fullYear(Number(digits)) : Number(digits));
  };

  /** A whole date, or whatever it is. */
  const take = (text: string): void => {
    setTyping(null);
    if (state.paste(text)) wanted.current = layout.parts.at(-1)!;
  };

  const type = (part: DatePart, raw: string): void => {
    const before = typing?.part === part ? typing.text : undefined;
    // Nobody types two numbers in one part: a browser or a password manager filled in the whole date.
    if (/\d\D+\d/.test(latinDigits(raw, locale))) {
      take(raw);
      return;
    }
    if (raw === '') {
      setTyping(null);
      state.setPart(part, undefined);
      return;
    }
    if (part === 'period') {
      const text = raw.toLowerCase();
      const found = [0, 1].filter((one) =>
        [layout.periods?.[one] ?? '', one === 0 ? 'am' : 'pm'].some((name) => name.toLowerCase().startsWith(text)),
      );
      if (found.length === 1) {
        setTyping(null);
        state.setPart(part, found[0]);
        wanted.current = after(part);
      } else if (found.length > 1) setTyping({ part, text: raw });
      return;
    }
    const length = part === 'year' ? 4 : part === 'quarter' ? 1 : 2;
    const written = latinDigits(raw, locale);
    let digits = written.replaceAll(/\D/g, '');
    if (digits === '' || /[^\dA-Za-z]$/.test(written)) {
      // A slash or a space behind the day is how people go on to the month.
      if (/[\s./:,-]$/.test(written) && (before || (digits === '' && values[part] !== undefined))) {
        finish();
        wanted.current = after(part);
      }
      return;
    }
    // That is no digit more, but a number from somewhere else.
    if (digits.length > length + 1) return;
    // The text was not marked, so this digit starts a new one.
    if (digits.length > length) digits = digits.slice(length);
    const value = Number(digits);
    const isComplete = digits.length >= length || (value > 0 && part !== 'year' && value * 10 > highestOf(part, is12));
    if (!isComplete) {
      setTyping({ part, text: digits });
      return;
    }
    setTyping(null);
    state.setPart(part, value);
    const isPossible = value >= lowestOf(part, is12) && value <= highestOf(part, is12);
    wanted.current = isPossible ? after(part) : part;
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, part: DatePart): void => {
    if (isForInputMethod(event) || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key, currentTarget: input } = event;
    if (key === 'Enter') {
      // The form goes out after this, with what people typed last.
      flushSync(finish);
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      // By where they are: in one language the month is at the left of the day and in the next one at its right.
      const inputs = inputsIn(group.current!).toSorted(
        (one, other) => one.getBoundingClientRect().left - other.getBoundingClientRect().left,
      );
      const next = inputs[inputs.indexOf(input) + (key === 'ArrowLeft' ? -1 : 1)];
      if (next) next.focus();
      else onEdge?.((key === 'ArrowRight') === (direction === 'ltr') ? 1 : -1);
      return;
    }
    if (isReadOnly) return;
    if (key === 'Backspace' && input.value === '') {
      event.preventDefault();
      const all = inputsIn(group.current!);
      const previous = all[all.indexOf(input) - 1];
      if (previous) previous.focus();
      else onEdge?.(-1);
      return;
    }
    const step = { ArrowUp: 1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[key as 'PageUp'];
    if (step === undefined && key !== 'Home' && key !== 'End') return;
    event.preventDefault();
    setTyping(null);
    if (step !== undefined) state.spin(part, step, key.startsWith('Page'));
    else if (part !== 'year')
      state.setPart(part, key === 'Home' ? lowestOf(part, is12) : highestOf(part, is12, values));
    wanted.current = part;
  };

  const drawPart = ({ part, length }: Extract<Piece, { part: DatePart }>): React.ReactElement => {
    const value = values[part];
    const isTyping = typing?.part === part;
    return (
      <input
        key={part}
        data-slot="date-field-part"
        data-unit={part}
        role="spinbutton"
        inputMode={part === 'period' ? 'text' : 'numeric'}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={nameOfPart(part, locale)}
        aria-valuenow={value}
        aria-valuemin={lowestOf(part, is12)}
        aria-valuemax={highestOf(part, is12, values)}
        aria-valuetext={
          value === undefined ? strings.dateEmpty : (valueTextOf(part, value, locale, layout.periods) ?? String(value))
        }
        aria-invalid={isInvalid || undefined}
        aria-required={isRequired || undefined}
        aria-readonly={isReadOnly || undefined}
        disabled={isDisabled}
        readOnly={isReadOnly}
        placeholder={placeholderOf(part, length, locale)}
        value={isTyping ? typing.text : value === undefined ? '' : write(part, value, length)}
        onChange={(event) => {
          const { value: text } = event.currentTarget;
          // People write with an input method: what it makes of it comes at the end.
          if ((event.nativeEvent as InputEvent).isComposing) setTyping({ part, text });
          else type(part, text);
        }}
        onCompositionEnd={(event) => type(part, event.currentTarget.value)}
        onKeyDown={(event) => onKeyDown(event, part)}
        onFocus={(event) => event.currentTarget.select()}
        // The browser would put the cursor between two digits.
        onClick={(event) => !isTyping && event.currentTarget.select()}
        onBlur={finish}
        onCopy={(event) => {
          if (state.isEmpty) return;
          // All of it, as it reads. A paste in another field or another app then has the whole date.
          event.preventDefault();
          event.clipboardData.setData('text/plain', textOf(state, write));
        }}
        onPaste={(event) => {
          event.preventDefault();
          if (isReadOnly) return;
          const text = event.clipboardData.getData('text/plain');
          const digits = latinDigits(text.trim(), locale);
          // One number is for this part.
          if (/^\d{1,2}$/.test(digits) || (part === 'year' && /^\d{4}$/.test(digits))) {
            setTyping(null);
            state.setPart(part, Number(digits));
          } else take(text);
        }}
      />
    );
  };

  return (
    <div
      {...props}
      ref={group}
      role="group"
      aria-describedby={[props['aria-describedby'], state.zone !== '' && zoneId].filter(Boolean).join(' ') || undefined}
      dir={layout.direction}
      data-slot={'date-field-parts' satisfies (typeof dateFieldSpec.slots)[number]}
      onFocus={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onEnter?.();
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        state.forgetDraft();
        state.leave();
        onLeave?.();
      }}
    >
      {groupsOf(layout.pieces).map((pieces, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- A group is its place.
        <span key={index} dir="ltr">
          {pieces.map((piece, at) =>
            piece.part === undefined ? (
              // oxlint-disable-next-line react/no-array-index-key -- As above.
              <span key={at} data-slot="date-field-literal" aria-hidden="true">
                {piece.text}
              </span>
            ) : (
              drawPart(piece)
            ),
          )}
        </span>
      ))}
      {state.zone === '' ? null : (
        <span id={zoneId} data-slot="date-field-literal">
          {' '}
          {state.zone}
        </span>
      )}
    </div>
  );
}

const textOf = (
  { layout, values }: DateParts,
  write: (part: DatePart, value: number, length: number) => string,
): string =>
  layout.pieces
    .map((piece) => {
      if (piece.part === undefined) return piece.text;
      const value = values[piece.part];
      return value === undefined ? '' : write(piece.part, value, piece.length);
    })
    .join('');

const nameOfPart = (part: DatePart, locale: Intl.LocalesArgument): string =>
  new Intl.DisplayNames(locale, { type: 'dateTimeField' }).of(part === 'period' ? 'dayPeriod' : part) ?? part;

/** `dd`, and `jjjj` in Dutch: the first letter of what it asks. */
function placeholderOf(part: DatePart, length: number, locale: Intl.LocalesArgument): string {
  if (part === 'hour' || part === 'minute' || part === 'period') return '––';
  const [letter = ''] = nameOfPart(part, locale);
  // In the signs of Japanese one of them is the whole word.
  return /\p{scx=Han}|\p{scx=Hangul}/u.test(letter)
    ? letter
    : letter.toLocaleLowerCase(String(locale ?? 'en')).repeat(length);
}
