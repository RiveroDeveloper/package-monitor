import { DEMO_PACKAGES, DEMO_USERS, DEMO_WAREHOUSES } from '@/data/demoData';
import type { NewMove, NewPackage, NewWarehouse, Package, PackageLog, User, Warehouse } from '@/types';

import { ApiError } from './http';
import { NEXT_STATUS, occupiesSlot } from './route';

/** The API rules in memory, for the public demo when the server is down. A reload starts over. */
const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
const id = () => crypto.randomUUID();

const users: User[] = DEMO_USERS.map((user) => ({ ...user, id: id(), createdAt: at(2000) }));
const warehouses: Warehouse[] = DEMO_WAREHOUSES.map((data) => ({ ...data, id: id(), currentLoad: 0 }));
const packages: Package[] = [];
const logs: PackageLog[] = [];

for (const { steps, owner, ...data } of DEMO_PACKAGES) {
  const [hours, status, place] = steps.at(-1)!;
  const item: Package = {
    ...data,
    id: id(),
    status,
    user: users[owner]!,
    warehouse: warehouses[place]!,
    createdAt: at(steps[0]![0]),
    updatedAt: at(hours),
  };
  packages.push(item);
  if (occupiesSlot(status)) item.warehouse.currentLoad++;
  steps.forEach(([when, newStatus, to, note], i) => {
    logs.push({
      id: id(),
      package: item,
      timestamp: at(when),
      previousStatus: steps[i - 1]?.[1] ?? null,
      newStatus,
      description: note ?? null,
      fromWarehouse: warehouses[steps[i - 1]?.[2] ?? to]!,
      toWarehouse: warehouses[to]!,
    });
  });
}

function find<T extends { id: string }>(list: T[], wanted: string, what: string): T {
  const found = list.find((item) => item.id === wanted);
  if (!found) throw new ApiError(`${what} not found`, 404);
  return found;
}
function drop<T extends { id: string }>(list: T[], wanted: string): void {
  const i = list.findIndex((item) => item.id === wanted);
  if (i >= 0) list.splice(i, 1);
}
function takeSlot(warehouse: Warehouse): void {
  if (warehouse.currentLoad >= warehouse.capacity) throw new ApiError(`${warehouse.name} is full`, 409);
  warehouse.currentLoad++;
}
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const newest = (list: PackageLog[]) => [...list].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

export const sampleApi = {
  profile: async () => copy(users[0]!),
  packages: async () => copy([...packages].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))),
  logs: async () => copy(newest(logs)),
  warehouses: async () => copy(warehouses),
  users: async () => copy(users),

  async createPackage(data: NewPackage) {
    const warehouse = find(warehouses, data.warehouseId, 'Warehouse');
    if (occupiesSlot(data.status)) takeSlot(warehouse);
    const { description, price, status } = data;
    const item: Package = { id: id(), description, price, status, user: find(users, data.userId, 'User'), warehouse, createdAt: at(0), updatedAt: at(0) };
    packages.push(item);
    logs.push({ id: id(), package: item, timestamp: at(0), previousStatus: null, newStatus: status, description: null, fromWarehouse: warehouse, toWarehouse: warehouse });
    return copy(item);
  },
  async updatePackage(packageId: string, data: Partial<Pick<Package, 'description' | 'price'>>) {
    return copy(Object.assign(find(packages, packageId, 'Package'), data, { updatedAt: at(0) }));
  },
  async deletePackage(packageId: string) {
    const item = find(packages, packageId, 'Package');
    if (occupiesSlot(item.status)) item.warehouse.currentLoad--;
    drop(packages, packageId);
    logs.splice(0, logs.length, ...logs.filter((log) => log.package.id !== packageId));
  },
  async move(data: NewMove) {
    const item = find(packages, data.packageId, 'Package');
    const to = find(warehouses, data.toWarehouseId, 'Warehouse');
    if (data.previousStatus !== item.status || data.fromWarehouseId !== item.warehouse.id) throw new ApiError('This package has moved in the meantime', 409);
    if (!NEXT_STATUS[item.status].includes(data.newStatus)) throw new ApiError(`A package cannot go from ${item.status} to ${data.newStatus}`, 409);
    if (data.newStatus !== 'In Transit' && to !== item.warehouse) throw new ApiError('A package only changes city by being sent there', 409);
    if (item.status === 'Delivered' && to !== item.warehouse) throw new ApiError('A package only changes city by being sent there', 409);
    const before = occupiesSlot(item.status) ? item.warehouse : null;
    const after = occupiesSlot(data.newStatus) ? to : null;
    if (before !== after) {
      if (after) takeSlot(after);
      if (before) before.currentLoad--;
    }
    logs.push({ id: id(), package: item, timestamp: at(0), previousStatus: item.status, newStatus: data.newStatus, description: data.description ?? null, fromWarehouse: find(warehouses, data.fromWarehouseId, 'Warehouse'), toWarehouse: to });
    Object.assign(item, { status: data.newStatus, warehouse: to, updatedAt: at(0) });
  },

  async createWarehouse(data: NewWarehouse) {
    warehouses.push({ ...data, id: id(), currentLoad: 0 });
  },
  async updateWarehouse(warehouseId: string, data: NewWarehouse) {
    const warehouse = find(warehouses, warehouseId, 'Warehouse');
    if (data.capacity < warehouse.currentLoad) throw new ApiError(`There are ${warehouse.currentLoad} packages in ${warehouse.name}`, 400);
    Object.assign(warehouse, data);
  },
  async deleteWarehouse(warehouseId: string) {
    const warehouse = find(warehouses, warehouseId, 'Warehouse');
    if (logs.some((log) => log.fromWarehouse === warehouse || log.toWarehouse === warehouse)) {
      throw new ApiError(`${warehouse.name} is part of the history of some packages`, 409);
    }
    drop(warehouses, warehouseId);
  },

  async updateUser(userId: string, data: Partial<Pick<User, 'name' | 'email' | 'role'>>) {
    const user = find(users, userId, 'User');
    if (user === users[0] && data.role && data.role !== user.role) {
      throw new ApiError('You cannot change your own access', 409);
    }
    Object.assign(user, data);
  },
  async deleteUser(userId: string) {
    const user = find(users, userId, 'User');
    if (userId === users[0]?.id) throw new ApiError('You cannot delete your own account', 409);
    const owned = packages.filter((item) => item.user === user).length;
    if (owned) throw new ApiError(`${user.name} still owns ${owned} package(s)`, 409);
    drop(users, userId);
  },
};
