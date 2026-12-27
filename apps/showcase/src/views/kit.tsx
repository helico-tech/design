import { Text } from '@helico-tech/ui';
import * as React from 'react';
import { type KitEntry, kitEntries, type KitModule } from '../kit/registry';
import { addressOf, followLink, useAddress, useShowcase } from '../settings';

const lazyModules = new Map<string, Promise<KitModule>>();

function useKitModule({ name, load }: Required<KitEntry> & { load: () => Promise<KitModule> }): KitModule {
  let module = lazyModules.get(name);
  if (!module) {
    module = load();
    lazyModules.set(name, module);
  }
  return React.use(module);
}

function KitContent({ entry, scene }: { entry: KitEntry; scene?: string | undefined }): React.ReactElement {
  if (!entry.load) return <Text tone="danger">There is no kit page for “{entry.name}” yet.</Text>;
  return <LoadedKit entry={{ ...entry, load: entry.load }} scene={scene} />;
}

function LoadedKit({
  entry,
  scene,
}: {
  entry: KitEntry & { load: () => Promise<KitModule> };
  scene: string | undefined;
}): React.ReactElement {
  const module = useKitModule(entry);
  const Component = scene ? module.scenes?.[scene] : module.default;
  if (!Component)
    return (
      <Text tone="danger">
        “{entry.name}” has no scene “{scene}”.
      </Text>
    );
  return <Component />;
}

function Components({ current }: { current?: string }): React.ReactElement {
  const ref = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    // The list scrolls by itself, and the page must stay where it is.
    const link = ref.current?.querySelector<HTMLElement>('[aria-current]');
    if (link && ref.current) ref.current.scrollTop = link.offsetTop - ref.current.clientHeight / 2;
  }, [current]);
  return (
    <nav aria-label="Components" ref={ref} data-overview={current ? undefined : ''}>
      {current ? (
        <a href={addressOf('/kit')} onClick={followLink}>
          All components
        </a>
      ) : null}
      {kitEntries.map(({ name }) => (
        <a
          key={name}
          href={addressOf(`/kit/${name}`)}
          onClick={followLink}
          aria-current={name === current ? 'page' : undefined}
        >
          {name}
        </a>
      ))}
    </nav>
  );
}

/** The parts of a long page, to go to one without scrolling past the others. */
function Jumps({ within }: { within: HTMLElement | null }): React.ReactElement | null {
  const parts = [...(within?.querySelectorAll<HTMLElement>('.kit-panel > h3') ?? [])];
  if (parts.length < 3) return null;
  return (
    <nav aria-label="On this page" className="kit-jumps">
      {parts.map((part) => (
        <button key={part.id} type="button" onClick={() => part.scrollIntoView({ block: 'start' })}>
          {part.textContent}
        </button>
      ))}
    </nav>
  );
}

/** `/kit` lists the components, `/kit/button` shows one, `/kit/dialog/md` one scene that fills the window. */
export function Kit(): React.ReactElement {
  const { path } = useAddress();
  const { settings } = useShowcase();
  const [shown, setShown] = React.useState<HTMLElement | null>(null);
  const [, , name, scene] = path.split('/');
  const entry = kitEntries.find((one) => one.name === name);
  if (name && !entry) return <Text tone="danger">ui has no component “{name}”.</Text>;

  if (entry && scene) {
    return (
      <div className="scene" data-component={name}>
        <KitContent entry={entry} scene={scene} />
      </div>
    );
  }
  return (
    <div className="kit">
      {settings.embed || !entry ? null : <Components current={entry.name} />}
      <main>
        <h1>{name ?? `${kitEntries.length} components`}</h1>
        {entry ? (
          <>
            {settings.embed ? null : <Jumps within={shown} />}
            <article key={entry.name} ref={setShown}>
              <KitContent entry={entry} />
            </article>
          </>
        ) : (
          <Components />
        )}
      </main>
    </div>
  );
}
