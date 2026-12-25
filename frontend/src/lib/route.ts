import type { Package, PackageLog, PackageStatus } from '@/types';

/** The way of a package, as the API enforces it in `package-flow.ts`. */
export const NEXT_STATUS: Record<PackageStatus, PackageStatus[]> = {
  Pending: ['At Warehouse'],
  'At Warehouse': ['In Transit', 'Exception'],
  Exception: ['At Warehouse'],
  'In Transit': ['Delivered'],
  Delivered: ['In Transit'],
};

export const occupiesSlot = (status: PackageStatus) => status !== 'In Transit' && status !== 'Delivered';

/** A delivered package stays in view for a day; after that it lives on in Packages. */
const STAYS = 24 * 3_600_000;
/** `logs` go from newest to oldest. */
export function leavesFloorAt(item: Package, logs: PackageLog[]): number {
  if (item.status !== 'Delivered') return Infinity;
  return Date.parse(logs.find((log) => log.newStatus === 'Delivered')?.timestamp ?? item.updatedAt) + STAYS;
}

/** When and from where it was sent to the city it goes to. */
export const departure = (logs: PackageLog[]) => logs.find((log) => log.newStatus === 'In Transit' && log.previousStatus !== 'Delivered');

export const onTheWay = (status: PackageStatus) => status === 'In Transit' || status === 'Delivered';
