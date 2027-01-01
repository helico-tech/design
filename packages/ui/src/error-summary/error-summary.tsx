'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { Banner } from '../banner/banner';
import { tabStops } from '../core/focus';
import { openPartsAround } from '../core/open-parts';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { FormErrorsContext } from '../form/form-errors-context';
import { Icon } from '../icons/icon';
import { Link } from '../link/link';

export interface SummaryError {
  /** The `name` of its `Field`, or the `id` of a control. Without it there is nothing to go to. */
  field?: string;
  /** What people know the field by. Leave it out when the message says it. */
  label?: string;
  message: string;
}

export interface ErrorSummaryProps extends Omit<React.ComponentProps<'div'>, 'children' | 'title'> {
  /** Leave it out in a `Form`: then it lists the fields that stopped the submit, and those in the `errors` of the form. */
  errors?: readonly SummaryError[];
  title?: React.ReactNode;
}

/** A field that was wrong at the last submit. */
interface WrongField {
  element: HTMLElement;
  label: string;
  message: string;
}

/** A list gives the focus on to one of its options, so it is no stop of Tab itself. */
const wrongControl = '[tabindex="-1"][aria-invalid="true"]:not(:disabled, [aria-hidden="true"], [inert], [inert] *)';
const wrongFields = '[data-slot="field"][data-invalid]';
const textIn = (element: Element | null): string =>
  [...(element?.childNodes ?? [])]
    .filter((node) => !(node instanceof Element && node.getAttribute('aria-hidden') === 'true'))
    .map((node) => node.textContent)
    .join('')
    .trim();

/** From the page and not from React: there the fields stand in the order that people see, with the words that they see. */
const readFields = (form: HTMLFormElement): readonly WrongField[] =>
  [...form.querySelectorAll<HTMLElement>(wrongFields)].map((element) => ({
    element,
    label: textIn(element.querySelector('[data-slot="field-label"]')),
    message: textIn(element.querySelector('[data-slot="field-error-text"]')),
  }));

/** The element with that id or name, and the `Field` around it when there is one. */
function placeOf(field: string, root: ParentNode): Element | null {
  const name = CSS.escape(field);
  const control = root.querySelector(`[id="${name}"], [name="${name}"]`);
  return control?.closest('[data-slot="field"]') ?? control;
}

function goTo(place: Element): void {
  openPartsAround(place);
  const all = [...(place.matches(tabStops) ? [place as HTMLElement] : place.querySelectorAll<HTMLElement>(tabStops))];
  const control =
    all.find((one) => one.getAttribute('aria-invalid') === 'true') ??
    place.querySelector<HTMLElement>(wrongControl) ??
    all[0];
  // With its label, and not under a bar that stays at the top.
  place.scrollIntoView({ block: 'center', inline: 'nearest' });
  control?.focus({ preventScroll: true });
}

/**
 * What is wrong in a long form, at its start, with a link to each field. After a submit that failed it takes the focus, so
 * that everybody knows how much there is to do. In a short form the messages at the fields are enough. Each field keeps its
 * own message too.
 */
