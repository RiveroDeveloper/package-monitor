<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import AppDialog from '@/components/AppDialog.vue';
import PackageForm from '@/components/PackageForm.vue';
import PackagePanel from '@/components/PackagePanel.vue';
import StatusTag from '@/components/StatusTag.vue';
import { ago, placeCode, price, STAGES, statusClass, tracking } from '@/lib/format';
import { departure, onTheWay } from '@/lib/route';
import { useAuth } from '@/stores/auth';
import { useFlow } from '@/stores/flow';
import type { Package } from '@/types';

const route = useRoute();
const router = useRouter();
const flow = useFlow();
const auth = useAuth();
onBeforeUnmount(flow.watchFlow());

const selected = computed(() => String(route.params.id ?? ''));
const open = (id = '') => router.replace({ name: 'packages', params: { id } });
const adding = ref(false);
const active = computed(() => flow.packages.filter((p) => p.status !== 'Delivered').length);
const query = ref('');
const status = ref('');
const warehouse = ref('');

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const origin = (p: Package) => (onTheWay(p.status) ? departure(flow.logsOf(p.id))?.fromWarehouse : undefined);
const shown = computed(() => {
  const words = plain(query.value).split(/\s+/).filter(Boolean);
  return flow.packages.filter((p) => {
    if (status.value ? p.status !== status.value : p.status === 'Delivered' && !words.length) return false;
    if (warehouse.value && p.warehouse.id !== warehouse.value) return false;
    const text = plain(`${tracking(p.id)} ${p.description} ${p.user.name}`);
    return words.every((word) => text.includes(word));
  });
});
function clear() {
  query.value = status.value = warehouse.value = '';
}
</script>

<template>
  <main class="page">
    <div class="page-head"><h1>{{ flow.ready ? `${active} ${active === 1 ? 'package' : 'packages'} in our hands` : 'Packages' }}</h1><button class="btn main" :disabled="!flow.ready" @click="adding = true">Register package</button></div>
    <p v-if="flow.error" class="error" role="alert">{{ flow.error }} <button class="btn text" @click="flow.load()">Try again</button></p>

    <div class="stages" role="group" aria-label="Filter by stage">
      <button :aria-pressed="!status" @click="status = ''">In our hands<b class="place">{{ active }}</b></button>
      <button v-for="s in STAGES" :key="s.status" :class="statusClass(s.status)" :aria-pressed="status === s.status" @click="status = status === s.status ? '' : s.status"><i class="box" aria-hidden="true" />{{ s.name }}<b class="place">{{ flow.packages.filter((p) => p.status === s.status).length }}</b></button>
    </div>

    <div class="stage" :class="{ split: selected }">
      <section class="glass list">
        <div class="filters">
          <input v-model="query" type="search" class="input" aria-label="Search" placeholder="Search by code, contents or owner" />
          <select v-model="warehouse" class="input" aria-label="Warehouse"><option value="">Any warehouse</option><option v-for="w in flow.warehouses" :key="w.id" :value="w.id">{{ w.name }}</option></select>
        </div>
        <table v-if="shown.length">
          <thead class="sr-only"><tr><th>Contents</th><th>Where</th><th>Status</th><th>Value</th><th>Updated</th></tr></thead>
          <tbody>
            <tr v-for="p in shown" :key="p.id" :class="{ on: p.id === selected }" @click="open(p.id === selected ? '' : p.id)">
              <td class="c-what"><button :aria-expanded="p.id === selected" @click.stop="open(p.id === selected ? '' : p.id)">{{ p.description }}</button><small><span class="code">{{ tracking(p.id) }}</span><template v-if="auth.isAdmin">{{ p.user.name }}</template></small></td>
              <td class="c-where"><span :title="p.warehouse.name"><template v-if="origin(p)"><b class="place">{{ placeCode(origin(p)!.name) }}</b><i class="belt" /></template><b class="place">{{ placeCode(p.warehouse.name) }}</b></span></td>
              <td class="c-status"><StatusTag :status="p.status" /></td>
              <td class="c-price num">{{ price(p.price) }}</td>
              <td class="c-when soft">{{ ago(p.updatedAt) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else-if="flow.ready" class="empty">
          <template v-if="query || status || warehouse">No package matches. <button class="btn" @click="clear">Clear filters</button></template>
          <template v-else>{{ flow.packages.length ? 'Everything has been delivered.' : 'No packages yet. Register the first one.' }}</template>
        </p>
        <p v-else-if="!flow.error" class="empty soft">Loading</p>
      </section>
      <PackagePanel v-if="selected" :id="selected" class="side" @close="open()" />
    </div>

    <AppDialog v-if="adding" v-slot="{ close }" title="Register package" @close="adding = false">
      <PackageForm @cancel="close" @done="(id) => { close(); clear(); open(id); }" />
    </AppDialog>
  </main>
</template>

<style scoped>
.stage { display: grid; gap: 18px; align-items: start; }
.stage.split { grid-template-columns: minmax(0, 1fr) 360px; }
.split .c-price, .split .c-where { display: none; }
.side { position: sticky; top: 16px; max-height: calc(100dvh - 32px); overflow: auto; }
.list { padding: 14px; min-width: 0; }
.filters { display: grid; grid-template-columns: minmax(0, 1fr) 230px; gap: 8px; margin-bottom: 8px; }
.stages { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(var(--edge) * -1); padding: 2px var(--edge); }
.stages button { --size: 20px; flex: none; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border: 1px solid rgb(255 255 255 / 0.7); border-radius: 10px; background: var(--glass); font-weight: 560; transition: background-color 0.15s; }
.stages button:hover { background: #fff; }
.stages button[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: #fff; }
.stages .place { font-size: 1.5rem; }
table { width: 100%; border-collapse: collapse; }
td { padding: 13px 10px; border-top: 1px solid var(--line); }
tbody tr { cursor: pointer; transition: background-color 0.15s; }
tbody tr:hover { background: rgb(255 255 255 / 0.55); }
tbody tr.on { background: #fff; }
.c-what button { border: 0; background: none; padding: 0; text-align: left; font-size: 1.0625rem; font-weight: 640; line-height: 1.25; }
.c-what small { display: flex; gap: 12px; font-size: 0.875rem; color: var(--soft); }
.c-where span { display: flex; align-items: center; gap: 8px; }
.c-where .place { font-size: 1.875rem; min-width: 1.45em; }
.belt { width: 26px; height: 10px; border-radius: 3px; background: repeating-linear-gradient(90deg, transparent 0 4px, var(--move) 4px 6px), var(--belt); }
.c-status { --size: 22px; }
.c-price, .c-when { text-align: right; white-space: nowrap; }
.c-price { font-weight: 560; }
.empty { padding: 48px 16px; text-align: center; }
.empty .btn { margin-left: 8px; }
@media (max-width: 1020px) {
  .stage.split { grid-template-columns: 1fr; }
  .side { position: fixed; z-index: 30; inset: auto 0 0; max-height: 82dvh; border-radius: 18px 18px 0 0; background: rgb(247 246 250 / 0.96); }
}
@media (max-width: 760px) {
  .c-price { display: none; }
  .filters { grid-template-columns: 1fr; }
  tr { display: grid; grid-template-columns: 1fr auto; gap: 8px 12px; padding: 13px 4px; border-top: 1px solid var(--line); }
  td { padding: 0; border: 0; }
  .c-what { grid-column: 1 / -1; }
  .c-where { display: none; }
}
</style>
