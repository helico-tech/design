import { Banner, Button } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const tones = ['info', 'success', 'warning', 'danger', 'neutral'] as const;
const titles = {
  info: 'The winter timetable starts on Monday',
  success: 'The list is with the harbour master',
  warning: 'The train from the south is 30 minutes late',
  danger: 'The northern terminal is closed',
  neutral: 'You look at a copy of yesterday',
};

export default function BannerKit(): React.ReactElement {
  return (
    <>
      <Panel title="In a page">
        {tones.map((tone) => (
          <Specimen key={tone} width={480}>
            <Banner live={false} tone={tone} title={titles[tone]} actions={<Button size="sm">Show</Button>}>
              Two crossings to Kråkvik are cancelled, and passengers got a message.
            </Banner>
          </Specimen>
        ))}
      </Panel>
      <Panel title="Across a page">
        {tones.map((tone) => (
          <Specimen key={tone} width={720}>
            <Banner live={false} tone={tone} placement="page" title={titles[tone]} onDismiss={nothing} />
          </Specimen>
        ))}
      </Panel>
      <Panel title="Narrow, with long words" note="The buttons go below the words.">
        <Specimen width={240}>
          <Banner
            live={false}
            tone="warning"
            title="Fahrplanabweichungsbenachrichtigungseinstellungen"
            actions={
              <>
                <Button size="sm">Einstellungen ändern</Button>
                <Button size="sm">Später</Button>
              </>
            }
            onDismiss={nothing}
          >
            Drei Überfahrten sind betroffen.
          </Banner>
        </Specimen>
      </Panel>
    </>
  );
}
