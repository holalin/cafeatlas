<template>
  <!-- 模式 A：全屏 3D 实景空间漫游（Three.js + Spark，保留本地 .sog/.spz/.ply 导入） -->
  <main v-if="shop && is3dMode" class="shop-3d-shell">
    <SplatViewer
      :splat-url="shop.splat_url"
      :scene-style="shop.scene_style || 'warm_oak'"
      :camera-config="shop.camera_config"
      :hotspots="shop.hotspots"
      :active-hotspot-id="selectedHotspot?.id ?? null"
      @select-hotspot="handleSelectHotspot"
      @loaded="handleViewerLoaded"
    />

    <header class="detail-topbar safe-top">
      <button type="button" class="nav-circle glass-panel-dark" aria-label="返回门店页" @click="exit3dMode">
        ←
      </button>

      <div class="shop-title-pill glass-panel-dark">
        <div class="pill-name editorial-title">{{ shop.name }}</div>
        <div class="pill-meta">
          大连 · {{ shop.district }} · {{ crowdMeta(shop.crowd_level).label }}
        </div>
      </div>

      <button type="button" class="share-pill glass-panel-dark" @click="openShareCard">
        名片
      </button>
    </header>

    <Transition name="pop">
      <aside v-if="selectedHotspot && !menuExpanded" class="hotspot-detail-card glass-panel-dark">
        <div class="hs-head">
          <span class="hs-type-badge">{{ hotspotTypeLabel(selectedHotspot.type) }}</span>
          <button type="button" class="hs-close" @click="selectedHotspot = null">✕</button>
        </div>
        <h3 class="hs-title editorial-title">{{ selectedHotspot.title }}</h3>
        <p class="hs-desc">{{ selectedHotspot.detail }}</p>
        <div class="hs-actions">
          <button
            v-if="selectedHotspot.type === 'menu'"
            type="button"
            class="hs-cta"
            @click="openMenuDrawer"
          >
            展开杂志风豆单 →
          </button>
          <span v-else class="hs-hint">单指拖动环视 · 双指缩放近看细节</span>
        </div>
      </aside>
    </Transition>

    <MenuDrawer
      v-model="menuExpanded"
      :menu="shop.menu"
      :shop-name="shop.name"
      @open="handleMenuOpen"
    />

    <ShareCard
      :visible="shareVisible"
      :shop="shop"
      @close="shareVisible = false"
      @exported="handleShareExported"
    />
  </main>

  <!-- 模式 B：暖米色高定微信小程序门店详情页（无券无评论，突出画册菜单 + 立体菜单 + 豆单 + 3D实景） -->
  <main v-else-if="shop" class="shop-native-page">
    <WechatCapsuleBar
      :title="shop.short_name"
      :show-back="true"
      @back="goBack"
      @more="openShareCard"
      @home="goBack"
    />

    <div class="detail-scroll scrollable-y">
      <!-- 1. 顶部视觉海报 + 一键进入 3D 实景看座 -->
      <section class="hero-card">
        <div class="hero-media">
          <img :src="shop.poster_url" :alt="shop.name" class="hero-img" />
          <div class="hero-top-pills">
            <span class="status-pill">
              <span class="s-dot" :style="{ background: crowdMeta(shop.crowd_level).dot }" />
              {{ crowdMeta(shop.crowd_level).label }}
            </span>
            <span class="dist-pill">距你 {{ formatDistance(shop.distance_m) }}</span>
          </div>
          <button type="button" class="enter-3d-fab" @click="enter3dMode">
            <span>✦ 进入 3D 实景看座</span>
            <span class="fab-sub">{{ shop.hotspots.length }} 处实景标注 →</span>
          </button>
        </div>

        <div class="hero-info">
          <div class="hero-district">大连 · {{ shop.district }} · {{ shop.landmark }}</div>
          <h1 class="shop-title editorial-title">{{ shop.name }}</h1>
          <p class="shop-note">{{ shop.signature_note }}</p>

          <div class="tag-list">
            <span v-for="t in shop.tags" :key="t" class="info-tag">{{ t }}</span>
          </div>

          <div class="addr-box">
            <div class="addr-left">
              <div class="addr-main">{{ shop.address }}</div>
              <div class="addr-sub">营业 {{ shop.business_hours }} · 人均约 ¥{{ shop.avg_price }}</div>
            </div>
            <div class="addr-btns">
              <button type="button" class="addr-btn" @click="handleNavigate">导航</button>
              <button type="button" class="addr-btn ghost" @click="handleCall">致电</button>
            </div>
          </div>

          <div class="space-specs">
            <div class="spec-item">
              <span class="spec-label">⚡ 插座</span>
              <span class="spec-val">{{ shop.outlet_count }}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">📶 Wi-Fi</span>
              <span class="spec-val">{{ shop.wifi_speed }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. 商家可视化可爱菜单（支持 3D 立体翻页 & 平面点击放大） -->
      <VisualMenuCard :visual-menu="shop.visual_menu" :shop-name="shop.name" />

      <!-- 3. 暖米色杂志风当季豆单（整体重新设计，清爽高级） -->
      <section class="bean-list-section">
        <div class="bean-head">
          <div>
            <div class="bean-kicker">SEASONAL BEAN LIST</div>
            <h2 class="bean-title editorial-title">当季豆单与风味手记</h2>
          </div>
          <span class="bean-updated">更新 {{ shop.menu.updated_at }}</span>
        </div>

        <div v-for="cat in shop.menu.categories" :key="cat.name" class="bean-cat">
          <div class="cat-header">
            <span class="cat-star">✦</span>
            <span class="cat-name editorial-title">{{ cat.name }}</span>
            <span class="cat-line" />
          </div>

          <div class="bean-items">
            <article
              v-for="item in cat.items"
              :key="item.name"
              class="bean-card"
              :class="{ soldout: item.is_available === false }"
            >
              <div class="bean-row-top">
                <div class="bean-name-wrap">
                  <h3 class="bean-name editorial-title">{{ item.name }}</h3>
                  <span v-if="item.is_available === false" class="soldout-pill">今日售罄</span>
                  <span v-else-if="item.is_recommended" class="rec-pill">主理人推荐</span>
                </div>
                <div class="bean-price">
                  <span class="yen">¥</span>{{ item.price }}
                  <span class="unit">/{{ item.unit }}</span>
                </div>
              </div>

              <div v-if="item.origin || item.process || item.roast_level" class="bean-meta-row">
                <span v-if="item.origin">{{ item.origin }}</span>
                <span v-if="item.process">· {{ item.process }}</span>
                <span v-if="item.roast_level">· {{ item.roast_level }}</span>
              </div>

              <div class="bean-flavors">
                <span v-for="f in item.flavor_notes" :key="f" class="flavor-chip">{{ f }}</span>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>

    <!-- 底部暖米色极简操作栏 -->
    <footer class="native-bottom-bar">
      <button type="button" class="bar-icon-btn" @click="toggleFavorite(shop.id)">
        <span :class="{ fav: isFav }">{{ isFav ? '♥' : '♡' }}</span>
        <small>{{ isFav ? '已想去' : '想去' }}</small>
      </button>
      <button type="button" class="bar-icon-btn" @click="recordQuickCheckIn(shop.id)">
        <span>✦</span>
        <small>点亮足迹</small>
      </button>
      <button type="button" class="bar-icon-btn" @click="openShareCard">
        <span>↗</span>
        <small>名片</small>
      </button>
      <button type="button" class="bar-primary-btn" @click="enter3dMode">
        ✦ 3D 实景看座
      </button>
    </footer>

    <ShareCard
      :visible="shareVisible"
      :shop="shop"
      @close="shareVisible = false"
      @exported="handleShareExported"
    />
  </main>

  <main v-else class="loading-shell">
    <div class="loading-text editorial-title">✦ 正在前往咖啡馆...</div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { fetchShopDetail } from '@/api/shops';
import { trackAnalyticsEvent } from '@/api/analytics';
import { formatDistance } from '@/data/mockShops';
import WechatCapsuleBar from '@/components/WechatShell/WechatCapsuleBar.vue';
import VisualMenuCard from '@/components/VisualMenu/VisualMenuCard.vue';
import SplatViewer from '@/components/SplatViewer/SplatViewer.vue';
import MenuDrawer from '@/components/MenuDrawer/MenuDrawer.vue';
import ShareCard from '@/components/ShareCard/ShareCard.vue';
import {
  crowdMeta,
  record3dVisit,
  recordNavClick,
  recordQuickCheckIn,
  recordShopView,
  showToast,
  toggleFavorite,
  useAppStore,
} from '@/stores/appStore';
import type { HotspotType, ShopDetail, ShopHotspot } from '@/types/cafe';

const route = useRoute();
const router = useRouter();
const { state } = useAppStore();

const shop = ref<ShopDetail | null>(null);
const is3dMode = ref(route.query.mode === '3d');
const selectedHotspot = ref<ShopHotspot | null>(null);
const menuExpanded = ref(false);
const shareVisible = ref(false);
const enteredAt = performance.now();

const isFav = computed(() => (shop.value ? state.favoriteShopIds.includes(shop.value.id) : false));

async function loadShop(id: string) {
  selectedHotspot.value = null;
  menuExpanded.value = false;
  shop.value = await fetchShopDetail(id);
  if (shop.value) {
    if (is3dMode.value) {
      record3dVisit(shop.value.id);
    } else {
      recordShopView(shop.value.id, 'detail');
    }
  }
}

function enter3dMode() {
  is3dMode.value = true;
  if (shop.value) record3dVisit(shop.value.id);
}

function exit3dMode() {
  is3dMode.value = false;
}

function hotspotTypeLabel(type: HotspotType): string {
  const map: Record<HotspotType, string> = {
    outlet: '⚡ 插座与办公供电',
    menu: '☕ 吧台与当季豆单',
    equipment: '⚙ 咖啡设备与声场',
    seat: '✦ 推荐座位视角',
  };
  return map[type];
}

function handleSelectHotspot(hotspot: ShopHotspot) {
  selectedHotspot.value = hotspot;
  void trackAnalyticsEvent('hotspot_click', shop.value?.id, {
    hotspot_id: hotspot.id,
    hotspot_type: hotspot.type,
  });
}

function handleViewerLoaded(info: {
  mode: 'builtin' | 'splat';
  fromCache: boolean;
  elapsedMs: number;
  sizeKb: number;
}) {
  void trackAnalyticsEvent('splat_loaded', shop.value?.id, info);
}

function openMenuDrawer() {
  selectedHotspot.value = null;
  menuExpanded.value = true;
}

function handleMenuOpen() {
  void trackAnalyticsEvent('menu_open', shop.value?.id);
}

function openShareCard() {
  shareVisible.value = true;
  void trackAnalyticsEvent('share_card_generate', shop.value?.id, { action: 'open' });
}

function handleShareExported() {
  void trackAnalyticsEvent('share_card_generate', shop.value?.id, { action: 'download_png' });
}

function handleNavigate() {
  if (!shop.value) return;
  recordNavClick(shop.value.id);
  showToast(`已规划路线：${shop.value.address}（${formatDistance(shop.value.distance_m)}）`);
}

function handleCall() {
  if (!shop.value) return;
  showToast(`门店电话：${shop.value.phone || '0411-8280-6612'}`);
}

function goBack() {
  void router.push({ name: 'home' });
}

watch(
  () => [route.params.id, route.query.mode],
  ([nextId, nextMode]) => {
    is3dMode.value = nextMode === '3d';
    if (typeof nextId === 'string') {
      void loadShop(nextId);
    }
  }
);

onMounted(() => {
  const id = typeof route.params.id === 'string' ? route.params.id : '';
  void loadShop(id);
});

onBeforeUnmount(() => {
  const dwellSec = Math.round((performance.now() - enteredAt) / 1000);
  if (shop.value) {
    void trackAnalyticsEvent('stay_duration', shop.value.id, { dwell_seconds: dwellSec });
  }
});
</script>

<style scoped>
/* --- 模式 A：全屏 3D --- */
.shop-3d-shell {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1512;
}

.detail-topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 26;
  padding-left: 14px;
  padding-right: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  pointer-events: none;
}

