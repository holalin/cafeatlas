<template>
  <Transition name="fade">
    <div v-if="uiState.locationModalVisible" class="loc-backdrop" @click.self="closeLocationModal">
      <div class="loc-sheet">
        <div class="loc-brand-row">
          <span class="loc-dot">✦</span>
          <span class="loc-app-name">咖星图</span>
          <span class="loc-req-text">申请获取你的地理位置</span>
        </div>

        <h3 class="loc-title editorial-title">开启定位 · 解锁大连咖啡地图与护照</h3>
        <p class="loc-reason">{{ uiState.locationReason }}</p>

        <div class="loc-benefits">
          <div class="lb-item">📍 精准测算你与附近每一家大连独立咖啡馆的距离</div>
          <div class="lb-item">📘 核验当前是否身处大连，签发专属「大连咖啡护照」与抵达时间</div>
        </div>

        <div v-if="errorMsg" class="loc-error">{{ errorMsg }}</div>

        <button
          type="button"
          class="loc-primary-btn"
          :disabled="locating"
          @click="handleAllowRealGps"
        >
          {{ locating ? '正在获取 GPS 定位...' : '允许使用当前位置（GPS 核验）' }}
        </button>

        <!-- 局域网 HTTP 或异地体验时的演示定位区（方便测试大连围栏签发流程） -->
        <div class="sim-box">
          <div class="sim-head">异地或局域网测试？可一键模拟身处大连体验：</div>
          <div class="sim-chips">
            <button
              v-for="dist in quickSimDistricts"
              :key="dist"
              type="button"
              class="sim-chip"
              @click="handleSimulate(dist)"
            >
              定位至大连·{{ dist }}
            </button>
          </div>
        </div>

        <button type="button" class="loc-cancel-btn" @click="closeLocationModal">
          暂不授权（先随便看看）
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  authorizeRealLocation,
  closeLocationModal,
  simulateDalianLocation,
  useAppStore,
} from '@/stores/appStore';
import type { ConcreteDalianDistrict } from '@/types/cafe';

const { uiState } = useAppStore();

const locating = ref(false);
const errorMsg = ref('');

const quickSimDistricts: ConcreteDalianDistrict[] = ['中山区', '沙河口区', '西岗区', '高新园区'];

watch(
  () => uiState.locationModalVisible,
  (open) => {
    if (open) errorMsg.value = '';
  }
);

async function handleAllowRealGps() {
  locating.value = true;
  errorMsg.value = '';
  try {
    await authorizeRealLocation();
  } catch (err) {
    errorMsg.value =
      err instanceof Error ? err.message : '定位失败，可在下方选择模拟定位至大连体验';
  } finally {
    locating.value = false;
  }
}

function handleSimulate(district: ConcreteDalianDistrict) {
  simulateDalianLocation(district);
}
</script>

<style scoped>
.loc-backdrop {
  position: fixed;
  inset: 0;
  z-index: 92;
  background: rgba(18, 20, 24, 0.52);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.loc-sheet {
  width: 100%;
  max-width: 480px;
  border-top-left-radius: 26px;
  border-top-right-radius: 26px;
  background: var(--ca-surface);
  color: var(--ca-espresso);
  padding: 20px 18px calc(var(--sab) + 20px);
  display: flex;
  flex-direction: column;
  gap: 11px;
  box-shadow: var(--ca-shadow-lg);
}

.loc-brand-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.loc-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--ca-sage-soft);
  color: var(--ca-sage);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
}

.loc-app-name {
  font-weight: 700;
}

.loc-req-text {
  color: var(--ca-muted);
}

.loc-title {
  margin: 2px 0 0;
  font-size: 18px;
}

.loc-reason {
  margin: 0;
  font-size: 12px;
  color: var(--ca-muted);
  line-height: 1.5;
}

.loc-benefits {
  padding: 11px 12px;
  border-radius: 14px;
  background: var(--ca-bg);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ca-espresso-soft);
}

.loc-error {
  padding: 9px 11px;
  border-radius: 12px;
  background: rgba(184, 93, 67, 0.12);
  color: #b85d43;
  font-size: 11.5px;
  line-height: 1.45;
}

.loc-primary-btn {
  padding: 13px;
  border-radius: 999px;
  background: var(--ca-sage);
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
}

.loc-primary-btn:disabled {
  opacity: 0.65;
}

.sim-box {
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--ca-bg);
  border: 1px dashed var(--ca-border-strong);
}

.sim-head {
  font-size: 10.5px;
  color: var(--ca-muted);
  margin-bottom: 7px;
}

.sim-chips {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}

.sim-chip {
  padding: 7px 8px;
  border-radius: 10px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-size: 11px;
  font-weight: 600;
}

.loc-cancel-btn {
  padding: 8px;
  font-size: 12px;
  color: var(--ca-muted);
  text-align: center;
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
