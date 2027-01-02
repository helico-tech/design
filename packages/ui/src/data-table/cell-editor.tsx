'use client';

import * as React from 'react';
import { isForInputMethod } from '../core/keys';
import { fill } from '../core/locale';
import { useDesign } from '../design/provider';
import { TextField } from '../text-field/text-field';
import type { DataTableColumn } from './columns';
import type { OpenEdit, RowActions } from './data-table-row';

interface CellEditorProps<Row> {
  edit: OpenEdit;
  row: Row;
  column: DataTableColumn<Row>;
  draft: Pick<RowActions<Row>, 'keepDraft' | 'lastDraft'>;
  onSave: (value: string) => void;
  onCancel: () => void;
}

/** What a cell can hold that takes keys. */
export const cellFields = 'input, textarea, select, button, [tabindex="0"]';

/** The field in a cell. Enter saves, Escape does not, and who goes elsewhere saves too. */
export function CellEditor<Row>({
  edit,
  row,
  column,
  draft,
  onSave,
  onCancel,
}: CellEditorProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  // Rows that come in above make this field again, in the middle of a word.
  const [value, setValue] = React.useState(() => draft.lastDraft() ?? edit.value);
  const root = React.useRef<HTMLDivElement>(null);
  const problem = React.useRef<HTMLSpanElement>(null);
  const problemId = React.useId();
  const { lastDraft, keepDraft } = draft;
  React.useLayoutEffect(() => {
    const isBack = lastDraft() !== null;
    // Since then people can have gone elsewhere.
    if (isBack && document.activeElement !== null && document.activeElement !== document.body) return;
    const field = root.current?.querySelector<HTMLElement>(cellFields);
    field?.focus({ preventScroll: true });
    if (!(field instanceof HTMLInputElement)) return;
    if (isBack) field.setSelectionRange(field.value.length, field.value.length);
    else field.select();
  }, [lastDraft]);
  React.useLayoutEffect(() => {
    // Below the last row nobody would see why.
    if (root.current?.contains(document.activeElement))
      problem.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [edit.problem]);
  const shared = { label: column.header, problem: edit.problem };
  return (
    <div
      ref={root}
      data-slot="data-table-editor"
      data-invalid={edit.problem === undefined ? undefined : ''}
      data-loading={edit.isSaving ? '' : undefined}
    >
      {column.edit?.field ? (
        column.edit.field({ ...shared, row, value: edit.value, save: onSave, cancel: onCancel })
      ) : (
        <TextField
          size="xs"
          aria-label={shared.label}
          aria-describedby={edit.problem === undefined ? undefined : problemId}
          invalid={edit.problem !== undefined}
          readOnly={edit.isSaving}
          value={value}
          onValueChange={(next) => {
            setValue(next);
            keepDraft(next);
          }}
          onKeyDown={(event) => {
            // While people choose a character with an input method, Enter belongs to that.
            if (isForInputMethod(event)) return;
            if (event.key !== 'Enter' && event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (event.key === 'Enter') onSave(value);
            else onCancel();
          }}
          onBlur={() => {
            // What was refused is not asked again each time that people look elsewhere.
            if (!edit.isSaving && !(edit.problem !== undefined && value === edit.value)) onSave(value);
          }}
        />
      )}
      {edit.problem === undefined ? null : (
        <span ref={problem} id={problemId} role="alert" data-slot="data-table-problem">
          {fill(strings.notSaved, { reason: edit.problem })}
        </span>
      )}
    </div>
  );
}
