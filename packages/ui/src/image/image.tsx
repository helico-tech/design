'use client';

import * as React from 'react';
import { AspectRatio } from '../aspect-ratio/aspect-ratio';
import { hasContent } from '../core/has-content';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import type { imageSpec } from './image.spec';

export interface ImageProps extends Omit<
  React.ComponentProps<'img'>,
  'alt' | 'children' | 'height' | 'src' | 'title' | 'width'
> {
  /** `null` when there is none. The place stays the same. */
  src: string | null | undefined;
  /** What it shows, for who does not see it. `''` when it only decorates, or when the caption says it all. */
  alt: string;
  /** The real size in pixels. The place is kept before the picture is there, so nothing on the page jumps. */
  width: number;
  height: number;
  /** Another shape of the place than the picture has, such as `16 / 9` for a row of cards. */
  ratio?: number;
  /** When the shapes are not the same: `cover` cuts the edges off, `contain` shows all of it. */
  fit?: (typeof imageSpec.axes.fit)[number];
  /** Under the picture. */
  caption?: React.ReactNode;
  /** Without corners and an edge, for a picture that fills the top of a card. */
  flush?: boolean;
}

/**
 * A picture in a page. Its size is known before it is there. Other props, such as `srcSet` and `className`, are for the
 * `img` itself. For the face of a person use `Avatar`.
 */
export function Image({
  src,
  alt,
  width,
  height,
  ratio = width / height,
  fit = 'cover',
  caption,
  flush = false,
  loading = 'lazy',
  decoding = 'async',
  onLoad,
  onError,
  ref,
  ...props
}: ImageProps): React.ReactElement {
  const { strings } = useDesign();
  const pictureRef = React.useRef<HTMLImageElement>(null);
  // Of which picture: a new `src` starts again.
  const [state, setState] = React.useState<{ src: typeof src; is: 'broken' | 'loading' | 'ready' }>({
    src,
    is: 'ready',
  });
  const is = !src ? 'broken' : state.src === src ? state.is : 'ready';
  React.useLayoutEffect(() => {
    const picture = pictureRef.current;
    if (!picture || !src) return;
    // It can be there, or have failed, before React has started. Until then nothing says that it is loading: without
    // scripts that would stay.
    const known = picture.complete ? (picture.naturalWidth === 0 ? 'broken' : 'ready') : 'loading';
    setState({ src, is: known });
  }, [src]);
  const hasPicture = Boolean(src) && is !== 'broken';
  // Again when the picture comes or goes, or the app would keep an element that is not in the page.
  React.useImperativeHandle(ref, () => (hasPicture ? pictureRef.current! : null!), [hasPicture]);
  const hasCaption = hasContent(caption);
  const Root = hasCaption ? 'figure' : 'div';
  return (
    <Root
      data-slot="image"
      data-fit={fit}
      data-loading={is === 'loading' ? '' : undefined}
      data-empty={is === 'broken' ? '' : undefined}
      data-flush={flush ? '' : undefined}
    >
      <div data-slot="image-frame">
        <AspectRatio ratio={ratio}>
          {src && hasPicture ? (
            <img
              {...props}
              ref={pictureRef}
              src={src}
              alt={alt}
              width={width}
              height={height}
              loading={loading}
              decoding={decoding}
              data-slot="image-picture"
              onLoad={(event) => {
                setState({ src, is: 'ready' });
                onLoad?.(event);
              }}
              onError={(event) => {
                setState({ src, is: 'broken' });
                onError?.(event);
              }}
            />
          ) : null}
          {is === 'broken' ? (
            <div data-slot="image-fallback">
              <Icon name="picture" />
              {alt ? <span>{alt}</span> : <span data-visually-hidden="">{strings.pictureMissing}</span>}
            </div>
          ) : null}
        </AspectRatio>
      </div>
      {hasCaption ? <figcaption data-slot="image-caption">{caption}</figcaption> : null}
    </Root>
  );
}
