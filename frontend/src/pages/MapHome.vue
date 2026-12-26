<template>
  <main class="map-home">
    <!-- 顶部微信小程序规范导航栏（左侧可选大连全部 10 大行政区） -->
    <WechatCapsuleBar title="咖星图 · 大连" @more="handleOpenSwitch" @home="resetAll">
      <template #left>
        <button
          type="button"
          class="district-trigger"
          @click="districtMenuOpen = !districtMenuOpen"
        >
          <span class="dt-dot">✦</span>
          <span>{{ state.selectedDistrict === '全部区域' ? '大连全城' : state.selectedDistrict }}</span>
          <span class="dt-caret">▾</span>
        </button>
      </template>
    </WechatCapsuleBar>

    <!-- 全大连 10 区行政区选择面板（覆盖中山/西岗/沙河口/甘井子/高新/旅顺口/金普/普兰店/瓦房店/庄河） -->
    <Transition name="fade">
      <div v-if="districtMenuOpen" class="district-popover" @click.self="districtMenuOpen = false">
        <div class="district-sheet scrollable-y">
          <div class="ds-head">
            <span>选择大连行政区域（共 10 区市）</span>
            <button type="button" class="ds-close" @click="districtMenuOpen = false">✕</button>
          </div>
          <div class="ds-grid">
            <button
              type="button"
              class="ds-chip"
              :class="{ active: state.selectedDistrict === '全部区域' }"
              @click="handleChooseDistrict('全部区域')"
            >
              <span>大连全城</span>
              <span class="ds-count">{{ totalCatalogCount }}家</span>
            </button>
            <button
              v-for="dist in DALIAN_DISTRICTS_META"
              :key="dist.name"
              type="button"
              class="ds-chip"
              :class="{ active: state.selectedDistrict === dist.name }"
              @click="handleChooseDistrict(dist.name)"
            >
              <span>{{ dist.name }}</span>
              <span class="ds-count">{{ dist.catalogTotal }}家</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 极简清爽顶栏：仅搜索框 + 地图/列表切换 + 右上角专业「筛选」按钮（不再堆叠一排标签！） -->
    <section class="search-bar-only">
      <div class="search-input-wrap">
        <span class="search-icon">⌕</span>
        <input
          v-model.trim="keyword"
          type="search"
          class="search-input"
          placeholder="搜咖啡馆、街区、瑰夏、耶加雪菲..."
          @input="loadShops"
        />
        <button v-if="keyword" type="button" class="clear-btn" @click="clearSearch">✕</button>
      </div>

      <button type="button" class="tool-pill" @click="toggleViewMode">
        {{ viewMode === 'map' ? '☰ 列表' : '✦ 地图' }}
      </button>

      <button
        type="button"
        class="tool-pill filter-pill"
        :class="{ active: activeFilterCount > 0 }"
        @click="filterDrawerVisible = true"
      >
        <span>筛选</span>
        <span v-if="activeFilterCount > 0" class="filter-count">{{ activeFilterCount }}</span>
      </button>
    </section>

    <!-- 视图 A：全大连真实地图（贝壳式三级缩放：全区圆形聚合 → 店名胶囊 → 简介与距离） -->
    <div v-show="viewMode === 'map'" class="map-stage">
      <div ref="mapContainer" class="map-canvas" />

      <!-- 左上角视野状态胶囊 -->
      <div class="viewport-pill glass-panel">
        <span class="vp-dot" />
        <span v-if="viewportDetailLevel === 'district'">
          大连全境 10 区 · 点击圆圈放大探索该区咖啡馆
        </span>
        <span v-else>
          当前视野 <strong>{{ viewportVisibleCount }}</strong> 家 ·
          {{ viewportDetailLevel === 'brief' ? '已展开简介' : '继续放大看简介' }}
        </span>
      </div>

      <!-- 右侧缩放与定位控件 -->
      <div class="map-zoom-controls">
        <button type="button" class="zoom-btn glass-panel" aria-label="放大地图" @click="zoomIn">
          ＋
        </button>
        <button type="button" class="zoom-btn glass-panel" aria-label="缩小地图" @click="zoomOut">
          －
        </button>
        <button
          type="button"
          class="zoom-btn glass-panel"
          :class="{ located: state.location.status === 'granted' && state.location.inDalian }"
          title="获取实时定位"
          @click="handleLocateTap"
        >
          定位
        </button>
        <button type="button" class="zoom-btn glass-panel" title="缩回大连全城聚合" @click="resetToFullDalian">
          全城
        </button>
      </div>

      <!-- 未选中单店时：极简底部引导条 -->
      <Transition name="slide-up">
        <div v-if="!selectedShop" class="idle-hint-bar">
          <div class="idle-hint-pill glass-panel" @click="viewMode = 'list'">
            <span>
              {{
                viewportDetailLevel === 'district'
                  ? '拖拉或缩放全大连地图，点击任意区圆圈查看区域咖啡馆'
                  : '拖拉地图探索周边 · 点击星标查看单店详情'
              }}
            </span>
            <span class="idle-list-link">列表({{ shops.length }}) ›</span>
          </div>
        </div>
      </Transition>

      <!-- 选中某一家时，底部仅弹出这一家的精致单店卡片 -->
      <Transition name="slide-up">
        <section v-if="selectedShop" class="single-shop-dock">
          <article class="single-shop-card" @click="openShopDetail(selectedShop.id, false)">
            <button
              type="button"
              class="card-dismiss-btn"
              aria-label="关闭卡片"
              @click.stop="clearSelectedShop"
            >
              ✕
            </button>

            <div class="ssc-top">
              <div class="ssc-thumb">
                <img :src="selectedShop.poster_url" :alt="selectedShop.name" />
                <span class="ssc-3d-tag">3D 实景</span>
              </div>

              <div class="ssc-info">
                <div class="ssc-district-row">
                  <span class="ssc-district">{{ selectedShop.district }} · {{ selectedShop.landmark }}</span>
                  <span class="ssc-distance">距你 {{ formatDistance(selectedShop.distance_m) }}</span>
                </div>
                <h2 class="ssc-name editorial-title">{{ selectedShop.name }}</h2>
                <p class="ssc-brief">{{ selectedShop.brief }}</p>
                <div class="ssc-meta">
                  <span :style="{ color: crowdMeta(selectedShop.crowd_level).color }">
                    ● {{ crowdMeta(selectedShop.crowd_level).label }}
                  </span>
                  <span>·</span>
                  <span>{{ selectedShop.business_hours }}</span>
                  <span>·</span>
                  <span>人均 ¥{{ selectedShop.avg_price }}</span>
                </div>
              </div>
            </div>

            <div class="ssc-tags">
              <span v-if="selectedShop.pet_friendly" class="mini-tag sage">🐾 宠物友好</span>
              <span class="mini-tag">
                {{ selectedShop.smoking_policy === 'no_smoking' ? '🚭 全程禁烟' : '🌿 室外可吸烟' }}
              </span>
              <span v-for="t in selectedShop.tags.slice(0, 2)" :key="t" class="mini-tag">{{ t }}</span>
            </div>

            <div class="ssc-actions">
              <button
                type="button"
                class="fav-btn"
                :class="{ active: isFav(selectedShop.id) }"
                @click.stop="toggleFavorite(selectedShop.id)"
              >
                {{ isFav(selectedShop.id) ? '♥ 已想去' : '♡ 想去' }}
              </button>
              <button
                type="button"
                class="detail-btn"
                @click.stop="openShopDetail(selectedShop.id, false)"
              >
                菜单与豆单
              </button>
              <button
                type="button"
                class="roam-btn"
                @click.stop="openShopDetail(selectedShop.id, true)"
              >
                ✦ 3D 看座
              </button>
            </div>
          </article>
        </section>
      </Transition>
    </div>

    <!-- 视图 B：纵向列表模式 -->
    <div v-show="viewMode === 'list'" class="list-stage scrollable-y">
      <div class="list-header-info">
        <span>
          {{ state.selectedDistrict }} · 共 <strong>{{ shops.length }}</strong> 家匹配咖啡馆
        </span>
        <button v-if="activeFilterCount > 0" type="button" class="clear-filter-link" @click="clearFilters">
          清空筛选 ({{ activeFilterCount }})
        </button>
      </div>

      <div v-if="shops.length === 0" class="empty-box">
        <div class="empty-icon">✦</div>
        <div class="empty-title">暂无完全符合条件的咖啡馆</div>
        <button type="button" class="reset-btn" @click="resetAll">重置所有筛选</button>
      </div>

      <div v-else class="list-cards">
        <article
          v-for="shop in shops"
          :key="shop.id"
          class="list-card"
          @click="openShopDetail(shop.id, false)"
        >
          <div class="list-card-top">
            <div class="list-thumb">
              <img :src="shop.poster_url" :alt="shop.name" />
              <span class="thumb-3d-badge">3D 实景</span>
            </div>

            <div class="list-info">
              <div class="list-title-row">
                <h2 class="list-name editorial-title">{{ shop.name }}</h2>
                <button
                  type="button"
                  class="mini-fav"
                  :class="{ active: isFav(shop.id) }"
                  @click.stop="toggleFavorite(shop.id)"
                >
                  {{ isFav(shop.id) ? '♥' : '♡' }}
                </button>
              </div>

              <div class="list-dist-row">
                <span class="dist-strong">距你 {{ formatDistance(shop.distance_m) }}</span>
                <span>·</span>
                <span>{{ shop.district }} · {{ shop.landmark }}</span>
                <span>·</span>
                <span>¥{{ shop.avg_price }}/人</span>
              </div>

              <p class="list-brief">{{ shop.brief }}</p>

              <div class="list-tags">
                <span class="status-pill-sm" :style="{ color: crowdMeta(shop.crowd_level).color }">
                  ● {{ crowdMeta(shop.crowd_level).label }}
                </span>
                <span v-if="shop.pet_friendly" class="mini-tag sage">宠物友好</span>
                <span v-for="t in shop.tags.slice(0, 2)" :key="t" class="mini-tag">{{ t }}</span>
              </div>
            </div>
          </div>

          <div class="list-card-footer">
            <span class="footer-outlet">⚡ {{ shop.outlet_count }} · {{ shop.business_hours }}</span>
            <button
              type="button"
              class="list-3d-btn"
              @click.stop="openShopDetail(shop.id, true)"
            >
              ✦ 3D 看座
            </button>
          </div>
        </article>
      </div>
    </div>

    <!-- 右上角专业咖啡筛选抽屉 -->
    <ShopFilterDrawer
      v-model="filters"
      :visible="filterDrawerVisible"
      :district="state.selectedDistrict"
      @close="filterDrawerVisible = false"
    />
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { createMapAdapter } from '@/adapters';
import { AtlasStarMapAdapter } from '@/adapters/mapAtlas';
import type { MapAdapter } from '@/adapters/mapBase';
import { fetchNearbyShops } from '@/api/shops';
import { trackAnalyticsEvent } from '@/api/analytics';
import { DALIAN_DISTRICTS_META, formatDistance } from '@/data/mockShops';
import WechatCapsuleBar from '@/components/WechatShell/WechatCapsuleBar.vue';
import ShopFilterDrawer from '@/components/MapFilter/ShopFilterDrawer.vue';
import {
  createDefaultFilters,
  crowdMeta,
  openLocationModal,
  openLoginModal,
  setSelectedDistrict,
  toggleFavorite,
  useAppStore,
} from '@/stores/appStore';
import type { DalianDistrict, ShopCard, ShopFilterState } from '@/types/cafe';

