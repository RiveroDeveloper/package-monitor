import { ref } from 'vue';

import type { NewMove, NewPackage, NewWarehouse, Package, PackageLog, User, Warehouse } from '@/types';

import { ApiError, http, token } from './http';
import { sampleApi } from './sampleApi';

/** Demo: everyone enters as an administrator, without an account. */
export const DEMO = import.meta.env.VITE_AUTH_DISABLED === 'true';

/** True once the demo falls back to sample data, because there is no server behind it. */
export const usingSample = ref(false);

type Api = typeof sampleApi;

const remote: { [K in keyof Api]: (...args: Parameters<Api[K]>) => Promise<unknown> } = {
  profile: () => http<User>('GET', 'auth/profile'),
  packages: () => http<Package[]>('GET', 'packages'),
  logs: () => http<PackageLog[]>('GET', 'package-logs'),
  warehouses: () => http<Warehouse[]>('GET', 'warehouses'),
  users: () => http<User[]>('GET', 'users'),
  createPackage: (data: NewPackage) => http<Package>('POST', 'packages', data),
  updatePackage: (id, data) => http<Package>('PATCH', `packages/${id}`, data),
  deletePackage: (id) => http('DELETE', `packages/${id}`),
  move: (data: NewMove) => http('POST', 'package-logs', data),
  createWarehouse: (data: NewWarehouse) => http('POST', 'warehouses', data),
  updateWarehouse: (id, data) => http('PATCH', `warehouses/${id}`, data),
  deleteWarehouse: (id) => http('DELETE', `warehouses/${id}`),
  updateUser: (id, data) => http('PATCH', `users/${id}`, data),
  deleteUser: (id) => http('DELETE', `users/${id}`),
};

/**
 * Real errors are always shown. Only the demo, and only while signing the visitor in,
 * may switch to sample data: from then on it never mixes with the server's.
 */
export const api = new Proxy({} as Api, {
  get: (_, name: keyof Api) => async (...args: never[]) => {
    const call = (source: object) => (source as Record<string, (...a: never[]) => Promise<unknown>>)[name]!(...args);
    if (usingSample.value) return call(sampleApi);
    try {
      return await call(remote);
    } catch (error) {
      if (!DEMO || name !== 'profile' || !(error instanceof ApiError) || !error.unreachable) throw error;
      usingSample.value = true;
      return call(sampleApi);
    }
  },
});

async function enter(path: string, data: object): Promise<void> {
  token.set((await http<{ access_token: string }>('POST', path, data)).access_token);
}
export const signIn = (email: string, password: string) => enter('auth/login', { email, password });
export const signUp = (name: string, email: string, password: string) => enter('auth/register', { name, email, password });
