import { readKept, writeKept } from './kept';
import { pause } from './pause';

/**
 * The part of a server that knows who may sign in, in the browser. It answers as a real one: late, not at all without a
 * network, and never with the news that an address has no account.
 */

interface Account {
  password: string;
  /** Since when nobody can use it. */
  closed?: string;
}

/** Everything behind the door belongs to Ines, so she is the only one who gets in. */
const accounts: Readonly<Record<string, Account>> = {
  'ines.achterberg@veldhaven.example': { password: 'zilvermeeuw-1905' },
  'bram.oosterling@veldhaven.example': { password: 'tij-2030', closed: '1 December' },
};

/** The code of every message. */
const code = '482913';
const triesBeforeLock = 5;

export const lockSeconds = 30;
export const codeMinutes = 5;

export type SignInAnswer =
  | { kind: 'closed'; since: string }
  | { kind: 'locked'; until: number }
  | { kind: 'offline' }
  | { kind: 'ok' }
  | { kind: 'old' }
  | { kind: 'wrong'; triesLeft: number };

type Numbers = Record<string, number>;
/** A reload is no way around a lock. */
const memory = readKept<{ tries: Numbers; locks: Numbers; sent: Numbers }>('server', {
  tries: {},
  locks: {},
  sent: {},
});
const remember = (kind: keyof typeof memory, mail: string, value: number): void => {
  memory[kind][mail] = value;
  writeKept('server', memory);
};

function lockOf(mail: string): SignInAnswer | null {
  const until = memory.locks[mail] ?? 0;
  return until > Date.now() ? { kind: 'locked', until } : null;
}

/** Passwords and codes count together, or a thief gets five more tries with each. */
function countWrong(mail: string): SignInAnswer {
  const count = (memory.tries[mail] ?? 0) + 1;
  remember('tries', mail, count % triesBeforeLock);
  if (count < triesBeforeLock) return { kind: 'wrong', triesLeft: triesBeforeLock - count };
  const until = Date.now() + lockSeconds * 1000;
  remember('locks', mail, until);
  return { kind: 'locked', until };
}

const offline: SignInAnswer = { kind: 'offline' };

export async function sendCode(mail: string): Promise<SignInAnswer> {
  await pause();
  if (!navigator.onLine) return offline;
  remember('sent', mail, Date.now());
  return { kind: 'ok' };
}

/** Sends the code when the password is right. */
export async function checkPassword(mail: string, password: string): Promise<SignInAnswer> {
  await pause();
  if (!navigator.onLine) return offline;
  const lock = lockOf(mail);
  if (lock) return lock;
  const account = accounts[mail];
  if (account?.password !== password) return countWrong(mail);
  if (account.closed) return { kind: 'closed', since: account.closed };
  remember('sent', mail, Date.now());
  return { kind: 'ok' };
}

export async function checkCode(mail: string, digits: string): Promise<SignInAnswer> {
  await pause();
  if (!navigator.onLine) return offline;
  const lock = lockOf(mail);
  if (lock) return lock;
  if (digits !== code) return countWrong(mail);
  if (Date.now() - (memory.sent[mail] ?? 0) > codeMinutes * 60_000) return { kind: 'old' };
  remember('tries', mail, 0);
  return { kind: 'ok' };
}

/** Says the same for an address without an account. */
export async function sendResetLink(): Promise<SignInAnswer> {
  await pause();
  return navigator.onLine ? { kind: 'ok' } : offline;
}
