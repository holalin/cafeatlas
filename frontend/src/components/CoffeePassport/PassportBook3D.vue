<template>
  <section class="passport-3d-section">
    <!-- 顶部栏：已签发后锁定封皮样式（仅显示定制信息与翻开按钮），未签发时显示预览状态 -->
    <div class="book-top-bar">
      <div class="edition-tag">
        <span class="ed-dot" />
        <span v-if="passport.claimed">
          已定稿 · {{ coverLabel }} × {{ emblemSpec.label }}
        </span>
        <span v-else>
          共创预览 · {{ coverLabel }} × {{ emblemSpec.label }}
        </span>
      </div>

      <button v-if="passport.claimed" type="button" class="toggle-open-btn" @click="toggleBook">
        {{ isOpen ? '合上护照' : '✦ 翻开扉页与贴纸' }}
      </button>
    </div>

    <!-- 3D 仿真城市文化咖啡护照本（合规原创文创手账，非真实官方证件） -->
    <div
      class="book-stage"
      @pointerdown="onTiltStart"
      @pointermove="onTiltMove"
      @pointerup="onTiltEnd"
      @pointercancel="onTiltEnd"
    >
      <div
        class="journal-book"
        :class="[`cover-${passport.cover_theme}`, { opened: passport.claimed && isOpen }]"
        :style="{
          transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateX(${passport.claimed && isOpen ? '42%' : '0%'})`,
        }"
      >
        <!-- 右侧摊开内页：P01 为类真实护照扉页（含首次抵达大连时间 & 抵达戳），P02+ 为大连各区贴纸页 -->
        <div class="right-page">
          <div class="page-paper">
            <div class="page-head">
              <span class="page-tag">{{ activePage.kicker }}</span>
              <span class="page-num">P.{{ String(pageIndex + 1).padStart(2, '0') }}</span>
            </div>
            <h3 class="page-title editorial-title">{{ activePage.title }}</h3>

            <!-- 第 01 页：真实感城市咖啡护照扉页（首次抵达大连时间 + 经纬度 + 入境纪念戳） -->
            <div v-if="pageIndex === 0" class="overview-spread">
              <div class="holder-box">
                <div class="hb-row">
                  <span class="hb-label">护照编号</span>
                  <span class="hb-val mono">{{ passport.passport_no }}</span>
                </div>
                <div class="hb-row">
                  <span class="hb-label">持有人</span>
                  <span class="hb-val">{{ holderName }}</span>
                </div>
                <div class="hb-row">
                  <span class="hb-label">签发城市</span>
                  <span class="hb-val">中国 · 大连 DALIAN</span>
                </div>
                <div class="hb-row">
                  <span class="hb-label">首次抵达大连</span>
                  <span class="hb-val mono accent">{{ passport.first_arrived_at }}</span>
                </div>
                <div class="hb-row">
                  <span class="hb-label">抵达坐标</span>
                  <span class="hb-val mono">{{ passport.first_arrived_district }}</span>
                </div>
                <div class="hb-row">
                  <span class="hb-label">当前等级</span>
                  <span class="hb-val">{{ levelTitle }}</span>
                </div>
              </div>

              <!-- 倾斜盖印的「首次抵达大连」纪念戳 -->
              <div class="arrival-stamp" aria-label="首次抵达大连纪念戳">
                <div class="as-ring">
                  <span class="as-top">FIRST ARRIVAL · DALIAN</span>
                  <span class="as-main editorial-title">抵达大连</span>
                  <span class="as-date">{{ (passport.first_arrived_at || '').slice(0, 10) }}</span>
                </div>
              </div>
            </div>

            <!-- 第 02~N 页：大连各区专属咖啡贴纸页 -->
            <div v-else class="district-stickers-grid">
              <div
                v-for="(shop, idx) in activePage.shops"
                :key="shop.id"
                class="sticker-slot-card"
                :class="{ stamped: Boolean(checkInFor(shop.id)) }"
                @click.stop="emit('inspect-shop', shop)"
              >
                <template v-if="checkInFor(shop.id)">
                  <img
                    :src="stickerFor(shop)"
                    :alt="shop.short_name"
                    class="sticker-img"
                    :style="{ transform: `rotate(${idx % 2 === 0 ? -5 : 5}deg)` }"
                  />
                  <span class="stamped-date">{{ checkInFor(shop.id)?.visited_at }}</span>
                </template>
                <template v-else>
                  <div class="locked-circle">
                    <span class="locked-star">✦</span>
                    <span class="locked-name">{{ shop.short_name }}</span>
                    <span class="locked-tip">待点亮贴纸</span>
                  </div>
                </template>
              </div>
            </div>

            <div class="page-foot">
              <span>{{ passport.passport_no || 'CA-DL-PREVIEW' }}</span>
              <span>{{ pageIndex === 0 ? `已集 ${stampedCount}/${shops.length} 枚` : '点贴纸赏析' }}</span>
            </div>
          </div>

          <div class="paper-thickness" />
        </div>

        <!-- 左侧可 3D 翻开的高定城市文化封面（用户共创：颜色 + 大连文化徽章 + 边框纹样） -->
        <div class="front-cover" @click.stop="handleCoverClick">
          <div class="cover-outer">
            <div class="foil-sheen" />
            <div class="cover-frame" :class="`frame-${passport.frame_style}`">
              <div class="cover-top-note">CITY COFFEE LOGBOOK · DALIAN</div>

              <!-- 大连城市文化烫金徽章（海浪海鸥 / 201电车 / 星海灯塔 / 南山银杏） -->
              <div class="cover-emblem-box">
                <svg
                  class="emblem-svg"
                  viewBox="0 0 100 100"
                  width="76"
                  height="76"
                  aria-hidden="true"
                  v-html="emblemSpec.svgInner"
                />
              </div>

              <div class="cover-title editorial-title">大连 · 咖啡护照</div>
              <div class="cover-subtitle">{{ emblemSpec.desc }}</div>

              <div class="cover-divider" />

              <div class="cover-holder">
                <span>{{ passport.claimed ? holderName : '待签发持有人' }}</span>
                <span class="cover-serial">
                  {{ passport.claimed ? `NO. ${passport.passport_no}` : 'NO. CA-DL-XXXX-XXXX' }}
                </span>
              </div>
            </div>
          </div>

          <!-- 翻开后的封底藏书票 -->
          <div class="cover-inner">
            <div class="inner-left-card">
              <div class="il-kicker">CITY CULTURE EDITION · DALIAN</div>
              <div class="il-quote editorial-title">“在山海与海鸥掠过的街角，记录你与大连的第一杯风味。”</div>
              <div class="il-meta">
                <div>定制款式：{{ coverLabel }} · {{ emblemSpec.label }}</div>
                <div>首次抵达：{{ passport.first_arrived_at }}</div>
              </div>
              <div class="il-stat">
                <strong>{{ stampedCount }}</strong>
                <span>枚大连限定咖啡贴纸</span>
              </div>
              <div class="il-note">原创城市文创纪念手账 · 非官方出行证件</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 翻开后的翻页条 -->
    <div v-if="passport.claimed && isOpen" class="page-nav-bar">
      <button type="button" class="nav-arrow" :disabled="pageIndex === 0" @click="prevPage">
        ‹
      </button>
      <div class="page-dots scrollable-x">
        <button
          v-for="(p, idx) in bookPages"
          :key="p.id"
          type="button"
          class="pdot"
          :class="{ active: pageIndex === idx }"
          @click="pageIndex = idx"
        >
          {{ p.shortLabel }}
        </button>
      </div>
      <button
        type="button"
        class="nav-arrow"
        :disabled="pageIndex === bookPages.length - 1"
        @click="nextPage"
      >
        ›
      </button>
    </div>

    <div v-else class="book-hint">
      {{
        passport.claimed
          ? '手指拖动可 3D 旋转欣赏专属封皮 · 点击封面翻开「首次抵达大连」扉页与贴纸'
          : '手指拖动可 3D 预览效果 · 在下方亲手定制你的大连城市徽章、封皮颜色与纹样'
      }}
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { DALIAN_DISTRICTS_META } from '@/data/mockShops';
import {
  DALIAN_PASSPORT_CULTURE,
  PASSPORT_COVER_COLORS,
} from '@/data/cityPassportThemes';
import { buildCafeStickerSvg } from '@/utils/stickerGenerator';
import type { CheckInRecord, PassportInfo, ShopDetail } from '@/types/cafe';

const props = defineProps<{
  passport: PassportInfo;
  shops: ShopDetail[];
  checkIns: CheckInRecord[];
  holderName: string;
  levelTitle: string;
}>();

const emit = defineEmits<{
  (e: 'inspect-shop', shop: ShopDetail): void;
  (e: 'request-claim'): void;
}>();

const isOpen = ref(false);
const pageIndex = ref(0);

const emblemSpec = computed(
  () =>
    DALIAN_PASSPORT_CULTURE.emblems.find((e) => e.id === props.passport.emblem_id) ??
    DALIAN_PASSPORT_CULTURE.emblems[0]
);

const coverLabel = computed(
  () =>
    PASSPORT_COVER_COLORS.find((c) => c.id === props.passport.cover_theme)?.label ?? '暮光酒红'
);

const bookPages = computed(() => {
  const districtPages = DALIAN_DISTRICTS_META.map((dist) => ({
    id: dist.name,
    shortLabel: dist.name.replace('园区', '园').replace('区', '').replace('市', ''),
    kicker: `DALIAN · ${dist.landmark}`,
    title: `${dist.name} · 贴纸页`,
    shops: props.shops.filter((s) => s.district === dist.name),
  })).filter((p) => p.shops.length > 0);

  return [
    {
      id: 'overview',
      shortLabel: '扉页',
      kicker: 'PASSPORT HOLDER · FIRST ARRIVAL',
      title: '大连咖啡护照 · 扉页',
      shops: [] as ShopDetail[],
    },
    ...districtPages,
  ];
});

const activePage = computed(() => bookPages.value[pageIndex.value] ?? bookPages.value[0]);

const stampedCount = computed(
  () => props.shops.filter((s) => props.checkIns.some((c) => c.shop_id === s.id)).length
);

function checkInFor(shopId: string): CheckInRecord | undefined {
  return props.checkIns.find((c) => c.shop_id === shopId);
}

function stickerFor(shop: ShopDetail): string {
  const rec = checkInFor(shop.id);
  return buildCafeStickerSvg(shop, rec?.visited_at);
}

const tiltX = ref(8);
const tiltY = ref(-14);
let dragging = false;
let moved = false;
let startX = 0;
let startY = 0;
let baseX = 8;
let baseY = -14;

function onTiltStart(e: PointerEvent) {
  dragging = true;
  moved = false;
  startX = e.clientX;
  startY = e.clientY;
  baseX = tiltX.value;
  baseY = tiltY.value;
}

function onTiltMove(e: PointerEvent) {
  if (!dragging) return;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  if (Math.hypot(dx, dy) > 5) moved = true;
  tiltY.value = Math.max(-28, Math.min(24, baseY + dx * 0.2));
  tiltX.value = Math.max(-14, Math.min(18, baseX - dy * 0.16));
}

function onTiltEnd() {
  dragging = false;
}

function handleCoverClick() {
  if (moved) {
    moved = false;
    return;
  }
  if (!props.passport.claimed) {
    emit('request-claim');
    return;
  }
  toggleBook();
}

function toggleBook() {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    tiltX.value = 5;
    tiltY.value = -3;
  } else {
    tiltX.value = 8;
    tiltY.value = -14;
  }
}

function prevPage() {
  if (pageIndex.value > 0) pageIndex.value -= 1;
}

function nextPage() {
  if (pageIndex.value < bookPages.value.length - 1) pageIndex.value += 1;
}
</script>

<style scoped>
.passport-3d-section {
  padding: 14px;
  border-radius: 24px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.book-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.edition-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--ca-muted);
}

.ed-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ca-accent);
}

.toggle-open-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 11px;
  font-weight: 600;
}

.book-stage {
  position: relative;
  height: 318px;
  border-radius: 20px;
  background: radial-gradient(circle at 50% 28%, var(--ca-bg) 0%, var(--ca-surface-alt) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1200px;
  overflow: hidden;
  touch-action: none;
  cursor: grab;
}

.journal-book {
  position: relative;
  width: 190px;
  height: 266px;
  transform-style: preserve-3d;
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  filter: drop-shadow(0 22px 28px rgba(18, 20, 24, 0.26));
}

.right-page,
.front-cover {
  position: absolute;
  inset: 0;
  border-radius: 6px 16px 16px 6px;
}

/* 4 款高定皮质封皮 */
.cover-burgundy .cover-outer {
  background: linear-gradient(155deg, #682933 0%, #44171f 55%, #2e0e14 100%);
  color: #f0d9ad;
}

.cover-pine .cover-outer {
  background: linear-gradient(155deg, #34544a 0%, #233b33 55%, #172823 100%);
  color: #ead3a4;
}

.cover-parchment .cover-outer {
  background: linear-gradient(155deg, #f5eee2 0%, #e7dbc7 58%, #d8c8ae 100%);
  color: #5f4226;
}

.cover-navy .cover-outer {
  background: linear-gradient(155deg, #243750 0%, #172538 58%, #0e1724 100%);
  color: #e8d5ae;
}

.front-cover {
  transform-origin: left center;
  transform-style: preserve-3d;
  transition: transform 0.78s cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 6;
  cursor: pointer;
}

.journal-book.opened .front-cover {
  transform: rotateY(-162deg);
}

.cover-outer,
.cover-inner {
  position: absolute;
  inset: 0;
  border-radius: 6px 16px 16px 6px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
}

.cover-outer {
  padding: 11px;
  border: 1px solid rgba(240, 217, 173, 0.35);
}

.foil-sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    125deg,
    rgba(255, 255, 255, 0.14) 0%,
    rgba(255, 255, 255, 0) 38%,
    rgba(0, 0, 0, 0.14) 100%
  );
  pointer-events: none;
}

.cover-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 4px 11px 11px 4px;
  padding: 13px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
}

.frame-double_line {
  border: 1.2px solid currentColor;
  box-shadow: inset 0 0 0 3px transparent, inset 0 0 0 4px rgba(240, 217, 173, 0.35);
}

.frame-wave_crest {
  border: 1.5px dashed currentColor;
  border-radius: 10px 14px 14px 10px;
}

.frame-minimal {
  border: none;
}

.cover-top-note {
  font-family: var(--font-mono);
  font-size: 7px;
  letter-spacing: 0.12em;
  opacity: 0.85;
}

.cover-emblem-box {
  width: 78px;
  height: 78px;
  border-radius: 50%;
  border: 1px solid currentColor;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.95;
}

.emblem-svg {
  width: 66px;
  height: 66px;
}

.cover-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.1em;
}

.cover-subtitle {
  margin-top: -6px;
  font-size: 9.5px;
  opacity: 0.82;
}

.cover-divider {
  width: 48px;
  height: 1px;
  background: currentColor;
  opacity: 0.4;
}

.cover-holder {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11px;
  font-weight: 600;
}

.cover-serial {
  font-family: var(--font-mono);
  font-size: 8.2px;
  letter-spacing: 0.05em;
  opacity: 0.82;
}

/* 封底内页 */
.cover-inner {
  transform: rotateY(180deg);
  background: #f6f2e9;
  padding: 11px;
  border: 1px solid rgba(28, 28, 30, 0.1);
}

.inner-left-card {
  width: 100%;
  height: 100%;
  border-radius: 8px;
  border: 1px dashed rgba(184, 146, 83, 0.45);
  padding: 12px 9px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: center;
  color: #1c1c1e;
}

.il-kicker {
  font-family: var(--font-mono);
  font-size: 7.5px;
  color: #b89253;
  letter-spacing: 0.1em;
}

.il-quote {
  font-size: 11px;
  line-height: 1.55;
  color: #3a3a3c;
}

.il-meta {
  padding: 6px;
  border-radius: 8px;
  background: #ece6d9;
  font-size: 8.5px;
  color: #5f4226;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.il-stat {
  display: flex;
  flex-direction: column;
}

.il-stat strong {
  font-family: var(--font-mono);
  font-size: 20px;
  color: #527e6c;
}

.il-stat span {
  font-size: 9px;
  color: #6e6e73;
}

.il-note {
  font-size: 7.5px;
  color: #9a9893;
}

/* 右侧真实感扉页与贴纸页 */
.right-page {
  background: #fcfaf5;
  border: 1px solid rgba(28, 28, 30, 0.1);
  overflow: hidden;
}

.page-paper {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 10px 10px 8px;
  display: flex;
  flex-direction: column;
  color: #1c1c1e;
}

.page-head {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 7.2px;
  color: #b89253;
}

.page-title {
  margin: 2px 0 7px;
  font-size: 12.5px;
  color: #1c1c1e;
  border-bottom: 1px solid rgba(28, 28, 30, 0.08);
  padding-bottom: 4px;
}

.overview-spread {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.holder-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border-radius: 10px;
  background: #f5f2eb;
  font-size: 9px;
}

.hb-row {
  display: flex;
  justify-content: space-between;
  gap: 4px;
}

.hb-label {
  color: #6e6e73;
  flex-shrink: 0;
}

.hb-val {
  font-weight: 600;
  color: #1c1c1e;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hb-val.mono {
  font-family: var(--font-mono);
  font-size: 8.5px;
}

.hb-val.accent {
  color: #527e6c;
}

/* 首次抵达大连入境纪念戳 */
.arrival-stamp {
  align-self: flex-end;
  margin-top: 6px;
  transform: rotate(-10deg);
}

.as-ring {
  width: 96px;
  height: 60px;
  border-radius: 50%;
  border: 1.6px solid rgba(164, 62, 56, 0.72);
  box-shadow: inset 0 0 0 2px #fcfaf5, inset 0 0 0 3px rgba(164, 62, 56, 0.42);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgba(164, 62, 56, 0.85);
}

.as-top {
  font-family: var(--font-mono);
  font-size: 5.5px;
  letter-spacing: 0.06em;
}

.as-main {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.15;
}

.as-date {
  font-family: var(--font-mono);
  font-size: 7px;
}

.district-stickers-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  align-content: center;
}

.sticker-slot-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  cursor: pointer;
}

.sticker-img {
  width: 76px;
  height: 76px;
  filter: drop-shadow(0 5px 10px rgba(28, 28, 30, 0.18));
}

.stamped-date {
  font-family: var(--font-mono);
  font-size: 8px;
  color: #6e6e73;
}

.locked-circle {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 1.4px dashed rgba(184, 146, 83, 0.45);
  background: rgba(240, 237, 230, 0.65);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 4px;
}

.locked-star {
  font-size: 11px;
  color: #b89253;
}

.locked-name {
  font-size: 9px;
  font-weight: 600;
  color: #3a3a3c;
  line-height: 1.2;
}

.locked-tip {
  font-size: 7.5px;
  color: #9a9893;
}

.page-foot {
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px dashed rgba(28, 28, 30, 0.08);
  display: flex;
  justify-content: space-between;
  font-size: 7.2px;
  color: #9a9893;
}

.paper-thickness {
  position: absolute;
  top: 4px;
  bottom: 4px;
  right: -5px;
  width: 5px;
  background: repeating-linear-gradient(180deg, #ede8de 0 2px, #dcd5c8 2px 3px);
  border-radius: 0 3px 3px 0;
}

.page-nav-bar {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-arrow {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 14px;
  font-weight: 700;
}

.nav-arrow:disabled {
  opacity: 0.35;
}

.page-dots {
  flex: 1;
  display: flex;
  gap: 5px;
}

.pdot {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--ca-bg);
  color: var(--ca-muted);
  font-size: 11px;
}

.pdot.active {
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-weight: 600;
}

.book-hint {
  margin-top: 10px;
  text-align: center;
  font-size: 11px;
  color: var(--ca-muted);
}
</style>
