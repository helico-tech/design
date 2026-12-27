import { MenuItem, SplitButton } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const items = (
  <>
    <MenuItem>Save as a copy</MenuItem>
    <MenuItem>Save and send to the crew</MenuItem>
  </>
);
const states = ['rest', 'loading', 'disabled'] as const;

export default function SplitButtonKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Variants" rows={['secondary', 'primary']} columns={states}>
        {(variant, state) => (
          <SplitButton variant={variant} items={items} loading={state === 'loading'} disabled={state === 'disabled'}>
            Save
          </SplitButton>
        )}
      </Matrix>
      <Matrix title="Sizes and danger" rows={['xs', 'sm', 'md', 'lg']} columns={['neutral', 'danger']}>
        {(size, tone) => (
          <SplitButton size={size} tone={tone} variant="primary" items={items}>
            {tone === 'danger' ? 'Cancel crossing' : 'Save'}
          </SplitButton>
        )}
      </Matrix>
      <Panel title="No room">
        <Specimen width={200} lang="de">
          <SplitButton variant="primary" items={items}>
            Überfahrtsgenehmigung beantragen
          </SplitButton>
        </Specimen>
      </Panel>
      <Panel title="Open">
        <Scene id="split-button/open" height={240} />
      </Panel>
    </>
  );
}

export const scenes = {
  open: () => (
    <PressOnce name="More options">
      <SplitButton variant="primary" items={items}>
        Save
      </SplitButton>
    </PressOnce>
  ),
};
