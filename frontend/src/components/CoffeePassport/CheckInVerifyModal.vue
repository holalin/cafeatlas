<template>
  <Transition name="fade">
    <div v-if="visible && shop" class="verify-backdrop" @click.self="emit('close')">
      <section class="verify-sheet" role="dialog" aria-modal="true" aria-label="到店真实消费核验">
        <div class="vs-handle" />

        <header class="vs-head">
          <div>
            <div class="vs-kicker">REAL CONSUMPTION CHECK-IN</div>
            <h2 class="vs-title editorial-title">点亮「{{ shop.short_name }}」护照贴纸</h2>
          </div>
          <button type="button" class="vs-close" aria-label="关闭" @click="emit('close')">✕</button>
        </header>

        <!-- 1. 200 米地理围栏状态条（含演示模式模拟开关） -->
        <div class="geo-bar" :class="{ ok: inRange }">
          <div class="gb-left">
            <span class="gb-icon">{{ inRange ? '✓' : '📍' }}</span>
            <div>
              <div class="gb-title">
                {{
                  inRange
                    ? demoBypassRange && (shop.distance_m ?? 9999) > 200
                      ? '已开启演示到店（模拟位于门店 68m 内）'
                      : `已进入门店 200m 围栏（距你 ${formatDistance(shop.distance_m)}）`
                    : `当前距门店 ${formatDistance(shop.distance_m)}，需到店 200m 内核验`
                }}
              </div>
              <div class="gb-sub">
                定位防代打 + 消费凭证核验，确保每枚贴纸真实可信
              </div>
            </div>
          </div>

          <button
            v-if="(shop.distance_m ?? 9999) > 200"
            type="button"
            class="demo-range-btn"
            :class="{ active: demoBypassRange }"
            @click="demoBypassRange = !demoBypassRange"
          >
            {{ demoBypassRange ? '已模拟到店' : '演示模拟到店' }}
          </button>
        </div>

        <!-- 2. 三种真实消费核验方式切换 -->
        <div class="mode-tabs" role="tablist">
          <button
            type="button"
            class="mode-tab"
            :class="{ active: mode === 'receipt_ai' }"
            @click="mode = 'receipt_ai'"
          >
            <span class="mt-title">🧾 拍小票 AI</span>
            <span class="mt-sub">自动识饮品</span>
          </button>
          <button
            type="button"
            class="mode-tab"
            :class="{ active: mode === 'cup_photo' }"
            @click="mode = 'cup_photo'"
          >
            <span class="mt-title">☕ 现拍咖啡</span>
            <span class="mt-sub">无小票小店</span>
          </button>
          <button
            type="button"
            class="mode-tab gold"
            :class="{ active: mode === 'merchant_code' }"
            @click="mode = 'merchant_code'"
          >
            <span class="mt-title">✦ 吧台动态码</span>
            <span class="mt-sub">实店金标</span>
          </button>
        </div>

        <!-- 模式 1：拍小票 / 支付凭证（轻量视觉模型 AI 核验） -->
        <div v-if="mode === 'receipt_ai'" class="mode-panel">
          <div class="upload-card">
            <div v-if="previewPhoto" class="photo-preview">
              <img :src="previewPhoto" alt="消费凭证预览" class="pp-img" />
              <div v-if="aiScanning" class="scan-overlay">
                <div class="scan-line" />
                <span>视觉模型核验小票店名、时间与饮品中…</span>
              </div>
              <div v-else-if="aiVerifiedText" class="scan-badge">✓ {{ aiVerifiedText }}</div>
            </div>

            <div class="upload-actions">
              <label class="u-btn outline">
                <span>📷 拍摄 / 上传小票或支付截图</span>
                <input type="file" accept="image/*" class="hidden-file" @change="onReceiptFileChange" />
              </label>
              <button
                type="button"
                class="u-btn soft"
                :disabled="aiScanning"
                @click="triggerDemoReceiptScan"
              >
                ✦ 模拟小票体验 AI 识别
              </button>
            </div>
          </div>

          <div class="drink-select-box">
            <label class="ds-label">本次品尝饮品（AI 识别后可微调）</label>
            <select v-model="selectedDrink" class="ds-select">
              <option v-for="d in shopDrinks" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>

          <button
            type="button"
            class="submit-btn"
            :disabled="!inRange || aiScanning || !aiVerifiedText"
            @click="submitReceiptOrCup('receipt_ai')"
          >
            {{
              !inRange
                ? '请先到店（或点右上角「演示模拟到店」）'
                : !aiVerifiedText
                  ? '请先上传或模拟小票进行 AI 核验'
                  : '✦ 确认核验并贴入咖啡护照'
            }}
          </button>
          <p class="mode-foot-note">
            云端轻量视觉模型（约 ¥0.002/次）仅核验店名、当天日期与饮品，不留存敏感隐私
          </p>
        </div>

        <!-- 模式 2：现拍咖啡杯（适配不打小票的独立小店） -->
        <div v-else-if="mode === 'cup_photo'" class="mode-panel">
          <div class="upload-card">
            <div v-if="cupPhoto" class="photo-preview">
              <img :src="cupPhoto" alt="现拍咖啡纪念图" class="pp-img" />
              <div class="scan-badge">📷 已拍摄现场咖啡 · 将作为护照纪念照保存</div>
            </div>

            <div class="upload-actions">
              <label class="u-btn outline">
                <span>📷 现拍桌面咖啡杯（调用相机）</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  class="hidden-file"
                  @change="onCupFileChange"
                />
              </label>
              <button type="button" class="u-btn soft" @click="useDemoCupPhoto">
                ☕ 使用实拍咖啡演示图
              </button>
            </div>
          </div>

          <div class="drink-select-box">
            <label class="ds-label">你喝的是哪一款？</label>
            <select v-model="selectedDrink" class="ds-select">
              <option v-for="d in shopDrinks" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>

          <input
            v-model.trim="tastingNote"
            type="text"
            class="note-input"
            maxlength="40"
            placeholder="写一句今天的风味手记（选填，如：茉莉花香很清透）"
          />

          <button
            type="button"
            class="submit-btn"
            :disabled="!inRange || !cupPhoto"
            @click="submitReceiptOrCup('cup_photo')"
          >
            {{
              !inRange
                ? '请先到店（或点右上角「演示模拟到店」）'
                : !cupPhoto
                  ? '请先拍摄当前桌面咖啡照片'
                  : '✦ 完成核验 · 贴入护照并保存咖啡照'
            }}
          </button>
        </div>

        <!-- 模式 3：商家 60 秒动态盖章码（预留合作店能力 -> 实店金标认证贴纸） -->
        <div v-else class="mode-panel">
          <div class="gold-perk-card">
            <div class="gp-head">
              <span class="gp-badge">✦ 实店金标认证</span>
              <span class="gp-exp">经验 +120</span>
            </div>
            <p class="gp-desc">
              在合作精品店点单后，向咖啡师出示护照即可获取 60 秒一次性动态码，核销后获得带烫金丝带的「实店金标贴纸」并自动记录饮品。
            </p>
          </div>

          <div v-if="activeShopStampCode" class="auto-code-tip" @click="fillDetectedCode">
            <div>
              <div class="act-title">检测到商家工作台刚生成的有效码：{{ activeShopStampCode.code }}</div>
              <div class="act-sub">
                绑定饮品：{{ activeShopStampCode.drink_name }} · 点击一键填入测试
              </div>
            </div>
            <span class="act-btn">填入</span>
          </div>

          <div class="code-input-box">
            <label class="ds-label">输入吧台 60 秒动态盖章码</label>
            <input
              v-model.trim="stampCodeInput"
              type="text"
              class="code-input"
              maxlength="10"
              placeholder="如：DL-4829"
              @keyup.enter="submitMerchantCode"
            />
            <p v-if="codeError" class="code-err">{{ codeError }}</p>
          </div>

          <button
            type="button"
            class="submit-btn gold-btn"
            :disabled="!stampCodeInput"
            @click="submitMerchantCode"
          >
            ✦ 核销动态码 · 签发实店金标贴纸
          </button>

          <p class="mode-foot-note">
            演示提示：可切换至「我的 → 商家工作台」为本店生成 60 秒动态盖章码后回来核销
          </p>
        </div>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { formatDistance } from '@/data/mockShops';
