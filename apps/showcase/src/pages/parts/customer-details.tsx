import {
  Badge,
  Banner,
  Button,
  DescriptionList,
  Dialog,
  DialogClose,
  EmptyState,
  Field,
  Form,
  FormattedNumber,
  Item,
  ItemGroup,
  NumberField,
  RelativeTime,
  Select,
  Stack,
  Stat,
  StatGroup,
  type Status,
  StatusIcon,
  Table,
  type TableColumn,
  Tabs,
  Text,
  toast,
} from '@helico-tech/ui';
import { CircleCheck } from 'lucide-react';
import * as React from 'react';
import { currencyDigits, type Customer } from '../../data/customers';
import { statusNames } from '../../data/customer-views';
import { moneyIn, percent } from '../../data/formats';
import { useKept } from '../../data/kept';
import { pause } from '../../data/pause';
import { casesOf, daysSince, type Payment, paymentsOf, type PaymentState } from '../../data/payments';

export const statusSigns: Readonly<Record<Customer['status'], Status>> = {
  late: 'late',
  blocked: 'failed',
  trial: 'todo',
  active: 'ok',
};

const day: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
export const Day = ({ date }: { date: string }): React.ReactElement => (
  <RelativeTime date={date} mode="date" format={day} timeZone="UTC" />
);

const paymentStates: Readonly<Record<PaymentState, { sign: Status; text: string }>> = {
  paid: { sign: 'ok', text: 'Paid' },
  due: { sign: 'todo', text: 'Not paid yet' },
  late: { sign: 'late', text: 'Too late' },
  failed: { sign: 'failed', text: 'Failed' },
  disputed: { sign: 'review', text: 'Disputed' },
};
/** Why money can go back. The first one is what happens most. */
const reasons = ['The crossing was cancelled', 'Paid twice', 'Wrong price', 'We were too late'].map((label) => ({
  value: label,
  label,
}));

interface PaymentRow extends Payment {
  /** What went back already. */
  back: number;
}
const idOf = ({ id }: PaymentRow): string => id;

/** Whole again after a sum: 0.1 and 0.2 are not 0.3 for a computer. */
const rounded = (amount: number, digits: number): number => Math.round(amount * 10 ** digits) / 10 ** digits;

function PaymentStatus({ payment: { state, amount, back } }: { payment: PaymentRow }): React.ReactElement {
  if (back > 0) {
    return <StatusIcon status="done">{back >= amount ? 'Paid back' : 'Partly paid back'}</StatusIcon>;
  }
  const { sign, text } = paymentStates[state];
  return <StatusIcon status={sign}>{text}</StatusIcon>;
}

