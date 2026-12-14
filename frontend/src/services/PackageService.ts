// Internal imports
import { MOCK_PACKAGES, MOCK_USERS, MOCK_WAREHOUSES } from '@/data/mockData';
import type { CreatePackageDTO } from '@/dtos/packages/CreatePackageDTO';
import type { PackageInterface } from '@/interfaces/PackageInterface';
import type { UpdatePackageDTO } from '@/dtos/packages/UpdatePackageDTO';
import { axiosInstance } from '@/utils/axiosInstance';

export class PackageService {
  static async getAll(): Promise<PackageInterface[]> {
    try {
      const { data } = await axiosInstance.get<PackageInterface[]>('packages');
      return data.length > 0 ? data : [...MOCK_PACKAGES];
    } catch {
      return [...MOCK_PACKAGES];
    }
  }

  static async getById(id: string): Promise<PackageInterface> {
    try {
      const { data } = await axiosInstance.get<PackageInterface>(
        `packages/${id}`,
      );
      return data;
    } catch {
      return MOCK_PACKAGES.find((p) => p.id === id) ?? MOCK_PACKAGES[0]!;
    }
  }

  static async create(payload: CreatePackageDTO): Promise<PackageInterface> {
    try {
      const { data } = await axiosInstance.post<PackageInterface>(
        'packages',
        payload,
      );
      return data;
    } catch {
      const now = new Date().toISOString();
      const created: PackageInterface = {
        id: `PKG-2026-${String(MOCK_PACKAGES.length + 1).padStart(3, '0')}`,
        description: payload.description,
        status: payload.status ?? 'Pending',
        price: payload.price,
        createdAt: now,
        updatedAt: now,
        user: MOCK_USERS.find((u) => u.id === payload.userId) ?? MOCK_USERS[0]!,
        warehouse:
          MOCK_WAREHOUSES.find((w) => w.id === payload.warehouseId) ??
          MOCK_WAREHOUSES[0]!,
      };
      MOCK_PACKAGES.unshift(created);
      return created;
    }
  }

  static async update(
    id: string,
    payload: UpdatePackageDTO,
  ): Promise<PackageInterface> {
    try {
      const { data } = await axiosInstance.patch<PackageInterface>(
        `packages/${id}`,
        payload,
      );
      return data;
    } catch {
      const idx = MOCK_PACKAGES.findIndex((p) => p.id === id);
      const existing = idx >= 0 ? MOCK_PACKAGES[idx]! : MOCK_PACKAGES[0]!;
      const updated: PackageInterface = {
        ...existing,
        description: payload.description ?? existing.description,
        status: payload.status ?? existing.status,
        price: payload.price ?? existing.price,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) MOCK_PACKAGES[idx] = updated;
      return updated;
    }
  }

  static async delete(id: string): Promise<void> {
    try {
      await axiosInstance.delete(`packages/${id}`);
    } catch {
      const idx = MOCK_PACKAGES.findIndex((p) => p.id === id);
      if (idx >= 0) MOCK_PACKAGES.splice(idx, 1);
    }
  }
}
