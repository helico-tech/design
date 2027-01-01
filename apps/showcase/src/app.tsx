import { DesignProvider, Text, Toaster, toast } from '@helico-tech/ui';
import * as React from 'react';
import { type LoadedDesign, loadStyles } from './designs';
import { pages } from './pages/registry';
import { Arrival, readSettings, ShowcaseContext, useAddress } from './settings';
import { Bar } from './views/bar';
import { Compare } from './views/compare';
import { Home } from './views/home';
import { Kit } from './views/kit';

/** The messages of the page. An "Undo" of a page that people have left would do nothing, so they go away with it. */
function Messages({ page }: { page: string }): React.ReactElement {
  React.useEffect(() => () => toast.close(), [page]);
  return <Toaster />;
}

function View({ path }: { path: string }): React.ReactElement {
  const [, section] = path.split('/');
  if (section === '') return <Home />;
  if (section === 'kit') return <Kit />;
  if (section === 'compare') return <Compare />;
  const page = pages.find(({ id }) => id === section);
  if (!page) return <Text tone="danger">There is no page “{section}”.</Text>;
  return (
    <>
      <page.Component />
      <Messages page={page.id} />
    </>
  );
}

/** The design that has its styles: until those of the next one are there, the page keeps the one that it wears. */
function useStyledDesign(id: string): { design: string; problems: readonly string[] } {
  const [styled, setStyled] = React.useState<{ design: string; problems: readonly string[] }>({
    design: id,
    problems: [],
  });
  React.useEffect(() => {
    let isLast = true;
    const wear = async (): Promise<void> => {
      const problems = await loadStyles(id);
      if (!isLast) return;
      // At the start it wears this one already, and then nothing has to be drawn again.
      setStyled((worn) =>
        worn.design === id && worn.problems.length === problems.length ? worn : { design: id, problems },
      );
    };
    void wear();
    return () => {
      isLast = false;
    };
  }, [id]);
  return styled;
}

export function App({ designs }: { designs: readonly LoadedDesign[] }): React.ReactElement {
  const { path, search } = useAddress();
  const settings = readSettings(search, designs);
  const styled = useStyledDesign(settings.design);
  const design = designs.find(({ id }) => id === styled.design)?.definition;
  const { scheme, density, dir, accent, transparency, embed } = settings;
  const page = pages.find(({ id }) => path === `/${id}`);
  // Before the effects of the page itself, which can have a better title.
  React.useLayoutEffect(() => {
    document.title = page ? `${page.title} - Veldhaven Ferries` : 'Showcase';
  }, [page]);
  const view = (
    <React.Suspense>
      <View path={path} />
      <Arrival address={path + search} />
    </React.Suspense>
  );
  return (
    <ShowcaseContext value={{ settings, designs }}>
      <DesignProvider
        root
        design={design}
        // Its people read English and live by a clock of 24 hours.
        locale="en-GB"
        // The data has the clock of the harbour, wherever the reader is.
        timeZone="UTC"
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
            <Bar problems={styled.problems} />
            <div className="stage">
              <DesignProvider contained>{view}</DesignProvider>
            </div>
          </>
        )}
      </DesignProvider>
    </ShowcaseContext>
  );
}
