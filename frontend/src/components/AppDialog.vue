<script setup lang="ts">
import { onMounted, ref } from 'vue';

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();
const dialog = ref<HTMLDialogElement>();
onMounted(() => dialog.value?.showModal());
</script>

<template>
  <dialog ref="dialog" :aria-label="title" @close="emit('close')" @click.self="dialog?.close()">
    <div class="inner">
      <h2>{{ title }}</h2>
      <slot :close="() => dialog?.close()" />
    </div>
  </dialog>
</template>

<style scoped>
dialog { margin: auto; padding: 0; width: min(440px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); border: 1px solid #fff; border-radius: 16px; color: var(--ink); background: var(--solid); box-shadow: 0 30px 70px -20px rgb(15 45 50 / 0.45); }
dialog::backdrop { background: rgb(23 45 49 / 0.3); backdrop-filter: blur(3px); }
.inner { padding: 22px; display: grid; gap: 18px; }
</style>