const router = useRouter();
const { state } = useAppStore();

const mapContainer = ref<HTMLElement | null>(null);
const shops = ref<ShopCard[]>([]);
const selectedShopId = ref<string | null>(null);
const keyword = ref<string>('');
const viewMode = ref<'map' | 'list'>('map');
const districtMenuOpen = ref(false);
const filterDrawerVisible = ref(false);
const filters = ref<ShopFilterState>(createDefaultFilters());

const viewportVisibleCount = ref(0);
const viewportDetailLevel = ref<'district' | 'compact' | 'brief'>('district');

let mapAdapter: MapAdapter | null = null;

const totalCatalogCount = computed(() =>
  DALIAN_DISTRICTS_META.reduce((sum, d) => sum + d.catalogTotal, 0)
);

const activeFilterCount = computed(() => {
  const f = filters.value;
  let count = 0;
  count += f.styles.length;
  count += f.facilities.length;
  count += f.policies.length;
  if (f.priceRange !== 'all') count += 1;
  if (f.hoursFilter !== 'all') count += 1;
  if (f.crowdFilter !== 'all') count += 1;
  if (f.sortBy !== 'distance') count += 1;
  return count;
});

const selectedShop = computed(() =>
  selectedShopId.value ? shops.value.find((s) => s.id === selectedShopId.value) ?? null : null
);