.nav-circle,
.shop-title-pill,
.share-pill {
  pointer-events: auto;
}

.nav-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.shop-title-pill {
  flex: 1;
  min-width: 0;
  padding: 6px 14px;
  border-radius: 999px;
  text-align: center;
}

.pill-name {
  font-size: 14px;
  font-weight: 600;
  color: #fcfaf5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pill-meta {
  font-size: 10px;
  color: #e6c999;
}

.share-pill {
  height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #f2d9a2;
}

.hotspot-detail-card {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: calc(var(--sab) + 178px);
  z-index: 27;
  max-width: 420px;
  margin: 0 auto;
  padding: 14px 16px;
  border-radius: 20px;
}

.hs-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
}

.hs-type-badge {
  font-size: 11px;
  font-weight: 600;
  color: #f2d9a2;
}

.hs-close {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  color: #fcfaf5;
}

.hs-title {
  margin: 0 0 6px;
  font-size: 16px;
  color: #fcfaf5;
}

.hs-desc {
  margin: 0;
  font-size: 12px;
  color: #dfd2c3;
}

.hs-actions {
  margin-top: 10px;
}

.hs-cta {
  padding: 7px 14px;
  border-radius: 999px;
  background: linear-gradient(135deg, #efd49d, #c69a4b);
  color: #2c1e16;
  font-size: 12px;
  font-weight: 700;
}

.hs-hint {
  font-size: 11px;
  color: #cbbba8;
}

/* --- 模式 B：暖米色高级详情页 --- */
.shop-native-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ca-bg);
}

