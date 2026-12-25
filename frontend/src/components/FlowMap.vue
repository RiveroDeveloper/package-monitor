<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { placeCode, STAGES, stageName, statusClass, tracking } from '@/lib/format';
import { departure, leavesFloorAt } from '@/lib/route';
import type { Package, PackageLog, PackageStatus, Warehouse } from '@/types';

/**
 * The sorting floor from above. Every warehouse is a belt, every package a box standing
 * at its stage. Only the belts on the road roll: there a box rides the curve from the warehouse it left
 * to the one it is going to, further along the longer it has been travelling.
 */
const props = defineProps<{
  packages: Package[];
  warehouses: Warehouse[];
  logsOf: (id: string) => PackageLog[];
  selected?: string;
  still?: boolean; // illustration: nothing to click
}>();
const emit = defineEmits<{ select: [id: string] }>();

const root = ref<HTMLElement>();
const width = ref(0);
const settled = ref(false); // boxes start at the left and travel to their place
const now = ref(Date.now());
let observer: ResizeObserver;
let clock = 0;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => (width.value = Math.round(entry!.contentRect.width)));
  observer.observe(root.value!);
  requestAnimationFrame(() => requestAnimationFrame(() => (settled.value = true)));
  clock = window.setInterval(() => (now.value = Date.now()), 30000);
});
// new data is always measured against the present
watch(() => props.packages, () => (now.value = Date.now()));
onBeforeUnmount(() => {
  observer.disconnect();
  clearInterval(clock);
});

const MIN_STEP = 9; // what still shows of a covered box
const SHARE = { Pending: 0.17, 'At Warehouse': 0.3, 'In Transit': 0.34, Delivered: 0.19 };
type Stop = keyof typeof SHARE;
/** On hold is not a stop: the box waits, striped, at the warehouse. */
const stopOf = (status: PackageStatus): Stop => (status === 'Exception' ? 'At Warehouse' : status);
const STOPS = STAGES.filter((s): s is typeof s & { status: Stop } => s.status in SHARE);

const held = computed(() => props.packages.filter((p) => p.status === 'Exception').length);
const LEAVING = 90_000; // time to be seen rolling off the belt
const leaves = computed(() => new Map(props.packages.map((p) => [p.id, leavesFloorAt(p, props.logsOf(p.id))])));
const onFloor = computed(() => props.packages.filter((p) => leaves.value.get(p.id)! > now.value));
const leaving = computed(() => props.packages.filter((p) => { const at = leaves.value.get(p.id)!; return at <= now.value && at > now.value - LEAVING; }));

const layout = computed(() => {
  const narrow = width.value < 700;
  const size = narrow ? 20 : 30;
  const head = narrow ? 62 : 78;
  const lane = narrow ? 86 : 92;
  const left = narrow ? 0 : 206;
  let x = left;
  const zones = STOPS.map((stage) => {
    const w = (width.value - left) * SHARE[stage.status];
    const zone = { ...stage, x, w, count: onFloor.value.filter((p) => stopOf(p.status) === stage.status).length };
    x += w;
    return zone;
  });
  const lanes = props.warehouses.map((warehouse, i) => ({
    warehouse,
    y: head + lane * (i + 1) - (narrow ? 20 : 34),
    full: warehouse.currentLoad >= warehouse.capacity,
  }));
  return { narrow, size, belt: size + (narrow ? 10 : 14), zones, lanes, height: head + lane * lanes.length };
});
const zoneOf = (status: Stop) => layout.value.zones.find((z) => z.status === status)!;

interface Point { x: number; y: number }
interface Placed extends Point { item: Package; start: Point; gone?: boolean }
interface Road { key: string; from: Point; to: Point }

const roadPath = ({ from, to }: Road) => {
  const pull = (to.x - from.x) * 0.5;
  return `M${from.x} ${from.y}C${from.x + pull} ${from.y} ${to.x - pull} ${to.y} ${to.x} ${to.y}`;
};
function onRoad({ from, to }: Road, t: number): Point {
  const pull = (to.x - from.x) * 0.5, u = 1 - t;
  const mix = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return { x: mix(from.x, from.x + pull, to.x - pull, to.x), y: mix(from.y, from.y, to.y, to.y) };
}