function isFav(shopId: string): boolean {
  return state.favoriteShopIds.includes(shopId);
}

async function loadShops() {
  const list = await fetchNearbyShops({
    district: state.selectedDistrict,
    keyword: keyword.value,
    filters: filters.value,
  });
  shops.value = list;
  if (selectedShopId.value && !list.some((s) => s.id === selectedShopId.value)) {
    selectedShopId.value = null;
  }
  mapAdapter?.setShops(
    list,
    selectedShopId.value,
    activeFilterCount.value > 0 || keyword.value.length > 0
  );
}

function handleChooseDistrict(dist: DalianDistrict) {
  setSelectedDistrict(dist);
  districtMenuOpen.value = false;
  selectedShopId.value = null;
  void loadShops().then(() => {
    mapAdapter?.focusDistrict(dist);
  });
}

function clearSearch() {
  keyword.value = '';
  void loadShops();
}

function clearFilters() {
  filters.value = createDefaultFilters();
}

function resetAll() {
  setSelectedDistrict('全部区域');
  filters.value = createDefaultFilters();
  keyword.value = '';
  selectedShopId.value = null;
  void loadShops().then(() => {
    mapAdapter?.resetView();
  });
}

function toggleViewMode() {
  viewMode.value = viewMode.value === 'map' ? 'list' : 'map';
}

