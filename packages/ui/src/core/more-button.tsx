import * as React from 'react';
import { Button } from '../button/button';
import { useDesign } from '../design/provider';

export interface MoreButtonProps {
  state: 'failed' | 'loading' | 'ready';
  onMore: (() => void) | undefined;
  /** When everything is there the button goes away. People who pressed it then go on where they were: at the last row. */
  onFocusLost: () => void;
}

/** Below a list that has more on the server, also for when it did not come. */
export function MoreButton({ state, onMore, onFocusLost }: MoreButtonProps): React.ReactElement {
  const { strings } = useDesign();
  const ref = React.useRef<HTMLButtonElement>(null);
  const loseFocus = React.useEffectEvent(onFocusLost);
  React.useLayoutEffect(() => {
    const button = ref.current;
    return () => {
      // It is still in the page here.
      if (button && button === document.activeElement) loseFocus();
    };
  }, []);
  return (
    <>
      {state === 'failed' ? <span role="alert">{strings.loadFailed}</span> : null}
      <Button ref={ref} size="sm" loading={state === 'loading'} onClick={() => onMore?.()}>
        {state === 'failed' ? strings.retry : strings.loadMore}
      </Button>
    </>
  );
}
