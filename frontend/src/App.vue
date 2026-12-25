<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';

import BrandMark from '@/components/BrandMark.vue';
import { DEMO, usingSample } from '@/lib/api';
import { code128 } from '@/lib/code128';
import { useAuth } from '@/stores/auth';
import { useFlow } from '@/stores/flow';

const backdrop = code128('PACK TRACK');
const route = useRoute();
const router = useRouter();
const auth = useAuth();
const inside = computed(() => !!auth.user && !route.meta.open);
const links = computed(() => [
  { name: 'flow', label: 'Flow' },
  { name: 'packages', label: 'Packages' },
  { name: 'warehouses', label: 'Warehouses' },
  ...(auth.isAdmin ? [{ name: 'users', label: 'Users' }] : []),
]);

async function leave() {
  auth.leave();
  useFlow().clear();
  await router.push({ name: 'home' });
}
</script>

<template>
  <!-- the page sits on a giant label: its barcode shows through the glass -->
  <svg class="backdrop" :viewBox="`0 0 ${backdrop.width} 1`" preserveAspectRatio="none" aria-hidden="true"><path :d="backdrop.path" /></svg>
  <header v-if="inside" class="top">
    <RouterLink to="/" class="home" aria-label="PackTrack"><BrandMark /></RouterLink>
    <nav class="glass" aria-label="Sections">
      <RouterLink v-for="link in links" :key="link.name" :to="{ name: link.name }" :aria-current="route.name === link.name ? 'page' : undefined">{{ link.label }}</RouterLink>
    </nav>
    <p v-if="DEMO" class="who soft">{{ usingSample ? 'Demo, sample data' : 'Demo' }}</p>
    <p v-else class="who"><span>{{ auth.user?.name }}</span><button class="btn text" @click="leave">Sign out</button></p>
  </header>
  <RouterView v-slot="{ Component }">
    <component :is="Component" :key="String(route.name)" />
  </RouterView>
</template>

<style scoped>
.top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; max-width: 1320px; margin: 0 auto; padding: 18px var(--edge) 0; }
.backdrop { position: fixed; z-index: -1; inset: 0; width: 100%; height: 100%; fill: #9c99a8; opacity: 0.2; mask: linear-gradient(115deg, #0000 8%, #000 75%); }
.home { text-decoration: none; justify-self: start; }
nav { display: flex; padding: 4px; gap: 2px; border-radius: 12px; }
nav a { padding: 7px 15px; border-radius: 9px; text-decoration: none; font-weight: 540; color: var(--soft); transition: background-color 0.15s, color 0.15s; }
nav a:hover { color: var(--ink); }
nav a[aria-current] { background: var(--ink); color: #fff; }
.who { justify-self: end; display: flex; align-items: center; gap: 4px; min-height: 38px; }
.who span { max-width: 18ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 640px) {
  .top { grid-template-columns: 1fr auto; }
  nav { position: fixed; z-index: 20; left: 12px; right: 12px; bottom: max(10px, env(safe-area-inset-bottom)); background: rgb(247 246 250 / 0.9); }
  nav a { flex: 1; text-align: center; padding: 11px 4px; font-size: 0.875rem; }
}
</style>
