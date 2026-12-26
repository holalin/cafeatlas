<template>
  <Transition name="sheet">
    <div v-if="visible" class="filter-backdrop" @click.self="emit('close')">
      <aside class="filter-drawer">
        <div class="fd-head">
          <div>
            <h3 class="fd-title editorial-title">筛选大连咖啡馆</h3>
            <span class="fd-sub">按你的咖啡口味、价格与空间需求精准筛选</span>
          </div>
          <button type="button" class="fd-close" @click="emit('close')">✕</button>
        </div>

        <div class="fd-body scrollable-y">
          <!-- 1. 排序方式 -->
          <section class="f-sec">
            <div class="f-label">排序方式</div>
            <div class="chip-grid cols-3">
              <button
                v-for="opt in sortOptions"
                :key="opt.id"
                type="button"
                class="f-chip"
                :class="{ active: draft.sortBy === opt.id }"
                @click="draft.sortBy = opt.id"
              >
                {{ opt.label }}
              </button>
            </div>
          </section>

          <!-- 2. 咖啡馆风格与类型 -->
          <section class="f-sec">
            <div class="f-label">咖啡风格与类型（多选）</div>
            <div class="chip-wrap">
              <button
                v-for="st in styleOptions"
                :key="st"
                type="button"
                class="f-chip"
                :class="{ active: draft.styles.includes(st) }"
                @click="toggleArrayItem(draft.styles, st)"
              >
                {{ st }}
              </button>
            </div>
          </section>

          <!-- 3. 人均价格 -->
          <section class="f-sec">
            <div class="f-label">人均价格</div>
            <div class="chip-wrap">
              <button
                v-for="pr in priceOptions"
                :key="pr.id"
                type="button"
                class="f-chip"
                :class="{ active: draft.priceRange === pr.id }"
                @click="draft.priceRange = pr.id"
              >
                {{ pr.label }}
              </button>
            </div>
          </section>

          <!-- 4. 空间与办公设施 -->
          <section class="f-sec">
            <div class="f-label">空间与办公设施（多选）</div>
            <div class="chip-wrap">
              <button
                v-for="fac in facilityOptions"
                :key="fac"
                type="button"
                class="f-chip"
                :class="{ active: draft.facilities.includes(fac) }"
                @click="toggleArrayItem(draft.facilities, fac)"
              >
                {{ fac }}
              </button>
            </div>
          </section>

          <!-- 5. 宠物、禁烟与贴心服务 -->
          <section class="f-sec">
            <div class="f-label">宠物友好 · 禁烟与贴心服务（多选）</div>
            <div class="chip-wrap">
              <button
                v-for="pol in policyOptions"
                :key="pol"
                type="button"
                class="f-chip"
                :class="{ active: draft.policies.includes(pol) }"
                @click="toggleArrayItem(draft.policies, pol)"
              >
                {{ pol }}
              </button>
            </div>
          </section>

          <!-- 6. 营业时段 -->
          <section class="f-sec">
            <div class="f-label">营业时段</div>
            <div class="chip-wrap">
              <button
                v-for="hr in hoursOptions"
                :key="hr.id"
                type="button"
                class="f-chip"
                :class="{ active: draft.hoursFilter === hr.id }"
                @click="draft.hoursFilter = hr.id"
              >
                {{ hr.label }}
              </button>
            </div>
          </section>

          <!-- 7. 实时空位 -->
          <section class="f-sec">
            <div class="f-label">实时客流与空位</div>
            <div class="chip-grid cols-3">
              <button
                v-for="cr in crowdOptions"
                :key="cr.id"
                type="button"
                class="f-chip"
                :class="{ active: draft.crowdFilter === cr.id }"
                @click="draft.crowdFilter = cr.id"
              >
                {{ cr.label }}
              </button>
            </div>
          </section>
        </div>

        <footer class="fd-foot">
          <button type="button" class="reset-btn" @click="handleReset">重置</button>
          <button type="button" class="confirm-btn" @click="handleConfirm">
            查看符合条件的 {{ previewMatchCount }} 家咖啡馆
          </button>
        </footer>
      </aside>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { applyShopFilters } from '@/api/shops';
import { createDefaultFilters, useAppStore } from '@/stores/appStore';
import type {
  DalianDistrict,
  HoursFilterKey,
  PriceRangeKey,
  ShopFilterState,
  SortModeKey,
} from '@/types/cafe';

const props = defineProps<{
  visible: boolean;
  modelValue: ShopFilterState;
  district: DalianDistrict;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: ShopFilterState): void;
  (e: 'close'): void;
}>();