function PaymentDialog({
  payment,
  customer,
  onClose,
  onBack,
}: {
  /** The last one stays while the dialog moves away. */
  payment: PaymentRow | undefined;
  customer: Customer;
  onClose: () => void;
  onBack: (payment: PaymentRow, amount: number) => void;
}): React.ReactElement {
  const formId = React.useId();
  const [shown, setShown] = React.useState(payment);
  if (payment && payment !== shown) setShown(payment);
  const [reason, setReason] = React.useState(reasons[0]!.value);
  const [amount, setAmount] = React.useState<number | null>(null);
  const [problem, setProblem] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  const [askedFor, setAskedFor] = React.useState<string>();
  const digits = currencyDigits[customer.currency];
  const left = shown ? rounded(shown.amount - shown.back, digits) : 0;
  // Another payment is another question.
  if (payment && askedFor !== payment.id) {
    setAskedFor(payment.id);
    setAmount(left);
    setProblem(undefined);
  }
  if (!payment && askedFor !== undefined) setAskedFor(undefined);
  const money = moneyIn(customer.currency);
  const write = new Intl.NumberFormat('en-GB', money);
  const canPayBack = shown !== undefined && (shown.state === 'paid' || shown.state === 'disputed') && left > 0;

  const send = async (): Promise<void> => {
    // A second press while the first is on its way would pay twice.
    if (!shown || busy) return;
    if (amount === null || amount <= 0 || amount > left) {
      setProblem(`Choose an amount up to ${write.format(left)}.`);
      return;
    }
    setBusy(true);
    setProblem(undefined);
    await pause(600);
    setBusy(false);
    if (shown.state === 'disputed') {
      setProblem('The bank holds this money until the dispute is over. Nothing went back.');
      return;
    }
    onBack(shown, amount);
    onClose();
    toast(`${write.format(amount)} goes back to ${customer.name}`, { tone: 'success' });
  };

  let why = '';
  if (shown && !canPayBack) {
    why =
      left <= 0
        ? 'All of it went back already.'
        : shown.state === 'failed'
          ? 'The payment failed, so there is nothing to pay back.'
          : 'This is not paid yet, so there is nothing to pay back.';
  }

  return (
    <Dialog
      title={`Payment ${shown?.id ?? ''}`}
      description={customer.name}
      open={payment !== undefined}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      dismissible={false}
      size="sm"
      footer={
        <>
          <DialogClose>Close</DialogClose>
          {canPayBack ? (
            <Button variant="primary" type="submit" form={formId} loading={busy}>
              Pay back
            </Button>
          ) : null}
        </>
      }
    >
      {shown ? (
        <Stack gap="lg">
          <DescriptionList
            items={[
              { label: 'Amount', value: <FormattedNumber value={shown.amount} format={money} /> },
              ...(shown.back > 0
                ? [{ label: 'Went back', value: <FormattedNumber value={shown.back} format={money} /> }]
                : []),
              { label: 'Status', value: <PaymentStatus payment={shown} /> },
              { label: 'For', value: shown.what },
              { label: 'Day', value: <Day date={shown.day} /> },
              { label: 'By', value: shown.method },
            ]}
          />
          {canPayBack ? (
            <Form id={formId} onFormSubmit={() => void send()}>
              <Field label="Pay back" orientation="vertical" error={problem}>
                <NumberField
                  value={amount}
                  onValueChange={setAmount}
                  min={0}
                  max={left}
                  step={10}
                  smallStep={1 / 10 ** digits}
                  format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
                  unit={customer.currency}
                  disabled={busy}
                />
              </Field>
              <Field label="Why" orientation="vertical">
                <Select items={reasons} value={reason} onValueChange={setReason} disabled={busy} />
              </Field>
            </Form>
          ) : (
            <Text tone="secondary">{why}</Text>
          )}
        </Stack>
      ) : null}
    </Dialog>
  );
}

function columnsIn(currency: Customer['currency']): readonly TableColumn<PaymentRow>[] {
  const digits = currencyDigits[currency];
  return [
    { id: 'what', header: 'For', cell: ({ what }) => what, rowHeader: true },
    {
      id: 'amount',
      header: `Amount in ${currency}`,
      cell: ({ amount }) => (
        <FormattedNumber value={amount} format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }} />
      ),
      align: 'end',
      width: 'fit',
      aside: true,
    },
    { id: 'day', header: 'Day', cell: (payment) => <Day date={payment.day} />, width: 'fit' },
    { id: 'state', header: 'Status', cell: (payment) => <PaymentStatus payment={payment} />, width: 'fit' },
  ];
}

function Payments({ customer }: { customer: Customer }): React.ReactElement {
  const [paidBack, setPaidBack] = useKept<Readonly<Record<string, number>>>('paid-back', {});
  const [openId, setOpenId] = React.useState<string>();
  const rows = paymentsOf(customer).map((payment): PaymentRow =>
    Object.assign({ back: paidBack[payment.id] ?? 0 }, payment),
  );
  const columns = columnsIn(customer.currency);
  return (
    <>
      <Table
        label={`Payments of ${customer.name}`}
        columns={columns}
        rows={rows}
        getRowId={idOf}
        onRowPress={({ id }) => setOpenId(id)}
        rowStatus={({ state, back }) =>
          back > 0 || state === 'paid' || state === 'due'
            ? undefined
            : { tone: state === 'late' ? 'warning' : 'danger' }
        }
        empty={
          <EmptyState size="sm" title="No payments yet">
            {customer.name} has not sailed with us so far.
          </EmptyState>
        }
      />
      <PaymentDialog
        payment={rows.find(({ id }) => id === openId)}
        customer={customer}
        onClose={() => setOpenId(undefined)}
        onBack={({ id, back }, amount) =>
          setPaidBack((before) => ({ ...before, [id]: rounded(back + amount, currencyDigits[customer.currency]) }))
        }
      />
    </>
  );
}

