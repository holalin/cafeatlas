<template>
  <header class="wx-nav">
    <div class="wx-nav-inner">
      <div class="wx-nav-left">
        <button
          v-if="showBack"
          type="button"
          class="wx-back-btn"
          aria-label="返回"
          @click="emit('back')"
        >
          ‹
        </button>
        <slot v-else name="left">
          <div class="wx-city-pill">
            <span class="city-star">✦</span>
            <span>{{ cityText }}</span>
          </div>
        </slot>
      </div>

      <div class="wx-nav-title editorial-title">{{ title }}</div>

      <div class="wx-capsule" aria-label="微信小程序胶囊">
        <button type="button" class="capsule-half" title="账号 / 角色切换" @click="emit('more')">
          <span class="dots">•••</span>
        </button>
        <span class="capsule-divider" />
        <button type="button" class="capsule-half" title="回到首页" @click="emit('home')">
          <span class="target-ring" />
        </button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    showBack?: boolean;
    cityText?: string;
  }>(),
  {
    showBack: false,
    cityText: '大连',
  }
);

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'more'): void;
  (e: 'home'): void;
}>();
</script>

<style scoped>
.wx-nav {
  position: relative;
  flex-shrink: 0;
  z-index: 35;
  padding-top: var(--sat);
  background: var(--ca-glass-light);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--ca-border);
}

.wx-nav-inner {
  height: 46px;
  padding: 0 12px;
  display: grid;
  grid-template-columns: 108px 1fr 86px;
  align-items: center;
  gap: 6px;
}

.wx-nav-left {
  display: flex;
  align-items: center;
  min-width: 0;
}

.wx-back-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 22px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-bottom: 2px;
}

.wx-city-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ca-espresso);
  white-space: nowrap;
}

.city-star {
  color: var(--ca-accent);
  font-size: 11px;
}

.wx-nav-title {
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--ca-espresso);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wx-capsule {
  width: 86px;
  height: 31px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  display: flex;
  align-items: center;
  justify-content: space-between;
  overflow: hidden;
}

.capsule-half {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.capsule-divider {
  width: 1px;
  height: 15px;
  background: rgba(74, 53, 37, 0.16);
}

.dots {
  font-size: 10px;
  letter-spacing: 1px;
}

.target-ring {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 1.7px solid currentColor;
  position: relative;
}

.target-ring::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: currentColor;
}
</style>
