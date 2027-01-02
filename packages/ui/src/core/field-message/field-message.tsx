import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { FieldContext } from '../../field/field-context';
import { Icon } from '../../icons/icon';

/**
 * What is wrong, below the control. After a submit the `Field` says the same at the place of its errors, and then this one
 * is only there for people who hear the page.
 */
export function FieldMessage({
  id,
  text,
  obstacle,
}: {
  id: string;
  text: string;
  obstacle: string;
}): React.ReactElement {
  const field = React.useContext(FieldContext);
  const draw = (isSaidAlready: boolean): React.ReactElement => (
    <div id={id} data-slot="field-message" data-visually-hidden={isSaidAlready ? '' : undefined}>
      <Icon name="danger" />
      <span>{text}</span>
    </div>
  );
  return (
    <div aria-live="polite">
      {text === '' ? null : field ? (
        <BaseField.Validity>{({ error }) => draw(error !== '' && error === obstacle)}</BaseField.Validity>
      ) : (
        draw(false)
      )}
    </div>
  );
}
