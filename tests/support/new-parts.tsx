import {
  AspectRatio,
  BulletList,
  Button,
  ButtonGroup,
  ButtonGroupText,
  Code,
  CodeBlock,
  Combobox,
  Container,
  ContextMenu,
  CopyButton,
  Field,
  Grid,
  Highlight,
  Image,
  InfoTip,
  Kbd,
  MenuItem,
  Pagination,
  Prose,
  SplitButton,
  TabLinks,
  Tabs,
  Text,
  VisuallyHidden,
} from '@helico-tech/ui';

const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>')}`;
const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const items = [
  { value: 'facts', label: 'Facts', panel: 'Leaves at 07:10' },
  { value: 'cargo', label: 'Cargo', count: 48, panel: 'Cars' },
];
const more = <MenuItem>Save as a copy</MenuItem>;

/** Closed popups, parts of a text and parts to find something, as an app writes them. For the tests that look at all. */
export const reading: React.ReactElement = (
  <Container width="form">
    <Tabs label="SK 112" items={items} />
    <TabLinks label="Meridiaan" items={[{ label: 'Overview', href: '#o', current: true }]} />
    <ButtonGroup label="Zoom">
      <Button>Smaller</Button>
      <ButtonGroupText>100%</ButtonGroupText>
    </ButtonGroup>
    <SplitButton items={more}>Save</SplitButton>
    <Text>
      Press <Kbd keys="Mod+K" /> to search <InfoTip label="Search">Everywhere</InfoTip>
      <VisuallyHidden>, or not</VisuallyHidden>
    </Text>
    <ContextMenu items={more}>SK 112</ContextMenu>
    <Image src={picture} alt="A ferry" width={1600} height={900} caption="Off Skarholm" />
    <Image src={null} alt="A crane" width={1600} height={900} />
    <AspectRatio ratio={4}>Map</AspectRatio>
    <Grid columns={2} minWidth="xs">
      <Code>tide</Code>
      <CopyButton value="SK112" />
    </Grid>
    <CodeBlock code={'tide --port skarholm --from 05:00 --to 09:00 --every 10 minutes'} title="Tide" />
    <BulletList marker="check" items={['Look', 'Ask']} />
    <Highlight text="Kråkvik" query="krak" />
    <Pagination page={4} pageCount={20} onPageChange={() => undefined} />
    <Field label="Port">
      <Combobox items={ports} defaultValue="sundholm" placeholder="Choose" />
    </Field>
    <Field label="Ports">
      <Combobox items={ports} multiple defaultValue={['sundholm']} />
    </Field>
    <Prose>
      <h2>The storm</h2>
      <p>
        From the <a href="#west">west</a>.
      </p>
      <ul>
        <li>One</li>
      </ul>
      <table>
        <thead>
          <tr>
            <th>Hour</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>05:00</td>
          </tr>
        </tbody>
      </table>
    </Prose>
  </Container>
);
