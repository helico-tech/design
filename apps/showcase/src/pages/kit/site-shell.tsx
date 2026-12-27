import {
  Button,
  Checkbox,
  Container,
  DrawerClose,
  Heading,
  Link,
  Prose,
  SiteAsideTrigger,
  SiteShell,
  type SiteShellProps,
  Stack,
  Text,
} from '@helico-tech/ui';
import { Waves } from 'lucide-react';
import { ForceLook, Panel } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const headings = [
  { id: 'storm', label: 'The storm' },
  { id: 'berth', label: 'A berth too short', level: 3 },
  { id: 'after', label: 'What we do now' },
] as const;

function Site({ children, ...props }: Partial<SiteShellProps>): React.ReactElement {
  return (
    <SiteShell
      brand={{ name: 'Veldhaven Ferries', logo: <Waves />, href: '#home' }}
      nav={[
        { label: 'Stories', href: '#stories', current: true },
        { label: 'Ships', href: '#ships' },
        { label: 'Crossings', href: '#crossings' },
      ]}
      actions={<Button size="sm">Book</Button>}
      footer={
        <>
          <Link appearance="quiet" href="#contact">
            Contact
          </Link>
          <Link appearance="quiet" href="#terms">
            Terms
          </Link>
        </>
      }
      note="Made in Veldhaven, 2026"
      {...props}
    >
      {children ?? (
        <Container width="prose">
          <Stack>
            <Heading level={1}>Why the 07:10 left early</Heading>
            <Prose>
              {headings.map(({ id, label }) => (
                <section key={id}>
                  <h2 id={id}>{label}</h2>
                  <p>
                    The wind turned to the west at five in the morning, and the captain had twenty minutes to choose. A
                    ship that waits at the quay in such a sea does not wait, it works.
                  </p>
                  <p>
                    So the Meridiaan left with eleven cars fewer than were booked, and came to Skarholm before the worst
                    of it. The others went with the next one.
                  </p>
                </section>
              ))}
            </Prose>
          </Stack>
        </Container>
      )}
    </SiteShell>
  );
}

export default function SiteShellKit(): React.ReactElement {
  return (
    <>
      <Panel title="A website" note="The document scrolls, and not a part of it.">
        <Scene id="site-shell/article" height={720} />
        <Scene id="site-shell/plain" height={480} />
      </Panel>
      <Panel title="Long names" note="Nothing is cut: a name and the links take a second line.">
        <Scene id="site-shell/long" height={480} width={390} />
        <Scene id="site-shell/long" height={480} />
      </Panel>
      <Panel title="On a phone">
        <Scene id="site-shell/article" height={640} width={390} />
        <Scene id="site-shell/menu" height={640} width={390} />
      </Panel>
      <Panel title="With filters" note="Beside the page when there is room, and else in a drawer.">
        <Scene id="site-shell/aside" height={480} />
        <Scene id="site-shell/aside" height={480} width={390} />
        <Scene id="site-shell/aside-open" height={480} width={390} />
      </Panel>
      <Panel title="Links under the pointer">
        <Scene id="site-shell/hover" height={480} />
        <Scene id="site-shell/active" height={480} />
        <Scene id="site-shell/focus" height={480} />
      </Panel>
    </>
  );
}

const parts = 'site-shell-link site-shell-brand site-shell-contents-link site-shell-skip-link';

const Filtered = (): React.ReactElement => (
  <Site
    aside={{
      title: 'Filters',
      children: (
        <Stack gap="sm">
          <Checkbox label="Late" defaultChecked />
          <Checkbox label="Cancelled" />
        </Stack>
      ),
      footer: <DrawerClose variant="primary">Show 48 crossings</DrawerClose>,
    }}
  >
    <Container>
      <Stack>
        <Heading level={1}>Archive</Heading>
        <SiteAsideTrigger>Filters</SiteAsideTrigger>
        <Text>48 crossings were late.</Text>
      </Stack>
    </Container>
  </Site>
);

export const scenes = {
  aside: () => <Filtered />,
  'aside-open': () => (
    <PressOnce name="Filters">
      <Filtered />
    </PressOnce>
  ),
  article: () => <Site contents={headings} sticky />,
  plain: () => (
    <Site nav={[]} actions={undefined} footer={undefined}>
      <Container width="prose">
        <Text>A site with one page.</Text>
      </Container>
    </Site>
  ),
  long: () => (
    <Site
      brand={{ name: 'Donaudampfschifffahrtsgesellschaft Veldhaven und Skarholm', logo: <Waves />, href: '#home' }}
      nav={['Fahrplanauskunft', 'Betriebsgenehmigungen', 'Rechtsschutzversicherung', 'Schiffe', 'Unternehmen'].map(
        (label, index) => ({ label, href: `#${label}`, current: index === 0 }),
      )}
      actions={<Button size="sm">Jetzt buchen</Button>}
    />
  ),
  menu: () => (
    <PressOnce name="Menu">
      <Site contents={headings} />
    </PressOnce>
  ),
  hover: () => (
    <ForceLook look="hover" slot={parts}>
      <Site contents={headings} />
    </ForceLook>
  ),
  active: () => (
    <ForceLook look="active" slot={parts}>
      <Site contents={headings} />
    </ForceLook>
  ),
  focus: () => (
    <ForceLook look="focus" slot={parts}>
      <Site contents={headings} />
    </ForceLook>
  ),
};