function handleSelectFromMap(shopId: string) {
  selectedShopId.value = shopId;
  mapAdapter?.focusShop(shopId);
}

function handleSelectDistrictFromMap(district: DalianDistrict) {
  setSelectedDistrict(district);
  void loadShops();
}

function clearSelectedShop() {
  selectedShopId.value = null;
  mapAdapter?.focusShop(null);
}

function zoomIn() {
  mapAdapter?.zoomBy(1);
}

function zoomOut() {
  mapAdapter?.zoomBy(-1);
}

function handleLocateTap() {
  openLocationModal('更新你的当前位置，实时测算附近大连咖啡馆距离并核验城市护照资格');
}

function resetToFullDalian() {
  selectedShopId.value = null;
  setSelectedDistrict('全部区域');
  void loadShops().then(() => {
    mapAdapter?.resetView();
  });
}

function openShopDetail(shopId: string, direct3d: boolean) {
  void trackAnalyticsEvent('nav_click', shopId, { from: viewMode.value, direct3d });
  void router.push({
    name: 'shop-detail',
    params: { id: shopId },
    query: direct3d ? { mode: '3d' } : undefined,
  });
}

function handleOpenSwitch() {
  openLoginModal(state.role === 'merchant' ? 'merchant' : 'user');
}

watch(
  filters,
  () => {
    void loadShops();
  },
  { deep: true }
);

watch(
  () => state.themeMode,
  (mode) => {
    mapAdapter?.setTheme(mode === 'midnight' ? 'dark' : 'warm');
  }
);

watch(
  () => state.shops.map((s) => `${s.id}:${s.crowd_level}`).join('|'),
  () => {
    void loadShops();
  }
);

