import { Stack, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

export default function TextKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Variants and tones"
        rows={['title', 'heading', 'body', 'label', 'caption', 'code', 'reading']}
        columns={['default', 'secondary', 'accent', 'success', 'warning', 'danger']}
      >
        {(variant, tone) => (
          // The element is always a <p>, so that this page has one outline.
          <Text variant={variant} tone={tone} render={<p />}>
            Boat 14
          </Text>
        )}
      </Matrix>
      <Panel title="Paragraphs">
        <Specimen width={480}>
          <Stack gap="lg">
            <Text variant="reading">
              The night boat to Sundholm leaves at 23:10 and is in port before seven. Passengers with a car check in
              forty minutes ahead; everybody else can walk on until ten minutes before departure.
            </Text>
            <Text>
              The night boat to Sundholm leaves at 23:10 and is in port before seven. Passengers with a car check in
              forty minutes ahead; everybody else can walk on until ten minutes before departure.
            </Text>
            <Text variant="caption" tone="secondary">
              Times are local. The timetable changes on 1 April.
            </Text>
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Text truncate>Sofie Lindqvist-Børgesen, harbour office Veldhaven</Text>
          <Text>ليلى حداد، مكتب الميناء</Text>
          <Text>月曜日の始発は6時40分です。</Text>
        </Specimen>
      </Panel>
    </>
  );
}