.detail-scroll {
  flex: 1;
  min-height: 0;
  padding-bottom: 28px;
}

.hero-card {
  margin: 10px 14px 0;
  border-radius: 24px;
  overflow: hidden;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.hero-media {
  position: relative;
  height: 196px;
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.hero-top-pills {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
}

.status-pill,
.dist-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(252, 250, 245, 0.92);
  color: var(--ca-espresso);
  border: 1px solid var(--ca-border);
  font-size: 11px;
  font-weight: 600;
}

.s-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.enter-3d-fab {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  padding: 11px 15px;
  border-radius: 15px;
  background: var(--ca-espresso);
  color: #fcfaf5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 10px 26px rgba(44, 30, 22, 0.28);
}

.fab-sub {
  font-size: 11px;
  color: #e6caa0;
  font-weight: 500;
}

.hero-info {
  padding: 15px 16px 16px;
}

.hero-district {
  font-size: 11px;
  color: var(--ca-accent);
  font-weight: 600;
}

.shop-title {
  margin: 4px 0 6px;
  font-size: 20px;
  color: var(--ca-espresso);
}

.shop-note {
  margin: 0 0 10px;
  font-size: 12px;
  color: var(--ca-muted);
  line-height: 1.55;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.info-tag {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso-soft);
  font-size: 11px;
}

.addr-box {
  padding: 11px 12px;
  border-radius: 14px;
  background: var(--ca-bg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.addr-main {
  font-size: 12px;
  font-weight: 600;
  color: var(--ca-espresso);
}

.addr-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--ca-muted);
}

.addr-btns {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.addr-btn {
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: #fcfaf5;
  font-size: 11px;
  font-weight: 600;
}

.addr-btn.ghost {
  background: var(--ca-surface);
  color: var(--ca-espresso);
  border: 1px solid var(--ca-border-strong);
}

.space-specs {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.spec-item {
  padding: 9px 11px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.spec-label {
  font-size: 10px;
  color: var(--ca-accent);
  font-weight: 600;
}

.spec-val {
  font-size: 11px;
  color: var(--ca-espresso);
  font-weight: 600;
}

/* --- 暖米色杂志风当季豆单 --- */
.bean-list-section {
  margin: 12px 14px 0;
  padding: 18px 16px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.bean-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 16px;
}

.bean-kicker {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.14em;
  color: var(--ca-accent);
}

.bean-title {
  margin: 3px 0 0;
  font-size: 17px;
  color: var(--ca-espresso);
}

.bean-updated {
  font-size: 10px;
  color: var(--ca-muted-light);
  font-family: var(--font-mono);
}

.bean-cat {
  margin-bottom: 18px;
}

.bean-cat:last-child {
  margin-bottom: 0;
}

.cat-header {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
}

.cat-star {
  color: var(--ca-accent);
  font-size: 11px;
}

.cat-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.cat-line {
  flex: 1;
  height: 1px;
  background: var(--ca-border);
}

.bean-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bean-card {
  padding: 13px 14px;
  border-radius: 16px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
}

.bean-card.soldout {
  opacity: 0.48;
}

.bean-row-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.bean-name-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.bean-name {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.rec-pill {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--ca-accent);
  color: #fcfaf5;
  font-size: 9px;
  font-weight: 600;
}

.soldout-pill {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(184, 84, 59, 0.16);
  color: #b8543b;
  font-size: 9px;
  font-weight: 600;
}

.bean-price {
  flex-shrink: 0;
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  color: var(--ca-accent);
  white-space: nowrap;
}

.yen {
  font-size: 12px;
}

.unit {
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 400;
  color: var(--ca-muted);
}

.bean-meta-row {
  margin-top: 4px;
  font-size: 11px;
  color: var(--ca-muted);
}

.bean-flavors {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.flavor-chip {
  padding: 2px 8px;
  border-radius: 7px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso-soft);
  font-size: 10px;
}

/* --- 底部操作栏 --- */
.native-bottom-bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px calc(var(--sab) + 9px);
  background: var(--ca-glass-light);
  border-top: 1px solid var(--ca-border);
}

.bar-icon-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 44px;
  color: var(--ca-espresso);
  font-size: 16px;
}

.bar-icon-btn small {
  font-size: 10px;
  color: var(--ca-muted);
}

.bar-icon-btn .fav {
  color: #c9584b;
}

.bar-primary-btn {
  flex: 1;
  padding: 11px 14px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 13px;
  font-weight: 700;
}

.loading-shell {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ca-bg);
}

.loading-text {
  color: var(--ca-accent);
}

.pop-enter-active,
.pop-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
