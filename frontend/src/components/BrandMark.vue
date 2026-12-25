<template>
  <span class="brand"><b>Pack</b><i>Track</i></span>
</template>

<style scoped>
/* a parcel, and the belt it leaves on */
.brand { --unit: 1em; display: inline-flex; align-items: center; font-size: 1.3125rem; font-weight: 820; font-stretch: 118%; letter-spacing: -0.045em; line-height: 1; color: var(--ink); }
b { position: relative; z-index: 1; font-weight: inherit; padding: 0.36em 0.4em 0.4em; border-radius: 0.24em; background: linear-gradient(90deg, transparent 41%, rgb(255 255 255 / 0.3) 41% 59%, transparent 59%), var(--move); box-shadow: inset 0 -0.12em 0 rgb(33 30 41 / 0.16); transition: translate 0.35s cubic-bezier(0.3, 0.8, 0.25, 1); }
i { font-style: normal; margin-left: -0.3em; padding: 0.3em 0.55em 0.34em 0.5em; border-radius: 0 0.24em 0.24em 0; color: #fff; background: repeating-linear-gradient(90deg, transparent 0 0.42em, rgb(255 255 255 / 0.09) 0.42em 0.5em), var(--belt); }
a:hover b { translate: 0.12em 0; }
</style>
