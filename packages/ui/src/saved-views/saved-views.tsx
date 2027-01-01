'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { useMoved } from '../core/drag-handle';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { moveBeside, placeAfterStep } from '../core/order';
import { markOverflow, useOverflowMarks } from '../core/overflow-marks';
import { showChosen } from '../core/show-chosen';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuSeparator } from '../menu/menu';
import { Popover } from '../popover/popover';
import { Stack } from '../stack/stack';
import { TextField } from '../text-field/text-field';

export interface SavedView {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** How many things are in it. */
  count?: number;
  /** A view of the app itself: nobody can change, rename or delete it. */
  fixed?: boolean;
}

export interface SavedViewsProps extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  /** What the views are of. Default: "Views". */
  label?: string;
  views: readonly SavedView[];
  /** The id of the one that is on. `null` when what people see is of no view. */
  value: string | null;
  onValueChange: (id: string) => void;
  /** Whether people changed the filters or the display since they chose the view. The app compares, because it has both. */
  changed?: boolean;
  /** Puts the filters and the display that people see now in the view. */
  onSave?: (id: string) => void;
  onSaveNew?: (name: string) => void;
  onReset?: () => void;
  onRename?: (id: string, name: string) => void;
  onDelete?: (id: string) => void;
  onShare?: (id: string) => void;
  /** All ids in their new order. */
  onReorder?: (ids: readonly string[]) => void;
}

/**
 * Named sets of filters and display options, beside each other above a list. It only shows and names them: the app has the
 * filters of `FilterBar`, the value of `DisplayOptions`, and what belongs to each view.
 */
