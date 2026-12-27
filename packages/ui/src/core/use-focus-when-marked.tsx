import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';

interface MarkedItemProps extends React.ComponentProps<'div'> {
  as: React.ReactElement | undefined;
  item: React.RefObject<HTMLDivElement | null>;
  marked: boolean;
}

function MarkedItem({ as, item, marked, ref, ...props }: MarkedItemProps): React.ReactElement {
  // Not a layout effect: Base UI must first plan to scroll to the item, and it does not after it has the focus.
  React.useEffect(() => {
    if (marked) item.current?.focus({ preventScroll: true });
  }, [item, marked]);
  return useRender({ defaultTagName: 'div', render: as, ref, props });
}

/**
 * Props for an item of a list that opens. Base UI marks the first item at once but focuses it a frame later. Until then
 * the next key goes to the button and is lost, so someone who types quickly would choose the wrong item. `as` is the
 * element when it is no `<div>`, such as a link.
 */
export function useFocusWhenMarked(as?: React.ReactElement): {
  ref: React.RefObject<HTMLDivElement | null>;
  render: (props: React.ComponentProps<'div'>, state: { highlighted: boolean }) => React.ReactElement;
} {
  const item = React.useRef<HTMLDivElement>(null);
  return {
    ref: item,
    render: (props, { highlighted }) => <MarkedItem {...props} as={as} item={item} marked={highlighted} />,
  };
}
