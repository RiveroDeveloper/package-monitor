<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <main class="missing"><h1>This page does not exist</h1><RouterLink class="btn" to="/">Go to the start</RouterLink></main>
</template>

<style scoped>
.missing { min-height: 100dvh; display: grid; place-content: center; justify-items: center; gap: 16px; padding: 24px; }
</style>
