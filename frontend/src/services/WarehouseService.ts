// Internal imports
import { MOCK_WAREHOUSES } from '@/data/mockData';
import type { CreateWarehouseDTO } from '@/dtos/warehouses/CreateWarehouseDTO';
import type { UpdateWarehouseDTO } from '@/dtos/warehouses/UpdateWarehouseDTO';
import type { WarehouseInterface } from '@/interfaces/WarehouseInterface';
import { axiosInstance } from '@/utils/axiosInstance';

export class WarehouseService {
  static async getAll(): Promise<WarehouseInterface[]> {
    try {
      const { data } = await axiosInstance.get<WarehouseInterface[]>('warehouses');
      return data.length > 0 ? data : [...MOCK_WAREHOUSES];
    } catch {
      return [...MOCK_WAREHOUSES];
    }
  }

  static async getById(id: string): Promise<WarehouseInterface> {
    try {
      const { data } = await axiosInstance.get<WarehouseInterface>(
        `warehouses/${id}`,
      );
      return data;
    } catch {
      return MOCK_WAREHOUSES.find((w) => w.id === id) ?? MOCK_WAREHOUSES[0]!;
    }
  }

  static async create(
    payload: CreateWarehouseDTO,
  ): Promise<WarehouseInterface> {
    try {
      const { data } = await axiosInstance.post<WarehouseInterface>(
        'warehouses',
        payload,
      );
      return data;
    } catch {
      const now = new Date().toISOString();
      const created: WarehouseInterface = {
        id: `wh-${String(MOCK_WAREHOUSES.length + 1).padStart(2, '0')}`,
        name: payload.name,
        location: payload.location,
        capacity: payload.capacity,
        currentLoad: payload.currentLoad ?? 0,
        managerName: payload.managerName,
        imageUrl: payload.imageUrl ?? null,
        createdAt: now,
        updatedAt: now,
      };
      MOCK_WAREHOUSES.push(created);
      return created;
    }
  }

  static async update(
    id: string,
    payload: UpdateWarehouseDTO,
  ): Promise<WarehouseInterface> {
    try {
      const { data } = await axiosInstance.patch<WarehouseInterface>(
        `warehouses/${id}`,
        payload,
      );
      return data;
    } catch {
      const idx = MOCK_WAREHOUSES.findIndex((w) => w.id === id);
      const existing = idx >= 0 ? MOCK_WAREHOUSES[idx]! : MOCK_WAREHOUSES[0]!;
      const updated: WarehouseInterface = {
        ...existing,
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) MOCK_WAREHOUSES[idx] = updated;
      return updated;
    }
  }

  static async delete(id: string): Promise<void> {
    try {
      await axiosInstance.delete(`warehouses/${id}`);
    } catch {
      const idx = MOCK_WAREHOUSES.findIndex((w) => w.id === id);
      if (idx >= 0) MOCK_WAREHOUSES.splice(idx, 1);
    }
  }
}
