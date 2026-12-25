export type Role = 'Admin' | 'User';

export type PackageStatus = 'Pending' | 'At Warehouse' | 'Exception' | 'In Transit' | 'Delivered';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  capacity: number;
  /** Packages standing in it right now. */
  currentLoad: number;
  managerName: string;
}

export interface Package {
  id: string;
  description: string;
  status: PackageStatus;
  price: number;
  createdAt: string;
  updatedAt: string;
  user: User;
  warehouse: Warehouse;
}

export interface PackageLog {
  id: string;
  timestamp: string;
  previousStatus: PackageStatus | null;
  newStatus: PackageStatus | null;
  description: string | null;
  package: Package;
  fromWarehouse: Warehouse;
  toWarehouse: Warehouse;
}

export type NewPackage = Pick<Package, 'description' | 'price' | 'status'> & {
  userId: string;
  warehouseId: string;
};

export type NewWarehouse = Omit<Warehouse, 'id' | 'currentLoad'>;

export interface NewMove {
  packageId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  previousStatus: PackageStatus;
  newStatus: PackageStatus;
  description?: string;
}
