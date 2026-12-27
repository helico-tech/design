import { Avatar, HoverCard, Link, Meter, Stack, type Status, StatusIcon, Text } from '@helico-tech/ui';
import type * as React from 'react';
import { fleet, type FleetShip, type ShipState } from '../../data/fleet';
import { followLink } from '../../settings';
import { addressOfApp } from './account';

/** The worst first: that is also the order when people sort by status. */
export const states: Record<ShipState, { sign: Status; text: string }> = {
  broken: { sign: 'failed', text: 'Broken down' },
  silent: { sign: 'failed', text: 'No signal' },
  late: { sign: 'late', text: 'Late' },
  sea: { sign: 'active', text: 'At sea' },
  berth: { sign: 'ok', text: 'At berth' },
  dock: { sign: 'off', text: 'Dry dock' },
  retired: { sign: 'cancelled', text: 'Out of service' },
};
export function ShipStatus({ ship }: { ship: FleetShip }): React.ReactElement {
  const { sign, text } = states[ship.state];
  return <StatusIcon status={sign}>{ship.state === 'late' ? `${ship.delay} min late` : text}</StatusIcon>;
}

/** The name of a ship, as the way to its place in the fleet. What people mostly want to know shows under the pointer. */
export function ShipLink({ name }: { name: string }): React.ReactElement {
  const ship = fleet.find((one) => one.name === name);
  if (!ship) return <>{name}</>;
  const { id, kind, home, position, load } = ship;
  return (
    <HoverCard
      trigger={
        <Link href={addressOfApp('fleet', { ship: id })} onClick={followLink}>
          {name}
        </Link>
      }
    >
      <Stack gap="md">
        <Stack direction="row" gap="md" align="center">
          <Avatar name={name} shape="square" size="lg" color="auto" decorative />
          <Stack gap="none">
            <Text variant="label">{name}</Text>
            <Text variant="caption" tone="secondary">
              {`${kind} of ${home}`}
            </Text>
          </Stack>
        </Stack>
        <ShipStatus ship={ship} />
        {position ? <Text tone="secondary">{position}</Text> : null}
        {load ? <Meter label="Passengers" value={load.value} max={load.max} showValue="total" size="sm" /> : null}
      </Stack>
    </HoverCard>
  );
}
