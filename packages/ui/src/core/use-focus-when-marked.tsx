import * as React from 'react';

interface MarkedItemProps extends React.ComponentProps<'div'> {
  item: React.RefObject<HTMLDivElement | null>;
  marked: boolean;
}

function MarkedItem({ item, marked, ...props }: MarkedItemProps): React.ReactElement {
  // Not a layout effect: Base UI must first plan to scroll to the item, and it does not after it has the focus.
  React.useEffect(() => {
    if (marked) item.current?.focus({ preventScroll: true });
  }, [item, marked]);
  return <div {...props} />;
}

/**
 * Props for an item of a list that opens. Base UI marks the first item at once but focuses it a frame later. Until then
 * the next key goes to the button and is lost, so someone who types quickly would choose the wrong item.
 */
export function useFocusWhenMarked(): {
  ref: React.RefObject<HTMLDivElement | null>;
  render: (props: React.ComponentProps<'div'>, state: { highlighted: boolean }) => React.ReactElement;
} {
  const item = React.useRef<HTMLDivElement>(null);
  return { ref: item, render: (props, { highlighted }) => <MarkedItem {...props} item={item} marked={highlighted} /> };
}
