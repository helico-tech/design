import { Avatar, HoverCard, Link, Stack, Text } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const captain = (
  <Stack direction="row" gap="sm" align="center">
    <Avatar name="Ines Achterberg" color="auto" />
    <Stack gap="none">
      <Text>Ines Achterberg</Text>
      <Text tone="secondary">Captain of the Meridiaan since 2019</Text>
    </Stack>
  </Stack>
);

export default function HoverCardKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Only with a pointer. Everything in it is on the page behind the link too.">
        <Text>
          Signed by <HoverCard trigger={<Link href="#achterberg">Ines Achterberg</Link>}>{captain}</HoverCard> at 06:52.
        </Text>
      </Panel>
      <Panel title="Open">
        <Scene id="hover-card/open" height={240} />
      </Panel>
    </>
  );
}

export const scenes = {
  open: () => (
    <Stack align="center">
      <HoverCard defaultOpen trigger={<Link href="#achterberg">Ines Achterberg</Link>}>
        {captain}
      </HoverCard>
    </Stack>
  ),
};
