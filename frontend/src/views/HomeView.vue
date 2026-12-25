<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { RouterLink } from 'vue-router';

import BrandMark from '@/components/BrandMark.vue';
import FlowMap from '@/components/FlowMap.vue';
import ShippingLabel from '@/components/ShippingLabel.vue';
import { DEMO } from '@/lib/api';
import { leavesFloorAt, occupiesSlot } from '@/lib/route';
import { sampleApi } from '@/lib/sampleApi';
import { useAuth } from '@/stores/auth';
import type { Package, PackageLog, Warehouse } from '@/types';

const auth = useAuth();
const sample = shallowRef<{ packages: Package[]; warehouses: Warehouse[]; logs: PackageLog[] }>();
const logsOf = (id: string) => sample.value!.logs.filter((log) => log.package.id === id);

const lastId = ref('');
const last = computed(() => sample.value?.packages.find((p) => p.id === lastId.value));

/* The illustration is the product: sample packages advance one stage at a time. */
let timer = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
onMounted(async () => {
  const [packages, warehouses, logs] = await Promise.all([sampleApi.packages(), sampleApi.warehouses(), sampleApi.logs()]);
  sample.value = { packages, warehouses, logs };
  lastId.value = packages.find((p) => p.status === 'In Transit')!.id;
  if (!still) timer = window.setInterval(() => document.hidden || advance(), 3200);
});
onBeforeUnmount(() => clearInterval(timer));

const HOUR = 3_600_000;
let turn = 0;
function advance() {
  const { packages, warehouses, logs } = sample.value!;
  // a delivered package leaves the belt, and the next time a new one comes in
  const old = packages[turn++ % packages.length]!;
  const gone = leavesFloorAt(old, logsOf(old.id)) <= Date.now();
  const place = warehouses.findIndex((w) => w.id === old.warehouse.id);
  const next: Package = { ...old, id: gone ? crypto.randomUUID() : old.id };
  let hoursAgo = 0;
  if (gone) {
    next.status = 'Pending';
    next.warehouse = [...warehouses].sort((a, b) => b.capacity - b.currentLoad - (a.capacity - a.currentLoad))[0]!; // the emptiest
    next.createdAt = new Date().toISOString();
  } else if (old.status === 'At Warehouse' && turn % 6 === 0) {
    next.status = 'Exception';
  } else if (old.status === 'At Warehouse') {
    next.status = 'In Transit';
    next.warehouse = warehouses[(place + 1 + (turn % (warehouses.length - 1))) % warehouses.length]!;
    hoursAgo = 9; // well on its way
  } else if (old.status === 'In Transit') {
    next.status = 'Delivered';
  } else if (old.status === 'Delivered') {
    hoursAgo = 24; // a day goes by
  } else {
    next.status = 'At Warehouse';
  }
  const log: PackageLog = {
    id: `${turn}`, package: next, timestamp: new Date(Date.now() - hoursAgo * HOUR).toISOString(),
    previousStatus: old.status, newStatus: next.status, description: null, fromWarehouse: gone ? next.warehouse : old.warehouse, toWarehouse: next.warehouse,
  };
  if (old.status !== 'Delivered') lastId.value = next.id;
  const moved = packages.map((p) => (p === old ? next : p));
  const counted = warehouses.map((w) => ({ ...w, currentLoad: moved.filter((p) => p.warehouse.id === w.id && occupiesSlot(p.status)).length }));
  sample.value = { warehouses: counted, logs: [log, ...logs.slice(0, 80)], packages: moved };
}
</script>

<template>
  <main class="home">
    <header>
      <BrandMark />
      <RouterLink v-if="!auth.user && !DEMO" class="btn text" to="/login">Sign in</RouterLink>
    </header>
    <section class="intro">
      <div>
        <h1>Know where every package is</h1>
        <RouterLink class="btn main" :to="auth.user || DEMO ? '/dashboard' : '/signup'">{{ auth.user ? 'Open PackTrack' : DEMO ? 'Open the demo' : 'Create account' }}</RouterLink>
      </div>
      <div class="ticket"><ShippingLabel v-if="sample && last" :item="last" :logs="logsOf(last.id)" aria-hidden="true" /></div>
    </section>
    <div class="glass stage"><FlowMap v-if="sample" still :packages="sample.packages" :warehouses="sample.warehouses" :logs-of="logsOf" :selected="last?.id" /></div>
  </main>
</template>

<style scoped>
.home { max-width: 1320px; margin: 0 auto; padding: 18px var(--edge) 40px; display: grid; gap: clamp(20px, 4vh, 36px); }
header { display: flex; justify-content: space-between; align-items: center; min-height: 42px; }
.intro { display: grid; grid-template-columns: minmax(0, 1fr) 330px; align-items: center; gap: 48px; }
h1 { max-width: 9.5em; margin-bottom: 30px; font-size: clamp(2.625rem, 6.4vw, 5.75rem); font-weight: 830; font-stretch: 122%; letter-spacing: -0.055em; line-height: 0.92; }
.intro .btn { min-height: 52px; padding: 0 28px; font-size: 1.0625rem; font-weight: 640; border-radius: 11px; }
.ticket { height: 358px; rotate: 2.5deg; }
.stage { padding: 20px 20px 10px 0; min-height: 440px; }
@media (max-width: 860px) {
  .intro { grid-template-columns: 1fr; }
  .ticket { display: none; }
}
@media (max-width: 700px) { .stage { padding: 14px 10px; } }
</style>
