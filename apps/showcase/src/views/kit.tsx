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

/** `/kit` shows every component, `/kit/button` one, `/kit/dialog/md` one scene that fills the window. */
export function Kit(): React.ReactElement {
  const { path } = useAddress();
  const { settings } = useShowcase();
  const [, , name, scene] = path.split('/');
  const entries = name ? kitEntries.filter((entry) => entry.name === name) : kitEntries;
  if (entries.length === 0) return <Text tone="danger">ui has no component “{name}”.</Text>;

  if (scene) {
    const [entry] = entries;
    return (
      <div className="scene" data-component={name}>
        {entry ? <KitContent entry={entry} scene={scene} /> : null}
      </div>
    );
  }
  return (
    <div className="kit">
      {settings.embed ? null : (
        <nav aria-label="Components">
          {[{ name: '' }, ...kitEntries].map((entry) => (
            <a
              key={entry.name}
              href={addressOf(entry.name ? `/kit/${entry.name}` : '/kit')}
              onClick={followLink}
              aria-current={entry.name === (name ?? '') ? 'page' : undefined}
            >
              {entry.name || 'All components'}
            </a>
          ))}
        </nav>
      )}
      <main>
        <h1>{name ?? 'All components'}</h1>
        {entries.map((entry) => (
          <article key={entry.name} id={entry.name}>
            {name ? null : <h2>{entry.name}</h2>}
            <KitContent entry={entry} />
          </article>
        ))}
      </main>
    </div>
  );
}
