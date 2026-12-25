<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';

import AppDialog from '@/components/AppDialog.vue';
import WarehouseRack from '@/components/WarehouseRack.vue';
import { api } from '@/lib/api';
import { messageOf, placeCode } from '@/lib/format';
import { occupiesSlot } from '@/lib/route';
import { useAuth } from '@/stores/auth';
import { useFlow } from '@/stores/flow';
import type { NewWarehouse, Warehouse } from '@/types';

const flow = useFlow();
const auth = useAuth();
onBeforeUnmount(flow.watchFlow());

const free = computed(() => flow.warehouses.reduce((sum, w) => sum + w.capacity - w.currentLoad, 0));
const inside = (id: string) => flow.packages.filter((p) => p.warehouse.id === id && occupiesSlot(p.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

const editing = ref<Warehouse | 'new' | null>(null);
const draft = ref<NewWarehouse>({ name: '', location: '', managerName: '', capacity: 100 });
const confirming = ref(false);
const busy = ref(false);
const error = ref('');

function open(warehouse: Warehouse | 'new') {
  const { name, location, managerName, capacity } = warehouse === 'new' ? { name: '', location: '', managerName: '', capacity: 100 } : warehouse;
  draft.value = { name, location, managerName, capacity };
  confirming.value = false;
  error.value = '';
  editing.value = warehouse;
}
async function run(action: () => Promise<unknown>, close: () => void) {
  busy.value = true;
  error.value = '';
  try {
    await action();
    await flow.load();
    close();
  } catch (e) {
    error.value = messageOf(e);
  } finally {
    busy.value = false;
  }
}
const save = (close: () => void) => run(() => (editing.value === 'new' ? api.createWarehouse(draft.value) : api.updateWarehouse((editing.value as Warehouse).id, draft.value)), close);
const remove = (close: () => void) => run(() => api.deleteWarehouse((editing.value as Warehouse).id), close);
</script>

<template>
  <main class="page">
    <div class="page-head"><h1>{{ flow.warehouses.length ? `${free.toLocaleString('en-US')} ${free === 1 ? 'slot' : 'slots'} free` : 'Warehouses' }}</h1><button v-if="auth.isAdmin" class="btn main" @click="open('new')">Add warehouse</button></div>
    <p v-if="flow.error" class="error" role="alert">{{ flow.error }} <button class="btn text" @click="flow.load()">Try again</button></p>

    <ul class="grid">
      <li v-for="w in flow.warehouses" :key="w.id" class="glass">
        <div class="head">
          <b class="place" aria-hidden="true">{{ placeCode(w.name) }}</b>
          <div><h2>{{ w.name }}</h2><p class="soft">{{ w.location }}</p><p class="soft">{{ w.managerName }}</p></div>
          <button v-if="auth.isAdmin" class="btn text" :aria-label="`Edit ${w.name}`" @click="open(w)">Edit</button>
        </div>
        <WarehouseRack :warehouse="w" :packages="inside(w.id)" />
        <div class="foot">
          <p><b class="place">{{ w.currentLoad.toLocaleString('en-US') }}</b> of {{ w.capacity.toLocaleString('en-US') }} slots in use</p>
          <p v-if="w.currentLoad >= w.capacity" class="error">Full</p>
          <p v-else-if="w.capacity - w.currentLoad === 1" class="error">1 slot left</p>
        </div>
      </li>
    </ul>
    <p v-if="!flow.warehouses.length && !flow.error" class="soft">{{ flow.ready ? 'No warehouses yet.' : 'Loading' }}</p>

    <AppDialog v-if="editing" v-slot="{ close }" :title="editing === 'new' ? 'Add warehouse' : 'Edit warehouse'" @close="editing = null">
      <form class="form" @submit.prevent="save(close)">
        <label class="field">Name <input v-model.trim="draft.name" required maxlength="255" /></label>
        <label class="field">Location <input v-model.trim="draft.location" required maxlength="255" /></label>
        <label class="field">Manager <input v-model.trim="draft.managerName" required maxlength="255" /></label>
<label class="field">Slots <input v-model.number="draft.capacity" type="number" :min="editing === 'new' ? 1 : Math.max(1, editing.currentLoad)" step="1" required /></label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div v-if="confirming" class="actions"><button type="button" class="btn danger" :disabled="busy" @click="remove(close)">Delete {{ draft.name }}</button><button type="button" class="btn text" @click="confirming = false">Keep it</button></div>
        <div v-else class="actions"><button class="btn main" :disabled="busy">Save</button><button type="button" class="btn text" @click="close">Cancel</button><button v-if="editing !== 'new'" type="button" class="btn text danger last" @click="confirming = true">Delete</button></div>
      </form>
    </AppDialog>
  </main>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 440px), 1fr)); gap: 18px; }
li { padding: 24px 24px 22px; display: grid; gap: 18px; }
.head { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 16px; line-height: 1.35; }
.head .place { font-size: 4.75rem; }
.head .btn { margin: -8px -10px 0 0; }
.foot { display: flex; justify-content: space-between; gap: 12px; align-items: end; flex-wrap: wrap; }
.foot p { display: flex; align-items: end; gap: 10px; line-height: 1; }
.foot .place { font-size: 2.25rem; }
@media (max-width: 560px) { li { padding: 20px 18px; } .head { gap: 12px; } .head .place { font-size: 3.5rem; } .head h2 { font-size: 1.0625rem; } }
.last { margin-left: auto; }
</style>