function Cases({ customer }: { customer: Customer }): React.ReactElement {
  const cases = casesOf(customer);
  if (cases.length === 0) {
    return (
      <EmptyState size="sm" icon={<CircleCheck />} title="Nothing is open">
        All questions of {customer.name} have an answer.
      </EmptyState>
    );
  }
  return (
    <ItemGroup aria-label="Open cases">
      {cases.map(({ id, title, day: since, owner }) => (
        <Item
          key={id}
          title={title}
          description={
            <>
              <bdi>{owner}</bdi> works on it since <Day date={since} />
            </>
          }
          meta={<Badge appearance="outline">{id}</Badge>}
        />
      ))}
    </ItemGroup>
  );
}

/** What support wants to know about one customer: what they owe, what they paid, and what they still ask. */
export function CustomerDetails({ customer }: { customer: Customer }): React.ReactElement {
  const { status, currency, balance } = customer;
  const digits = currencyDigits[currency];
  const money = moneyIn(currency);
  const late = paymentsOf(customer).filter(({ state }) => state === 'late');
  const oldest = late.at(-1);
  return (
    <Stack gap="lg">
      <Stack gap="md">
        <StatusIcon status={statusSigns[status]}>{statusNames[status]}</StatusIcon>
        <StatGroup label={`Money and questions of ${customer.name}`}>
          <Stat
            label={balance < 0 ? `They have to get, in ${currency}` : `Owes us, in ${currency}`}
            value={Math.abs(balance)}
            format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
          />
          <Stat label="Open cases" value={customer.open} />
        </StatGroup>
        {oldest ? (
          <Banner tone={status === 'blocked' ? 'danger' : 'warning'} live={false} title="Payment is late">
            {late.length === 1 ? 'One invoice' : `${late.length} invoices`}, the oldest for {daysSince(oldest.day)}{' '}
            days.
          </Banner>
        ) : null}
      </Stack>
      <Tabs
        key={customer.id}
        label={`About ${customer.name}`}
        items={[
          {
            value: 'payments',
            label: 'Payments',
            count: paymentsOf(customer).length,
            panel: <Payments customer={customer} />,
          },
          { value: 'cases', label: 'Cases', count: customer.open, panel: <Cases customer={customer} /> },
          {
            value: 'about',
            label: 'About',
            panel: (
              <DescriptionList
                items={[
                  { label: 'Contact', value: <bdi>{customer.contact}</bdi> },
                  { label: 'Town', value: `${customer.city}, ${customer.country}` },
                  { label: 'Plan', value: <Badge appearance="outline">{customer.plan}</Badge> },
                  { label: 'Usual route', value: customer.route },
                  { label: 'Terminal', value: customer.terminal },
                  { label: 'Crossings', value: <FormattedNumber value={customer.crossings} /> },
                  { label: 'Cancelled', value: <FormattedNumber value={customer.cancelled} /> },
                  { label: 'Vehicles', value: <FormattedNumber value={customer.vehicles} /> },
                  { label: 'Turnover', value: <FormattedNumber value={customer.turnover} format={money} /> },
                  { label: 'Limit', value: <FormattedNumber value={customer.limit} format={money} /> },
                  { label: 'Discount', value: <FormattedNumber value={customer.discount} format={percent} /> },
                  { label: 'Score', value: <FormattedNumber value={customer.score} /> },
                  { label: 'Customer since', value: <Day date={customer.since} /> },
                  { label: 'Last crossing', value: <Day date={customer.lastCrossing} /> },
                  { label: 'Manager', value: <bdi>{customer.manager}</bdi> },
                ]}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}