const drawing = computed(() => {
  const { lanes, size } = layout.value;
  const boxes: Placed[] = [];
  const more: (Point & { count: number; key: string })[] = [];
  const roads = new Map<string, Road>();
  if (!width.value) return { boxes, more, roads: [] as Road[] };
  const yOf = new Map(lanes.map(({ warehouse, y }) => [warehouse.id, y]));
  const step = size + (layout.value.narrow ? 3 : 5);
  const piles = new Map<string, Package[]>();
  const riding = new Map<string, { item: Package; t: number }[]>();

  for (const item of onFloor.value) {
    const end = yOf.get(item.warehouse.id);
    if (end === undefined) continue;
    if (item.status !== 'In Transit') {
      const key = `${item.warehouse.id}|${stopOf(item.status)}`;
      piles.set(key, [...(piles.get(key) ?? []), item]);
      continue;
    }
    const sent = departure(props.logsOf(item.id));
    const zone = zoneOf('In Transit');
    const origin = yOf.get(sent?.fromWarehouse.id ?? '') ?? end;
    const key = `${origin}|${end}`;
    roads.set(key, { key, from: { x: zone.x, y: origin }, to: { x: zone.x + zone.w, y: end } });
    const hours = (now.value - Date.parse(sent?.timestamp ?? item.updatedAt)) / 3_600_000;
    riding.set(key, [...(riding.get(key) ?? []), { item, t: 0.14 + 0.68 * (1 - Math.exp(-Math.max(0, hours) / 12)) }]);
  }

  for (const [key, items] of piles) {
    const [place, status] = key.split('|') as [string, Stop];
    const zone = zoneOf(status);
    // a long pile overlaps like tiles; only a huge one hides its oldest boxes
    const room = zone.w - size - 2 * (layout.value.narrow ? 5 : 10);
    const tight = Math.min(step, Math.max(MIN_STEP, room / Math.max(1, items.length - 1)));
    const columns = Math.floor(room / tight + 0.01) + 1;
    // oldest first, so a new box lands at the end of the pile
    const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const shown = sorted.length > columns ? sorted.slice(-(columns - 1) || sorted.length) : sorted;
    const at = (i: number): Point => ({
      x: zone.x + (layout.value.narrow ? 5 : 10) + i * tight + size / 2,
      y: yOf.get(place)!,
    });
    shown.forEach((item, i) => boxes.push({ item, ...at(i), start: { x: zoneOf('Pending').x + size, y: at(0).y } }));
    if (shown.length < sorted.length) more.push({ key, count: sorted.length - shown.length, ...at(columns - 1) });
  }

  for (const [key, items] of riding) {
    const road = roads.get(key)!;
    // two boxes on the same road never cover each other
    const gap = (size + 4) / (road.to.x - road.from.x);
    let last = Infinity;
    for (const { item, t } of items.sort((a, b) => b.t - a.t)) {
      last = Math.max(0.05, Math.min(t, last - gap));
      const { x, y } = onRoad(road, last);
      boxes.push({ item, x, y, start: { x: zoneOf('Pending').x + size, y: road.from.y } });
    }
  }
  for (const item of leaving.value) {
    const at = { x: width.value + size, y: yOf.get(item.warehouse.id) ?? 0 };
    boxes.push({ item, ...at, start: at, gone: true });
  }
  // a stable order keeps each element alive while its package moves
  boxes.sort((a, b) => a.item.id.localeCompare(b.item.id));
  return { boxes, more, roads: [...roads.values()] };
});

const hovered = ref('');
const label = computed(() => {
  const box = drawing.value.boxes.find(({ item }) => item.id === hovered.value);
  return box && { ...box, align: box.x > width.value - 150 ? 'right' : box.x < 150 ? 'left' : 'center' };
});
</script>

