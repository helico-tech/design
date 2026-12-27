import { Button, MenuItem, Text } from '@helico-tech/ui';
import { Panel as BoardPanel, PanelGrid, type PanelPlace, PanelSection } from '@helico-tech/ui/board';
import { BarChart, TimeSeriesChart } from '@helico-tech/ui/chart';
import * as React from 'react';
import { makeMetrics, routes } from '../../data/metrics';
import { ForceLook, looks, Panel, Specimen } from '../../kit/matrix';

const day = makeMetrics(routes, 25);
const start: PanelPlace[] = [
  { id: 'bookings', column: 0, row: 0, width: 8, height: 4 },
  { id: 'routes', column: 8, row: 0, width: 4, height: 4 },
  { id: 'notes', column: 0, row: 4, width: 4, height: 2 },
];

function Board({ variant, editable }: { variant?: 'card' | 'flush'; editable?: boolean }): React.ReactElement {
  const [layout, setLayout] = React.useState<readonly PanelPlace[]>(start);
  return (
    <PanelGrid label="Bookings" layout={layout} onLayoutChange={setLayout} editable={editable} variant={variant}>
      <BoardPanel id="bookings" title="Bookings per hour" menu={<MenuItem>Open the numbers</MenuItem>}>
        <TimeSeriesChart label="Bookings per hour" height="fill" times={day.times} series={day.series.slice(0, 3)} />
      </BoardPanel>
      <BoardPanel id="routes" title="Per route" description="This week">
        <BarChart
          label="Bookings per route"
          height="fill"
          legend="none"
          title="Route"
          names={routes}
          series={[{ id: 'week', label: 'This week', values: [420, 380, 310, 240, 190, 120] }]}
        />
      </BoardPanel>
      <BoardPanel id="notes" title="What to know" loading>
        <Text>The 07:10 to Skarholm does not go on Sunday.</Text>
      </BoardPanel>
    </PanelGrid>
  );
}

export default function PanelGridKit(): React.ReactElement {
  return (
    <>
      <Panel title="Panels that people arrange">
        <Specimen width={720}>
          <Board editable />
        </Specimen>
      </Panel>
      <Panel title="On one ground, in a section">
        <Specimen width={720}>
          <PanelSection title="Sales" level={4}>
            <Board variant="flush" />
          </PanelSection>
        </Specimen>
      </Panel>
      <Panel title="On a phone">
        <Specimen width={320}>
          <Board />
        </Specimen>
      </Panel>
      <Panel title="Long titles, and a text that scrolls">
        <Specimen width={720} lang="de">
          <PanelGrid
            editable
            label="Hinweise"
            layout={[
              { id: 'errors', column: 0, row: 0, width: 3, height: 4 },
              { id: 'text', column: 3, row: 0, width: 9, height: 4 },
            ]}
          >
            <BoardPanel id="errors" title="Fahrplanübertragungsfehler" description="Vorjahresvergleich">
              <Text>Keine.</Text>
            </BoardPanel>
            <BoardPanel id="text" title="Hinweise für heute" actions={<Button size="sm">Drucken</Button>}>
              <Text>{'Das Schiff um 07:10 nach Skarholm fährt sonntags nicht. '.repeat(45)}</Text>
            </BoardPanel>
          </PanelGrid>
        </Specimen>
      </Panel>
      <Panel title="States of the handles">
        {[...looks, 'dragging'].map((look) => (
          <Specimen key={look} width={720}>
            <ForceLook look={look} slot={look === 'dragging' ? 'panel' : 'panel-handle panel-resize'}>
              <PanelGrid
                editable
                label={`Notes, ${look}`}
                layout={[{ id: 'note', column: 0, row: 0, width: 6, height: 2 }]}
              >
                <BoardPanel id="note" title={`Note, ${look}`}>
                  <Text>Nothing to say.</Text>
                </BoardPanel>
              </PanelGrid>
            </ForceLook>
          </Specimen>
        ))}
      </Panel>
    </>
  );
}
