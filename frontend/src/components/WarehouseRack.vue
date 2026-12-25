<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { stageName, statusClass, tracking } from '@/lib/format';
import type { Package, Warehouse } from '@/types';

/** Every bay is a slot and every box a real package. */
const props = defineProps<{ warehouse: Warehouse; packages: Package[] }>();

const MOST = 48; // a bigger warehouse shows its first bays
const size = computed(() => Math.min(props.warehouse.capacity, MOST));
const shelves = computed(() => (size.value <= 16 ? 2 : Math.ceil(size.value / 12)));
const columns = computed(() => Math.max(3, Math.ceil(size.value / shelves.value)));
const bays = computed(() => {
  const { currentLoad } = props.warehouse;
  return Array.from({ length: size.value }, (_, i) => ({
    item: props.packages[i],
    // somebody else's: it takes a slot, but you cannot open it
    taken: i < currentLoad,
    row: shelves.value - Math.floor(i / columns.value), // from the floor up
    column: (i % columns.value) + 1,
  }));
});
const hidden = computed(() => Math.max(0, props.warehouse.currentLoad - size.value));
</script>

<template>
  <div>
    <div class="rack" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }">
      <div v-for="(bay, i) in bays" :key="i" class="bay" :style="{ gridRow: bay.row, gridColumn: bay.column }">
        <RouterLink v-if="bay.item" :to="{ name: 'packages', params: { id: bay.item.id } }" class="parcel" :class="statusClass(bay.item.status)" :title="bay.item.description" :aria-label="`${tracking(bay.item.id)}, ${bay.item.description}, ${stageName(bay.item.status)}`"><i class="box" /></RouterLink>
        <i v-else-if="bay.taken" class="box other" title="Someone else's package" />
      </div>
    </div>
    <p v-if="hidden" class="soft">And {{ hidden.toLocaleString('en-US') }} more</p>
  </div>
</template>

<style scoped>
.rack { display: grid; border-inline: 7px solid var(--belt); }
.bay { height: 62px; margin-right: -0.5px; display: grid; place-items: end center; border-bottom: 6px solid var(--belt); }
.bay + .bay { background: linear-gradient(var(--line) 0 0) left / 1px 100% no-repeat; }
.parcel { display: block; }
.box { --size: 42px; display: block; border-radius: 12% 12% 4px 4px; transition: translate 0.15s; }
.parcel:hover .box { translate: 0 -4px; }
.other { opacity: 0.35; --tone: var(--stored); }
p { margin-top: 8px; }
</style>
