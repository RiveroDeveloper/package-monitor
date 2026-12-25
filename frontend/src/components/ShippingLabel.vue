<script setup lang="ts">
import { computed } from 'vue';

import { code128 } from '@/lib/code128';
import { placeCode, price, stageName, statusClass, tracking } from '@/lib/format';
import { departure, onTheWay } from '@/lib/route';
import type { Package, PackageLog } from '@/types';

const props = defineProps<{ item: Package; logs: PackageLog[] }>();
const code = computed(() => tracking(props.item.id));
const barcode = computed(() => code128(code.value));
/** Where it was sent from. */
const from = computed(() => (onTheWay(props.item.status) ? departure(props.logs)?.fromWarehouse : undefined));
</script>

<template>
  <!-- a new key prints a new label -->
  <div class="slot"><article :key="`${item.id}${item.status}${item.warehouse.id}`" class="label" :class="statusClass(item.status)">
    <p class="status"><i class="box" aria-hidden="true" />{{ stageName(item.status) }}</p>
    <div class="route">
      <template v-if="from">
        <p><b class="place">{{ placeCode(from.name) }}</b>{{ from.name }}</p>
        <i class="belt" aria-hidden="true" />
      </template>
      <p><b class="place">{{ placeCode(item.warehouse.name) }}</b>{{ item.warehouse.name }}</p>
    </div>
    <div class="what"><h2>{{ item.description }}</h2><p>{{ item.user.name }}<span class="num">{{ price(item.price) }}</span></p></div>
    <div class="scan">
      <svg :viewBox="`0 0 ${barcode.width} 1`" preserveAspectRatio="none" role="img" :aria-label="`Barcode ${code}`"><path :d="barcode.path" /></svg>
      <span class="code">{{ code }}</span>
    </div>
  </article></div>
</template>

<style scoped>
.slot { filter: drop-shadow(0 10px 14px rgb(33 30 41 / 0.2)); }
.label {
  background: var(--paper); border-radius: 8px 8px 0 0; padding-bottom: 10px; overflow: hidden;
  /* torn off the roll */
  mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 10px 100%;
  animation: print 0.7s steps(16) backwards;
}
@keyframes print { from { clip-path: inset(100% 0 0); translate: 0 -100%; } to { clip-path: inset(0); translate: 0 0; } }
.status { display: flex; align-items: center; gap: 9px; padding: 9px 16px; background: var(--ink); color: #fff; font-weight: 640; font-stretch: 108%; --size: 18px; }
.is-in-transit .status { background: var(--move); color: var(--ink); }
.is-in-transit .status .box { --tone: #fff; --tape: rgb(33 30 41 / 0.16); }
.is-exception .status { background: linear-gradient(90deg, var(--ink) 58%, transparent 74%), repeating-linear-gradient(135deg, var(--ink) 0 9px, #fff 9px 18px); }
.route { display: grid; grid-auto-flow: column; grid-template-columns: auto; justify-content: space-between; align-items: start; gap: 12px; padding: 18px 16px 12px; font-size: 0.8125rem; line-height: 1.25; }
.route p { max-width: 15ch; }
.route p:only-child { max-width: none; }
.route p:last-child:not(:only-child) { text-align: right; }
.place { display: block; font-size: 4rem; margin-bottom: 8px; }
.belt { width: 44px; height: 14px; margin-top: 18px; border-radius: 4px; background: repeating-linear-gradient(90deg, transparent 0 6px, var(--move) 6px 8px), var(--belt); }
.what { margin: 0 16px; padding: 10px 0; border-block: 2px solid var(--ink); }
.what h2 { font-size: 1.0625rem; font-stretch: 100%; }
.what p { display: flex; justify-content: space-between; gap: 12px; margin-top: 2px; }
.scan { padding: 12px 16px 8px; text-align: center; }
.scan svg { display: block; width: 100%; height: 54px; shape-rendering: crispEdges; }
.scan .code { display: block; margin-top: 5px; letter-spacing: 0.26em; margin-right: -0.26em; }
</style>