import {
  recordVerifiedCheckIn,
  useAppStore,
  verifyMerchantStampCode,
} from '@/stores/appStore';
import type { CheckInVerifyMethod, ShopDetail } from '@/types/cafe';

const props = defineProps<{
  visible: boolean;
  shop: ShopDetail | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'verified'): void;
}>();

const { state } = useAppStore();

const mode = ref<CheckInVerifyMethod>('receipt_ai');
const demoBypassRange = ref(false);
const selectedDrink = ref('');
const tastingNote = ref('');
const previewPhoto = ref('');
const cupPhoto = ref('');
const aiScanning = ref(false);
const aiVerifiedText = ref('');
const stampCodeInput = ref('');
const codeError = ref('');

const shopDrinks = computed<string[]>(() => {
  if (!props.shop) return ['招牌单品手冲'];
  const list: string[] = [];
  for (const cat of props.shop.menu.categories) {
    for (const item of cat.items) {
      if (item.is_available !== false) {
        list.push(item.name);
      }
    }
  }
  return list.length > 0 ? list : ['招牌单品手冲'];
});

const inRange = computed(() => {
  if (!props.shop) return false;
  return (props.shop.distance_m ?? 9999) <= 200 || demoBypassRange.value;
});

const activeShopStampCode = computed(() => {
  if (!props.shop) return null;
  const now = Date.now();
  return (
    state.merchantStampCodes.find(
      (c) => c.shop_id === props.shop?.id && !c.used && c.expires_at > now
    ) ?? null
  );
});