<template>
  <div ref="root" class="map" :class="{ narrow: layout.narrow }" :style="{ height: `${layout.height}px`, '--size': `${layout.size}px` }" @pointerleave="hovered = ''">
    <template v-if="width">
      <p v-for="zone in layout.zones" :key="zone.status" class="zone" :style="{ left: `${zone.x + (layout.narrow ? 4 : 10)}px` }">
        <b class="place">{{ zone.count }}</b> <span>{{ layout.narrow ? zone.short : zone.name }}</span><small v-if="zone.status === 'Delivered'">last 24 h</small><small v-else-if="zone.status === 'At Warehouse' && held">{{ held }} on hold</small>
      </p>

      <svg :width="width" :height="layout.height" aria-hidden="true">
        <defs><pattern id="rollers" width="12" height="100%" patternUnits="userSpaceOnUse"><path d="M6 0V999" stroke="var(--roller)" stroke-width="2" /></pattern></defs>
        <g v-for="road in drawing.roads" :key="road.key" class="road" fill="none">
          <path class="gap" :d="roadPath(road)" :stroke-width="layout.belt + 8" />
          <path class="floor" :d="roadPath(road)" :stroke-width="layout.belt" />
          <path class="rolling" :d="roadPath(road)" :stroke-width="layout.belt" />
        </g>
        <g v-for="{ warehouse, y } in layout.lanes" :key="warehouse.id">
          <g v-for="[x, end] in [[layout.zones[0]!.x, zoneOf('In Transit').x], [zoneOf('Delivered').x, width]]" :key="x">
            <rect :x="x" :y="y - layout.belt / 2" :width="end! - x!" :height="layout.belt" rx="5" fill="var(--belt)" />
            <rect :x="x" :y="y - layout.belt / 2" :width="end! - x!" :height="layout.belt" rx="5" fill="url(#rollers)" />
          </g>
          <path v-for="zone in layout.zones.slice(1, 2)" :key="zone.status" class="gate" :d="`M${zone.x} ${y - layout.belt / 2 - 5}v${layout.belt + 10}`" />
        </g>
      </svg>

      <div v-for="{ warehouse, y, full } in layout.lanes" :key="warehouse.id" class="name" :style="{ top: `${layout.narrow ? y - layout.belt / 2 - 25 : y}px` }">
        <b class="place">{{ placeCode(warehouse.name) }}</b>
        <span><span class="full-name">{{ warehouse.name }}</span><small class="num" :class="{ tight: full }">{{ warehouse.currentLoad }} of {{ warehouse.capacity }} slots</small></span>
      </div>

      <component
        :is="still ? 'span' : 'button'"
        v-for="(box, i) in drawing.boxes"
        :key="box.item.id"
        class="parcel"
        :class="[statusClass(box.item.status), { on: box.item.id === selected, gone: box.gone }]"
        :style="{ transform: `translate(${(settled ? box.x : box.start.x) - layout.size / 2}px, ${(settled ? box.y : box.start.y) - layout.size / 2}px)`, '--wait': `${(i % 14) * 35}ms`, '--z': Math.round(box.x) }"
        :aria-label="still ? undefined : `${tracking(box.item.id)}, ${box.item.description}, ${stageName(box.item.status)}`"
        :aria-hidden="still || undefined"
        @click="still || emit('select', box.item.id)"
        @pointerenter="hovered = box.item.id"
        @focus="hovered = box.item.id"
        @blur="hovered = ''"
      ><i class="box" /></component>
      <span v-for="pile in drawing.more" :key="pile.key" class="more num" :style="{ left: `${pile.x}px`, top: `${pile.y}px` }">+{{ pile.count }}</span>

      <p v-if="label && !still" class="hint glass" :class="label.align" :style="{ left: `${label.x}px`, top: `${label.y - layout.size / 2 - 8}px` }" aria-hidden="true">
        <span class="code">{{ tracking(label.item.id) }}</span> {{ label.item.description }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.map { position: relative; isolation: isolate; }
svg { position: absolute; inset: 0; overflow: visible; }
.gap { stroke: #e9e7ef; }
.floor { stroke: var(--belt); }
.rolling { stroke: var(--roller); stroke-dasharray: 2 10; animation: roll 1.1s steps(24) infinite; } /* half-pixel steps: repainting every frame is slow */
@keyframes roll { to { stroke-dashoffset: -12; } }
.gate { stroke: #e9e7ef; stroke-width: 4; }

.zone { position: absolute; top: 10px; white-space: nowrap; font-weight: 540; line-height: 1.2; }
.zone .place { display: block; font-size: 2.75rem; margin-bottom: 6px; }
.zone small { display: block; font-size: 0.8125rem; font-weight: 440; color: var(--soft); }
.narrow .zone small { font-size: inherit; }
.narrow .zone { top: 0; font-size: 0.75rem; }
.narrow .zone .place { font-size: 1.75rem; margin-bottom: 4px; }

.name { position: absolute; left: 0; width: 200px; translate: 0 -50%; display: grid; grid-template-columns: 62px 1fr; gap: 12px; align-items: center; padding-left: 18px; font-size: 0.8125rem; line-height: 1.2; }
.name .place { font-size: 2.5rem; }
.name small { display: block; font-size: inherit; color: var(--soft); }
.name .tight { color: var(--move-deep); font-weight: 640; }
.narrow .name { translate: none; width: auto; padding-left: 2px; grid-template-columns: auto 1fr; gap: 8px; align-items: baseline; }
.narrow .name .place { font-size: 1.375rem; }
.narrow .full-name { display: none; }

.parcel { position: absolute; z-index: var(--z); top: 0; left: 0; width: var(--size); height: var(--size); padding: 0; border: 0; background: none; border-radius: 18%; transition: transform 0.95s cubic-bezier(0.3, 0.8, 0.25, 1) var(--wait); }
.parcel.gone { opacity: 0; pointer-events: none; transition: transform 1.1s cubic-bezier(0.5, 0, 0.8, 0.6), opacity 0.35s 0.7s; }
.parcel .box { display: block; filter: drop-shadow(0 3px 2px rgb(10 8 16 / 0.4)); transition: scale 0.15s; }
button.parcel:hover .box { scale: 1.14; }
button.parcel::after { content: ''; position: absolute; inset: -3px; }
.parcel.on, button.parcel:hover, button.parcel:focus-visible { z-index: 9998; }
.parcel.on .box { scale: 1.14; outline: 3px solid #fff; outline-offset: 1px; }
.more { position: absolute; translate: -50% -50%; font-size: 0.8125rem; font-weight: 640; color: #fff; }

.hint { position: absolute; z-index: 9999; translate: -50% -100%; padding: 6px 11px; border-radius: 9px; font-size: 0.875rem; white-space: nowrap; pointer-events: none; background: rgb(255 255 255 / 0.88); }
.hint.left { translate: -14px -100%; }
.hint.right { translate: calc(-100% + 14px) -100%; }
@media (hover: none) { .hint { display: none; } }
</style>
