import {
  Avatar,
  Card,
  Container,
  EmptyState,
  Grid,
  Heading,
  Image,
  Link,
  Prose,
  RelativeTime,
  Separator,
  Stack,
  Text,
} from '@helico-tech/ui';
import * as React from 'react';
import { longStoryId, pictureOf, pictureSize, stories, storiesAfter, type Story } from '../data/stories';
import { followLink, useAddress } from '../settings';
import { addressOfApp } from './parts/account';
import { Early, headings } from './parts/early';
import { addressOfStory, Site } from './parts/site';

const day: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
const isLong = ({ id }: Story): boolean => id === longStoryId;

/** `J` and `K` go to the next and the last heading, for people who read with the keyboard. */
function useHeadingKeys(): void {
  React.useEffect(() => {
    const listen = (event: KeyboardEvent): void => {
      const by = { j: 1, k: -1 }[event.key];
      if (!by || event.metaKey || event.ctrlKey || event.altKey) return;
      const { target } = event;
      if (target instanceof Element && target.closest('input, textarea, [role="dialog"]')) return;
      const all = [...document.querySelectorAll<HTMLElement>('main :is(h1, h2, h3)')];
      // How far each one is from the place that it has when people have just gone to it, below the header.
      const far = all.map(
        (heading) => heading.getBoundingClientRect().top - Number.parseFloat(getComputedStyle(heading).scrollMarginTop),
      );
      const next = by > 0 ? far.findIndex((top) => top > 24) : far.findLastIndex((top) => top < -24);
      const heading = all[next];
      if (!heading) return;
      event.preventDefault();
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    };
    addEventListener('keydown', listen);
    return () => removeEventListener('keydown', listen);
  }, []);
}

function Short({ story: { text } }: { story: Story }): React.ReactElement {
  return (
    <Prose size="lg">
      {text.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </Prose>
  );
}

/** An address that was cut off, or a story that is gone. Another story in its place would look like the right one. */
function NotFound(): React.ReactElement {
  React.useEffect(() => {
    document.title = 'Story not found - Veldhaven Ferries';
  }, []);
  return (
    <Site part="blog">
      <Container width="prose">
        <Stack gap="lg">
          <Heading level={1}>Story not found</Heading>
          <EmptyState
            kind="no-results"
            title="There is no story at this address"
            size="lg"
            actions={
              <Link href={addressOfApp('blog', {})} onClick={followLink}>
                All stories
              </Link>
            }
          >
            Perhaps a part of the address is missing.
          </EmptyState>
        </Stack>
      </Container>
    </Site>
  );
}

export default function Article(): React.ReactElement {
  const { search } = useAddress();
  const id = new URLSearchParams(search).get('story');
  const story = id === null ? stories[0] : stories.find((one) => one.id === id);
  return story ? <Reading story={story} /> : <NotFound />;
}

function Reading({ story }: { story: Story }): React.ReactElement {
  const { title, lead, topic, writer, day: date, alt } = story;
  React.useEffect(() => {
    document.title = `${title} - Veldhaven Ferries`;
  }, [title]);
  useHeadingKeys();
  return (
    <Site part="blog" contents={isLong(story) ? headings : undefined}>
      <Stack gap="2xl">
        <Container width="prose" render={<article />}>
          <Stack gap="2xl">
            <Stack gap="xl">
              <Stack gap="md">
                <Text variant="caption" tone="secondary">
                  {'Filed under '}
                  <Link href={addressOfApp('blog', { topic })} onClick={followLink}>
                    {topic}
                  </Link>
                </Text>
                <Heading level={1} size="display">
                  {title}
                </Heading>
                <Text variant="reading" tone="secondary">
                  {lead}
                </Text>
              </Stack>
              <Stack direction="row" gap="md" align="center">
                <Avatar name={writer} color="auto" decorative />
                <Stack gap="none">
                  <Text>{writer}</Text>
                  <Text variant="caption" tone="secondary">
                    <RelativeTime date={date} mode="date" format={day} timeZone="UTC" />
                    {isLong(story) ? ', 9 minutes to read' : ''}
                  </Text>
                </Stack>
              </Stack>
            </Stack>
            {story.picture ? <Image src={pictureOf(story)} alt={alt} loading="eager" {...pictureSize} /> : null}
            {isLong(story) ? <Early /> : <Short story={story} />}
          </Stack>
        </Container>
        <Container width="prose" render={<section aria-labelledby="next" />}>
          <Stack gap="lg">
            <Separator />
            <Heading level={2} size="md" id="next">
              Read on
            </Heading>
            <Grid columns={2} minWidth="sm" gap="lg">
              {storiesAfter(story, 2).map((one) => (
                <Card
                  key={one.id}
                  href={addressOfStory(one.id)}
                  onClick={(event) => followLink(event as React.MouseEvent<HTMLAnchorElement>)}
                  level={3}
                  title={one.title}
                  description={one.lead}
                  media={<Image flush src={pictureOf(one)} alt={one.alt} {...pictureSize} />}
                />
              ))}
            </Grid>
          </Stack>
        </Container>
      </Stack>
    </Site>
  );
}
