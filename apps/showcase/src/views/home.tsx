import type * as React from 'react';
import { kitEntries } from '../kit/registry';
import { pages } from '../pages/registry';
import { addressOf, followLink } from '../settings';

export function Home(): React.ReactElement {
  return (
    <main className="home">
      <h1>Showcase</h1>
      <p>One set of components, shown in every design. The switches above change the look and nothing else.</p>
      <ul>
        {pages.map(({ id, title, description }) => (
          <li key={id}>
            <a href={addressOf(`/${id}`)} onClick={followLink}>
              {title}
            </a>
            <p>{description}</p>
          </li>
        ))}
        <li>
          <a href={addressOf('/kit')} onClick={followLink}>
            Kit
          </a>
          <p>All {kitEntries.length} components in every size, variant and state.</p>
        </li>
        <li>
          <a href={addressOf('/compare')} onClick={followLink}>
            Compare
          </a>
          <p>The same page in all designs, side by side.</p>
        </li>
      </ul>
    </main>
  );
}