watch(
  () => [props.visible, props.shop?.id],
  () => {
    if (props.visible && props.shop) {
      selectedDrink.value = shopDrinks.value[0] || '招牌单品手冲';
      tastingNote.value = '';
      previewPhoto.value = '';
      cupPhoto.value = '';
      aiScanning.value = false;
      aiVerifiedText.value = '';
      stampCodeInput.value = '';
      codeError.value = '';
      demoBypassRange.value = (props.shop.distance_m ?? 9999) <= 200;
    }
  }
);

function buildDemoReceiptSvg(shopName: string, drinkName: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="210" viewBox="0 0 360 210">
    <rect width="360" height="210" fill="#F4F0E8"/>
    <rect x="64" y="14" width="232" height="182" rx="8" fill="#FFFFFF" stroke="#DED6C8"/>
    <text x="180" y="44" text-anchor="middle" font-size="13" font-weight="700" fill="#1C1C1E">${shopName}</text>
    <text x="180" y="62" text-anchor="middle" font-size="9" fill="#6E6E73">DALIAN SPECIALTY COFFEE · RECEIPT</text>
    <line x1="82" y1="74" x2="278" y2="74" stroke="#E5DED0" stroke-dasharray="4 3"/>
    <text x="84" y="98" font-size="11" fill="#1C1C1E">1x ${drinkName}</text>
    <text x="274" y="98" text-anchor="end" font-size="11" font-weight="700" fill="#1C1C1E">¥38.00</text>
    <text x="84" y="122" font-size="9.5" fill="#6E6E73">DATE: ${today} · PAID WECHAT</text>
    <line x1="82" y1="138" x2="278" y2="138" stroke="#E5DED0" stroke-dasharray="4 3"/>
    <text x="180" y="164" text-anchor="middle" font-size="10" font-weight="700" fill="#527E6C">✓ CAFEATLAS AI VERIFIED RECEIPT</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildDemoCupSvg(shopName: string, drinkName: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="210" viewBox="0 0 360 210">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E7DDD0"/>
        <stop offset="100%" stop-color="#D4C4AE"/>
      </linearGradient>
    </defs>
    <rect width="360" height="210" fill="url(#bg)"/>
    <ellipse cx="180" cy="148" rx="76" ry="20" fill="#FCF9F3" opacity="0.9"/>
    <circle cx="180" cy="112" r="46" fill="#FFFFFF" stroke="#C8B69E" stroke-width="4"/>
    <circle cx="180" cy="112" r="36" fill="#6F4B32"/>
    <path d="M164 106 C174 92, 186 92, 196 106 C186 122, 174 122, 164 106 Z" fill="#F3E5D0" opacity="0.88"/>
    <text x="180" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#3B2B22">${shopName} · ${drinkName}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function runSimulatedVlmScan() {
  if (!props.shop) return;
  aiScanning.value = true;
  aiVerifiedText.value = '';
  const picked = shopDrinks.value[0] || '招牌单品手冲';
  window.setTimeout(() => {
    aiScanning.value = false;
    selectedDrink.value = picked;
    aiVerifiedText.value = `核验通过：店名匹配 · 识别饮品「${picked}」`;
  }, 820);
}

function onReceiptFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      previewPhoto.value = reader.result;
      runSimulatedVlmScan();
    }
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function triggerDemoReceiptScan() {
  if (!props.shop) return;
  previewPhoto.value = buildDemoReceiptSvg(props.shop.short_name, shopDrinks.value[0] || '单品手冲');
  runSimulatedVlmScan();
}

function onCupFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      cupPhoto.value = reader.result;
    }
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function useDemoCupPhoto() {
  if (!props.shop) return;
  cupPhoto.value = buildDemoCupSvg(props.shop.short_name, selectedDrink.value);
}

function fillDetectedCode() {
  if (activeShopStampCode.value) {
    stampCodeInput.value = activeShopStampCode.value.code;
    codeError.value = '';
  }
}

function submitReceiptOrCup(method: 'receipt_ai' | 'cup_photo') {
  if (!props.shop || !inRange.value) return;
  const ok = recordVerifiedCheckIn({
    shopId: props.shop.id,
    drinkName: selectedDrink.value,
    verifyMethod: method,
    photoUrl: method === 'cup_photo' ? cupPhoto.value : previewPhoto.value,
    note: tastingNote.value || undefined,
  });
  if (ok) {
    emit('verified');
    emit('close');
  }
}

function submitMerchantCode() {
  if (!props.shop || !stampCodeInput.value.trim()) return;
  const res = verifyMerchantStampCode(props.shop.id, stampCodeInput.value);
  if (!res.success) {
    codeError.value = res.message;
    return;
  }
  codeError.value = '';
  emit('verified');
  emit('close');
}
</script>

<style scoped>
.verify-backdrop {
  position: fixed;
  inset: 0;
  z-index: 95;
  background: rgba(18, 20, 24, 0.52);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.verify-sheet {
  width: 100%;
  max-width: 440px;
  max-height: 88vh;
  overflow-y: auto;
  border-radius: 26px 26px 0 0;
  background: var(--ca-surface);
  border-top: 1px solid var(--ca-border);
  padding: 10px 16px calc(18px + var(--sab));
  box-shadow: var(--ca-shadow-lg);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.vs-handle {
  width: 38px;
  height: 4px;
  border-radius: 999px;
  background: var(--ca-border-strong);
  margin: 0 auto 2px;
}

.vs-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.vs-kicker {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.12em;
  color: var(--ca-accent);
  font-weight: 700;
}

.vs-title {
  margin: 2px 0 0;
  font-size: 17px;
  color: var(--ca-espresso);
}

.vs-close {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  flex-shrink: 0;
}

.geo-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 16px;
  background: var(--ca-bg);
  border: 1px solid rgba(184, 146, 83, 0.35);
}

.geo-bar.ok {
  background: var(--ca-sage-soft);
  border-color: rgba(82, 126, 108, 0.38);
}

.gb-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.gb-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ca-surface);
  color: var(--ca-sage);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.gb-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.gb-sub {
  margin-top: 1px;
  font-size: 10px;
  color: var(--ca-muted);
}

