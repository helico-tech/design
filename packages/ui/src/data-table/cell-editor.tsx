'use client';

import * as React from 'react';
import { fill } from '../core/locale';
import { useDesign } from '../design/provider';
import { TextField } from '../text-field/text-field';
import type { DataTableColumn } from './columns';
import type { OpenEdit } from './data-table-row';

interface CellEditorProps<Row> {
  edit: OpenEdit;
  row: Row;
  column: DataTableColumn<Row>;
  onSave: (value: string) => void;
  onCancel: () => void;
}

/** The field in a cell. Enter saves, Escape does not, and who goes elsewhere saves too. */
export function CellEditor<Row>({ edit, row, column, onSave, onCancel }: CellEditorProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  const [value, setValue] = React.useState(edit.value);
  const root = React.useRef<HTMLDivElement>(null);
  const problemId = React.useId();
  React.useLayoutEffect(() => {
    const field = root.current?.querySelector<HTMLElement>('input, textarea, select, button, [tabindex="0"]');
    field?.focus({ preventScroll: true });
    if (field instanceof HTMLInputElement) field.select();
  }, []);
  const shared = { label: column.header, problem: edit.problem };
  return (
    <div
      ref={root}
      data-slot="data-table-editor"
      data-invalid={edit.problem === undefined ? undefined : ''}
      data-loading={edit.isSaving ? '' : undefined}
    >
      {column.edit?.field ? (
        column.edit.field({ ...shared, row, value, save: onSave, cancel: onCancel })
      ) : (
        <TextField
          size="xs"
          aria-label={shared.label}
          aria-describedby={edit.problem === undefined ? undefined : problemId}
          invalid={edit.problem !== undefined}
          readOnly={edit.isSaving}
          value={value}
          onValueChange={setValue}
          onKeyDown={(event) => {
            // While people choose a character with an input method, Enter belongs to that.
            if (event.nativeEvent.isComposing) return;
            if (event.key !== 'Enter' && event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (event.key === 'Enter') onSave(value);
            else onCancel();
          }}
          onBlur={() => {
            if (!edit.isSaving) onSave(value);
          }}
        />
      )}
      {edit.problem === undefined ? null : (
        <span id={problemId} role="alert" data-slot="data-table-problem">
          {fill(strings.notSaved, { reason: edit.problem })}
        </span>
      )}
    </div>
  );
}
