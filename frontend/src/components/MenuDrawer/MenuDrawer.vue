<template>
  <section
    class="menu-drawer"
    :class="[`theme-${activeTheme}`, { expanded: isExpanded }]"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
  >
    <!-- 顶部可拖拽把手与门店速览栏 -->
    <div class="drawer-handle-area" @click="toggleExpand">
      <div class="handle-bar" />
      <div class="drawer-peek-row">
        <div class="peek-left">
          <div class="peek-kicker">
            <span>✦ 杂志风电子菜单</span>
            <span class="peek-dot">·</span>
            <span>{{ totalItemCount }} 款在售</span>
          </div>
          <h2 class="peek-title editorial-title">{{ shopName }}</h2>
        </div>
        <button type="button" class="expand-pill">
          <span>{{ isExpanded ? '收起菜单' : '上滑看豆单' }}</span>
          <span class="chevron" :class="{ rotated: isExpanded }">⌃</span>
        </button>
      </div>
    </div>

    <!-- 展开后的杂志风菜单主体（恢复纵向滚动 touch-action: pan-y） -->
    <div v-show="isExpanded" class="drawer-body scrollable-y">
      <!-- 主题切换条 + 更新日期 -->
      <div class="magazine-meta-bar">
        <div class="meta-issue">ISSUE NO.01 · UPDATED {{ menu.updated_at }}</div>
        <div class="theme-switcher">
          <button
            v-for="theme in themeOptions"
            :key="theme.id"
            type="button"
            class="theme-chip"
            :class="{ active: activeTheme === theme.id }"
            @click.stop="activeTheme = theme.id"
          >
            {{ theme.label }}
          </button>
        </div>
      </div>

      <!-- 分类与菜品卡片 -->
      <div v-for="category in menu.categories" :key="category.name" class="menu-category">
        <div class="category-header">
          <span class="category-ornament">✦</span>
          <h3 class="category-title editorial-title">{{ category.name }}</h3>
          <div class="category-rule" />
        </div>

        <div class="menu-item-list">
          <article v-for="item in category.items" :key="item.name" class="menu-item-card">
            <div class="item-top-row">
              <div class="item-name-wrap">
                <h4 class="item-name editorial-title">{{ item.name }}</h4>
                <span v-if="item.is_recommended" class="rec-badge">✦ 主理人推荐</span>
              </div>
              <div class="item-price">
                <span class="currency">¥</span>
                <span class="amount">{{ item.price }}</span>
                <span class="unit">/{{ item.unit }}</span>
              </div>
            </div>

            <div v-if="item.origin || item.process" class="item-origin-row">
              <span v-if="item.origin">{{ item.origin }}</span>
              <span v-if="item.origin && item.process" class="sep">·</span>
              <span v-if="item.process">处理法：{{ item.process }}</span>
            </div>

            <div class="item-tags-row">
              <span v-for="tag in item.tags" :key="`t-${tag}`" class="method-tag">
                {{ tag }}
              </span>
              <span v-for="note in item.flavor_notes" :key="`f-${note}`" class="flavor-tag">
                {{ note }}
              </span>
            </div>
          </article>
        </div>
      </div>

      <div class="drawer-footer-note">
        <span>咖啡豆风味随烘焙批次微调 · 价格以门店当日吧台为准</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { MenuTheme, ParsedMenu } from '@/types/cafe';

const props = defineProps<{
  menu: ParsedMenu;
  shopName: string;
  modelValue?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'open'): void;
}>();

const isExpanded = ref(Boolean(props.modelValue));
const activeTheme = ref<MenuTheme>(props.menu.theme || 'warm_oak');

const themeOptions: { id: MenuTheme; label: string }[] = [
  { id: 'warm_oak', label: '奶油纸感' },
  { id: 'daylight_studio', label: '画廊素白' },
  { id: 'midnight_vinyl', label: '深夜黑胶' },
];

const totalItemCount = computed(() =>
  props.menu.categories.reduce((sum, cat) => sum + cat.items.length, 0)
);

watch(
  () => props.modelValue,
  (val) => {
    if (typeof val === 'boolean') isExpanded.value = val;
  }
);

watch(
  () => props.menu.theme,
  (next) => {
    if (next) activeTheme.value = next;
  }
);

function setExpanded(next: boolean) {
  isExpanded.value = next;
  emit('update:modelValue', next);
  if (next) emit('open');
}

function toggleExpand() {
  setExpanded(!isExpanded.value);
}

// 移动端原生上滑/下滑手势支持
let startY = 0;
let deltaY = 0;

function onTouchStart(event: TouchEvent) {
  startY = event.touches[0]?.clientY ?? 0;
  deltaY = 0;
}

function onTouchMove(event: TouchEvent) {
  const currentY = event.touches[0]?.clientY ?? 0;
  deltaY = currentY - startY;
}

function onTouchEnd() {
  if (!isExpanded.value && deltaY < -36) {
    setExpanded(true);
  } else if (isExpanded.value && deltaY > 65) {
    setExpanded(false);
  }
  deltaY = 0;
}
</script>

