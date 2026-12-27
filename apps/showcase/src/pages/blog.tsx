import {
  Avatar,
  ButtonLink,
  Card,
  Container,
  Grid,
  Heading,
  Image,
  Pagination,
  RelativeTime,
  Stack,
  TabLinks,
  Text,
} from '@helico-tech/ui';
import type * as React from 'react';
import { pictureOf, pictureSize, stories, type Story, topics } from '../data/stories';
import { addressOf, followLink, useAddress } from '../settings';
import { addressOfStory, Go, Site } from './parts/site';

const day: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
/** On the first page there is one more: the newest story stands above the others. */
const pageSize = 12;

function Byline({ story: { writer, day: date } }: { story: Story }): React.ReactElement {
  return (
    <Stack direction="row" gap="sm" align="center">
      <Avatar name={writer} size="sm" color="auto" decorative />
      <Text variant="caption" tone="secondary">
        {writer}, <RelativeTime date={date} mode="date" format={day} timeZone="UTC" />
      </Text>
    </Stack>
  );
}

function StoryCard({ story }: { story: Story }): React.ReactElement {
  const { id, title, lead, alt } = story;
  return (
    <Card
      href={addressOfStory(id)}
      onClick={(event) => followLink(event as React.MouseEvent<HTMLAnchorElement>)}
      level={2}
      title={title}
      description={lead}
      footer={<Byline story={story} />}
      media={<Image flush src={pictureOf(story)} alt={alt} {...pictureSize} />}
    />
  );
}

function Newest({ story }: { story: Story }): React.ReactElement {
  return (
    <Grid columns={2} minWidth="lg" gap="xl" align="center">
      <Image src={pictureOf(story)} alt={story.alt} loading="eager" {...pictureSize} />
      <Stack gap="lg" align="start">
        <Stack gap="sm">
          <Text variant="caption" tone="secondary">
            Newest story
          </Text>
          <Heading level={2} size="xl">
            {story.title}
          </Heading>
          <Text variant="reading" tone="secondary">
            {story.lead}
          </Text>
        </Stack>
        <Byline story={story} />
        <ButtonLink variant="primary" href={addressOfStory(story.id)} onClick={followLink}>
          Read the story
        </ButtonLink>
      </Stack>
    </Grid>
  );
}

export default function Blog(): React.ReactElement {
  const { path, search } = useAddress();
  const query = new URLSearchParams(search);
  const topic = topics.find((one) => one === query.get('topic'));
  const newest = topic ? undefined : stories[0];
  const others = topic ? stories.filter((one) => one.topic === topic) : stories.slice(1);
  const pageCount = Math.max(1, Math.ceil(others.length / pageSize));
  // An old link can name a page that is no longer there.
  const page = Math.min(pageCount, Math.max(1, Math.trunc(Number(query.get('page'))) || 1));
  const shown = others.slice((page - 1) * pageSize, page * pageSize);
  const addressOfPage = (to: number): string => addressOf(path, { page: to === 1 ? null : String(to) });

  return (
    <Site part="blog">
      <Container render={<section aria-label="Stories" />}>
        <Stack gap="2xl">
          <Stack gap="sm">
            <Heading level={1} size="display">
              Stories from the water
            </Heading>
            <Text variant="reading" tone="secondary">
              What happens on our ships and quays, told by the people who were there.
            </Text>
          </Stack>
          {newest && page === 1 ? <Newest story={newest} /> : null}
          <Stack gap="lg">
            <TabLinks
              label="Topics"
              items={[undefined, ...topics].map((one) => ({
                label: one ?? 'All',
                count: one ? stories.filter((story) => story.topic === one).length : stories.length,
                current: one === topic,
                href: addressOf(path, { topic: one ?? null, page: null }),
                onClick: followLink,
              }))}
            />
            <Grid columns={3} minWidth="md" gap="lg">
              {shown.map((story) => (
                <StoryCard key={story.id} story={story} />
              ))}
            </Grid>
          </Stack>
          {pageCount > 1 ? (
            <Pagination page={page} pageCount={pageCount} renderLink={(to) => <Go href={addressOfPage(to)} />} />
          ) : null}
        </Stack>
      </Container>
    </Site>
  );
}
