<template>
  <main class="passport-page">
    <WechatCapsuleBar
      title="咖啡护照"
      city-text="大连城市版"
      @more="openLoginModal('user')"
      @home="goHome"
    />

    <div class="page-scroll scrollable-y">
      <!-- 状态 A：尚未领取大连咖啡护照 -> 定位核验 + 亲手共创设计（选城市文化徽章/颜色/纹样）+ 永久定稿签发 -->
      <template v-if="!state.passport.claimed">
        <!-- 1. 大连城市定位围栏核验条 -->
        <section
          class="geo-verify-banner"
          :class="{ verified: isDalianVerified }"
          @click="handleRequestLocation"
        >
          <div class="gvb-left">
            <span class="gvb-icon">{{ isDalianVerified ? '✓' : '📍' }}</span>
            <div>
              <div class="gvb-title">
                {{
                  isDalianVerified
                    ? `定位核验通过 · 当前位于大连 · ${state.location.nearestDistrict}`
                    : state.location.status === 'granted'
                      ? `当前位于${state.location.cityName} · 暂不在大连市内`
                      : '需开启定位权限 · 核验是否位于大连市'
                }}
              </div>
              <div class="gvb-sub">
                {{
                  isDalianVerified
                    ? `已记录首次抵达大连时间：${state.location.firstArrivedDalianAt}`
                    : '城市咖啡护照仅限身处对应城市时签发，点此获取/切换定位'
                }}
              </div>
            </div>
          </div>
          <span class="gvb-action">{{ isDalianVerified ? '刷新' : '去定位 ›' }}</span>
        </section>

        <!-- 2. 3D 立体定制实时预览 -->
        <PassportBook3D
          :passport="state.passport"
          :shops="state.shops"
          :check-ins="state.checkIns"
          :holder-name="state.userProfile?.nickname || '大连咖啡旅人'"
          :level-title="state.userProfile?.level_title || 'Lv.1 见习闻香客'"
          @request-claim="handleClaimPassport"
        />

        <!-- 3. 用户共创定制工作台（领前定稿，领后永久锁定！） -->
        <section class="studio-card">
          <div class="sc-head">
            <h2 class="sc-title editorial-title">亲手定制你的「大连」咖啡护照</h2>
            <span class="sc-note">签发后封面样式永久定格</span>
          </div>

          <!-- 定制项 1：大连城市文化元素烫金徽章 -->
          <div class="custom-group">
            <div class="cg-label">1. 选择大连城市文化徽章</div>
            <div class="emblem-grid">
              <button
                v-for="emb in DALIAN_PASSPORT_CULTURE.emblems"
                :key="emb.id"
                type="button"
                class="emblem-choice"
                :class="{ active: state.passport.emblem_id === emb.id }"
                @click="updateDraftPassportDesign({ emblem_id: emb.id })"
              >
                <svg
                  class="ec-svg"
                  viewBox="0 0 100 100"
                  width="36"
                  height="36"
                  aria-hidden="true"
                  v-html="emb.svgInner"
                />
                <span class="ec-name">{{ emb.label }}</span>
              </button>
            </div>
          </div>

          <!-- 定制项 2：高定封面皮质颜色 -->
          <div class="custom-group">
            <div class="cg-label">2. 选择护照封皮颜色</div>
            <div class="color-grid">
              <button
                v-for="col in PASSPORT_COVER_COLORS"
                :key="col.id"
                type="button"
                class="color-choice"
                :class="{ active: state.passport.cover_theme === col.id }"
                @click="updateDraftPassportDesign({ cover_theme: col.id })"
              >
                <span class="cc-swatch" :style="{ background: col.swatch }" />
                <span class="cc-name">{{ col.label }}</span>
                <span class="cc-sub">{{ col.subtitle }}</span>
              </button>
            </div>
          </div>

          <!-- 定制项 3：烫金边框纹样 -->
          <div class="custom-group">
            <div class="cg-label">3. 选择烫金边框纹样</div>
            <div class="frame-grid">
              <button
                v-for="fr in PASSPORT_FRAME_STYLES"
                :key="fr.id"
                type="button"
                class="frame-choice"
                :class="{ active: state.passport.frame_style === fr.id }"
                @click="updateDraftPassportDesign({ frame_style: fr.id })"
              >
                {{ fr.label }}
              </button>
            </div>
          </div>

          <button type="button" class="claim-primary-btn" @click="handleClaimPassport">
            {{
              isDalianVerified
                ? '✦ 确认定稿 · 签发我的大连咖啡护照'
                : '📍 先核验大连定位，再签发专属护照'
            }}
          </button>
          <p class="claim-legal-note">
            签发即生成全城唯一护照号并记录「首次抵达大连时间」· 原创文创纪念册，非官方证件
          </p>
        </section>
      </template>

      <!-- 状态 B：已签发大连咖啡护照 -> 不可再改封面，呈现专属护照号、首次抵达时间、3D翻页与贴纸图鉴 -->
      <template v-else>
        <section class="passport-summary">
          <div class="sum-left">
            <div class="sum-kicker">NO. {{ state.passport.passport_no }}</div>
            <h1 class="sum-title editorial-title">
              {{ state.userProfile?.nickname || '大连旅人' }} 的大连咖啡护照
            </h1>
            <div class="sum-issued">
              首次抵达大连：{{ state.passport.first_arrived_at }} · {{ state.passport.first_arrived_district }}
            </div>
          </div>
          <div class="sum-ring">
            <span class="ring-num">{{ uniqueCheckedShopCount }}</span>
            <span class="ring-total">/ {{ state.shops.length }}</span>
          </div>
        </section>

        <PassportBook3D
          :passport="state.passport"
          :shops="state.shops"
          :check-ins="state.checkIns"
          :holder-name="state.userProfile?.nickname || '大连咖啡旅人'"
          :level-title="state.userProfile?.level_title || 'Lv.1 见习闻香客'"
          @inspect-shop="openStickerModal"
        />

        <!-- 全大连 10 区探索进度 -->
        <section class="district-progress-card">
          <div class="card-head">
            <h2 class="card-title editorial-title">大连 10 区探索进度</h2>
            <span class="card-sub">点击城区直达星图</span>
          </div>

          <div class="dp-grid">
            <button
              v-for="row in districtStats"
              :key="row.district"
              type="button"
              class="dp-chip"
              :class="{ lit: row.unlocked > 0 }"
              @click="jumpToDistrict(row.district)"
            >
              <div class="dp-top">
                <span class="dp-name">{{ row.district }}</span>
                <span class="dp-frac">{{ row.unlocked }}/{{ row.total }}</span>
              </div>
              <div class="dp-track">
                <div class="dp-fill" :style="{ width: `${row.pct}%` }" />
              </div>
            </button>
          </div>
        </section>

        <!-- 大连限定咖啡贴纸图鉴墙 -->
        <section class="sticker-wall-card">
          <div class="card-head">
            <h2 class="card-title editorial-title">大连限定咖啡贴纸图鉴</h2>
            <span class="card-sub">点击贴纸赏析或点亮</span>
          </div>

          <div class="sticker-grid">
            <button
              v-for="shop in state.shops"
              :key="shop.id"
              type="button"
              class="sticker-tile"
              :class="{ unlocked: Boolean(checkInFor(shop.id)) }"
              @click="openStickerModal(shop)"
            >
              <div class="tile-art">
                <img
                  :src="stickerFor(shop)"
                  :alt="shop.short_name"
                  class="tile-img"
                  :class="{ locked: !checkInFor(shop.id) }"
                />
                <span v-if="!checkInFor(shop.id)" class="lock-pill">未点亮</span>
              </div>
              <div class="tile-name">{{ shop.short_name }}</div>
              <div class="tile-dist">
                {{ shop.district }} · {{ formatDistance(shop.distance_m) }}
              </div>
            </button>
          </div>
        </section>

        <!-- 未来更多城市文化护照预告 -->
        <section class="upcoming-cities-card">
          <div class="card-head">
            <h2 class="card-title editorial-title">更多城市咖啡护照 · 筹备中</h2>
            <span class="card-sub">抵达对应城市解锁</span>
          </div>
          <div class="city-strip scrollable-x">
            <div v-for="city in UPCOMING_CITY_PASSPORTS" :key="city.code" class="city-pill">
              <span class="cp-code">{{ city.code }}</span>
              <div class="cp-name">{{ city.name }}</div>
              <div class="cp-theme">{{ city.theme }}</div>
            </div>
          </div>
        </section>
      </template>
    </div>

    <!-- 贴纸大图赏析 / 一键点亮弹窗 -->
    <Transition name="fade">
      <div v-if="activeShop" class="sticker-backdrop" @click.self="activeShop = null">
        <div class="sticker-modal">
          <div class="sm-head">
            <span class="sm-district">大连 · {{ activeShop.district }} · {{ activeShop.landmark }}</span>
            <button type="button" class="sm-close" @click="activeShop = null">✕</button>
          </div>

          <div class="sm-art-box">
            <img
              :src="stickerFor(activeShop)"
              :alt="activeShop.short_name"
              class="sm-sticker"
              :class="{ locked: !checkInFor(activeShop.id) }"
            />
          </div>

          <h3 class="sm-title editorial-title">{{ activeShop.name }}</h3>

          <template v-if="checkInFor(activeShop.id)">
            <div class="sm-badge unlocked">
              ✦ 已贴入护照 {{ state.passport.passport_no }} · {{ checkInFor(activeShop.id)?.visited_at }}
            </div>
            <p class="sm-note">{{ checkInFor(activeShop.id)?.note }}</p>
            <div class="sm-actions">
              <button type="button" class="sm-btn ghost" @click="goShop(activeShop.id, false)">
                看画册菜单
              </button>
              <button type="button" class="sm-btn primary" @click="goShop(activeShop.id, true)">
                ✦ 重温 3D 空间
              </button>
            </div>
          </template>

          <template v-else>
            <div class="sm-badge locked">
              距你 {{ formatDistance(activeShop.distance_m) }} · 到店打卡解锁这枚限定贴纸
            </div>
            <p class="sm-note">{{ activeShop.brief }}</p>
            <div class="sm-actions">
              <button type="button" class="sm-btn ghost" @click="goShop(activeShop.id, false)">
                查看门店详情
              </button>
              <button type="button" class="sm-btn sage" @click="handleUnlockSticker(activeShop.id)">
                ✦ 立即点亮贴纸
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { DALIAN_DISTRICTS_META, formatDistance } from '@/data/mockShops';
import {
  DALIAN_PASSPORT_CULTURE,
  PASSPORT_COVER_COLORS,
  PASSPORT_FRAME_STYLES,
  UPCOMING_CITY_PASSPORTS,
} from '@/data/cityPassportThemes';
import { buildCafeStickerSvg } from '@/utils/stickerGenerator';
import WechatCapsuleBar from '@/components/WechatShell/WechatCapsuleBar.vue';
import PassportBook3D from '@/components/CoffeePassport/PassportBook3D.vue';
import {
  claimCoffeePassport,
  openLocationModal,
  openLoginModal,
  recordQuickCheckIn,
  setSelectedDistrict,
  updateDraftPassportDesign,
  useAppStore,
} from '@/stores/appStore';
import type { CheckInRecord, DalianDistrict, ShopDetail } from '@/types/cafe';

