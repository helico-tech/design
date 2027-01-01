import { FacetList, type FacetListProps } from '@helico-tech/ui';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const status = {
  id: 'status',
  label: 'Status',
  values: [
    { value: 'active', label: 'Active', count: 3120 },
    { value: 'late', label: 'Pays late', count: 412 },
    { value: 'trial', label: 'Trial', count: 96 },
    { value: 'blocked', label: 'Blocked', count: 0 },
  ],
};
const city = {
  id: 'city',
  label: 'City',
  searchable: true,
  values: ['Veldhaven', 'Sundholm', 'Marsk', 'Oostkade', 'Lindhamn', 'Norrvik', 'Westkapel', 'Øster', 'Kråkvik'].map(
    (label, index) => ({ value: label.toLowerCase(), label, count: index === 3 ? null : 1800 - index * 190 }),
  ),
};
const chosen: FacetListProps['defaultValue'] = { status: { include: ['late'], exclude: ['active'] } };

export default function FacetListKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Press the sign at the end of a line, or the key -, to leave a value out.">
        <Specimen width={240}>
          <FacetList facets={[status, city]} defaultValue={chosen} />
        </Specimen>
      </Panel>
      <Panel title="German, in 240 pixels">
        <Specimen width={240} lang="de">
          <FacetList
            facets={[
              {
                id: 'grund',
                label: 'Grund der Verspätung',
                values: [
                  { value: 'tempo', label: 'Geschwindigkeitsbegrenzung', count: 1204318 },
                  { value: 'technik', label: 'Instandhaltungsarbeiten am Hauptantrieb', count: 604118 },
                  { value: 'wetter', label: 'Nebel', count: 12 },
                ],
              },
            ]}
            defaultValue={{ grund: { exclude: ['technik'] } }}
          />
        </Specimen>
      </Panel>
      <Panel title="New counts on their way">
        <Specimen width={240}>
          <FacetList facets={[{ ...status, loading: true }]} defaultValue={chosen} />
        </Specimen>
      </Panel>
      <Matrix
        title="States of a value"
        rows={['facet-list-value'] as const}
        columns={['rest', 'hover', 'focus'] as const}
      >
        {(slot, look) => (
          <Specimen width={200}>
            <ForceLook look={look} slot={slot} only={1}>
              <FacetList facets={[status]} />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Nothing found">
        <Scene id="facet-list/nothing-found" height={240} />
      </Panel>
      <Panel title="All values">
        <Scene id="facet-list/all-values" height={480} />
      </Panel>
    </>
  );
}

export const scenes = {
  'nothing-found': () => <FacetList facets={[{ ...city, values: [] }]} />,
  'all-values': () => (
    <PressOnce name="Show more">
      <FacetList facets={[city]} />
    </PressOnce>
  ),
};
