import { Select } from '@helico-tech/ui';
import type * as React from 'react';
import { kitEntries } from '../kit/registry';
import { SmallWindow } from '../kit/small-window';
import { pages } from '../pages/registry';
import { addressOf, followLink, useAddress, useQueryState, useShowcase } from '../settings';

const pageGroups = [
  { label: 'Pages', options: pages.map(({ id, title }) => ({ value: id, label: title })) },
  { label: 'Kit', options: kitEntries.map(({ name }) => ({ value: `kit/${name}`, label: name })) },
];
const known = new Set(pageGroups.flatMap(({ options }) => options.map(({ value }) => value)));

/** Windows that people have. */
const windows = [
  { value: '1280', label: 'Desktop, 1280 px', width: 1280, height: 800 },
  { value: '860', label: 'Tablet, 860 px', width: 860, height: 1100 },
  { value: '390', label: 'Phone, 390 px', width: 390, height: 780 },
] as const;

/** One page in every design. Each is a document of its own, so that no style or popup can mix. */
export function Compare(): React.ReactElement {
  const { designs } = useShowcase();
  // The frames follow every setting in the address.
  useAddress();
  const [asked, setPage] = useQueryState('page', pages[0]?.id ?? 'kit/button');
  const [width, setWidth] = useQueryState('width', '1280');
  const page = known.has(asked) ? asked : 'kit/button';
  const size = windows.find(({ value }) => value === width) ?? windows[0];
  return (
    <main className="compare">
      <div className="compare-choice">
        <h1>Compare</h1>
        <Select aria-label="Page" items={pageGroups} value={page} onValueChange={setPage} />
        <Select aria-label="Width" items={windows} value={size.value} onValueChange={setWidth} />
      </div>
      <div className="compare-frames" data-width={size.value}>
        {designs.map(({ id, definition }) => (
          <figure key={id}>
            <figcaption>
              <a href={addressOf(`/${page}`, { page: null, width: null, design: id })} onClick={followLink}>
                {definition.name}
              </a>
            </figcaption>
            <SmallWindow
              title={`${page} in ${definition.name}`}
              width={size.width}
              height={size.height}
              source={addressOf(`/${page}`, { page: null, width: null, design: id, embed: '1', window: 'active' })}
            />
          </figure>
        ))}
      </div>
    </main>
  );
}
