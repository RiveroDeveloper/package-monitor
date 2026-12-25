import type { PackageStatus } from '../types/PackageTypes';

/**
 * The way of a package, always forward: it is checked in at a warehouse, sent to a city and
 * delivered there. It can be put on hold while it waits at the warehouse, and a delivery
 * marked by mistake can be undone.
 */
export const NEXT_STATUS: Record<PackageStatus, PackageStatus[]> = {
  Pending: ['At Warehouse'],
  'At Warehouse': ['In Transit', 'Exception'],
  Exception: ['At Warehouse'],
  'In Transit': ['Delivered'],
  Delivered: ['In Transit'],
};
