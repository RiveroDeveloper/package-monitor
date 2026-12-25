<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import BrandMark from '@/components/BrandMark.vue';
import { messageOf } from '@/lib/format';
import { useAuth } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const creating = computed(() => route.name === 'signup');
const draft = ref({ name: '', email: '', password: '' });
const busy = ref(false);
const error = ref('');

async function submit() {
  busy.value = true;
  error.value = '';
  const { name, email, password } = draft.value;
  try {
    await (creating.value ? auth.register(name, email, password) : auth.login(email, password));
    const next = String(route.query.redirect ?? '');
    await router.push(/^\/(?!\/)/.test(next) ? next : '/dashboard'); // only addresses of this site
  } catch (e) {
    error.value = messageOf(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="account">
    <RouterLink to="/" class="home" aria-label="PackTrack"><BrandMark /></RouterLink>
    <form class="glass form" @submit.prevent="submit">
      <h1>{{ creating ? 'Create account' : 'Sign in' }}</h1>
      <label v-if="creating" class="field">Name <input v-model.trim="draft.name" autocomplete="name" required maxlength="255" /></label>
      <label class="field">Email <input v-model.trim="draft.email" type="email" autocomplete="email" required /></label>
      <label class="field">{{ creating ? 'Password, at least 8 characters' : 'Password' }} <input v-model="draft.password" type="password" :autocomplete="creating ? 'new-password' : 'current-password'" :minlength="creating ? 8 : undefined" required /></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn main" :disabled="busy">{{ creating ? 'Create account' : 'Sign in' }}</button>
      <p class="soft">{{ creating ? 'Already have an account?' : 'New here?' }} <RouterLink :to="{ name: creating ? 'login' : 'signup', query: route.query }">{{ creating ? 'Sign in' : 'Create account' }}</RouterLink></p>
    </form>
  </main>
</template>

<style scoped>
.account { min-height: 100dvh; display: grid; place-content: center; gap: 18px; padding: 24px 16px; }
.home { text-decoration: none; font-size: 1.5rem; }
.home :deep(.brand) { font-size: 2.25rem; }
form { width: min(380px, calc(100vw - 32px)); padding: 28px; margin-top: 8px; }
form h1 { font-size: 1.875rem; }
form .btn { min-height: 42px; }
</style>
