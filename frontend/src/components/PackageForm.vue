<script setup lang="ts">
import { ref } from 'vue';

import { api } from '@/lib/api';
import { messageOf } from '@/lib/format';
import { useAuth } from '@/stores/auth';
import { useFlow } from '@/stores/flow';

const emit = defineEmits<{ done: [id: string]; cancel: [] }>();
const flow = useFlow();
const auth = useAuth();
const draft = ref({ description: '', price: 0, warehouseId: flow.warehouses[0]?.id ?? '' });
const busy = ref(false);
const error = ref('');

async function save() {
  busy.value = true;
  error.value = '';
  try {
    const created = await api.createPackage({ ...draft.value, status: 'Pending', userId: auth.user!.id });
    await flow.load();
    emit('done', created.id);
  } catch (e) {
    error.value = messageOf(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <form class="form" @submit.prevent="save">
    <label class="field">Contents <input v-model.trim="draft.description" required maxlength="500" autofocus /></label>
    <div class="pair">
      <label class="field">Received at <select v-model="draft.warehouseId" required><option v-for="w in flow.warehouses" :key="w.id" :value="w.id">{{ w.name }}</option></select></label>
      <label class="field">Value in USD <input v-model.number="draft.price" type="number" min="0" step="0.01" required /></label>
    </div>
    <p v-if="!flow.warehouses.length" class="soft">Add a warehouse first: every package starts in one.</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="actions"><button class="btn main" :disabled="busy || !flow.warehouses.length">Register package</button><button type="button" class="btn text" @click="emit('cancel')">Cancel</button></div>
  </form>
</template>
