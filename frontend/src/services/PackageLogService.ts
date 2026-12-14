// Internal imports
import { MOCK_PACKAGE_LOGS } from '@/data/mockData';
import type { CreatePackageLogDTO } from '@/dtos/packagelogs/CreatePackageLogDTO';
import type { PackageLogInterface } from '@/interfaces/PackageLogInterface';
import type { UpdatePackageLogDTO } from '@/dtos/packagelogs/UpdatePackageLogDTO';
import { axiosInstance } from '@/utils/axiosInstance';

export class PackageLogService {
  static async getAll(): Promise<PackageLogInterface[]> {
    try {
      const { data } = await axiosInstance.get<PackageLogInterface[]>(
        'package-logs',
      );
      return data.length > 0 ? data : [...MOCK_PACKAGE_LOGS];
    } catch {
      return [...MOCK_PACKAGE_LOGS];
    }
  }

  static async getById(id: string): Promise<PackageLogInterface> {
    try {
      const { data } = await axiosInstance.get<PackageLogInterface>(
        `package-logs/${id}`,
      );
      return data;
    } catch {
      return MOCK_PACKAGE_LOGS.find((l) => l.id === id) ?? MOCK_PACKAGE_LOGS[0]!;
    }
  }

  static async getByPackageId(
    packageId: string,
  ): Promise<PackageLogInterface[]> {
    try {
      const { data } = await axiosInstance.get<PackageLogInterface[]>(
        `package-logs/by-package/${packageId}`,
      );
      return data.length > 0
        ? data
        : MOCK_PACKAGE_LOGS.filter((l) => l.package.id === packageId);
    } catch {
      return MOCK_PACKAGE_LOGS.filter((l) => l.package.id === packageId);
    }
  }

  static async create(
    payload: CreatePackageLogDTO,
  ): Promise<PackageLogInterface> {
    const { data } = await axiosInstance.post<PackageLogInterface>(
      'package-logs',
      payload,
    );
    return data;
  }

  static async update(
    id: string,
    payload: UpdatePackageLogDTO,
  ): Promise<PackageLogInterface> {
    const { data } = await axiosInstance.patch<PackageLogInterface>(
      `package-logs/${id}`,
      payload,
    );
    return data;
  }

  static async delete(id: string): Promise<void> {
    await axiosInstance.delete(`package-logs/${id}`);
  }
}
