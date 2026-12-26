import { DesignProvider, Text } from '@helico-tech/ui';
import * as React from 'react';
import type { LoadedDesign } from './designs';
import { pages } from './pages/registry';
import { readSettings, ShowcaseContext, useAddress } from './settings';
import { Bar } from './views/bar';
import { Compare } from './views/compare';
import { Home } from './views/home';
import { Kit } from './views/kit';

function View({ path }: { path: string }): React.ReactElement {
  const [, section] = path.split('/');
  if (section === '') return <Home />;
  if (section === 'kit') return <Kit />;
  if (section === 'compare') return <Compare />;
  const page = pages.find(({ id }) => id === section);
  if (!page) return <Text tone="danger">There is no page “{section}”.</Text>;
  return <page.Component />;
}

export function App({ designs }: { designs: readonly LoadedDesign[] }): React.ReactElement {
  const { path, search } = useAddress();
  const settings = readSettings(search, designs);
  const design = designs.find(({ id }) => id === settings.design)?.definition;
  const { scheme, density, dir, accent, transparency, embed } = settings;
  const page = pages.find(({ id }) => path === `/${id}`);
  React.useEffect(() => {
    document.title = page ? `${page.title} - Veldhaven Ferries` : 'Showcase';
  }, [page]);
  const view = (
    <React.Suspense>
      <View path={path} />
    </React.Suspense>
  );
  return (
    <ShowcaseContext value={{ settings, designs }}>
      <DesignProvider
        root
        design={design}
        scheme={scheme}
        density={density}
        direction={dir}
        accent={accent}
        transparency={transparency}
        className={embed ? 'embed' : 'showcase'}
      >
        {embed ? (
          view
        ) : (
          <>
            <Bar />
            <div className="stage">
              <DesignProvider contained>{view}</DesignProvider>
            </div>
          </>
        )}
      </DesignProvider>
    </ShowcaseContext>
  );
}