const router = useRouter();
const { state, uniqueCheckedShopCount } = useAppStore();

const activeShop = ref<ShopDetail | null>(null);

const isDalianVerified = computed(
  () => state.location.status === 'granted' && state.location.inDalian
);

const districtStats = computed(() =>
  DALIAN_DISTRICTS_META.map((meta) => {
    const shopsInDist = state.shops.filter((s) => s.district === meta.name);
    const unlocked = shopsInDist.filter((s) => state.checkIns.some((c) => c.shop_id === s.id)).length;
    const total = shopsInDist.length;
    return {
      district: meta.name,
      unlocked,
      total,
      pct: total > 0 ? Math.round((unlocked / total) * 100) : 0,
    };
  })
);

function handleRequestLocation() {
  openLocationModal('领取「大连咖啡护照」前，需核验你的定位位于大连市并记录首次抵达时间');
}

function handleClaimPassport() {
  claimCoffeePassport();
}

function checkInFor(shopId: string): CheckInRecord | undefined {
  return state.checkIns.find((c) => c.shop_id === shopId);
}

function stickerFor(shop: ShopDetail): string {
  const rec = checkInFor(shop.id);
  return buildCafeStickerSvg(shop, rec?.visited_at);
}

function openStickerModal(shop: ShopDetail) {
  activeShop.value = shop;
}