onMounted(async () => {
  if (mapContainer.value) {
    mapAdapter = createMapAdapter();
    const mountOpts = {
      container: mapContainer.value,
      center: [121.66, 39.04] as [number, number],
      zoom: 10.2,
      userCoords: state.userCoords,
      onSelectShop: handleSelectFromMap,
      onSelectDistrict: handleSelectDistrictFromMap,
      onClearSelect: clearSelectedShop,
      onViewportChange: (st: {
        visibleShopIds: string[];
        detailLevel: 'district' | 'compact' | 'brief';
      }) => {
        viewportVisibleCount.value = st.visibleShopIds.length;
        viewportDetailLevel.value = st.detailLevel;
      },
    };
    try {
      await mapAdapter.mount(mountOpts);
    } catch {
      mapAdapter = new AtlasStarMapAdapter();
      await mapAdapter.mount(mountOpts);
    }
    mapAdapter.setTheme(state.themeMode === 'midnight' ? 'dark' : 'warm');
  }
  await loadShops();
  mapAdapter?.focusDistrict(state.selectedDistrict);
  // 首次访问时温和弹出一次定位权限申请，拿到位置后自动精准测算距离与大连围栏
  if (state.location.status === 'idle') {
    window.setTimeout(() => {
      if (state.location.status === 'idle') {
        openLocationModal('咖星图需要你的位置权限，以精准推荐大连附近咖啡馆并核验大连咖啡护照领取资格');
      }
    }, 650);
  }
});

onBeforeUnmount(() => {
  mapAdapter?.destroy();
  mapAdapter = null;
});
</script>

<style scoped>
.map-home {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ca-bg);
  overflow: hidden;
}

.district-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 9px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.dt-dot {
  color: var(--ca-sage);
  font-size: 10px;
}

.dt-caret {
  font-size: 10px;
  color: var(--ca-muted);
}

.district-popover {
  position: absolute;
  inset: calc(var(--sat) + 46px) 0 0 0;
  z-index: 48;
  background: rgba(18, 20, 24, 0.32);
  backdrop-filter: blur(4px);
}

.district-sheet {
  max-height: 70vh;
  padding: 14px;
  background: var(--ca-surface);
  border-bottom-left-radius: 22px;
  border-bottom-right-radius: 22px;
  box-shadow: var(--ca-shadow-md);
}

.ds-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--ca-muted);
  margin-bottom: 10px;
}

.ds-close {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.ds-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.ds-chip {
  padding: 9px 6px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.ds-chip.active {
  background: var(--ca-espresso);
  color: var(--ca-surface);
  border-color: transparent;
}

.ds-count {
  font-size: 10px;
  opacity: 0.72;
}

/* 极简单行搜索 + 列表 + 右上角筛选栏 */
.search-bar-only {
  flex-shrink: 0;
  z-index: 26;
  padding: 8px 12px 9px;
  background: var(--ca-surface);
  border-bottom: 1px solid var(--ca-border);
  display: flex;
  align-items: center;
  gap: 7px;
}

.search-input-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border-radius: 999px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
}

.search-icon {
  color: var(--ca-muted);
  font-size: 14px;
}

.search-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  color: var(--ca-espresso);
  font-size: 12px;
}

.clear-btn {
  color: var(--ca-muted);
  font-size: 12px;
}

.tool-pill {
  flex-shrink: 0;
  height: 36px;
  padding: 0 11px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.filter-pill.active {
  background: var(--ca-espresso);
  color: var(--ca-surface);
}

.filter-count {
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--ca-accent);
  color: #ffffff;
  font-size: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

/* --- 地图舞台 --- */
.map-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.map-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.viewport-pill {
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 22;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--ca-espresso);
}

.viewport-pill strong {
  color: var(--ca-sage);
}

.vp-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ca-sage);
}

.map-zoom-controls {
  position: absolute;
  right: 12px;
  top: 52px;
  z-index: 22;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.zoom-btn {
  width: 38px;
  height: 36px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.zoom-btn.located {
  color: var(--ca-sage);
}

.idle-hint-bar {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 24;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.idle-hint-pill {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  max-width: 440px;
  padding: 11px 14px;
  border-radius: 16px;
  font-size: 11px;
  color: var(--ca-espresso-soft);
  cursor: pointer;
}

.idle-list-link {
  flex-shrink: 0;
  color: var(--ca-sage);
  font-weight: 700;
}

/* --- 单店浮卡 --- */
.single-shop-dock {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 28;
  display: flex;
  justify-content: center;
}

.single-shop-card {
  position: relative;
  width: 100%;
  max-width: 440px;
  padding: 14px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border-strong);
  box-shadow: var(--ca-shadow-lg);
}

.card-dismiss-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-muted);
  font-size: 12px;
}

