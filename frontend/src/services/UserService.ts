// Internal imports
import { MOCK_USERS } from '@/data/mockData';
import type { UpdateUserDTO } from '@/dtos/users/UpdateUserDTO';
import type { UserInterface } from '@/interfaces/UserInterface';
import { axiosInstance } from '@/utils/axiosInstance';

export class UserService {
  static async getAll(): Promise<UserInterface[]> {
    try {
      const { data } = await axiosInstance.get<UserInterface[]>('users');
      return data.length > 0 ? data : [...MOCK_USERS];
    } catch {
      return [...MOCK_USERS];
    }
  }

  static async getById(id: string): Promise<UserInterface> {
    try {
      const { data } = await axiosInstance.get<UserInterface>(`users/${id}`);
      return data;
    } catch {
      return MOCK_USERS.find((u) => u.id === id) ?? MOCK_USERS[0]!;
    }
  }

  static async update(
    id: string,
    payload: UpdateUserDTO,
  ): Promise<UserInterface> {
    const { data } = await axiosInstance.patch<UserInterface>(
      `users/${id}`,
      payload,
    );
    return data;
  }

  static async delete(id: string): Promise<void> {
    await axiosInstance.delete(`users/${id}`);
  }
}
