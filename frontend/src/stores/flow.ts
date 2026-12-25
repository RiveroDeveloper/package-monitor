import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import { api } from '@/lib/api';
import { messageOf } from '@/lib/format';
import type { Package, PackageLog, Warehouse } from '@/types';

const REFRESH = 20000;

/** Packages, warehouses and history, kept fresh while some screen is watching. */
export const useFlow = defineStore('flow', () => {
  const packages = shallowRef<Package[]>([]);
  const warehouses = shallowRef<Warehouse[]>([]);
  const logs = shallowRef<PackageLog[]>([]);
  const ready = ref(false);
  const error = ref('');
  let latest = 0;

  async function load(): Promise<void> {
    const turn = ++latest;
    try {
      const [p, w, l] = await Promise.all([api.packages(), api.warehouses(), api.logs()]);
      if (turn !== latest) return; // a newer request is on its way
      packages.value = p;
      warehouses.value = w;
      logs.value = l;
      ready.value = true;
      error.value = '';
    } catch (e) {
      if (turn === latest) error.value = messageOf(e);
    }
  }

  let watchers = 0;
  let timer = 0;
  /** Starts the refresh; returns how to stop it. */
  function watchFlow(): () => void {
    void load();
    if (++watchers === 1) timer = window.setInterval(() => document.hidden || void load(), REFRESH);
    return () => {
      if (--watchers === 0) clearInterval(timer);
    };
  }
  function clear(): void {
    latest++;
    packages.value = [];
    warehouses.value = [];
    logs.value = [];
    ready.value = false;
  }

  const logsOf = computed(() => {
    const map = new Map<string, PackageLog[]>();
    for (const log of logs.value) map.set(log.package.id, [...(map.get(log.package.id) ?? []), log]);
    return (id: string) => map.get(id) ?? [];
  });

  return { packages, warehouses, logs, logsOf, ready, error, load, watchFlow, clear };
});
