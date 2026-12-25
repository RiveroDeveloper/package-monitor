<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import AppDialog from '@/components/AppDialog.vue';
import FlowMap from '@/components/FlowMap.vue';
import PackageForm from '@/components/PackageForm.vue';
import PackagePanel from '@/components/PackagePanel.vue';
import { ago, stageName, statusClass, tracking } from '@/lib/format';
import { useFlow } from '@/stores/flow';

const route = useRoute();
const router = useRouter();
const flow = useFlow();
onBeforeUnmount(flow.watchFlow());

const selected = computed(() => String(route.params.id ?? ''));
const adding = ref(false);
const open = (id = '') => router.replace({ name: 'flow', params: { id } });

const held = computed(() =>
  flow.packages
    .filter((p) => p.status === 'Exception')
    .map((item) => ({ item, reason: flow.logsOf(item.id).find((log) => log.newStatus === 'Exception') })),
);
const headline = computed(() => (flow.ready ? `${flow.packages.filter((p) => p.status === 'In Transit').length} on the road, ${held.value.length} on hold` : 'Flow'));
const recent = computed(() => flow.logs.slice(0, 6));
</script>

<template>
  <main class="page">
    <div class="page-head">
      <h1>{{ headline }}</h1>
      <button class="btn main" :disabled="!flow.ready" @click="adding = true">Register package</button>
    </div>
    <p v-if="flow.error" class="error" role="alert">{{ flow.error }} <button class="btn text" @click="flow.load()">Try again</button></p>

    <div class="stage" :class="{ split: selected }">
      <section class="glass board" aria-label="Packages by warehouse and stage">
        <FlowMap v-if="flow.warehouses.length" :packages="flow.packages" :warehouses="flow.warehouses" :logs-of="flow.logsOf" :selected="selected" @select="(id) => open(id === selected ? '' : id)" />
        <p v-else-if="flow.ready" class="empty">There are no warehouses yet. <RouterLink to="/warehouses">Add the first one</RouterLink> to start moving packages.</p>
        <p v-else-if="!flow.error" class="empty soft">Loading</p>
      </section>
      <PackagePanel v-if="selected" :id="selected" class="side" @close="open()" />
    </div>

    <div v-if="flow.ready" class="below">
      <section>
        <h2>On hold</h2>
        <ul v-if="held.length">
          <li v-for="{ item, reason } in held" :key="item.id">
            <button class="row" @click="open(item.id)"><i class="box is-exception" aria-hidden="true" /><span><b>{{ item.description }}</b><small>{{ reason?.description ?? 'No reason noted' }}</small></span><time class="soft">{{ ago(reason?.timestamp ?? item.updatedAt) }}</time></button>
          </li>
        </ul>
        <p v-else class="soft">Nothing is on hold.</p>
      </section>
      <section>
        <h2>Latest movements</h2>
        <ul v-if="recent.length">
          <li v-for="log in recent" :key="log.id">
            <button class="row" @click="open(log.package.id)"><i class="box" :class="statusClass(log.newStatus ?? 'Pending')" aria-hidden="true" /><span><b>{{ log.package.description }}</b><small>{{ log.newStatus ? stageName(log.newStatus) : 'Note' }}, {{ log.toWarehouse.name }}</small></span><time class="soft">{{ ago(log.timestamp) }}</time></button>
          </li>
        </ul>
        <p v-else class="soft">Movements will appear here.</p>
      </section>
    </div>

    <AppDialog v-if="adding" v-slot="{ close }" title="Register package" @close="adding = false">
      <PackageForm @cancel="close" @done="(id) => { close(); open(id); }" />
    </AppDialog>
    <p class="sr-only" role="status">{{ selected ? `Showing package ${tracking(selected)}` : '' }}</p>
  </main>
</template>

<style scoped>
.stage { display: grid; gap: 18px; align-items: start; }
.stage.split { grid-template-columns: minmax(0, 1fr) 360px; }
.board { padding: 20px 20px 10px 0; min-width: 0; }
.empty { padding: 64px 24px; text-align: center; }
.side { position: sticky; top: 16px; max-height: calc(100dvh - 32px); overflow: auto; }
.below { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 48px; padding: 8px 4px 0; }
.below h2 { margin-bottom: 8px; padding-bottom: 10px; border-bottom: 2px solid var(--ink); }
.below li + li { border-top: 1px solid var(--line); }
.row { --size: 24px; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 9px 8px; margin: 0 -8px; width: calc(100% + 16px); border: 0; border-radius: 9px; background: none; text-align: left; transition: background-color 0.15s; }
.row:hover { background: rgb(255 255 255 / 0.5); }
.row b, .row small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row b { font-weight: 540; }
.row small, .row time { font-size: 0.875rem; color: var(--soft); }
@media (max-width: 1020px) {
  .stage.split { grid-template-columns: 1fr; }
  .side { position: fixed; z-index: 30; inset: auto 0 0; max-height: 82dvh; border-radius: 18px 18px 0 0; background: rgb(247 246 250 / 0.96); }
}
@media (max-width: 760px) {
  .board { padding: 14px 8px 12px; }
  .below { grid-template-columns: 1fr; }
}
</style>
