<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';

import { api } from '@/lib/api';
import { ago, dateTime, messageOf, stageName, statusClass, tracking } from '@/lib/format';
import { NEXT_STATUS } from '@/lib/route';
import { useFlow } from '@/stores/flow';
import type { PackageLog, PackageStatus } from '@/types';

import ShippingLabel from './ShippingLabel.vue';

const props = defineProps<{ id: string }>();
const emit = defineEmits<{ close: [] }>();
const flow = useFlow();

const item = computed(() => flow.packages.find((p) => p.id === props.id));
const history = computed(() => flow.logsOf(props.id));
const code = computed(() => tracking(props.id));
const cities = computed(() => flow.warehouses.map((w) => ({ id: w.id, name: w.id === item.value?.warehouse.id ? `${w.name} (local)` : w.name })));

const destination = ref('');
const note = ref('');
const busy = ref(false);
const error = ref('');
const mode = ref<'view' | 'edit' | 'delete'>('view');
const draft = ref({ description: '', price: 0 });
const panel = ref<HTMLElement>();

watch(
  () => props.id,
  async () => {
    mode.value = 'view';
    note.value = error.value = destination.value = '';
    await nextTick();
    panel.value?.focus({ preventScroll: true });
  },
  { immediate: true },
);
watch(cities, (list) => { if (!list.some((w) => w.id === destination.value)) destination.value = (list.find((w) => w.id !== item.value?.warehouse.id) ?? list[0])?.id ?? ''; }, { immediate: true });

const ACTIONS: Record<PackageStatus, Partial<Record<PackageStatus, string>>> = {
  Pending: { 'At Warehouse': 'Check in' },
  'At Warehouse': { Exception: 'Hold' }, // sending has its own form
  Exception: { 'At Warehouse': 'Release' },
  'In Transit': { Delivered: 'Mark as delivered' },
  Delivered: { 'In Transit': 'Undo delivery' },
};
/** What can happen next to a package, depending on where it is. */
const steps = computed(() => {
  const status = item.value?.status;
  if (!status) return [];
  return NEXT_STATUS[status].flatMap((to) => {
    const label = ACTIONS[status][to];
    return label ? [{ to, label }] : [];
  });
});
const usual = (i: number) => i === 0 && !['At Warehouse', 'Delivered'].includes(item.value!.status);

async function run(action: () => Promise<unknown>): Promise<boolean> {
  if (busy.value) return false;
  busy.value = true;
  error.value = '';
  try {
    await action();
    await flow.load();
    return true;
  } catch (e) {
    error.value = messageOf(e);
    return false;
  } finally {
    busy.value = false;
  }
}
async function move(to: PackageStatus, warehouseId = item.value!.warehouse.id) {
  const done = await run(() =>
    api.move({ packageId: props.id, fromWarehouseId: item.value!.warehouse.id, toWarehouseId: warehouseId, previousStatus: item.value!.status, newStatus: to, description: note.value.trim() || undefined }),
  );
  if (done) note.value = '';
}
function edit() {
  draft.value = { description: item.value!.description, price: item.value!.price };
  mode.value = 'edit';
}
async function save() {
  if (await run(() => api.updatePackage(props.id, { ...draft.value }))) mode.value = 'view';
}
async function remove() {
  if (await run(() => api.deletePackage(props.id))) emit('close');
}

const what = ({ previousStatus, newStatus, fromWarehouse, toWarehouse }: PackageLog) => {
  if (!previousStatus) return `Registered at ${toWarehouse.name}`;
  if (previousStatus === 'Delivered') return 'Delivery undone';
  if (newStatus === 'In Transit') return `${fromWarehouse.name} to ${toWarehouse.name}`;
  if (newStatus === 'At Warehouse' && previousStatus === 'In Transit') return `Arrived at ${toWarehouse.name}`;
  return toWarehouse.name;
};
</script>

<template>
  <aside ref="panel" class="panel glass" tabindex="-1" :aria-label="`Package ${code}`" @keydown.esc="emit('close')">
    <div class="bar"><h2>Package</h2><button class="btn text" @click="emit('close')">Close</button></div>

    <p v-if="!item">{{ flow.ready ? 'This package does not exist, or it is not yours.' : 'Loading the package' }}</p>
    <template v-else>
      <ShippingLabel :item="item" :logs="history" />

      <form v-if="mode === 'edit'" class="form" @submit.prevent="save">
        <label class="field">Contents <input v-model.trim="draft.description" required maxlength="500" /></label>
        <label class="field">Value in USD <input v-model.number="draft.price" type="number" min="0" step="0.01" required /></label>
        <div class="actions"><button class="btn main" :disabled="busy">Save</button><button type="button" class="btn text" @click="mode = 'view'">Cancel</button></div>
      </form>

      <div v-if="steps.length && mode === 'view'" class="move">
        <label class="sr-only" for="note">Note for the history</label>
        <input id="note" v-model="note" class="input" maxlength="500" placeholder="Add a note (optional)" />
        <form v-if="item.status === 'At Warehouse'" class="send" @submit.prevent="move('In Transit', destination)">
          <select v-model="destination" class="input" aria-label="Send to"><option v-for="w in cities" :key="w.id" :value="w.id">{{ w.name }}</option></select>
          <button class="btn main" :disabled="busy">Send</button>
        </form>
        <div class="actions">
          <button v-for="(step, i) in steps" :key="step.to" class="btn" :class="{ main: usual(i) }" :disabled="busy" @click="move(step.to)">{{ step.label }}</button>
        </div>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <ol class="history" aria-label="History">
        <li v-for="log in history" :key="log.id" :class="statusClass(log.newStatus ?? 'Pending')">
          <i class="box" aria-hidden="true" />
          <div>
            <p><b>{{ log.newStatus ? stageName(log.newStatus) : 'Note' }}</b> <time class="soft" :datetime="log.timestamp" :title="dateTime(log.timestamp)">{{ ago(log.timestamp) }}</time></p>
            <p class="soft">{{ what(log) }}</p>
            <p v-if="log.description">{{ log.description }}</p>
          </div>
        </li>
      </ol>

      <div v-if="mode === 'delete'" class="actions confirm"><p>Delete it and its history?</p><button class="btn danger" :disabled="busy" @click="remove">Delete</button><button class="btn text" @click="mode = 'view'">Keep it</button></div>
      <div v-else-if="mode === 'view'" class="actions foot"><button class="btn text" @click="edit">Edit</button><button class="btn text danger" @click="mode = 'delete'">Delete</button></div>
    </template>
  </aside>
</template>

<style scoped>
.panel { display: grid; align-content: start; gap: 16px; padding: 14px 20px 14px; outline: 0; }
.bar { display: flex; justify-content: space-between; align-items: center; margin-right: -10px; min-height: 38px; }
.move { display: grid; gap: 8px; }
.send { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
.send .btn { height: 40px; }
.history li { position: relative; display: grid; grid-template-columns: 16px 1fr; gap: 12px; padding-bottom: 14px; }
.history li:not(:last-child)::before { content: ''; position: absolute; left: 7px; top: 22px; bottom: -2px; width: 2px; background: #bdb8cc; }
.history .box { margin-top: 4px; }
.history p:first-child { display: flex; justify-content: space-between; gap: 10px; }
.history b { font-weight: 580; }
.foot, .confirm { border-top: 1px solid var(--line); padding-top: 10px; align-items: center; }
.foot { margin-left: -10px; padding-left: 10px; }
.confirm p { flex: 1; }
</style>