export function ErrorSummary({ errors, title, ref, ...props }: ErrorSummaryProps): React.ReactElement {
  const { strings } = useDesign();
  const titleId = React.useId();
  const [root, setRoot] = useOwnElement(ref);
  const answer = React.useContext(FormErrorsContext);
  const [submits, countSubmit] = React.useReducer((count: number) => count + 1, 0);
  const [found, setFound] = React.useState<readonly WrongField[]>([]);
  const [right, setRight] = React.useState<ReadonlySet<Element>>(new Set());
  const reads = errors === undefined;

  const lines = reads
    ? found.map(({ element, label, message }, index) => ({
        key: index,
        label,
        message,
        href: '#',
        isRight: right.has(element),
        go: () => goTo(element),
      }))
    : errors.map(({ field, label, message }, index) => ({
        key: index,
        label,
        message,
        href: `#${field ?? ''}`,
        isRight: false,
        go:
          field === undefined
            ? undefined
            : () => {
                const place = placeOf(field, root?.closest('form') ?? document);
                if (place) goTo(place);
              },
      }));
  const isShown = lines.some(({ isRight }) => !isRight);

  const form = root?.closest('form') ?? null;
  React.useEffect(() => {
    if (!form) return;
    const onSubmit = ({ target }: Event): void => {
      if (target === form) countSubmit();
    };
    const onReset = ({ target, defaultPrevented }: Event): void => {
      if (target === form && !defaultPrevented) setFound([]);
    };
    // On the document: by then React has heard of it, and the fields know whether they are right.
    const { ownerDocument } = form;
    ownerDocument.addEventListener('submit', onSubmit);
    ownerDocument.addEventListener('reset', onReset);
    return () => {
      ownerDocument.removeEventListener('submit', onSubmit);
      ownerDocument.removeEventListener('reset', onReset);
    };
  }, [form]);

  // After a submit, and when a server has answered. A page that comes with errors does not take the focus by itself.
  const known = React.useRef({ submits, answer, isShown });
  const look = React.useEffectEvent((takesFocus: boolean): void => {
    if (!root) return;
    const fields = reads && form ? readFields(form) : [];
    if (reads) {
      // It must be in sight before it can have the focus, and the next key of a fast person is for it.
      flushSync(() => {
        setFound(fields);
        setRight(new Set());
      });
    }
    if (!takesFocus || (reads ? fields.length === 0 : !isShown)) return;
    root.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'nearest' });
  });
  React.useEffect(() => {
    const before = known.current;
    known.current = { submits, answer, isShown };
    const hasSubmit = before.submits !== submits;
    const hasAnswer = reads && before.answer !== answer && answer !== undefined;
    // Errors of the app can come long after the submit.
    const hasErrors = !reads && isShown && !before.isShown;
    if (!hasSubmit && !hasAnswer && !hasErrors) return;
    // `Form` puts the focus in the first wrong field, in an effect that is later than this one.
    queueMicrotask(() => look(true));
  }, [submits, answer, reads, isShown]);

  const lookAtStart = React.useEffectEvent((): void => {
    if (reads && answer !== undefined) queueMicrotask(() => look(false));
  });
  React.useEffect(() => {
    if (form) lookAtStart();
  }, [form]);

  React.useEffect(() => {
    if (!form || found.length === 0) return;
    const observer = new MutationObserver(() => {
      // A field that is gone asks for nothing any more, and nobody can go there.
      if (!found.every(({ element }) => form.contains(element)))
        setFound(found.filter(({ element }) => form.contains(element)));
      const now = found.map(({ element }) => element).filter((element) => !element.matches(wrongFields));
      // The same set as long as the same fields are in it: a form with a long list changes often.
      setRight((last) => (now.length === last.size && now.every((one) => last.has(one)) ? last : new Set(now)));
    });
    observer.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-invalid'] });
    return () => observer.disconnect();
  }, [form, found]);

  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for fields, and has a look of its own.
      role="group"
      aria-labelledby={titleId}
      tabIndex={-1}
      {...props}
      ref={setRoot}
      data-slot="error-summary"
      hidden={!isShown}
    >
      <Banner tone="danger" live={false} title={<span id={titleId}>{title ?? strings.errorSummary}</span>}>
        {/* Safari forgets that a list without bullets is a list. */}
        {/* oxlint-disable-next-line jsx-a11y/no-redundant-roles */}
        <ul role="list" data-slot="error-summary-list">
          {lines.map(({ key, label, message, href, isRight, go }) => {
            const words = label ? `${label}: ${message}` : message;
            return (
              <li key={key} data-slot="error-summary-item" data-complete={isRight ? '' : undefined}>
                {isRight ? (
                  <span data-slot="error-summary-icon">
                    <Icon name="check" />
                  </span>
                ) : null}
                {go ? (
                  <Link
                    href={href}
                    onClick={(event) => {
                      event.preventDefault();
                      go();
                    }}
                  >
                    {words}
                  </Link>
                ) : (
                  <span>{words}</span>
                )}
                {isRight ? <span data-visually-hidden="">, {strings.ruleMet}</span> : null}
              </li>
            );
          })}
        </ul>
      </Banner>
    </div>
  );
}
