<script setup lang="ts">
import { stageName, statusClass } from '@/lib/format';
import type { PackageStatus } from '@/types';

defineProps<{ status: PackageStatus }>();
</script>

<template>
  <span class="tag" :class="statusClass(status)"><i class="box" aria-hidden="true" />{{ stageName(status) }}</span>
</template>

<style scoped>
.tag { display: inline-flex; vertical-align: middle; align-items: center; gap: 7px; white-space: nowrap; font-weight: 520; }
.is-exception { color: var(--move-deep); }
</style>
