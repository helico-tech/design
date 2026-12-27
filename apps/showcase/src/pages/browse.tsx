import {
  Button,
  Card,
  CheckboxGroup,
  Collapsible,
  Combobox,
  type CommandEntry,
  Container,
  DescriptionList,
  Drawer,
  DrawerClose,
  EmptyState,
  Field,
  FormattedNumber,
  Grid,
  Heading,
  Highlight,
  Image,
  Link,
  Pagination,
  RelativeTime,
  SegmentedControl,
  Select,
  SiteAsideTrigger,
  Spinner,
  Stack,
  type Status,
  StatusIcon,
  Table,
  type TableColumn,
  Tag,
  TagGroup,
  Text,
  TextField,
} from '@helico-tech/ui';
import { ArrowDownUp, FilterX, LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react';
import * as React from 'react';
import {
  type Answer,
  archive,
  askArchive,
  type Facet,
  facets,
  type Find,
  type Order,
  orders,
  type Question,
  type Suggestion,
} from '../data/archive';
import { pictureOf, pictureSize } from '../data/stories';
import { addressOf, navigate, useAddress } from '../settings';
import { useSearchKey } from './parts/search-key';
import { addressOfStory, Go, Site } from './parts/site';
import { useNarrow } from './parts/use-narrow';

const day: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
const longDay: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
const many = (value: number): string => value.toLocaleString('en-GB');
const idOf = ({ id }: Find): string => id;

const signs: Readonly<Record<string, Status>> = {
  'On time': 'ok',
  Early: 'done',
  Late: 'late',
  'Turned back': 'failed',
  Cancelled: 'cancelled',
};

function Outcome({ find: { outcome, delay } }: { find: Find }): React.ReactElement {
  if (outcome === null) return <Text tone="secondary">Story</Text>;
  return <StatusIcon status={signs[outcome]!}>{outcome === 'Late' ? `${delay} min late` : outcome}</StatusIcon>;
}

// ---- The question, as it stands in the address -----------------------------------------------------------------------

/** All that changes the answer, in one order, so that the same question has the same text. */
function questionIn(search: string): string {
  const query = new URLSearchParams(search);
  const parts = ['q', 'sort', ...facets.map(({ id }) => id)].flatMap((name) => {
    const value = query.get(name)?.trim();
    return value ? [[name, value]] : [];
  });
  return new URLSearchParams(parts).toString();
}

function readQuestion(text: string): Question {
  const query = new URLSearchParams(text);
  const words = query.get('q') ?? '';
  const order = orders.find(({ value }) => value === query.get('sort'))?.value;
  const chosen = facets.flatMap(({ id, values }) => {
    const known = (query.get(id) ?? '').split(',').filter((value) => values.includes(value));
    return known.length > 0 ? [[id, known] as const] : [];
  });
  return {
    words,
    chosen: Object.fromEntries(chosen),
    order: order && (order !== 'match' || words) ? order : words ? 'match' : 'newest',
  };
}

/** Another question starts at its first page. */
const change = (values: Readonly<Record<string, string | null>>): void =>
  navigate(addressOf(location.pathname, { page: null, open: null, ...values }), { replace: true });
const chosenAs = (chosen: Question['chosen']): Record<string, string | null> =>
  Object.fromEntries(facets.map(({ id }) => [id, chosen[id]?.join(',') || null]));

const clearAll = (): void => change({ ...chosenAs({}), q: null });

/** The answers of before, so that the way back is there at once and in the same place. */
const answers = new Map<string, Answer>();
function keep(question: string, answer: Answer): void {
  answers.set(question, answer);
  const [oldest] = answers.keys();
  if (answers.size > 30) answers.delete(oldest!);
}

interface Asked {
  /** The last answer. While the next one is on its way that is the one of the question before. */
  answer: Answer | undefined;
  busy: boolean;
  /** It takes so long that people start to wonder. */
  slow: boolean;
  failed: boolean;
}

/** Asks when people stop typing, and drops an answer that comes after a newer question. */
function useAnswer(question: string, state: string): Asked {
  const [last, setLast] = React.useState<Answer>();
  const [slowFor, setSlowFor] = React.useState<string>();
  const [failedFor, setFailedFor] = React.useState<string>();
  const known = state === 'failed' ? undefined : answers.get(question);
  if (known && known !== last) setLast(known);
  const isFirst = last === undefined;
  React.useEffect(() => {
    if (known) return;
    let isWanted = true;
    const ask = async (): Promise<void> => {
      const answer = await askArchive(readQuestion(question), state === 'slow' && !isFirst ? 2500 : 120);
      if (!isWanted) return;
      if (state === 'failed') setFailedFor(question);
      else {
        keep(question, answer);
        setLast(answer);
      }
    };
    const typing = setTimeout(() => void ask(), 180);
    const wondering = setTimeout(() => setSlowFor(question), 700);
    return () => {
      isWanted = false;
      clearTimeout(typing);
      clearTimeout(wondering);
      setSlowFor(undefined);
    };
  }, [question, state, known, isFirst]);
  const failed = state === 'failed' && failedFor === question;
  const busy = !known && !failed;
  return { answer: known ?? last, busy, slow: busy && slowFor === question, failed };
}

// ---- The filters -----------------------------------------------------------------------------------------------------

function Filter({ facet, answer }: { facet: Facet; answer: Answer | undefined }): React.ReactElement {
  const { id, label, values } = facet;
  const { search } = useAddress();
  const chosen = readQuestion(questionIn(search)).chosen[id] ?? [];
  const setChosen = (next: readonly string[]): void => change({ [id]: next.join(',') || null });
  const count = (value: string): number => answer?.counts[id]?.get(value) ?? 0;
  // One that gives nothing cannot be switched on. One that is on can always be switched off.
  const isEmpty = (value: string): boolean => answer !== undefined && count(value) === 0 && !chosen.includes(value);
  return (
    <Collapsible title={label} level={3} meta={chosen.length > 0 ? `${chosen.length} on` : undefined} defaultOpen>
      {values.length > 8 ? (
        <Combobox
          multiple
          aria-label={label}
          placeholder={`Any of ${values.length}`}
          items={values.map((value) => ({ value, label: value, disabled: isEmpty(value) }))}
          value={chosen}
          onValueChange={setChosen}
        />
      ) : (
        <CheckboxGroup
          size="sm"
          aria-label={label}
          items={values.map((value) => ({
            value,
            label: answer ? `${value} (${many(count(value))})` : value,
            disabled: isEmpty(value),
          }))}
          value={chosen}
          onValueChange={setChosen}
        />
      )}
    </Collapsible>
  );
}

// ---- The results -----------------------------------------------------------------------------------------------------

/** A story is a page. A crossing opens beside the results, and the way back closes it. */
const addressOfFind = ({ id, type }: Find): string =>
  type === 'Story' ? addressOfStory(id) : addressOf(location.pathname, { open: id });

/** The browser keeps its own meaning of a click with a modifier key. */
function openFind(find: Find, event: React.MouseEvent): void {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(addressOfFind(find), { arrive: find.type === 'Story' });
}

interface ResultsProps {
  finds: readonly Find[];
  words: string;
  waiting: boolean;
}

const columnsFor = (words: string): readonly TableColumn<Find>[] => [
  {
    id: 'title',
    header: 'Crossing or story',
    cell: ({ title }) => <Highlight text={title} query={words} />,
    rowHeader: true,
  },
  {
    id: 'day',
    header: 'Day',
    cell: (find) => <RelativeTime date={find.day} mode="date" format={day} timeZone="UTC" />,
    width: 'fit',
  },
  { id: 'outcome', header: 'How it went', cell: (find) => <Outcome find={find} />, aside: true, width: 'fit' },
  {
    id: 'people',
    header: 'People',
    cell: ({ people }) => <FormattedNumber value={people} />,
    align: 'end',
    hideBelow: 'md',
    width: 'fit',
  },
];

function Rows({ finds, words, waiting }: ResultsProps): React.ReactElement {
  const columns = React.useMemo(() => columnsFor(words), [words]);
  return (
    <Table
      label="Results"
      columns={columns}
      rows={finds}
      getRowId={idOf}
      sortRows={false}
      rowHeight="xs"
      rowHref={addressOfFind}
      onRowPress={openFind}
      loading={waiting}
    />
  );
}

function Cards({ finds, words, waiting }: ResultsProps): React.ReactElement {
  if (finds.length === 0) return <Spinner size="lg">Looking in the archive</Spinner>;
  return (
    <Grid columns={3} minWidth="sm" gap="lg" aria-busy={waiting}>
      {finds.map((find) => (
        <Card
          key={find.id}
          level={2}
          href={addressOfFind(find)}
          onClick={(event) => openFind(find, event)}
          title={<Highlight text={find.title} query={words} />}
          description={<Highlight text={find.lead} query={words} />}
          footer={
            <Text variant="caption" tone="secondary">
              <RelativeTime date={find.day} mode="date" format={day} timeZone="UTC" />
            </Text>
          }
          media={<Image flush src={pictureOf(find)} alt={find.alt} {...pictureSize} />}
        />
      ))}
    </Grid>
  );
}

function follow({ change: { words, chosen } }: Suggestion): void {
  change({ ...chosenAs(chosen), q: words || null });
  // The button goes away.
  document.querySelector('main')?.focus({ preventScroll: true });
}

function Nothing({ answer: { question, suggestions } }: { answer: Answer }): React.ReactElement {
  const words = question.words.trim();
  return (
    <EmptyState
      kind="no-results"
      level={2}
      title={words ? `Nothing found for “${words}”` : 'Nothing fits all of these filters'}
      actions={suggestions.map((suggestion) => (
        <Button key={suggestion.label} onClick={() => follow(suggestion)}>
          {`${suggestion.label} (${many(suggestion.count)})`}
        </Button>
      ))}
    >
      Everything since 1954 is in here, so it may be the spelling, or one filter too many.
    </EmptyState>
  );
}

/** What a harbour master wrote down of one crossing. */
function Crossing({ find, onClose }: { find: Find | undefined; onClose: () => void }): React.ReactElement {
  // It keeps what it shows while it moves away.
  const [shown, setShown] = React.useState(find);
  if (find && find !== shown) setShown(find);
  const { ship } = shown ?? {};
  return (
    <Drawer
      open={find !== undefined}
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={shown?.title}
      footer={<DrawerClose>Close</DrawerClose>}
    >
      {shown ? (
        <Stack gap="lg">
          <Image src={pictureOf(shown)} alt={shown.alt} {...pictureSize} />
          <Text>{shown.lead}</Text>
          <DescriptionList
            items={[
              {
                label: 'Day',
                value: <RelativeTime date={shown.day} mode="date" format={longDay} timeZone="UTC" />,
              },
              { label: 'How it went', value: <Outcome find={shown} /> },
              {
                label: 'Ship',
                value: (
                  <Link
                    render={<Go />}
                    href={addressOf('/browse', {
                      ...chosenAs({}),
                      q: null,
                      page: null,
                      open: null,
                      ship: ship ?? null,
                    })}
                  >
                    {ship}
                  </Link>
                ),
              },
              { label: 'Captain', value: <bdi>{shown.captain}</bdi> },
              { label: 'Weather', value: shown.weather },
              { label: 'People', value: <FormattedNumber value={shown.people} /> },
            ]}
          />
        </Stack>
      ) : null}
    </Drawer>
  );
}

// ---- The page --------------------------------------------------------------------------------------------------------

export default function Browse(): React.ReactElement {
  const { path, search } = useAddress();
  const query = new URLSearchParams(search);
  const text = questionIn(search);
  const { words, chosen, order } = readQuestion(text);
  const { answer, busy, slow, failed } = useAnswer(text, query.get('state') ?? '');
  const narrow = useNarrow();
  const view = query.get('view') === 'cards' ? 'cards' : 'list';
  const pageSize = view === 'cards' ? 24 : 25;

  const finds = answer?.finds ?? [];
  const pageCount = Math.max(1, Math.ceil(finds.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, Math.trunc(Number(query.get('page'))) || 1));
  const shown = finds.slice((page - 1) * pageSize, page * pageSize);
  const opened = archive.find(({ id, type }) => type === 'Crossing' && id === query.get('open'));

  const field = React.useRef<HTMLInputElement>(null);
  useSearchKey(field);
  // The way back closes a crossing that people opened here. One from a link has nothing to go back to.
  const opener = React.useRef(false);
  React.useEffect(() => {
    if (!opened) opener.current = true;
  }, [opened]);
  const close = (): void => {
    if (opener.current) history.back();
    else navigate(addressOf(path, { open: null }), { replace: true });
  };
  const setView = (next: string): void =>
    navigate(addressOf(path, { view: next === 'cards' ? next : null, page: null }), { replace: true });

  const isAnything = words !== '' || Object.keys(chosen).length > 0;
  const of = answer?.question;
  // It follows the answer, and not what people type: then it is said once.
  let count = 'Looking in the archive';
  if (failed) count = 'No answer';
  else if (answer && of) {
    const things = answer.finds.length === 1 ? 'result' : 'results';
    count = `${many(answer.finds.length)} ${things}${of.words ? ` for “${of.words}”` : ''}`;
  }

  const items = orders.filter(({ value }) => value !== 'match' || words !== '');
  const setOrder = (next: Order): void => change({ sort: next === (words ? 'match' : 'newest') ? null : next });
  const orderSelect = (
    <Select aria-label={narrow ? undefined : 'Order'} items={items} value={order} onValueChange={setOrder} />
  );
  const commands: readonly CommandEntry[] = [
    {
      label: 'Archive',
      options: [
        {
          id: 'find',
          label: 'Search the archive',
          icon: <Search />,
          keys: '/',
          onSelect: () => field.current?.focus(),
        },
        {
          id: 'order',
          label: 'Change order',
          icon: <ArrowDownUp />,
          keywords: ['sort', 'newest', 'oldest'],
          commands: items.map(({ value, label }) => ({ id: `order-${value}`, label, onSelect: () => setOrder(value) })),
        },
        {
          id: 'view',
          label: view === 'cards' ? 'Show as a list' : 'Show as cards',
          icon: view === 'cards' ? <List /> : <LayoutGrid />,
          onSelect: () => setView(view === 'cards' ? 'list' : 'cards'),
        },
        { id: 'clear', label: 'Clear all filters', icon: <FilterX />, disabled: !isAnything, onSelect: clearAll },
      ],
    },
  ];

  let results: React.ReactElement;
  if (failed) {
    results = (
      <EmptyState
        kind="error"
        level={2}
        title="The archive does not answer"
        onRetry={() => navigate(addressOf(path, { state: null }), { replace: true })}
      >
        Your words and filters are still there. Try it again in a minute.
      </EmptyState>
    );
  } else if (answer && finds.length === 0) results = <Nothing answer={answer} />;
  else {
    const Results = view === 'cards' ? Cards : Rows;
    results = <Results finds={shown} words={of?.words ?? ''} waiting={slow || !answer} />;
  }

  return (
    <Site
      part="browse"
      commands={commands}
      aside={{
        title: 'Filters',
        children: (
          <Stack gap="md">
            {narrow ? (
              <Field label="Order" orientation="vertical">
                {orderSelect}
              </Field>
            ) : null}
            {facets.map((facet) => (
              <Filter key={facet.id} facet={facet} answer={answer} />
            ))}
          </Stack>
        ),
        footer: (
          <>
            <Button disabled={!isAnything} onClick={clearAll}>
              Clear all
            </Button>
            <DrawerClose variant="primary">{busy ? 'Show results' : `Show ${count}`}</DrawerClose>
          </>
        ),
      }}
    >
      <Container>
        <Stack gap="lg">
          <Stack gap="md">
            <Heading level={1} size="md">
              Every crossing since 1954, and our stories
            </Heading>
            <TextField
              ref={field}
              type="search"
              aria-label="Search the archive"
              aria-keyshortcuts="/"
              placeholder="A ship, a harbour, a captain, a storm"
              value={query.get('q') ?? ''}
              onValueChange={(next) => change({ q: next || null })}
            />
            <Stack direction="row" gap="sm" align="center" justify="between" wrap>
              <Stack direction="row" gap="sm" align="center" wrap>
                <Text render={<output />}>{count}</Text>
                <TagGroup label="Filters that are on">
                  {facets.flatMap(({ id }) =>
                    (chosen[id] ?? []).map((value) => (
                      <Tag
                        key={`${id} ${value}`}
                        onRemove={() =>
                          change({ [id]: chosen[id]!.filter((other) => other !== value).join(',') || null })
                        }
                      >
                        {value}
                      </Tag>
                    )),
                  )}
                </TagGroup>
                {slow ? <Spinner>Still looking. These are the results from before.</Spinner> : null}
              </Stack>
              <Stack direction="row" gap="sm" align="center">
                <SiteAsideTrigger icon={<SlidersHorizontal />}>Filters</SiteAsideTrigger>
                {narrow ? null : orderSelect}
                <SegmentedControl
                  aria-label="Show as"
                  value={view}
                  onValueChange={setView}
                  items={[
                    { value: 'list', label: 'List', icon: <List /> },
                    { value: 'cards', label: 'Cards', icon: <LayoutGrid /> },
                  ]}
                />
              </Stack>
            </Stack>
          </Stack>
          {results}
          {pageCount > 1 && !failed ? (
            <Pagination
              page={page}
              pageCount={pageCount}
              renderLink={(to) => <Go href={addressOf(path, { page: to === 1 ? null : String(to) })} />}
            />
          ) : null}
        </Stack>
      </Container>
      <Crossing find={opened} onClose={close} />
    </Site>
  );
}