.ssc-top {
  display: flex;
  gap: 12px;
  padding-right: 22px;
}

.ssc-thumb {
  position: relative;
  width: 84px;
  height: 84px;
  border-radius: 14px;
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid var(--ca-border);
}

.ssc-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ssc-3d-tag {
  position: absolute;
  left: 5px;
  bottom: 5px;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(28, 28, 30, 0.84);
  color: #ffffff;
  font-size: 9px;
  font-weight: 600;
}

.ssc-info {
  flex: 1;
  min-width: 0;
}

.ssc-district-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10px;
}

.ssc-district {
  color: var(--ca-accent);
  font-weight: 600;
}

.ssc-distance {
  font-family: var(--font-mono);
  color: var(--ca-sage);
  font-weight: 700;
}

.ssc-name {
  margin: 3px 0 2px;
  font-size: 16px;
  color: var(--ca-espresso);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ssc-brief {
  margin: 0;
  font-size: 11px;
  color: var(--ca-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ssc-meta {
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--ca-muted);
}

.ssc-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
}

.mini-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--ca-bg);
  color: var(--ca-espresso-soft);
  font-size: 10px;
}

.mini-tag.sage {
  background: var(--ca-sage-soft);
  color: var(--ca-sage);
  font-weight: 600;
}

.ssc-actions {
  margin-top: 11px;
  display: grid;
  grid-template-columns: auto 1fr 1fr;
  gap: 8px;
}

.fav-btn {
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
}

.fav-btn.active {
  color: #c9584b;
}

.detail-btn {
  padding: 9px 10px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border-strong);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
}

.roam-btn {
  padding: 9px 10px;
  border-radius: 12px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 12px;
  font-weight: 700;
}

/* --- 列表视图 --- */
.list-stage {
  flex: 1;
  min-height: 0;
  padding: 12px 14px 24px;
}

.list-header-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: var(--ca-muted);
  margin-bottom: 10px;
}

.list-header-info strong {
  color: var(--ca-sage);
}

.clear-filter-link {
  color: var(--ca-accent);
  font-weight: 600;
}

.list-cards {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.list-card {
  padding: 13px;
  border-radius: 20px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.list-card-top {
  display: flex;
  gap: 12px;
}

.list-thumb {
  position: relative;
  width: 92px;
  height: 92px;
  border-radius: 14px;
  overflow: hidden;
  flex-shrink: 0;
}

.list-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-3d-badge {
  position: absolute;
  left: 5px;
  bottom: 5px;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(28, 28, 30, 0.84);
  color: #ffffff;
  font-size: 9px;
}

.list-info {
  flex: 1;
  min-width: 0;
}

.list-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.list-name {
  margin: 0;
  font-size: 15px;
  color: var(--ca-espresso);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mini-fav {
  font-size: 16px;
  color: var(--ca-muted-light);
}

.mini-fav.active {
  color: #c9584b;
}

.list-dist-row {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 3px;
  font-size: 11px;
  color: var(--ca-muted);
}

.dist-strong {
  color: var(--ca-sage);
  font-weight: 700;
  font-family: var(--font-mono);
}

.list-brief {
  margin: 4px 0 6px;
  font-size: 11px;
  color: var(--ca-espresso-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.list-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.status-pill-sm {
  font-size: 10px;
  font-weight: 600;
}

.list-card-footer {
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed var(--ca-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.footer-outlet {
  font-size: 11px;
  color: var(--ca-muted);
}

.list-3d-btn {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 11px;
  font-weight: 600;
}

.empty-box {
  padding: 50px 20px;
  text-align: center;
  color: var(--ca-muted);
}

.empty-icon {
  font-size: 28px;
  color: var(--ca-accent);
  margin-bottom: 8px;
}

.empty-title {
  font-size: 14px;
  margin-bottom: 12px;
}

.reset-btn {
  padding: 9px 18px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 12px;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
