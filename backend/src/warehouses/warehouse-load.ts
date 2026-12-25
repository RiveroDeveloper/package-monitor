import type { EntityManager } from 'typeorm';

/**
 * The load of a warehouse is the packages standing in it, never a number typed by hand.
 * What is on the road or delivered no longer takes a slot. Without an id, counts them all.
 */
export async function countPackages(
  manager: EntityManager,
  id?: string,
): Promise<void> {
  await manager.query(
    `UPDATE warehouse SET currentLoad = (
       SELECT COUNT(*) FROM package
       WHERE package.warehouseId = warehouse.id
         AND package.status NOT IN ('In Transit', 'Delivered')
     ) ${id ? 'WHERE id = ?' : ''}`,
    id ? [id] : [],
  );
}