export function SavedViews({
  label,
  views,
  value,
  onValueChange,
  changed = false,
  onSave,
  onSaveNew,
  onReset,
  onRename,
  onDelete,
  onShare,
  onReorder,
  ref,
  ...props
}: SavedViewsProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const current = views.find(({ id }) => id === value);
  const [nameRequest, setNaming] = React.useState<'new' | { id: string } | null>(null);
  const rename =
    typeof nameRequest === 'object' && nameRequest
      ? views.find(({ id, fixed }) => id === nameRequest.id && !fixed)
      : undefined;
  const naming = nameRequest === 'new' ? 'new' : rename ? 'rename' : null;
  if (nameRequest !== null && naming === null) setNaming(null);
  const ids = views.map(({ id }) => id);
  const moved = useMoved();
  const move = (step: 'down' | 'up'): void => {
    const place = current && placeAfterStep(ids, current.id, step);
    if (!current || !place) return;
    const next = moveBeside(ids, current.id, place);
    onReorder?.(next);
    moved.say(current.label, next.indexOf(current.id) + 1, next.length);
  };
  const isOwn = current !== undefined && !current.fixed;
  const items = [
    current && isOwn && changed && onSave && (
      <MenuItem key="save" onClick={() => onSave(current.id)}>
        {strings.viewSave}
      </MenuItem>
    ),
    onSaveNew && (
      <MenuItem key="new" onClick={() => setNaming('new')}>
        {strings.viewSaveNew}
      </MenuItem>
    ),
    changed && onReset && (
      <MenuItem key="reset" onClick={onReset}>
        {strings.viewReset}
      </MenuItem>
    ),
    current && onShare && (
      <MenuItem key="share" onClick={() => onShare(current.id)}>
        {strings.viewShare}
      </MenuItem>
    ),
    current && isOwn && onRename && (
      <MenuItem key="rename" onClick={() => setNaming({ id: current.id })}>
        {strings.viewRename}
      </MenuItem>
    ),
    current && onReorder && (
      <MenuItem key="up" disabled={!placeAfterStep(ids, current.id, 'up')} onClick={() => move('up')}>
        {strings.moveStart}
      </MenuItem>
    ),
    current && onReorder && (
      <MenuItem key="down" disabled={!placeAfterStep(ids, current.id, 'down')} onClick={() => move('down')}>
        {strings.moveEnd}
      </MenuItem>
    ),
    current && isOwn && onDelete && (
      <React.Fragment key="delete">
        <MenuSeparator />
        <MenuItem tone="danger" onClick={() => onDelete(current.id)}>
          {strings.viewDelete}
        </MenuItem>
      </React.Fragment>
    ),
  ].filter(Boolean);
  const hasMenu = items.length > 0;

  const [root, setRoot] = useOwnElement(ref);
  const [list, setList] = React.useState<HTMLElement | null>(null);
  const order = ids.join('\u0000');
  React.useLayoutEffect(() => {
    if (list) showChosen(list);
  }, [list, value, order]);
  useOverflowMarks(list);
  // Another view, or a word in one of them, does not change the size of the row.
  React.useLayoutEffect(() => {
    if (list) markOverflow(list);
  });
  // The button of the menu is another one while people type a name, and it goes away when there is nothing more to do.
  const before = React.useRef({ naming, hasMenu });
  React.useLayoutEffect(() => {
    const was = before.current;
    before.current = { naming, hasMenu };
    const isGone = (was.naming !== null && naming === null) || (was.hasMenu && !hasMenu);
    if (!isGone || !root) return;
    queueMicrotask(() => {
      if ((document.activeElement ?? document.body) !== document.body) return;
      const next = hasMenu ? ':scope > button' : '[aria-current]';
      (root.querySelector<HTMLElement>(next) ?? root.querySelector('button'))?.focus();
    });
  });

  const options = (
    <IconButton
      size="sm"
      label={fill(strings.viewMenu, { name: rename?.label ?? current?.label ?? strings.views })}
      icon={<Icon name="more" />}
    />
  );
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
    <div role="group" {...props} aria-label={label ?? strings.views} ref={setRoot} data-slot="saved-views">
      <div ref={setList} data-slot="saved-views-list">
        {views.map((view) => {
          const isOn = view.id === value;
          return (
            <button
              key={view.id}
              type="button"
              aria-current={isOn || undefined}
              data-slot="saved-views-item"
              data-selected={isOn ? '' : undefined}
              onClick={() => onValueChange(view.id)}
            >
              {view.icon}
              <span data-slot="saved-views-label">{view.label}</span>
              {view.count === undefined ? null : (
                <span data-slot="saved-views-count">{numberFormatter(locale).format(view.count)}</span>
              )}
              {isOn && changed ? <span data-slot="saved-views-changed">{strings.viewChanged}</span> : null}
            </button>
          );
        })}
      </div>
      {hasMenu && naming === null ? (
        <Menu align="end" trigger={options}>
          {items}
        </Menu>
      ) : null}
      {naming === null ? null : (
        <NameForm
          trigger={options}
          name={rename?.label ?? ''}
          onClose={() => setNaming(null)}
          onName={(name) => {
            if (naming === 'new') onSaveNew?.(name);
            else if (rename) onRename?.(rename.id, name);
          }}
        />
      )}
      {moved.region}
    </div>
  );
}

/** In the place of the menu, at the same button. */
function NameForm({
  trigger,
  name,
  onClose,
  onName,
}: {
  trigger: React.ReactElement;
  name: string;
  onClose: () => void;
  onName: (name: string) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const [text, setText] = React.useState(name);
  return (
    <Popover
      defaultOpen
      size="sm"
      align="end"
      aria-label={strings.viewName}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      trigger={trigger}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (text.trim() === '') return;
          onName(text.trim());
          onClose();
        }}
      >
        <Stack gap="md">
          <Field label={strings.viewName}>
            <TextField value={text} onValueChange={setText} />
          </Field>
          <Stack direction="row" justify="end">
            <Button type="submit" size="sm" variant="primary" disabled={text.trim() === ''}>
              {strings.viewSave}
            </Button>
          </Stack>
        </Stack>
      </form>
    </Popover>
  );
}