<style scoped>
.menu-drawer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  border-top-left-radius: 26px;
  border-top-right-radius: 26px;
  border-top: 1px solid rgba(214, 178, 110, 0.38);
  box-shadow: 0 -14px 40px rgba(0, 0, 0, 0.48);
  transition: height 0.36s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.3s ease;
  height: calc(108px + var(--sab));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: var(--sab);
}

.menu-drawer.expanded {
  height: min(76vh, 660px);
}

/* 三套杂志风视觉主题 */
.theme-warm_oak {
  background: linear-gradient(180deg, #f6f1e8 0%, #ede3d3 100%);
  color: #2b1d14;
  --md-muted: #7a6552;
  --md-card-bg: rgba(255, 252, 246, 0.78);
  --md-card-border: rgba(67, 45, 32, 0.12);
  --md-accent: #9b6c2c;
  --md-tag-bg: rgba(43, 29, 20, 0.08);
  --md-flavor-bg: rgba(214, 178, 110, 0.22);
}

.theme-daylight_studio {
  background: linear-gradient(180deg, #fbfaf7 0%, #f1ede6 100%);
  color: #1c1a18;
  --md-muted: #6f6a62;
  --md-card-bg: #ffffff;
  --md-card-border: rgba(28, 26, 24, 0.1);
  --md-accent: #856334;
  --md-tag-bg: rgba(28, 26, 24, 0.06);
  --md-flavor-bg: rgba(185, 152, 92, 0.16);
}

.theme-midnight_vinyl {
  background: linear-gradient(180deg, #221a15 0%, #161210 100%);
  color: #f6f1e8;
  --md-muted: #b6a695;
  --md-card-bg: rgba(255, 247, 235, 0.05);
  --md-card-border: rgba(214, 178, 110, 0.22);
  --md-accent: #e9cd92;
  --md-tag-bg: rgba(246, 241, 232, 0.1);
  --md-flavor-bg: rgba(214, 178, 110, 0.2);
}

.drawer-handle-area {
  flex-shrink: 0;
  padding: 10px 18px 14px;
  cursor: pointer;
}

.handle-bar {
  width: 40px;
  height: 4px;
  border-radius: 999px;
  background: var(--md-accent);
  opacity: 0.45;
  margin: 0 auto 12px;
}

.drawer-peek-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.peek-left {
  min-width: 0;
}

.peek-kicker {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--md-accent);
  font-weight: 600;
  letter-spacing: 0.05em;
}

.peek-dot {
  opacity: 0.6;
}

.peek-title {
  margin: 3px 0 0;
  font-size: 17px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.expand-pill {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 14px;
  border-radius: 999px;
  background: #2b1d14;
  color: #f3dca7;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid rgba(214, 178, 110, 0.45);
}

.theme-midnight_vinyl .expand-pill {
  background: linear-gradient(135deg, #efd49d, #c69a4b);
  color: #171412;
}

.chevron {
  display: inline-block;
  transition: transform 0.25s ease;
}

.chevron.rotated {
  transform: rotate(180deg);
}

.drawer-body {
  flex: 1;
  padding: 0 18px 24px;
}

.magazine-meta-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 0 14px;
  border-top: 1px dashed var(--md-card-border);
  border-bottom: 1px solid var(--md-card-border);
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.meta-issue {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--md-muted);
}

.theme-switcher {
  display: flex;
  gap: 6px;
}

.theme-chip {
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--md-muted);
  border: 1px solid var(--md-card-border);
}

.theme-chip.active {
  background: var(--md-accent);
  color: #fff;
  border-color: transparent;
}

.theme-midnight_vinyl .theme-chip.active {
  color: #171412;
}

.menu-category {
  margin-bottom: 22px;
}

.category-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.category-ornament {
  color: var(--md-accent);
  font-size: 12px;
}

.category-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
}

.category-rule {
  flex: 1;
  height: 1px;
  background: var(--md-card-border);
}

.menu-item-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.menu-item-card {
  padding: 13px 14px;
  border-radius: 16px;
  background: var(--md-card-bg);
  border: 1px solid var(--md-card-border);
}

.item-top-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.item-name-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.item-name {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
}

.rec-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  background: linear-gradient(135deg, #d6b26e, #b8893c);
  color: #171412;
  font-size: 10px;
  font-weight: 700;
}

.item-price {
  flex-shrink: 0;
  color: var(--md-accent);
  font-family: var(--font-serif);
  font-weight: 700;
  white-space: nowrap;
}

.currency {
  font-size: 12px;
}

.amount {
  font-size: 18px;
}

.unit {
  font-size: 11px;
  color: var(--md-muted);
  font-family: var(--font-sans);
  font-weight: 400;
}

.item-origin-row {
  margin-top: 5px;
  font-size: 12px;
  color: var(--md-muted);
}

.sep {
  margin: 0 6px;
}

.item-tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
}

.method-tag,
.flavor-tag {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
}

.method-tag {
  background: var(--md-tag-bg);
  color: inherit;
  opacity: 0.85;
}

.flavor-tag {
  background: var(--md-flavor-bg);
  color: var(--md-accent);
  font-weight: 500;
}

.drawer-footer-note {
  padding-top: 8px;
  text-align: center;
  font-size: 11px;
  color: var(--md-muted);
}
</style>
