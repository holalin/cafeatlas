<template>
  <nav class="wx-tabbar" aria-label="小程序底部导航">
    <button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      class="tab-item"
      :class="{ active: activeKey === tab.key }"
      @click="emit('select', tab.key)"
    >
      <span class="tab-icon-wrap">
        <span class="tab-icon">{{ tab.icon }}</span>
        <span v-if="tab.badge && tab.badge > 0" class="tab-badge">
          {{ tab.badge > 99 ? '99+' : tab.badge }}
        </span>
      </span>
      <span class="tab-label">{{ tab.label }}</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
export interface TabBarItem {
  key: string;
  label: string;
  icon: string;
  badge?: number;
}

defineProps<{
  tabs: TabBarItem[];
  activeKey: string;
}>();

const emit = defineEmits<{
  (e: 'select', key: string): void;
}>();
</script>

<style scoped>
.wx-tabbar {
  flex-shrink: 0;
  z-index: 36;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 7px 6px calc(var(--sab) + 7px);
  background: var(--ca-glass-light);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-top: 1px solid var(--ca-border);
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: var(--ca-muted-light);
  transition: color 0.18s ease, transform 0.16s ease;
}

.tab-item.active {
  color: var(--ca-espresso);
}

.tab-item.active .tab-icon {
  color: var(--ca-accent);
}

.tab-item:active {
  transform: scale(0.94);
}

.tab-icon-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 24px;
}

.tab-icon {
  font-size: 18px;
  line-height: 1;
}

.tab-badge {
  position: absolute;
  top: -3px;
  right: -10px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--ca-accent);
  color: #fcfaf5;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tab-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.03em;
}
</style>
