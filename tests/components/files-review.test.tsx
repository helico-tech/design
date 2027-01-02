import {
  Attachment,
  Button,
  Carousel,
  CarouselItem,
  ColorField,
  ColorPicker,
  Dialog,
  CompareSlider,
  cropImage,
  Dropzone,
  Field,
  FileButton,
  FileIcon,
  Form,
  ImageCropper,
  ImageField,
  SwatchPicker,
} from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { harbourAfter, harbourBefore } from '../../apps/showcase/src/data/file-demo';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const palette = [
  { value: '#000000', label: 'Black' },
  { value: '#ff0000', label: 'Red' },
];
const file = (name = 'a.png', type = ''): File => new File(['image'], name, { type });
const transfer = (...files: File[]): DataTransfer => {
  const data = new DataTransfer();
  for (const one of files) data.items.add(one);
  return data;
};
const drag = (target: EventTarget, type: string, data: DataTransfer): boolean =>
  target.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
const paste = (target: EventTarget, data: DataTransfer): boolean =>
  target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
const form = (): HTMLFormElement => document.querySelector('form')!;
const values = (): FormData => new FormData(form());
const slide = (name: string): React.ReactElement => (
  <CarouselItem key={name}>
    <Button>{name}</Button>
  </CarouselItem>
);
describe.each(designs)('Files review in $id', (design) => {
  test.each([
    ['file button', <FileButton key="file" />, 'Choose files'],
    ['drop zone', <Dropzone key="drop" />, 'Choose files'],
    ['picture', <ImageField key="picture" />, 'Choose a picture'],
  ] as const)('connects a required %s to its Field and submits its selected file', async (_label, scene, button) => {
    const validate = vi.fn(() => 'Try a different file');
    const screen = await renderAgainIn(
      design,
      <Form>
        <Field label="Evidence" description="Attach a photo" name="proof" required validate={validate}>
          {scene}
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    const trigger = screen.getByRole('button', { name: `Evidence ${button}` });
    await expect.element(trigger).toHaveAccessibleDescription('Attach a photo');
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.element(trigger).toHaveFocus();
    expect(values().has('proof')).toBe(true);
    const input = slot('file-button-input') as HTMLInputElement;
    input.files = transfer(file('evidence.png', 'image/png')).files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.element(screen.getByText('Try a different file')).toBeVisible();
    expect((values().get('proof') as File).name).toBe('evidence.png');
    await screen.rerender(
      <Form>
        <Field label="Evidence" error="Unavailable" name="proof" disabled>
          {scene}
        </Field>
      </Form>,
    );
    expect(values().has('proof')).toBe(false);
    expect(input.disabled).toBe(true);
  });

  test('clears a required drop error immediately when a file arrives and on reset', async () => {
    const screen = await renderIn(
      design,
      <Form validationMode="onChange">
        <Field
          label="Evidence"
          name="evidence"
          required
          validate={(value) => (value instanceof File && value.name === 'bad.png' ? 'Try another picture' : null)}
        >
          <Dropzone />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </Form>,
    );
    const good = file('good.png');
    await screen.getByRole('button', { name: 'Send' }).click();
    expect(document.querySelector('[data-slot="field-error"]')).not.toBeNull();
    drag(slot('dropzone'), 'drop', transfer(file('bad.png')));
    await expect.element(screen.getByText('Try another picture')).toBeVisible();
    drag(slot('dropzone'), 'drop', transfer(good));
    await expect.poll(() => document.querySelector('[data-slot="field-error"]')).toBeNull();
    expect(values().get('evidence')).toBe(good);
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => (slot('file-button-input') as HTMLInputElement).files?.length).toBe(0);
  });

  test('labels and submits a picker as one field, and disables all its channels', async () => {
    const screen = await renderAgainIn(
      design,
      <Form>
        <Field label="Paint" description="Hull paint" name="paint" required>
          <ColorPicker defaultValue="#123" />
        </Field>
      </Form>,
    );
    await expect.element(screen.getByRole('group', { name: 'Paint' })).toHaveAccessibleDescription('Hull paint');
    expect(values().getAll('paint')).toEqual(['#112233']);
    await screen.rerender(
      <Form>
        <Field label="Paint" name="paint" disabled error="Unavailable">
          <ColorPicker defaultValue="#123" />
        </Field>
      </Form>,
    );
    expect(values().has('paint')).toBe(false);
    await expect.element(screen.getByRole('slider', { name: 'Hue' })).toBeDisabled();
    await expect.element(screen.getByRole('textbox', { name: 'Colour value' })).toBeDisabled();
  });

  test('office MIME words and labelled extensions win over misleading XML or video types', async () => {
    const screen = await renderIn(
      design,
      <>
        <FileIcon type="application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
        <FileIcon name="script.ts" type="video/mp2t" />
        <FileIcon type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />
        <FileIcon type="application/vnd.openxmlformats-officedocument.presentationml.presentation" />
      </>,
    );
    await Promise.all(
      ['Text', 'Code', 'Table', 'Slides'].map((name) =>
        expect.element(screen.getByRole('img', { name })).toBeVisible(),
      ),
    );
  });

  test.each(['*/*', '*', 'image/*'])(
    'accepts a PNG without a MIME type for %s but does not take plain text drops',
    async (accept) => {
      const got = vi.fn();
      await renderIn(design, <Dropzone accept={accept} onFiles={got} />);
      const image = file();
      drag(slot('dropzone'), 'drop', transfer(image));
      expect(got).toHaveBeenLastCalledWith([image]);
      const link = new DataTransfer();
      link.setData('text/uri-list', 'https://example.test/');
      expect(drag(slot('dropzone'), 'drop', link)).toBe(true);
      expect(got).toHaveBeenCalledTimes(1);
    },
  );

  test('refuses folders by default and reads a directory with its relative paths when asked', async () => {
    const got = vi.fn();
    const reject = vi.fn();
    const screen = await renderAgainIn(design, <Dropzone onFiles={got} onReject={reject} />);
    const image = file();
    const data = transfer(file('docs'));
    const child = { isDirectory: false, name: image.name, file: (read: (value: File) => void) => read(image) };
    const directory = {
      isDirectory: true,
      name: 'docs',
      createReader: () => {
        let first = true;
        return {
          readEntries: (read: (entries: (typeof child)[]) => void) => {
            read(first ? [child] : []);
            first = false;
          },
        };
      },
    };
    const getEntry = vi
      .spyOn(DataTransferItem.prototype, 'webkitGetAsEntry')
      .mockReturnValue(directory as unknown as FileSystemDirectoryEntry);
    try {
      drag(slot('dropzone'), 'drop', data);
      await expect.poll(() => reject.mock.lastCall?.[0]?.[0]?.reason).toBe('folder');
      expect(got).not.toHaveBeenCalled();
      await screen.rerender(<Dropzone folder onFiles={got} onReject={reject} />);
      drag(slot('dropzone'), 'drop', data);
      await expect.poll(() => got.mock.lastCall?.[0]?.[0]?.webkitRelativePath).toBe('docs/a.png');
    } finally {
      getEntry.mockRestore();
    }
  });

  test('ignores a directory reply after a newer paste or unmount', async () => {
    const old = file('old.png');
    const fresh = file('new.png');
    let ready: ((value: File) => void) | undefined;
    const directory = {
      isDirectory: true,
      name: 'docs',
      createReader() {
        let first = true;
        return {
          readEntries(emit: (items: unknown[]) => void) {
            const batch = first
              ? [
                  {
                    isDirectory: false,
                    fullPath: '/docs/old.png',
                    file: (give: (value: File) => void) => {
                      ready = give;
                    },
                  },
                ]
              : [];
            first = false;
            emit(batch);
          },
        };
      },
    };
    const getEntry = vi
      .spyOn(DataTransferItem.prototype, 'webkitGetAsEntry')
      .mockReturnValue(directory as unknown as FileSystemDirectoryEntry);
    const got = vi.fn();
    try {
      const screen = await renderAgainIn(design, <Dropzone folder onFiles={got} />);
      drag(slot('dropzone'), 'drop', transfer(old));
      await expect.poll(() => ready).toBeTypeOf('function');
      slot('dropzone').dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer(fresh) }),
      );
      ready?.(old);
      await settle();
      expect(got.mock.calls).toEqual([[[fresh]]]);
      ready = undefined;
      drag(slot('dropzone'), 'drop', transfer(old));
      await expect.poll(() => ready).toBeTypeOf('function');
      const finish = ready as ((value: File) => void) | undefined;
      await screen.rerender(<div />);
      finish?.(old);
      await settle();
      expect(got).toHaveBeenCalledTimes(1);
    } finally {
      getEntry.mockRestore();
    }
  });

  test('blocks navigation while off and after a drag leaves does not revive its overlay', async () => {
    const got = vi.fn();
    const screen = await renderAgainIn(design, <Dropzone scope="page" onFiles={got} />);
    const data = transfer(file());
    drag(document.body, 'dragenter', data);
    await expect.poll(() => slot('dropzone-page').hidden).toBe(false);
    await screen.rerender(<Dropzone scope="page" loading onFiles={got} />);
    expect(drag(document.body, 'dragover', data)).toBe(false);
    drag(document.body, 'dragleave', data);
    await screen.rerender(<Dropzone scope="page" onFiles={got} />);
    expect(slot('dropzone-page').hidden).toBe(true);
    await screen.rerender(<Dropzone scope="page" disabled onFiles={got} />);
    expect(drag(document.body, 'drop', data)).toBe(false);
    expect(got).not.toHaveBeenCalled();
  });

  test('a page drop does not take files away from a modal', async () => {
    const got = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Dropzone scope="page" onFiles={got} />
        <Dialog defaultOpen title="Edit">
          <Button>Inside</Button>
        </Dialog>
      </>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit' }).element();
    expect(drag(dialog, 'drop', transfer(file()))).toBe(false);
    expect(got).not.toHaveBeenCalled();
  });

  test('focuses the chooser when the area is pressed, keeps editable descendants alone and reports an extra file', async () => {
    const got = vi.fn();
    const reject = vi.fn();
    const screen = await renderIn(
      design,
      <Dropzone onFiles={got} onReject={reject}>
        <span>Drop on this text</span>
        <input aria-label="Note" />
      </Dropzone>,
    );
    await screen.getByText('Drop on this text').click();
    await expect.element(screen.getByRole('button', { name: 'Choose files' })).toHaveFocus();
    expect(paste(screen.getByRole('textbox', { name: 'Note' }).element(), transfer(file()))).toBe(true);
    drag(slot('dropzone'), 'drop', transfer(file(), file('b.png')));
    expect(got.mock.lastCall?.[0]).toHaveLength(1);
    expect(reject.mock.lastCall?.[0]?.[0]?.reason).toBe('count');
  });

  test('does not send the hidden chooser click to its parent', async () => {
    const parent = vi.fn();
    const screen = await renderIn(
      design,
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- Observe event propagation; the section is not an action.
      <section onClick={parent}>
        <FileButton />
      </section>,
    );
    await screen.getByRole('button', { name: 'Choose files' }).click();
    expect(parent).toHaveBeenCalledTimes(1);
  });

  test('chooses black from an empty field and repeats requests when an owner refuses', async () => {
    const changed = vi.fn();
    const screen = await renderIn(
      design,
      <ColorField value="" aria-label="Paint" swatches={palette} onValueChange={changed} />,
    );
    await screen.getByRole('button', { name: 'Choose a colour' }).click();
    const black = screen.getByRole('radio', { name: 'Black' });
    await expect.element(black).not.toBeChecked();
    await black.click();
    await black.click();
    expect(changed.mock.calls).toEqual([['#000000'], ['#000000']]);
    await expect.element(black).not.toBeChecked();
  });

  test('keeps hue when passing the text, and accepts a hex value without a hash', async () => {
    const screen = await renderIn(design, <ColorPicker defaultValue="#000" />);
    const hue = screen.getByRole('slider', { name: 'Hue' });
    (hue.element() as HTMLElement).focus();
    await userEvent.keyboard('{End}');
    const text = screen.getByRole('textbox', { name: 'Colour value' });
    (text.element() as HTMLElement).focus();
    (hue.element() as HTMLElement).focus();
    await expect.element(hue).toHaveAttribute('aria-valuenow', '359');
    await text.fill('ff0000');
    await userEvent.keyboard('{Enter}');
    await expect.element(text).toHaveValue('#ff0000');
  });

  test('leaves Home, End and a composing Enter to the editor, and Escape closes the nearest layer', async () => {
    const changed = vi.fn();
    const screen = await renderIn(
      design,
      <Dialog title="Edit the hull" defaultOpen>
        <ColorField aria-label="Paint" onValueChange={changed} />
      </Dialog>,
    );
    const input = screen.getByRole('textbox', { name: 'Paint' });
    await input.fill('ff0000');
    await userEvent.keyboard('{Home}{End}');
    const text = input.element() as HTMLInputElement;
    text.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }),
    );
    expect(changed).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(changed.mock.calls).toEqual([['#ff0000']]);
    await screen.getByRole('button', { name: 'Choose a colour' }).click();
    await expect.element(screen.getByRole('textbox', { name: 'Colour value' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(screen.getByRole('dialog', { name: 'Edit the hull' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Choose a colour' })).toHaveFocus();
  });

  test('an equivalent swatch clears an invalid field draft; the first Enter sends the canonical value', async () => {
    const submit = vi.fn((event: React.FormEvent) => {
      event.preventDefault();
    });
    const screen = await renderIn(
      design,
      <form onSubmit={submit}>
        <ColorField aria-label="Paint" defaultValue="#ff0000" name="paint" swatches={palette} />
        <Button type="submit">Send</Button>
      </form>,
    );
    const text = screen.getByRole('textbox', { name: 'Paint' });
    await text.fill('bad colour');
    await screen.getByRole('button', { name: 'Choose a colour' }).click();
    await screen.getByRole('radio', { name: 'Red' }).click();
    await expect.element(text).toHaveValue('#ff0000');
    await userEvent.keyboard('{Escape}');
    await text.fill('rgb(0 128 0)');
    await userEvent.keyboard('{Enter}');
    expect(submit).toHaveBeenCalledTimes(1);
    expect(values().get('paint')).toBe('#008000');
  });

  test('disables a named CSS swatch only when the picker cannot convert it', async () => {
    const screen = await renderIn(
      design,
      <ColorPicker swatches={[{ value: 'tomato', label: 'Tomato' }, ...palette]} />,
    );
    const named = screen.getByRole('radio', { name: 'Tomato' });
    await expect.element(named).toBeDisabled();
  });

  test('an equivalent swatch value is checked', async () => {
    const screen = await renderIn(design, <SwatchPicker aria-label="Paint" value="#FF0000" colors={palette} />);
    await expect.element(screen.getByRole('radio', { name: 'Red' })).toBeChecked();
  });

  test('names an upload and falls back when its preview is broken, without treating notes as an extension', async () => {
    const name = 'v1.0 minutes of the harbour meeting';
    const screen = await renderIn(
      design,
      <Attachment
        name={name}
        size={2400000}
        src="data:image/png;base64,broken"
        status="uploading"
        progress={47}
        selected
      />,
    );
    await expect.element(screen.getByText('2.4 MB')).toBeVisible();
    await expect
      .element(screen.getByRole('progressbar', { name: `Uploading ${name}` }))
      .toHaveAttribute('aria-valuenow', '47');
    await expect.poll(() => slots('file-icon').length).toBe(1);
    expect(slots('attachment-extension')).toHaveLength(0);
  });

  test('the carousel honours defaults, controlled refusal and bursts of navigation', async () => {
    const requests = vi.fn();
    const slides = ['A', 'B', 'C', 'D'].map(slide);
    const screen = await renderAgainIn(
      design,
      <Carousel label="Quays" defaultIndex={1} onIndexChange={requests}>
        {slides}
      </Carousel>,
    );
    await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([true, false, true, true]);
    const next = screen.getByRole('button', { name: 'Next slide' }).element() as HTMLElement;
    next.click();
    next.click();
    await expect.poll(() => requests.mock.calls).toEqual([[2], [3]]);
    await screen.rerender(
      <Carousel label="Quays" index={1} onIndexChange={requests}>
        {slides}
      </Carousel>,
    );
    next.click();
    next.click();
    expect(requests.mock.calls.slice(-2)).toEqual([[2], [2]]);
    await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([true, false, true, true]);
  });

  test('a disabled carousel does not scroll or allow slide actions and a removed slide restores focus', async () => {
    const screen = await renderAgainIn(design, <Carousel label="Quays">{[slide('A'), slide('B')]}</Carousel>);
    (screen.getByRole('button', { name: 'A', exact: true }).element() as HTMLElement).focus();
    await screen.rerender(<Carousel label="Quays">{slide('B')}</Carousel>);
    expect(document.activeElement).not.toBe(document.body);
    await screen.rerender(
      <Carousel label="Quays" disabled>
        {[slide('A'), slide('B')]}
      </Carousel>,
    );
    expect(getComputedStyle(slot('carousel-viewport')).overflowX).toBe('hidden');
    expect(slots('carousel-slide').every((one) => one.inert)).toBe(true);
    slots('carousel-slide')[0]?.querySelector('button')?.focus();
    expect((document.activeElement as HTMLElement)?.textContent).not.toBe('A');
  });

  test('comparison zones allow touch scrolling across the free axis', async () => {
    const screen = await renderAgainIn(design, <CompareSlider before={harbourBefore} after={harbourAfter} />);
    expect(getComputedStyle(slot('compare-control')).touchAction).toBe('pan-y');
    await screen.rerender(<CompareSlider before={harbourBefore} after={harbourAfter} orientation="vertical" />);
    expect(getComputedStyle(slot('compare-control')).touchAction).toBe('pan-x');
  });

  test('crop pointer resizing keeps the anchored corner, and zoom preserves the edited ratio', async () => {
    const chosen = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 360 }}>
        <ImageCropper src={harbourBefore.src} zoom={2} onCrop={chosen} />
      </div>,
    );
    await expect.element(screen.getByRole('group', { name: 'Resize crop frame' })).toBeVisible();
    const corner = slot('crop-resize').getBoundingClientRect();
    await server.commands.pointer('move', corner.left + 5, corner.top + 5);
    await server.commands.pointer('down');
    await server.commands.pointer('move', corner.left + 155, corner.top + 5);
    await server.commands.pointer('up');
    const apply = screen.getByRole('button', { name: 'Apply crop' });
    await apply.click();
    expect(chosen).toHaveBeenLastCalledWith({ x: 90, y: 50, width: 270, height: 100 });
    const zoom = screen.getByRole('slider', { name: 'Crop zoom' });
    (zoom.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await apply.click();
    const after = chosen.mock.lastCall?.[0];
    expect(after.width / after.height).toBeCloseTo(2.7, 1);
  });

  test('changing a portrait crop height by the keyboard makes every step count', async () => {
    const chosen = vi.fn();
    const screen = await renderIn(
      design,
      <ImageCropper src={harbourBefore.src} ratio={0.4} zoom={2} onCrop={chosen} />,
    );
    await expect.element(screen.getByRole('group', { name: 'Resize crop frame' })).toBeVisible();
    const height = screen.getByRole('textbox', { name: 'Crop height' });
    (height.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    expect(chosen.mock.lastCall?.[0]?.height).toBe(102);
  });

  test.each([
    ['hex', '#ff000080', 'rgb(255 0 0 / 50%)'],
    ['rgb', 'rgb(255 0 0 / 0.502)', '#ff000080'],
    ['hsl', 'hsl(0 100% 50% / 0.502)', '#ff000080'],
    ['oklch', 'oklch(62.796% 0.25768 29.234 / 0.502)', '#ff000080'],
  ] as const)('converts an opaque-channel red in and out of %s with alpha', async (format, expected, raw) => {
    const screen = await renderAgainIn(design, <ColorPicker format={format} alpha />);
    const textbox = screen.getByRole('textbox', { name: 'Colour value' });
    await textbox.fill(raw);
    await userEvent.keyboard('{Enter}');
    await expect.element(textbox).toHaveValue(expected);
    const reverse = format === 'hex' ? 'rgb' : 'hex';
    await screen.rerender(<ColorPicker format={reverse} key={reverse} defaultValue={expected} alpha />);
    await expect.element(textbox).toHaveValue(reverse === 'rgb' ? 'rgb(255 0 0 / 0.502)' : '#ff000080');
  });

  test.each(['#000', '#fff', '#808080'])(
    'keeps achromatic hue and saturation coordinates for %s when crossing the text',
    async (initial) => {
      const screen = await renderIn(design, <ColorPicker format="oklch" defaultValue={initial} />);
      const hue = screen.getByRole('slider', { name: 'Hue' });
      const saturation = screen.getByRole('slider', { name: 'Saturation' });
      await expect.element(hue).toHaveAttribute('aria-valuenow', '0');
      (hue.element() as HTMLElement).focus();
      await userEvent.keyboard('{End}');
      (saturation.element() as HTMLElement).focus();
      await userEvent.keyboard('{ArrowRight}');
      (screen.getByRole('textbox').element() as HTMLElement).focus();
      (hue.element() as HTMLElement).focus();
      await expect.element(hue).toHaveAttribute('aria-valuenow', '359');
      await expect.element(saturation).toHaveAttribute('aria-valuenow', '0.01');
    },
  );

  test('chooses black from the area and text, and keeps controlled empty colour when declined', async () => {
    const changed = vi.fn();
    const screen = await renderIn(design, <ColorField value="" aria-label="Paint" onValueChange={changed} />);
    await screen.getByRole('button', { name: 'Choose a colour' }).click();
    const area = slot('color-area');
    const capture = vi.spyOn(area, 'setPointerCapture').mockImplementation(() => {});
    try {
      const box = area.getBoundingClientRect();
      area.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, clientX: box.left, clientY: box.bottom, button: 0 }),
      );
    } finally {
      capture.mockRestore();
    }
    const input = screen.getByRole('textbox', { name: 'Colour value' });
    await input.fill('#000000');
    await userEvent.keyboard('{Enter}');
    expect(changed.mock.calls).toEqual([['#000000'], ['#000000']]);
    await expect.element(screen.getByRole('textbox', { name: 'Paint' })).toHaveValue('');
  });

  test('keeps two vertical slides in view, announces position, and disables arrows when only one remains', async () => {
    const changed = vi.fn();
    const screen = await renderAgainIn(
      design,
      <Carousel label="Quays" itemsPerView={2} orientation="vertical" onIndexChange={changed}>
        {['A', 'B', 'C', 'D'].map(slide)}
      </Carousel>,
    );
    await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([false, false, true, true]);
    slot('carousel-viewport').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => changed.mock.lastCall?.[0]).toBe(1);
    expect(slot('carousel').querySelector('output')?.textContent).toBe('2 of 4');
    await screen.rerender(
      <Carousel label="Quays" orientation="vertical">
        {slide('D')}
      </Carousel>,
    );
    await expect
      .element(screen.getByRole('button', { name: 'Previous slide' }))
      .toHaveAttribute('aria-disabled', 'true');
    await expect.element(screen.getByRole('button', { name: 'Next slide' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('a pinch scales a frame, cancel releases it, and subsequent arrows are still usable', async () => {
    const cropped = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 360 }}>
        <ImageCropper src={harbourBefore.src} zoom={2} onCrop={cropped} />
      </div>,
    );
    const move = screen.getByRole('group', { name: 'Move crop frame' });
    await expect.element(move).toBeVisible();
    const stage = slot('crop-stage');
    const capture = vi.spyOn(stage, 'setPointerCapture').mockImplementation(() => {});
    try {
      const box = slot('crop-frame').getBoundingClientRect();
      const finger = (type: string, id: number, x: number): void => {
        slot('crop-frame').dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerId: id,
            pointerType: 'touch',
            clientX: box.left + x,
            clientY: box.top + 10,
            button: 0,
          }),
        );
      };
      finger('pointerdown', 1, 25);
      finger('pointerdown', 2, 125);
      finger('pointermove', 2, 175);
      finger('pointercancel', 1, 25);
      finger('pointercancel', 2, 175);
      await expect.poll(() => slot('image-cropper').hasAttribute('data-dragging')).toBe(false);
      (move.element() as HTMLElement).focus();
      await userEvent.keyboard('{ArrowRight}');
      await screen.getByRole('button', { name: 'Apply crop' }).click();
      expect(cropped.mock.lastCall?.[0]?.width).toBe(270);
    } finally {
      capture.mockRestore();
    }
  });

  test('decodes an EXIF-rotated photo in the same source coordinates it exports', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 20;
    const jpeg = await new Promise<Blob>((resolve) => canvas.toBlob((blob) => resolve(blob!), 'image/jpeg'));
    // Insert a big-endian EXIF IFD with a single Orientation=6 entry after the JPEG SOI.
    const exif = new Uint8Array([
      255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0,
      0, 0, 0,
    ]);
    const oriented = new Blob([jpeg.slice(0, 2), exif, jpeg.slice(2)], { type: 'image/jpeg' });
    const url = URL.createObjectURL(oriented);
    try {
      const chosen = vi.fn();
      const screen = await renderIn(design, <ImageCropper src={url} onCrop={chosen} />);
      await screen.getByRole('button', { name: 'Apply crop' }).click();
      const rect = chosen.mock.lastCall?.[0];
      expect(rect).toEqual({ x: 0, y: 0, width: 20, height: 40 });
      const bitmap = await createImageBitmap(await cropImage(oriented, rect));
      expect([bitmap.width, bitmap.height]).toEqual([20, 40]);
      bitmap.close();
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  test('other value fields honour the Field label, form name, help, disabled and invalid states', async () => {
    const screen = await renderAgainIn(
      design,
      <Form>
        <Field label="Swatch" description="Colour for the hull" name="swatch" required>
          <SwatchPicker defaultValue="#ff0000" colors={palette} />
        </Field>
        <Field label="Tint" name="tint" required>
          <ColorField defaultValue="#fff" />
        </Field>
        <Field label="Reveal" description="Compare the harbour" name="reveal" required>
          <CompareSlider before={harbourBefore} after={harbourAfter} />
        </Field>
      </Form>,
    );
    expect([...values()]).toEqual([
      ['swatch', '#ff0000'],
      ['tint', '#ffffff'],
      ['reveal', '50'],
    ]);
    await expect
      .element(screen.getByRole('radiogroup', { name: 'Swatch' }))
      .toHaveAccessibleDescription('Colour for the hull');
    await expect
      .element(screen.getByRole('slider', { name: 'Reveal' }))
      .toHaveAccessibleDescription('Compare the harbour');
    await screen.rerender(
      <Form>
        <Field label="Swatch" name="swatch" disabled error="Unavailable">
          <SwatchPicker defaultValue="#ff0000" colors={palette} />
        </Field>
        <Field label="Tint" name="tint" disabled error="Unavailable">
          <ColorField defaultValue="#fff" />
        </Field>
        <Field label="Reveal" name="reveal" disabled error="Unavailable">
          <CompareSlider before={harbourBefore} after={harbourAfter} />
        </Field>
      </Form>,
    );
    expect([...values()]).toEqual([]);
    await expect.element(screen.getByRole('textbox', { name: 'Tint' })).toBeDisabled();
    await expect.element(screen.getByRole('slider', { name: 'Reveal' })).toBeDisabled();
  });

  test('read-only parts in a Field do not invent a submitted value', async () => {
    await renderIn(
      design,
      <Form>
        <Field label="Kind" name="kind" required>
          <FileIcon name="a.png" />
        </Field>
        <Field label="File" name="file" disabled>
          <Attachment name="a.png" selected />
        </Field>
        <Field label="Slides" name="slides" disabled>
          <Carousel label="Quays">{slide('A')}</Carousel>
        </Field>
        <Field label="Crop" name="crop" required>
          <ImageCropper src={harbourBefore.src} onCrop={() => undefined} />
        </Field>
      </Form>,
    );
    expect([...values()]).toEqual([]);
  });

  test('image removal sends an empty value and Escape restores the actual crop opener', async () => {
    const screen = await renderIn(
      design,
      <form>
        <ImageField name="picture" defaultValue={harbourBefore.src} crop />
      </form>,
    );
    const crop = screen.getByRole('button', { name: 'Crop picture' });
    await crop.click();
    await screen.getByRole('button', { name: 'Cancel' }).click();
    await expect.element(crop).toHaveFocus();
    await screen.getByRole('button', { name: 'Remove Picture' }).click();
    expect(values().get('picture')).toBe('');
  });

  test('rejects a picture that cannot be decoded and keeps an oversized result open', async () => {
    const refused = vi.fn();
    const screen = await renderAgainIn(design, <ImageField crop onReject={refused} />);
    paste(slot('dropzone'), transfer(file('broken.png', 'image/png')));
    await expect.poll(() => refused.mock.lastCall?.[0]?.[0]?.reason).toBe('decode');
    await screen.getByRole('button', { name: 'Cancel' }).click();
    await settle();
    const source = document.createElement('canvas').toDataURL();
    await screen.rerender(<ImageField key="oversized" crop onReject={refused} defaultValue={source} maxSize={1} />);
    await screen.getByRole('button', { name: 'Crop picture' }).click();
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    await expect.poll(() => slot('image-field-message').textContent, { timeout: 4000 }).toBe('This file is too large.');
    expect(refused.mock.lastCall?.[0]?.[0]).toMatchObject({ reason: 'size' });
    expect(refused.mock.lastCall?.[0]?.[0]?.file.size).toBeGreaterThan(1);
    const dialog = screen.getByRole('dialog');
    await expect.element(dialog).toBeVisible();
    const popup = dialog.element();
    const crop = slot('crop-frame');
    screen
      .getByRole('button', { name: 'Cancel' })
      .element()
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if (popup.isConnected) expect(crop.isConnected).toBe(true);
    await expect.poll(() => popup.isConnected).toBe(false);
  });
});
