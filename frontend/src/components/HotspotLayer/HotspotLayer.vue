<template>
  <div class="hotspot-layer" aria-label="3D 空间交互锚点层">
    <button
      v-for="item in visibleItems"
      :key="item.hotspot.id"
      type="button"
      class="hotspot-bubble"
      :class="{
        active: activeId === item.hotspot.id,
        editor: editorMode,
      }"
      :style="{
        transform: `translate3d(${item.x}px, ${item.y}px, 0) translate(-50%, -100%)`,
      }"
      @click.stop="emit('select', item.hotspot)"
    >
      <span class="bubble-icon">{{ iconFor(item.hotspot.type) }}</span>
      <span class="bubble-title">{{ item.hotspot.title }}</span>
      <span class="bubble-pin" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { HotspotType, ProjectedHotspot, ShopHotspot } from '@/types/cafe';

const props = withDefaults(
  defineProps<{
    items: ProjectedHotspot[];
    activeId?: string | null;
    editorMode?: boolean;
  }>(),
  {
    activeId: null,
    editorMode: false,
  }
);

const emit = defineEmits<{
  (e: 'select', hotspot: ShopHotspot): void;
}>();

const visibleItems = computed(() => props.items.filter((item) => item.visible));

function iconFor(type: HotspotType): string {
  switch (type) {
    case 'outlet':
      return '⚡';
    case 'menu':
      return '☕';
    case 'equipment':
      return '⚙';
    case 'seat':
      return '✦';
  }
}
</script>

<style scoped>
.hotspot-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 18;
}

.hotspot-bubble {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px 5px 7px;
  border-radius: 999px;
  background: rgba(23, 20, 18, 0.82);
  border: 1px solid rgba(214, 178, 110, 0.65);
  color: var(--ca-cream);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.42), 0 0 12px rgba(214, 178, 110, 0.22);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  will-change: transform;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.hotspot-bubble.active {
  background: linear-gradient(135deg, #efd49d, #c69a4b);
  color: #171412;
  border-color: #fff3d4;
  font-weight: 600;
  z-index: 25;
}

.hotspot-bubble.editor {
  border-style: dashed;
}

.bubble-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(214, 178, 110, 0.22);
  color: var(--ca-gold-bright);
  font-size: 10px;
}

.hotspot-bubble.active .bubble-icon {
  background: rgba(23, 20, 18, 0.16);
  color: #171412;
}

.bubble-pin {
  position: absolute;
  left: 50%;
  bottom: -9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  transform: translateX(-50%);
  background: var(--ca-gold-bright);
  box-shadow: 0 0 0 3px rgba(214, 178, 110, 0.26);
}
</style>
