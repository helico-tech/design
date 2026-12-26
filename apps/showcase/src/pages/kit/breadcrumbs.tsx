import { type Breadcrumb, Breadcrumbs } from '@helico-tech/ui';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const stay: React.MouseEventHandler = (event) => event.preventDefault();
const trail: Breadcrumb[] = [
  { label: 'Veldhaven Ferries', href: '#home', onClick: stay },
  { label: 'Ships', href: '#ships', onClick: stay },
  { label: 'Meridiaan' },
];

export default function BreadcrumbsKit(): React.ReactElement {
  return (
    <>
      <Matrix title="States of a link" rows={looks} columns={['trail']}>
        {(look) => (
          <ForceLook look={look} slot="breadcrumbs-link">
            <Breadcrumbs items={trail} aria-label={`Trail, ${look}`} />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Little room" note="The page that is open is cut last.">
        {([160, 240, 320, 480] as const).map((width) => (
          <Specimen key={width} width={width}>
            <Breadcrumbs
              aria-label={`Trail, ${width} px`}
              items={[
                { label: 'Veldhaven Ferries', href: '#home', onClick: stay },
                { label: 'Maintenance and inspection', href: '#maintenance', onClick: stay },
                { label: 'Yearly dry dock' },
              ]}
            />
          </Specimen>
        ))}
      </Panel>
    </>
  );
}