.demo-range-btn {
  flex-shrink: 0;
  padding: 5px 9px;
  border-radius: 999px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border-strong);
  color: var(--ca-espresso);
  font-size: 10px;
  font-weight: 700;
}

.demo-range-btn.active {
  background: var(--ca-sage);
  border-color: transparent;
  color: #ffffff;
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
}

.mode-tab {
  padding: 9px 6px;
  border-radius: 14px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.mode-tab.active {
  background: var(--ca-espresso);
  border-color: transparent;
}

.mode-tab.gold.active {
  background: linear-gradient(135deg, #c69a4b, #9c7432);
}

.mt-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.mt-sub {
  font-size: 9.5px;
  color: var(--ca-muted);
}

.mode-tab.active .mt-title,
.mode-tab.active .mt-sub {
  color: #fcfaf5;
}

.mode-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.upload-card {
  padding: 12px;
  border-radius: 18px;
  background: var(--ca-bg);
  border: 1px dashed var(--ca-border-strong);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.photo-preview {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
}

.pp-img {
  width: 100%;
  max-height: 164px;
  object-fit: cover;
  display: block;
}

.scan-overlay {
  position: absolute;
  inset: 0;
  background: rgba(28, 28, 30, 0.56);
  color: #fcfaf5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  font-weight: 600;
  padding: 12px;
  text-align: center;
}

.scan-line {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  background: #f0d9ad;
  box-shadow: 0 0 10px #f0d9ad;
  animation: scanMove 1.1s ease-in-out infinite alternate;
}

@keyframes scanMove {
  from {
    top: 12%;
  }
  to {
    top: 86%;
  }
}

.scan-badge {
  padding: 6px 10px;
  background: var(--ca-sage-soft);
  color: var(--ca-sage);
  font-size: 11px;
  font-weight: 700;
}

.upload-actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 7px;
}

.u-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.u-btn.outline {
  background: var(--ca-surface);
  color: var(--ca-espresso);
  border: 1px solid var(--ca-border-strong);
}

.u-btn.soft {
  background: var(--ca-gold-soft);
  color: var(--ca-espresso);
  border: 1px solid rgba(184, 146, 83, 0.32);
}

.hidden-file {
  display: none;
}

.drink-select-box,
.code-input-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ds-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--ca-muted);
}

.ds-select,
.note-input,
.code-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 13px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border-strong);
  color: var(--ca-espresso);
  font-size: 13px;
  outline: none;
}

.code-input {
  font-family: var(--font-mono);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-align: center;
  text-transform: uppercase;
}

.code-err {
  margin: 0;
  font-size: 11px;
  color: #b5453d;
  font-weight: 600;
}

.gold-perk-card {
  padding: 12px 13px;
  border-radius: 16px;
  background: var(--ca-gold-soft);
  border: 1px solid rgba(184, 146, 83, 0.35);
}

.gp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
}

.gp-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-accent);
}

.gp-exp {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--ca-espresso);
  font-weight: 700;
}

.gp-desc {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--ca-espresso-soft);
}

.auto-code-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--ca-sage-soft);
  border: 1px solid rgba(82, 126, 108, 0.4);
  cursor: pointer;
}

.act-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ca-sage);
}

.act-sub {
  margin-top: 2px;
  font-size: 10px;
  color: var(--ca-espresso-soft);
}

.act-btn {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--ca-sage);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
}

.submit-btn {
  width: 100%;
  padding: 13px 16px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 13.5px;
  font-weight: 700;
}

.submit-btn.gold-btn {
  background: linear-gradient(135deg, #c69a4b, #9c7432);
  color: #ffffff;
}

.submit-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.mode-foot-note {
  margin: -2px 0 0;
  text-align: center;
  font-size: 10px;
  color: var(--ca-muted-light);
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
