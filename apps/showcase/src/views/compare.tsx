import { Select } from '@helico-tech/ui';
import * as React from 'react';
import { kitEntries } from '../kit/registry';
import { pages } from '../pages/registry';
import { addressOf, useAddress, useQueryState, useShowcase } from '../settings';

const pageGroups = [
  { label: 'Pages', options: pages.map(({ id, title }) => ({ value: id, label: title })) },
  { label: 'Kit', options: kitEntries.map(({ name }) => ({ value: `kit/${name}`, label: name })) },
];
const known = new Set(pageGroups.flatMap(({ options }) => options.map(({ value }) => value)));

const widths = [
  { value: '1280', label: 'Desktop, 1280 px' },
  { value: '860', label: 'Tablet, 860 px' },
  { value: '390', label: 'Phone, 390 px' },
];

/** A page at the width of a real window, made smaller until it fits. */
function Frame({ title, source, width }: { title: string; source: string; width: number }): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(1, size.width / width);
  return (
    <div className="compare-frame" ref={ref}>
      {/* oxlint-disable-next-line react/iframe-missing-sandbox -- Our own page, which needs its scripts and its origin. */}
      {scale > 0 ? <iframe title={title} src={source} style={{ width, height: size.height / scale, scale }} /> : null}
    </div>
  );
}

/** One page in every design. Each is a document of its own, so that no style or popup can mix. */
export function Compare(): React.ReactElement {
  const { designs } = useShowcase();
  // The frames follow every setting in the address.
  useAddress();
  const [asked, setPage] = useQueryState('page', pages[0]?.id ?? 'kit/button');
  const [width, setWidth] = useQueryState('width', '1280');
  const page = known.has(asked) ? asked : 'kit/button';
  return (
    <main className="compare">
      <div className="compare-choice">
        <h1>Compare</h1>
        <Select aria-label="Page" items={pageGroups} value={page} onValueChange={setPage} />
        <Select aria-label="Width" items={widths} value={width} onValueChange={setWidth} />
      </div>
      <div className="compare-frames">
        {designs.map(({ id, definition }) => (
          <figure key={id}>
            <figcaption>{definition.name}</figcaption>
            <Frame
              title={`${page} in ${definition.name}`}
              width={Number(widths.find(({ value }) => value === width)?.value ?? 1280)}
              source={addressOf(`/${page}`, { page: null, width: null, design: id, embed: '1', window: 'active' })}
            />
          </figure>
        ))}
      </div>
    </main>
  );
}
