// External imports
import { Logger, type INestApplication } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';

// Internal imports
import {
  DEMO_PACKAGES,
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  DEMO_USERS,
  DEMO_WAREHOUSES,
} from './demo-data';
import { Package } from '../packages/entities/package.entity';
import { PackageLog } from '../package-logs/entities/package-log.entity';
import { User } from '../users/entities/user.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';

const HOUR = 3_600_000;

/**
 * Prepares the public demo: the account every visitor uses when auth is
 * disabled and, only if there are no warehouses yet, sample data.
 */
export async function seedDemoData(app: INestApplication): Promise<void> {
  const authDisabled = process.env.AUTH_DISABLED ?? 'false';
  const seedEnabled = (process.env.SEED_DEMO ?? authDisabled) === 'true';
  if (authDisabled !== 'true' && !seedEnabled) return;

  await app.get(DataSource).transaction(async (manager) => {
    const fill = seedEnabled && (await manager.count(Warehouse)) === 0;
    // Nobody signs in with these accounts: their password is random and not kept.
    const password = await bcrypt.hash(randomUUID(), 10);

    const users: User[] = [];
    for (const data of fill ? DEMO_USERS : DEMO_USERS.slice(0, 1)) {
      const existing = await manager.findOneBy(User, { email: data.email });
      const id = data.email === DEMO_USER_EMAIL ? DEMO_USER_ID : undefined;
      users.push(
        existing ??
          (await manager.save(manager.create(User, { id, ...data, password }))),
      );
    }
    if (!fill) return;

    const warehouses = await manager.save(
      DEMO_WAREHOUSES.map((data) => manager.create(Warehouse, data)),
    );

    for (const { steps, owner, ...data } of DEMO_PACKAGES) {
      const at = (hours: number) => new Date(Date.now() - hours * HOUR);
      const [, status, place] = steps.at(-1)!;
      const saved = await manager.save(
        manager.create(Package, {
          ...data,
          status,
          user: users[owner],
          warehouse: warehouses[place],
          createdAt: at(steps[0][0]),
          updatedAt: at(steps.at(-1)![0]),
        }),
      );
      await manager.save(
        steps.map(([hours, newStatus, to, note], i) =>
          manager.create(PackageLog, {
            package: saved,
            previousStatus: steps[i - 1]?.[1] ?? null,
            newStatus,
            description: note ?? null,
            fromWarehouse: warehouses[steps[i - 1]?.[2] ?? to],
            toWarehouse: warehouses[to],
            timestamp: at(hours),
          }),
        ),
      );
    }
    Logger.log('Seeded demo data', 'Bootstrap');
  });
}
