'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { moveBeside, placeAfterStep } from '../core/order';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuSeparator } from '../menu/menu';
import { Popover } from '../popover/popover';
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
  ...props
}: SavedViewsProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const current = views.find(({ id }) => id === value);
  const [naming, setNaming] = React.useState<'new' | 'rename' | null>(null);
  const ids = views.map(({ id }) => id);
  const move = (step: 'down' | 'up'): void => {
    const place = current && placeAfterStep(ids, current.id, step);
    if (place) onReorder?.(moveBeside(ids, current.id, place));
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
    isOwn && onRename && (
      <MenuItem key="rename" onClick={() => setNaming('rename')}>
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
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
    <div role="group" {...props} aria-label={label ?? strings.views} data-slot="saved-views">
      <div data-slot="saved-views-list">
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
              {view.label}
              {view.count === undefined ? null : (
                <span data-slot="saved-views-count">{numberFormatter(locale).format(view.count)}</span>
              )}
              {isOn && changed ? <span data-slot="saved-views-changed">{strings.viewChanged}</span> : null}
            </button>
          );
        })}
      </div>
      {items.length > 0 ? (
        <Menu
          align="end"
          trigger={
            <IconButton
              size="sm"
              label={fill(strings.viewMenu, { name: current?.label ?? strings.views })}
              icon={<Icon name="more" />}
            />
          }
        >
          {items}
        </Menu>
      ) : null}
      <NameForm
        key={naming}
        open={naming !== null}
        name={naming === 'rename' ? (current?.label ?? '') : ''}
        onClose={() => setNaming(null)}
        onName={(name) => {
          if (naming === 'new') onSaveNew?.(name);
          else if (current) onRename?.(current.id, name);
        }}
      />
    </div>
  );
}

function NameForm({
  open,
  name,
  onClose,
  onName,
}: {
  open: boolean;
  name: string;
  onClose: () => void;
  onName: (name: string) => void;
}): React.ReactElement | null {
  const { strings } = useDesign();
  const [text, setText] = React.useState(name);
  if (!open) return null;
  return (
    <Popover
      defaultOpen
      size="sm"
      aria-label={strings.viewName}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      trigger={
        <Button size="sm" variant="ghost">
          {strings.viewName}
        </Button>
      }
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
        <Field label={strings.viewName}>
          <TextField value={text} onValueChange={setText} />
        </Field>
        <Button type="submit" size="sm" variant="primary" disabled={text.trim() === ''}>
          {strings.viewSave}
        </Button>
      </form>
    </Popover>
  );
}
