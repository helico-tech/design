import { type Customer, currencyDigits, numbersFrom } from './customers';
import { todayDate } from './tasks';

/** What a customer paid or still owes, and what they asked. Made when somebody opens the customer: about 20,000 payments. */

export type PaymentState = 'disputed' | 'due' | 'failed' | 'late' | 'paid';

export interface Payment {
  id: string;
  /** What it is for. */
  what: string;
  day: string;
  /** In the currency of the customer. */
  amount: number;
  state: PaymentState;
  method: 'Bank transfer' | 'Card' | 'Direct debit';
}

export interface Case {
  id: string;
  title: string;
  day: string;
  /** Who works on it. */
  owner: string;
}

const reasons = [
  'One truck, 12 metres',
  'Two vans and four drivers',
  'Three trucks and a trailer',
  'Group of 24 people',
  'Cooled load, deck 2',
  'One car and two people',
];
const questions = [
  'The invoice names a truck that was not on board',
  'Crossing of 12 December was cancelled, and nobody paid it back',
  'Wants a berth with power for a cooled trailer',
  'A mirror of the truck broke on the ramp',
  'Asks for one invoice in a month',
  'The discount is missing on two bookings',
  'Driver waited 50 minutes at the gate',
];
const methods = ['Bank transfer', 'Direct debit', 'Card'] as const;

const before = (day: string, days: number): string =>
  new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10);
export const daysSince = (day: string): number => Math.round((Date.parse(todayDate) - Date.parse(day)) / 86_400_000);

const seedOf = ({ id }: Customer): number => Number(id.slice(2));
/** The newest first. What is due and late adds up to the balance, to the last cent. */
export function paymentsOf(customer: Customer): readonly Payment[] {
  const next = numbersFrom(seedOf(customer) * 104_729 + 5);
  const pick = <Value>(from: readonly Value[]): Value => from[next(from.length)]!;
  const digits = 10 ** currencyDigits[customer.currency];
  const owes = Math.max(0, Math.round(customer.balance * digits));
  const isLate = customer.status === 'late' || customer.status === 'blocked';
  const parts = owes === 0 ? 0 : 1 + next(isLate ? 3 : 2);
  const count = Math.min(customer.crossings, 2 + next(7));
  const usual = Math.max(80 * digits, Math.round((customer.turnover * digits) / Math.max(1, customer.crossings)));
  let day = customer.lastCrossing;
  let left = owes;
  return Array.from({ length: Math.max(parts, count) }, (_, index): Payment => {
    const isOpen = index < parts;
    let amount = Math.round((usual * (60 + next(80))) / 100);
    if (isOpen) {
      amount = index === parts - 1 ? left : Math.round((left * (30 + next(30))) / 100);
      left -= amount;
    }
    const luck = next(20);
    const payment: Payment = {
      id: `P-${String(seedOf(customer) * 31 + index).padStart(6, '0')}`,
      what: pick(reasons),
      day,
      amount: amount / digits,
      state: isOpen ? (isLate ? 'late' : 'due') : luck === 0 ? 'failed' : luck === 1 ? 'disputed' : 'paid',
      method: pick(methods),
    };
    day = before(day, 4 + next(38));
    return payment;
  });
}

export function casesOf(customer: Customer): readonly Case[] {
  const next = numbersFrom(seedOf(customer) * 15_485_863 + 3);
  const start = next(questions.length);
  let day = before(todayDate, next(4));
  return Array.from({ length: customer.open }, (_, index): Case => {
    const one = {
      id: `Q-${seedOf(customer) * 7 + index}`,
      title: questions[(start + index) % questions.length]!,
      day,
      owner: customer.manager,
    };
    day = before(day, 1 + next(12));
    return one;
  });
}
