import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { api, DEMO, signIn, signUp } from '@/lib/api';
import { ApiError, token } from '@/lib/http';
import type { User } from '@/types';

export const useAuth = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const isAdmin = computed(() => user.value?.role === 'Admin');
  let loading: Promise<void> | null = null;

  /** Who is here, asked once. A server that does not answer is not a reason to sign anyone out. */
  function restore(): Promise<void> {
    if (user.value || (!DEMO && !token.get())) return Promise.resolve();
    loading ??= api
      .profile()
      .then((profile) => {
        user.value = profile;
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && [401, 404].includes(error.status)) token.clear();
        else throw error;
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  }

  async function login(email: string, password: string): Promise<void> {
    await signIn(email, password);
    await restore();
  }
  async function register(name: string, email: string, password: string): Promise<void> {
    await signUp(name, email, password);
    await restore();
  }
  function leave(): void {
    token.clear();
    user.value = null;
  }

  return { user, isAdmin, restore, login, register, leave };
});
