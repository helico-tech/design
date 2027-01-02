import { Button, Carousel, CarouselItem, Text } from '@helico-tech/ui';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const slides = ['A dry dock', 'The crane', 'The lighthouse'].map((name) => (
  <CarouselItem key={name}>
    <Text>{name}</Text>
    <Button>Open {name.toLowerCase()}</Button>
  </CarouselItem>
));

export default function CarouselKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Slides" rows={['horizontal', 'vertical']} columns={['buttons', 'dots', 'both', 'none']}>
        {(orientation, controls) => (
          <Specimen width={240}>
            <ForceLook look="focus" slot="icon-button" only={1}>
              <Carousel
                label="Quays"
                orientation={orientation}
                controls={controls}
                defaultIndex={controls === 'both' ? 1 : 0}
              >
                {slides}
              </Carousel>
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Several in view">
        <Carousel label="Quays" itemsPerView={2} disabled>
          {slides}
        </Carousel>
      </Panel>
    </>
  );
}
