import type { PackageStatus } from '@/types';

/** The five stops of the line, in order. `short` fits narrow screens. */
export const STAGES: { status: PackageStatus; name: string; short: string }[] = [
  { status: 'Pending', name: 'Pending', short: 'Pending' },
  { status: 'At Warehouse', name: 'At warehouse', short: 'Stored' },
  { status: 'Exception', name: 'On hold', short: 'On hold' },
  { status: 'In Transit', name: 'In transit', short: 'Moving' },
  { status: 'Delivered', name: 'Delivered', short: 'Done' },
];

export const stageName = (status: PackageStatus) => STAGES.find((s) => s.status === status)!.name;
export const statusClass = (status: PackageStatus) => `is-${status.toLowerCase().replace(' ', '-')}`;

/** Three letters for a warehouse, from the last word of its name: Central Hub Bogotá is BOG. */
export const placeCode = (name: string) => name.normalize('NFD').replace(/[^A-Za-z ]/g, '').trim().split(/\s+/).at(-1)!.slice(0, 3).toUpperCase();

/** Tracking code people read, type and scan. */
export const tracking = (id: string) => `PT${id.slice(0, 8).toUpperCase()}`;

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const price = (value: number) => money.format(value);

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const dateTime = (iso: string) => date.format(new Date(iso));

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
export function ago(iso: string): string {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return relative.format(-minutes, 'minute');
  if (minutes < 48 * 60) return relative.format(-Math.round(minutes / 60), 'hour');
  return relative.format(-Math.round(minutes / 1440), 'day');
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.');