function handleUnlockSticker(shopId: string) {
  recordQuickCheckIn(shopId);
}

function jumpToDistrict(district: DalianDistrict) {
  setSelectedDistrict(district);
  void router.push({ name: 'home' });
}

function goShop(shopId: string, direct3d: boolean) {
  activeShop.value = null;
  void router.push({
    name: 'shop-detail',
    params: { id: shopId },
    query: direct3d ? { mode: '3d' } : undefined,
  });
}

function goHome() {
  void router.push({ name: 'home' });
}
</script>

<style scoped>
.passport-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ca-bg);
}

.page-scroll {
  flex: 1;
  min-height: 0;
  padding: 12px 14px 28px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}

/* 大连定位核验条 */
.geo-verify-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 18px;
  background: var(--ca-surface);
  border: 1px solid rgba(184, 146, 83, 0.35);
  box-shadow: var(--ca-shadow-sm);
  cursor: pointer;
}

.geo-verify-banner.verified {
  border-color: rgba(82, 126, 108, 0.42);
  background: var(--ca-sage-soft);
}

.gvb-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.gvb-icon {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ca-surface);
  color: var(--ca-sage);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.gvb-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.gvb-sub {
  margin-top: 2px;
  font-size: 10.5px;
  color: var(--ca-muted);
}

