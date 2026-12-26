import * as React from 'react';

/** `/` goes to the search field from anywhere where people do not type. */
export function useSearchKey(field: React.RefObject<HTMLInputElement | null>): void {
  React.useEffect(() => {
    const listen = (event: KeyboardEvent): void => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const { target } = event;
      if (target instanceof Element && target.closest('input, textarea, [role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault();
      field.current?.select();
      field.current?.focus();
    };
    addEventListener('keydown', listen);
    return () => removeEventListener('keydown', listen);
  }, [field]);
}
