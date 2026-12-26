'use client';

import * as React from 'react';
import { useDesign } from './provider';
import { publicTokens, type TokenName, type TokenType } from './tokens';

/** Pixels, milliseconds and font weights become numbers. Colours and the rest stay text that a canvas accepts. */
export type ResolvedToken<Name extends TokenName> = (typeof publicTokens)[Name] extends
  | 'dimension'
  | 'duration'
  | 'fontWeight'
  ? number
  : string;

export type ResolvedTokens<Name extends TokenName> = { readonly [Key in Name]: ResolvedToken<Key> };

/** The property that makes the browser compute a value of this type. */
const probeProperty: Record<TokenType, string> = {
  color: 'color',
  dimension: 'width',
  duration: 'transition-duration',
  fontFamily: 'font-family',
  fontWeight: 'font-weight',
  shadow: 'box-shadow',
  cubicBezier: 'transition-timing-function',
};

function readToken(probe: HTMLElement, name: TokenName): number | string {
  const type = publicTokens[name];
  const property = probeProperty[type];
  probe.style.setProperty(property, `var(--ui-${name})`);
  const computed = getComputedStyle(probe).getPropertyValue(property);
  if (type === 'duration') return Number.parseFloat(computed) * (computed.endsWith('ms') ? 1 : 1000);
  if (type === 'dimension' || type === 'fontWeight') return Number.parseFloat(computed);
  return computed;
}

function subscribeToScheme(onChange: () => void): () => void {
  const queries = [
    '(prefers-color-scheme: dark)',
    '(prefers-contrast: more)',
    '(prefers-reduced-motion: reduce)',
    '(pointer: coarse)',
  ].map((query) => matchMedia(query));
  for (const query of queries) query.addEventListener('change', onChange);
  // Apps may switch the scheme with an attribute or class of their own on the document element.
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true });
  return () => {
    for (const query of queries) query.removeEventListener('change', onChange);
    observer.disconnect();
  };
}

/**
 * Reads tokens for code that cannot use CSS: canvas drawing, virtual rows, chart scales. Follows the nearest scope,
 * including a nested dark area, and updates when scheme, accent, density or contrast change.
 *
 * `getComputedStyle` on a custom property returns the text `light-dark(...)`, which WebKit does not accept in a canvas.
 * A hidden element that uses the token returns the resolved value in every engine.
 *
 * Returns `null` until the scope is mounted.
 */
export function useResolvedTokens<const Name extends TokenName>(names: readonly Name[]): ResolvedTokens<Name> | null {
  const { scope, scheme, density, accent, transparency, windowState, design } = useDesign();
  const [values, setValues] = React.useState<ResolvedTokens<Name> | null>(null);
  const key = names.join(' ');

  React.useLayoutEffect(() => {
    if (!scope) return;
    const probe = document.createElement('span');
    probe.hidden = true;
    scope.append(probe);
    let previous = '';
    const read = (): void => {
      const entries = (key.split(' ') as Name[]).map((name) => [name, readToken(probe, name)] as const);
      const next = JSON.stringify(entries);
      if (next === previous) return;
      previous = next;
      setValues(Object.fromEntries(entries) as ResolvedTokens<Name>);
    };
    read();
    const unsubscribe = subscribeToScheme(read);
    return () => {
      unsubscribe();
      probe.remove();
    };
  }, [scope, key, scheme, density, accent, transparency, windowState, design]);

  return values;
}