.gvb-action {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  color: var(--ca-sage);
}

/* 护照共创定制卡 */
.studio-card {
  padding: 16px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.sc-title {
  margin: 0;
  font-size: 15px;
  color: var(--ca-espresso);
}

.sc-note {
  font-size: 10px;
  color: var(--ca-accent);
  font-weight: 600;
}

.custom-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cg-label {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ca-espresso-soft);
}

.emblem-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
}

.emblem-choice {
  padding: 9px 4px;
  border-radius: 13px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.emblem-choice.active {
  background: var(--ca-espresso);
  color: #f0d9ad;
  border-color: transparent;
}

.ec-svg {
  width: 34px;
  height: 34px;
}

.ec-name {
  font-size: 10px;
  font-weight: 600;
}

.color-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
}

.color-choice {
  padding: 9px 4px;
  border-radius: 13px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.color-choice.active {
  border-color: var(--ca-accent);
  background: var(--ca-gold-soft);
}

.cc-swatch {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);
}

.cc-name {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.cc-sub {
  font-size: 8.5px;
  color: var(--ca-muted);
}

.frame-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
}

.frame-choice {
  padding: 8px 6px;
  border-radius: 11px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-muted);
  font-size: 11px;
  font-weight: 600;
}

.frame-choice.active {
  background: var(--ca-sage-soft);
  border-color: var(--ca-sage);
  color: var(--ca-sage);
}

.claim-primary-btn {
  width: 100%;
  padding: 13px 16px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 13.5px;
  font-weight: 700;
  box-shadow: var(--ca-shadow-md);
}

.claim-legal-note {
  margin: -4px 0 0;
  text-align: center;
  font-size: 10px;
  color: var(--ca-muted-light);
}

/* 已领取后的护照页 */
.passport-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.sum-kicker {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--ca-accent);
}

.sum-title {
  margin: 3px 0 2px;
  font-size: 16px;
  color: var(--ca-espresso);
}

