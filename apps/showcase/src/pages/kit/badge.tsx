import { Badge } from '@helico-tech/ui';
import { Ship } from 'lucide-react';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const tones = ['neutral', 'info', 'success', 'warning', 'danger'] as const;
const appearances = ['tint', 'outline', 'solid', 'dot', 'count'] as const;
const words = { neutral: 'Draft', info: 'Boarding', success: 'On time', warning: '35 min late', danger: 'Cancelled' };

export default function BadgeKit(): React.ReactElement {
  return (
    <>
      {(['md', 'sm'] as const).map((size) => (
        <Matrix key={size} title={`Size ${size}`} rows={tones} columns={appearances}>
          {(tone, appearance) => (
            <Badge tone={tone} appearance={appearance} size={size}>
              {appearance === 'count' ? 12 : words[tone]}
            </Badge>
          )}
        </Matrix>
      ))}
      <Panel title="Icon and numbers" note="A number over the largest one gets a plus. People hear what +35 means.">
        <Badge icon={<Ship />}>Ferry</Badge>
        <Badge tone="danger" icon={null}>
          Full
        </Badge>
        <Badge appearance="count" max={99} label="128 new messages">
          {128}
        </Badge>
        <Badge appearance="count">{1284}</Badge>
        <Badge tone="warning" label="35 minutes late">
          +35
        </Badge>
      </Panel>
      <Panel title="Long words" note="Cut off at the end. The whole of it must stand somewhere else too.">
        <Specimen width={160}>
          <Badge tone="warning">Fahrplanabweichungsbenachrichtigung</Badge>
        </Specimen>
      </Panel>
    </>
  );
}
