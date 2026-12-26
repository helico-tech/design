import { Button, Dialog, Field, Fieldset, FocusShell, FormSection, Item, ItemGroup, TextField } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

/**
 * People who hear a page hear what comes first. So the title is first in the document, also when a design shows it at
 * another place, and nothing that can get the focus stands before it.
 */
const containers: [name: string, first: string, title: string, node: React.ReactElement][] = [
  [
    'fieldset',
    'fieldset-legend',
    'fieldset-legend',
    <Fieldset key="" legend="Ship" description="On the ticket." error="Not this one.">
      <TextField aria-label="Name" />
    </Fieldset>,
  ],
  [
    'form-section',
    'form-section-header',
    'form-section-title',
    <FormSection key="" title="Ship" description="On the ticket." footer={<Button>Save</Button>}>
      <TextField aria-label="Name" />
    </FormSection>,
  ],
  [
    'field',
    'field-label',
    'field-label',
    <Field key="" label="Ship" description="On the ticket." error="Not this one.">
      <TextField />
    </Field>,
  ],
  [
    'item-group',
    'item-group-title',
    'item-group-title',
    <ItemGroup key="" title="Ship">
      <Item title="Tij" onClick={() => undefined} />
    </ItemGroup>,
  ],
  [
    'dialog',
    'dialog-header',
    'dialog-title',
    <Dialog key="" title="Ship" description="On the ticket." footer={<Button>Save</Button>} defaultOpen>
      <TextField aria-label="Name" />
    </Dialog>,
  ],
  [
    'focus-shell-panel',
    'focus-shell-header',
    'focus-shell-title',
    <FocusShell key="" title="Ship" description="On the ticket." brand="Tij" legal="Terms">
      <TextField aria-label="Name" />
    </FocusShell>,
  ],
];

describe.each(designs)('In $id', (design) => {
  test.each(containers)('%s has its title first', async (name, first, title, node) => {
    await renderIn(design, node);
    await expect.poll(() => document.querySelectorAll(`[data-slot="${name}"]`).length).toBe(1);
    const start = [...slot(name).children].find((part) => !part.hasAttribute('data-base-ui-focus-guard'));
    expect(start).toBe(slot(first));
    const before = [...slot(name).querySelectorAll('button, input, a, textarea, [tabindex]')].filter(
      (element) => element.compareDocumentPosition(slot(title)) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(before).toEqual([]);
  });
});