.sum-issued {
  font-size: 10.5px;
  color: var(--ca-sage);
  font-weight: 600;
}

.sum-ring {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--ca-sage-soft);
  border: 1.5px solid var(--ca-sage);
  display: flex;
  align-items: baseline;
  justify-content: center;
  padding-top: 15px;
  gap: 1px;
  flex-shrink: 0;
}

.ring-num {
  font-family: var(--font-mono);
  font-size: 18px;
  font-weight: 700;
  color: var(--ca-sage);
}

.ring-total {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ca-muted);
}

.district-progress-card,
.sticker-wall-card,
.upcoming-cities-card {
  padding: 16px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-title {
  margin: 0;
  font-size: 15px;
  color: var(--ca-espresso);
}

.card-sub {
  font-size: 11px;
  color: var(--ca-muted);
}

.dp-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.dp-chip {
  padding: 9px 10px;
  border-radius: 13px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dp-chip.lit {
  border-color: rgba(82, 126, 108, 0.35);
}

.dp-top {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}

.dp-name {
  color: var(--ca-espresso);
  font-weight: 600;
}

.dp-frac {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ca-sage);
  font-weight: 700;
}

.dp-track {
  height: 5px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  overflow: hidden;
}

.dp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--ca-sage), var(--ca-accent));
}

.sticker-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.sticker-tile {
  padding: 10px 6px;
  border-radius: 16px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 4px;
}

.sticker-tile.unlocked {
  background: var(--ca-surface);
  border-color: var(--ca-border-strong);
  box-shadow: var(--ca-shadow-sm);
}

.tile-art {
  position: relative;
  width: 72px;
  height: 72px;
}

.tile-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 4px 8px rgba(28, 28, 30, 0.12));
}

.tile-img.locked {
  filter: grayscale(1) opacity(0.32);
}

.lock-pill {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 9px;
  white-space: nowrap;
}

.tile-name {
  font-size: 11px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.tile-dist {
  font-size: 9.5px;
  color: var(--ca-muted);
}

/* 更多城市文化护照预告 */
.city-strip {
  display: flex;
  gap: 9px;
}

.city-pill {
  flex: 0 0 116px;
  padding: 10px;
  border-radius: 14px;
  background: var(--ca-bg);
  border: 1px dashed var(--ca-border-strong);
}

.cp-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ca-accent);
  font-weight: 700;
}

.cp-name {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.cp-theme {
  margin-top: 2px;
  font-size: 9.5px;
  color: var(--ca-muted);
}

/* 贴纸弹窗 */
.sticker-backdrop {
  position: fixed;
  inset: 0;
  z-index: 88;
  background: rgba(18, 20, 24, 0.56);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.sticker-modal {
  width: 100%;
  max-width: 340px;
  padding: 18px;
  border-radius: 24px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-lg);
  text-align: center;
}

.sm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ca-accent);
  font-weight: 600;
}

.sm-close {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.sm-art-box {
  margin: 14px auto 10px;
  width: 150px;
  height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sm-sticker {
  width: 146px;
  height: 146px;
  filter: drop-shadow(0 10px 20px rgba(28, 28, 30, 0.16));
}

.sm-sticker.locked {
  filter: grayscale(1) opacity(0.42);
}

.sm-title {
  margin: 0 0 8px;
  font-size: 17px;
  color: var(--ca-espresso);
}

.sm-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  margin-bottom: 8px;
}

.sm-badge.unlocked {
  background: var(--ca-sage-soft);
  color: var(--ca-sage);
}

.sm-badge.locked {
  background: var(--ca-surface-alt);
  color: var(--ca-muted);
}

.sm-note {
  margin: 0 0 16px;
  font-size: 12px;
  color: var(--ca-muted);
}

.sm-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.sm-btn {
  padding: 10px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.sm-btn.ghost {
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.sm-btn.primary {
  background: var(--ca-espresso);
  color: var(--ca-surface);
}

.sm-btn.sage {
  background: var(--ca-sage);
  color: #ffffff;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
