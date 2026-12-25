<script setup lang="ts">
import { onMounted, ref } from 'vue';

import AppDialog from '@/components/AppDialog.vue';
import { api } from '@/lib/api';
import { dateTime, messageOf } from '@/lib/format';
import { useAuth } from '@/stores/auth';
import type { Role, User } from '@/types';

const auth = useAuth();
const users = ref<User[]>([]);
const ready = ref(false);
const failed = ref('');
const editing = ref<User | null>(null);
const draft = ref<{ name: string; email: string; role: Role }>({ name: '', email: '', role: 'User' });
const confirming = ref(false);
const busy = ref(false);
const error = ref('');

async function load() {
  try {
    users.value = await api.users();
    ready.value = true;
    failed.value = '';
  } catch (e) {
    failed.value = messageOf(e);
  }
}
onMounted(load);

const initials = (name: string) => name.split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase();

function open(user: User) {
  draft.value = { name: user.name, email: user.email, role: user.role };
  confirming.value = false;
  error.value = '';
  editing.value = user;
}
async function run(action: () => Promise<unknown>, close: () => void) {
  busy.value = true;
  error.value = '';
  try {
    await action();
    await load();
    close();
  } catch (e) {
    error.value = messageOf(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="page">
    <div class="page-head"><h1>{{ ready ? `${users.length} people` : 'Users' }}</h1></div>
    <p v-if="failed" class="error" role="alert">{{ failed }} <button class="btn text" @click="load">Try again</button></p>
    <p v-else-if="!ready" class="soft">Loading</p>
    <ul v-else class="glass">
      <li v-for="user in users" :key="user.id">
        <span class="tag place" :class="{ admin: user.role === 'Admin' }" aria-hidden="true">{{ initials(user.name) }}</span>
        <div><b>{{ user.name }}{{ user.id === auth.user?.id ? ' (you)' : '' }}</b><p class="soft">{{ user.email }}</p></div>
        <span :class="{ soft: user.role === 'User' }">{{ user.role === 'Admin' ? 'Manages everything' : 'Own packages' }}</span>
        <button class="btn text" :aria-label="`Edit ${user.name}`" @click="open(user)">Edit</button>
      </li>
    </ul>

    <AppDialog v-if="editing" v-slot="{ close }" title="Edit user" @close="editing = null">
      <form class="form" @submit.prevent="run(() => api.updateUser(editing!.id, draft), close)">
        <label class="field">Name <input v-model.trim="draft.name" required maxlength="255" /></label>
        <label class="field">Email <input v-model.trim="draft.email" type="email" required maxlength="255" /></label>
        <label class="field">Access <select v-model="draft.role"><option value="User">Own packages</option><option value="Admin">Manages everything</option></select></label>
        <p class="soft">Joined {{ dateTime(editing.createdAt) }}</p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div v-if="confirming" class="actions"><button type="button" class="btn danger" :disabled="busy" @click="run(() => api.deleteUser(editing!.id), close)">Delete {{ editing.name }}</button><button type="button" class="btn text" @click="confirming = false">Keep</button></div>
        <div v-else class="actions"><button class="btn main" :disabled="busy">Save</button><button type="button" class="btn text" @click="close">Cancel</button><button v-if="editing.id !== auth.user?.id" type="button" class="btn text danger last" @click="confirming = true">Delete</button></div>
      </form>
    </AppDialog>
  </main>
</template>

<style scoped>
ul { padding: 4px 20px; }
li { display: grid; grid-template-columns: 48px minmax(0, 1fr) 160px auto; gap: 16px; align-items: center; padding: 13px 0; }
li + li { border-top: 1px solid var(--line); }
li b { font-size: 1.0625rem; font-weight: 640; }
.tag { width: 48px; height: 48px; display: grid; place-content: center; border-radius: 9px; font-size: 1.625rem; background: var(--stored); }
.tag.admin { background: var(--ink); color: #fff; }
li p { overflow: hidden; text-overflow: ellipsis; }
li .btn { margin-right: -10px; }
.last { margin-left: auto; }
@media (max-width: 560px) { li { grid-template-columns: 48px minmax(0, 1fr) auto; } li > span:not(.tag) { display: none; } }
</style>
