import * as React from 'react';
import { useDesign } from '../design/provider';
import { browserPlatform, type Platform, type ShownKeys, showKeys } from './keys';
import { useHydrated } from './use-hydrated';

/**
 * Whose keys to show. A server only knows it when the app says so with `platform` on the `DesignProvider`. Without that
 * the first drawing has `known: false`: the keys keep their place and nobody sees the wrong ones.
 */
export function usePlatform(): { platform: Platform; known: boolean } {
  const { platform } = useDesign();
  const hydrated = useHydrated();
  if (platform) return { platform, known: true };
  return hydrated ? { platform: browserPlatform(), known: true } : { platform: 'other', known: false };
}

export function useShownKeys(keys: string): ShownKeys & { known: boolean } {
  const { strings } = useDesign();
  const { platform, known } = usePlatform();
  return { ...showKeys(keys, platform, strings), known };
}

/** A part for each key, with what stands between them. `slot` is the one of the component that shows them. */
export function KeyCaps({ keys, joint, slot }: Omit<ShownKeys, 'spoken'> & { slot: string }): React.ReactNode {
  return keys.map((key, index) => (
    // oxlint-disable-next-line react/no-array-index-key -- Keys never change their order.
    <React.Fragment key={index}>
      {index > 0 ? joint : null}
      <kbd data-slot={slot}>{key}</kbd>
    </React.Fragment>
  ));
}
