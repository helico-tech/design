'use client';

import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import type * as React from 'react';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';
import { type CategoryName, categoryNames } from '../design/tokens';
import type { avatarSpec } from './avatar.spec';

type Axes = typeof avatarSpec.axes;

export interface AvatarProps extends Omit<React.ComponentProps<typeof BaseAvatar.Root>, 'children' | 'render'> {
  /** The whole name. Its first letters show until the picture is there, and when there is none. */
  name: string;
  src?: string;
  size?: Axes['size'][number];
  /** `square` for a team, a company or a ship. */
  shape?: Axes['shape'][number];
  /** `auto` gives each name its own colour, always the same one. Without it everybody has the colour of the brand. */
  color?: CategoryName | 'auto';
  /** `true` when the name stands beside it, or people hear it twice. */
  decorative?: boolean;
}

/** As people count them: a letter with its accent is one. */
const firstLetter = (word: string): string => {
  const [first] = new Intl.Segmenter().segment(word);
  return first?.segment ?? '';
};

/** One letter of the first and one of the last word. Letters that join, as in Arabic, would make another word. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = [words[0], words.length > 1 ? words.at(-1) : ''].map((word) => firstLetter(word ?? ''));
  const [first = ''] = letters;
  return (/\p{Script=Arabic}/u.test(first) ? first : letters.join('')).toLocaleUpperCase();
}

function colorOf(name: string): CategoryName {
  let sum = 0;
  for (const letter of name) sum = (sum * 31 + (letter.codePointAt(0) ?? 0)) % 9973;
  return categoryNames[sum % categoryNames.length] ?? 'blue';
}

/** The picture of a person or a team, or the first letters of the name. */
export function Avatar({
  name,
  src,
  size = 'md',
  shape = 'circle',
  color,
  decorative = false,
  ...props
}: AvatarProps): React.ReactElement {
  return (
    <BaseAvatar.Root
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
      {...props}
      data-slot="avatar"
      data-size={size}
      data-shape={shape}
      data-color={color === 'auto' ? colorOf(name) : color}
    >
      {src ? <BaseAvatar.Image data-slot="avatar-image" src={src} alt="" /> : null}
      <BaseAvatar.Fallback data-slot="avatar-initials">{initialsOf(name)}</BaseAvatar.Fallback>
    </BaseAvatar.Root>
  );
}

export interface AvatarGroupProps extends Omit<React.ComponentProps<'ul'>, 'aria-label' | 'children'> {
  /** What they have in common, for example "Crew". */
  label: string;
  people: readonly Pick<AvatarProps, 'color' | 'name' | 'src'>[];
  /** How many show. The rest is a number. */
  max?: number;
  size?: AvatarProps['size'];
  shape?: AvatarProps['shape'];
}

/** A few people who belong together, over each other. */
export function AvatarGroup({
  label,
  people,
  max = 4,
  size = 'md',
  shape = 'circle',
  ...props
}: AvatarGroupProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  // A last place that says "1 more" could have shown that person.
  const shown = people.length > max ? people.slice(0, Math.max(0, max - 1)) : people;
  const count = numberFormatter(locale).format(people.length - shown.length);
  return (
    // Safari forgets that a list without bullets is a list.
    <ul role="list" {...props} aria-label={label} data-slot="avatar-group" data-size={size}>
      {shown.map((person) => (
        <li key={person.name}>
          <Avatar {...person} size={size} shape={shape} />
        </li>
      ))}
      {shown.length < people.length ? (
        <li>
          <span data-slot="avatar-more" data-size={size} data-shape={shape}>
            <span aria-hidden="true">+{count}</span>
            <span data-visually-hidden="">{fill(strings.moreItems, { count })}</span>
          </span>
        </li>
      ) : null}
    </ul>
  );
}
