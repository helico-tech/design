import { type Status, StatusIcon } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const work: readonly Status[] = ['backlog', 'todo', 'active', 'review', 'done', 'cancelled'];
const levels: readonly Status[] = ['ok', 'late', 'failed', 'off'];
const words: Record<Status, string> = {
  backlog: 'Some day',
  todo: 'This month',
  active: 'In the dock',
  review: 'With the inspector',
  done: 'Repaired',
  cancelled: 'Not needed',
  ok: 'On time',
  late: '35 min late',
  failed: 'Engine stopped',
  off: 'In port',
};
const tones = {
  neutral: 'Not planned',
  info: 'Moved to Monday',
  success: 'Strike is off',
  warning: 'Half of the trip',
  danger: 'No crossing',
} as const;

export default function StatusIconKit(): React.ReactElement {
  return (
    <>
      <Matrix title="The state of work" rows={work} columns={['md', 'sm', 'alone']}>
        {(status, size) => (
          <StatusIcon status={status} size={size === 'sm' ? 'sm' : 'md'}>
            {size === 'alone' ? undefined : words[status]}
          </StatusIcon>
        )}
      </Matrix>
      <Matrix title="The level of something that runs" rows={levels} columns={['md', 'sm', 'alone']}>
        {(status, size) => (
          <StatusIcon status={status} size={size === 'sm' ? 'sm' : 'md'}>
            {size === 'alone' ? undefined : words[status]}
          </StatusIcon>
        )}
      </Matrix>
      <Panel title="Another tone" note="For a status that is better or worse here than elsewhere.">
        {(['neutral', 'info', 'success', 'warning', 'danger'] as const).map((tone) => (
          <StatusIcon key={tone} status="cancelled" tone={tone}>
            {tones[tone]}
          </StatusIcon>
        ))}
        <StatusIcon status="late" label="35 minutes late">
          +35
        </StatusIcon>
      </Panel>
      <Panel title="Long words">
        <Specimen width={160}>
          <StatusIcon status="late">35 Minuten verspätet wegen eines Zuges</StatusIcon>
        </Specimen>
        <Specimen width={160}>
          <StatusIcon status="review">Fahrplanabweichungsbenachrichtigung</StatusIcon>
        </Specimen>
      </Panel>
    </>
  );
}