const { state } = useAppStore();

const draft = reactive<ShopFilterState>(createDefaultFilters());

const sortOptions: { id: SortModeKey; label: string }[] = [
  { id: 'distance', label: '距离优先' },
  { id: 'popular', label: '3D 热门' },
  { id: 'price_asc', label: '人均低→高' },
];

const styleOptions = [
  '精品手冲',
  '自家烘焙',
  '创意特调',
  '海景落地窗',
  '复古洋房',
  '暖木极简',
  '黑胶音乐',
];

const priceOptions: { id: PriceRangeKey; label: string }[] = [
  { id: 'all', label: '不限' },
  { id: 'under30', label: '¥30 以下' },
  { id: '30to50', label: '¥30 - ¥50' },
  { id: '50to80', label: '¥50 - ¥80' },
  { id: 'over80', label: '¥80 以上' },
];

const facilityOptions = ['有插座', '安静办公', '高速Wi-Fi', '有外摆', '多人卡座', '采光出片'];

const policyOptions = ['宠物友好', '全程禁烟', '允许室外吸烟', '有甜点简餐', '自带杯减免'];

const hoursOptions: { id: HoursFilterKey; label: string }[] = [
  { id: 'all', label: '不限' },
  { id: 'open_now', label: '当前营业中' },
  { id: 'early_bird', label: '早咖（08:30前）' },
  { id: 'late_night', label: '夜咖（21:00后）' },
];

const crowdOptions: { id: 'all' | 'spacious' | 'moderate'; label: string }[] = [
  { id: 'all', label: '不限' },
  { id: 'spacious', label: '空位充足' },
  { id: 'moderate', label: '客流适中' },
];

watch(
  () => props.visible,
  (isOpen) => {
    if (isOpen) {
      draft.sortBy = props.modelValue.sortBy;
      draft.styles = [...props.modelValue.styles];
      draft.priceRange = props.modelValue.priceRange;
      draft.facilities = [...props.modelValue.facilities];
      draft.policies = [...props.modelValue.policies];
      draft.hoursFilter = props.modelValue.hoursFilter;
      draft.crowdFilter = props.modelValue.crowdFilter;
    }
  }
);

const previewMatchCount = computed(() => {
  const base =
    props.district === '全部区域'
      ? state.shops
      : state.shops.filter((s) => s.district === props.district);
  return applyShopFilters(base, draft).length;
});

function toggleArrayItem(arr: string[], item: string) {
  const idx = arr.indexOf(item);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(item);
}

function handleReset() {
  const fresh = createDefaultFilters();
  Object.assign(draft, fresh);
}

function handleConfirm() {
  emit('update:modelValue', {
    sortBy: draft.sortBy,
    styles: [...draft.styles],
    priceRange: draft.priceRange,
    facilities: [...draft.facilities],
    policies: [...draft.policies],
    hoursFilter: draft.hoursFilter,
    crowdFilter: draft.crowdFilter,
  });
  emit('close');
}
</script>

<style scoped>
.filter-backdrop {
  position: fixed;
  inset: 0;
  z-index: 82;
  background: rgba(18, 20, 24, 0.45);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: flex-end;
}

.filter-drawer {
  width: min(88vw, 390px);
  height: 100%;
  background: var(--ca-surface);
  color: var(--ca-espresso);
  display: flex;
  flex-direction: column;
  padding-top: var(--sat);
  box-shadow: var(--ca-shadow-lg);
}

.fd-head {
  flex-shrink: 0;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--ca-border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.fd-title {
  margin: 0;
  font-size: 16px;
}

.fd-sub {
  font-size: 11px;
  color: var(--ca-muted);
}

.fd-close {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.fd-body {
  flex: 1;
  min-height: 0;
  padding: 14px 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.f-sec {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.f-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.chip-grid.cols-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.f-chip {
  padding: 7px 11px;
  border-radius: 10px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso-soft);
  font-size: 11px;
  font-weight: 500;
  text-align: center;
}

.f-chip.active {
  background: var(--ca-sage-soft);
  border-color: var(--ca-sage);
  color: var(--ca-sage);
  font-weight: 700;
}

.fd-foot {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: 88px 1fr;
  gap: 10px;
  padding: 12px 16px calc(var(--sab) + 14px);
  border-top: 1px solid var(--ca-border);
  background: var(--ca-surface);
}

.reset-btn {
  padding: 11px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 13px;
  font-weight: 600;
}

.confirm-btn {
  padding: 11px 14px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 13px;
  font-weight: 700;
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.22s ease;
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
</style>
