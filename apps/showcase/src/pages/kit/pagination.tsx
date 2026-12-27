import { Pagination } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

function Pages({ start = 1, count = 20 }: { start?: number; count?: number }): React.ReactElement {
  const [page, setPage] = React.useState(start);
  return (
    <Pagination aria-label={`Pages from ${start} of ${count}`} page={page} pageCount={count} onPageChange={setPage} />
  );
}

export default function PaginationKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Pages start={8} />
      </Panel>
      <Panel title="At the ends, and a few pages">
        <Pages />
        <Pages start={20} />
        <Pages start={2} count={4} />
      </Panel>
      <Panel title="As links">
        <Pagination aria-label="Stories" page={3} total={84} pageSize={12} getHref={(page) => `#page-${page}`} />
      </Panel>
      <Panel title="Nobody knows how many">
        <Pagination aria-label="Log" page={3} hasNext onPageChange={() => undefined} />
      </Panel>
      <Matrix title="States" rows={['page', 'step', 'open']} columns={looks}>
        {(row, look) => (
          <ForceLook
            look={look}
            slot={row === 'step' ? 'pagination-step' : 'pagination-page'}
            only={row === 'open' ? 1 : 0}
          >
            <Pages start={2} count={3} />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Large numbers">
        <Pages start={4821} count={12_400} />
      </Panel>
      <Panel title="No room">
        <Specimen width={240}>
          <Pages start={8} />
        </Specimen>
        <Specimen width={240}>
          <Pages start={4820} count={12_400} />
        </Specimen>
      </Panel>
    </>
  );
}
