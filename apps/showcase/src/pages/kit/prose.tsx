import { Button, Card, Item, ItemGroup, Prose, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const picture = `${import.meta.env.BASE_URL}pictures/ferry.svg`;

/** As Markdown makes it: no component and no attribute of ours. */
const written = `
<h1>Why the 07:10 left early</h1>
<p>The wind turned to the <strong>west</strong> at five in the morning, and <em>the captain</em> had twenty minutes to choose.
See <a href="#log">the log</a> and the first note<sup><a href="#note">1</a></sup>.</p>
<h2>The storm</h2>
<p>A ship that waits at the quay in such a sea does not wait, it works.</p>
<ul><li>11 cars stayed behind</li><li>All of them went with the next one<ul><li>Free of charge</li></ul></li></ul>
<ol><li>Look at the wind</li><li>Ask the harbour</li><li>Choose</li></ol>
<blockquote><p>You do not leave early. You leave in time.</p><footer>Ines Achterberg, captain</footer></blockquote>
<h3>What the computer said</h3>
<p>Press <kbd>F5</kbd> to run <code>tide --port skarholm</code> again. It <mark>warns</mark> an hour before.</p>
<pre><code>$ tide --port skarholm --from 05:00
05:00  1.2 m  falling
06:00  0.9 m  falling, wind 17 m/s from the west, gusts of 24 m/s, visibility good</code></pre>
<figure><img src="${picture}" alt="A ferry at sea" width="1600" height="900"><figcaption>The Meridiaan off Skarholm</figcaption></figure>
<h4>In numbers</h4>
<table><caption>The wind of that morning</caption><thead><tr><th>Hour</th><th>Wind</th><th>Cars</th></tr></thead>
<tbody><tr><td>05:00</td><td>17 m/s</td><td>0</td></tr><tr><td>06:00</td><td>21 m/s</td><td>37</td></tr></tbody></table>
<dl><dt>Draught</dt><dd>How deep a ship lies</dd></dl>
<hr>
<p id="note">1. The times are those of Veldhaven.</p>
`;

const hours = ['05:00', '06:00', '07:00', '08:00', '09:00', '10:00'];
const wide = `
<h2>Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz</h2>
<table><thead><tr><th>Port</th>${hours.map((hour) => `<th>${hour}</th>`).join('')}</tr></thead>
<tbody><tr><td>Skarholm</td>${hours.map(() => '<td>17 m/s west</td>').join('')}</tr></tbody></table>
<p>The wind of one morning.</p>
`;

export default function ProseKit(): React.ReactElement {
  return (
    <>
      <Panel title="From a CMS">
        {/* oxlint-disable-next-line react/no-danger -- Our own words. An app cleans what it gets first. */}
        <Prose dangerouslySetInnerHTML={{ __html: written }} />
      </Panel>
      <Panel title="On a phone" note="A wide table and long code scroll by themselves, also with the keyboard.">
        <Specimen width={320}>
          {/* oxlint-disable-next-line react/no-danger -- As above. */}
          <Prose dangerouslySetInnerHTML={{ __html: wide }} />
        </Specimen>
      </Panel>
      <Matrix title="Sizes" rows={['sm', 'md', 'lg']} columns={['normal', 'none']}>
        {(size, measure) => (
          <Specimen width={320}>
            <Prose size={size} measure={measure}>
              <h2>The storm</h2>
              <p>A ship that waits at the quay in such a sea does not wait, it works.</p>
            </Prose>
          </Specimen>
        )}
      </Matrix>
      <Panel title="A component in it" note="Looks as it does outside.">
        <Prose>
          <p>Before it.</p>
          <Card>
            <ItemGroup title="Ships">
              <Item title="Meridiaan" description="Built in 2014" />
            </ItemGroup>
            <Text>
              <Button>Book</Button>
            </Text>
          </Card>
          <p>After it.</p>
        </Prose>
      </Panel>
    </>
  );
}
