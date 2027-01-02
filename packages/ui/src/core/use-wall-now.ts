import { useHydrated } from './use-hydrated';
import { useNow } from './use-now';
import { toWallTime } from './zone';

/**
 * What the clock on the wall of `timeZone` says: `fixed`, or the time of now, which moves on by itself. `undefined` in the
 * HTML of a server without `fixed`: its clock can have another day than the one of the reader.
 */
export function useWallNow(fixed: string | undefined, timeZone: string | undefined): string | undefined {
  const isHydrated = useHydrated();
  const now = useNow(fixed === undefined && isHydrated ? undefined : 0);
  return fixed ?? (isHydrated ? (toWallTime(now, timeZone) ?? undefined) : undefined);
}
