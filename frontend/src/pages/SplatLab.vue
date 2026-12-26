<template>
  <main
    class="lab-page"
    :class="{ dragging: isDragging }"
    @dragover.prevent="isDragging = true"
    @dragleave.prevent="isDragging = false"
    @drop.prevent="handleDrop"
  >
    <!-- 100% 全屏 3DGS 渲染画布 -->
    <div ref="canvasHost" class="lab-canvas" />

    <!-- 顶部极简验片工具栏 -->
    <header class="lab-topbar safe-top">
      <div class="tb-left">
        <span class="lab-brand editorial-title">✦ 咖星图 · 3DGS 质检验片台</span>
        <span v-if="statsText" class="lab-stats">{{ statsText }}</span>
      </div>

      <div class="tb-actions">
        <template v-if="hasLoadedFile">
          <button type="button" class="tb-btn" @click="cycleBg">
            底色：{{ bgOptions[bgIndex].label }}
          </button>
          <button type="button" class="tb-btn" @click="handleFlipY">↕ 翻转</button>
          <button type="button" class="tb-btn" @click="handleRecenter">⌖ 起点</button>
        </template>

        <label class="tb-btn primary">
          导入 3D 实拍 (.spz/.sog/.ply)
          <input
            type="file"
            accept=".sog,.spz,.ply,.splat,.ksplat"
            class="hidden-file"
            @change="handleFileInput"
          />
        </label>
      </div>
    </header>

    <!-- 尚未导入时的居中极简拖拽引导卡 -->
    <section v-if="!hasLoadedFile && !isLoading" class="drop-hero">
      <div class="dh-card">
        <div class="dh-kicker">CAFEATLAS 3DGS QUALITY LAB</div>
        <h1 class="dh-title editorial-title">拖入客厅或咖啡馆 3DGS 文件验片</h1>
        <p class="dh-desc">
          支持 <code>.sog</code> / <code>.spz</code> / <code>.ply</code> / <code>.splat</code>，纯本地浏览器解码（不上传任何隐私），专门用于检查雾云、清晰度、水平度与室内漫步手感。
        </p>

        <div class="dh-btns">
          <label class="dh-primary-btn">
            ✦ 选择本地 3D 文件导入（或直接拖入窗口）
            <input
              type="file"
              accept=".sog,.spz,.ply,.splat,.ksplat"
              class="hidden-file"
              @change="handleFileInput"
            />
          </label>
        </div>

        <div class="dh-tips">
          <span>单指 / 左键：360° 环视</span>
          <span>·</span>
          <span>双指 / 滚轮：缩放平移</span>
          <span>·</span>
          <span>WASD / 右下角摇杆：室内走动</span>
        </div>
      </div>
    </section>

    <!-- 加载进度条 -->
    <div v-if="isLoading" class="loading-mask">
      <div class="lm-box">
        <div class="lm-title editorial-title">正在解码 3DGS 高斯点云</div>
        <div class="lm-bar"><div class="lm-fill" :style="{ width: `${loadingPct}%` }" /></div>
        <div class="lm-sub">{{ loadingLabel }}</div>
      </div>
    </div>

    <!-- 拖拽悬停提示 -->
    <div v-if="isDragging" class="drag-overlay">
      <div class="do-inner editorial-title">松开鼠标即可导入验片</div>
    </div>

    <!-- 右下角室内漫步走动垫 -->
    <div v-if="hasLoadedFile" class="walk-pad" aria-label="室内漫步走动">
      <div class="wp-label">漫步走动 / WASD</div>
      <div class="wp-grid">
        <span />
        <button
          type="button"
          class="wp-btn"
          @pointerdown.prevent="startWalk(1, 0)"
          @pointerup="stopWalk"
          @pointerleave="stopWalk"
          @pointercancel="stopWalk"
        >
          ↑
        </button>
        <span />
        <button
          type="button"
          class="wp-btn"
          @pointerdown.prevent="startWalk(0, -1)"
          @pointerup="stopWalk"
          @pointerleave="stopWalk"
          @pointercancel="stopWalk"
        >
          ←
        </button>
        <button type="button" class="wp-btn center" @click="handleRecenter">⌖</button>
        <button
          type="button"
          class="wp-btn"
          @pointerdown.prevent="startWalk(0, 1)"
          @pointerup="stopWalk"
          @pointerleave="stopWalk"
          @pointercancel="stopWalk"
        >
          →
        </button>
        <span />
        <button
          type="button"
          class="wp-btn"
          @pointerdown.prevent="startWalk(-1, 0)"
          @pointerup="stopWalk"
          @pointerleave="stopWalk"
          @pointercancel="stopWalk"
        >
          ↓
        </button>
        <span />
      </div>
    </div>

    <Transition name="fade">
      <div v-if="toastText" class="lab-toast">{{ toastText }}</div>
    </Transition>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { createCafeViewer, type CafeViewerController } from '@/components/SplatViewer/cafeViewer';

const canvasHost = ref<HTMLElement | null>(null);
const hasLoadedFile = ref(false);
const isLoading = ref(false);
const isDragging = ref(false);
const loadingPct = ref(0);
const loadingLabel = ref('');
const statsText = ref('');
const toastText = ref('');

const bgOptions = [
  { label: '深炭(查白雾)', hex: 0x14110f },
  { label: '中灰(均衡)', hex: 0x6b6a67 },
  { label: '浅米(查黑点)', hex: 0xf4f0e8 },
];
const bgIndex = ref(0);

let viewer: CafeViewerController | null = null;
let toastTimer: number | null = null;
let walkRaf = 0;
let walkDir: [number, number] = [0, 0];

function notify(msg: string) {
  toastText.value = msg;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastText.value = '';
  }, 2800);
}

function initViewer() {
  if (!canvasHost.value) return;
  viewer = createCafeViewer({
    container: canvasHost.value,
    bounds: {
      initialPos: [0, 0, 0.05],
      target: [0, 0, -1.6],
      maxDistance: 25,
      presets: [],
    },
    hotspots: [],
    initialStyle: 'warm_oak',
    splatUrl: '',
    callbacks: {
      onLoadProgress: (pct, label) => {
        loadingPct.value = pct;
        loadingLabel.value = label;
        isLoading.value = pct > 0 && pct < 100;
      },
      onModeChange: (mode, label) => {
        if (mode === 'splat') {
          hasLoadedFile.value = true;
          statsText.value = label;
        }
      },
      onLoaded: (info) => {
        if (info.mode === 'splat') {
          hasLoadedFile.value = true;
          isLoading.value = false;
          const mb = (info.sizeKb / 1024).toFixed(2);
          statsText.value = `${statsText.value} · ${mb} MB · ${info.elapsedMs}ms`;
        }
      },
      onError: (msg) => {
        isLoading.value = false;
        notify(msg);
      },
    },
  });
  // 纯净验片模式默认先用深色画布，等待用户导入实拍文件
  viewer.setBackgroundColor(bgOptions[0].hex);
}

async function importFile(file: File) {
  if (!viewer) return;
  isLoading.value = true;
  loadingPct.value = 18;
  loadingLabel.value = `正在读取 ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)...`;
  await viewer.loadLocalSplatFile(file);
  viewer.setBackgroundColor(bgOptions[bgIndex.value].hex);
  notify(`✓ 导入成功：${file.name}`);
}

async function handleFileInput(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  await importFile(file);
  input.value = '';
}

async function handleDrop(e: DragEvent) {
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  await importFile(file);
}

function cycleBg() {
  bgIndex.value = (bgIndex.value + 1) % bgOptions.length;
  viewer?.setBackgroundColor(bgOptions[bgIndex.value].hex);
}

function handleFlipY() {
  const flipped = viewer?.toggleFlipY();
  notify(flipped ? '已切换：Y 轴翻转' : '已切换：标准正向');
}

function handleRecenter() {
  viewer?.recenterSplat();
  notify('已回到室内起点视角');
}

function tickWalk() {
  if (walkDir[0] === 0 && walkDir[1] === 0) {
    walkRaf = 0;
    return;
  }
  viewer?.walkMove(walkDir[0] * 0.055, walkDir[1] * 0.055);
  walkRaf = window.requestAnimationFrame(tickWalk);
}

function startWalk(forward: number, right: number) {
  walkDir = [forward, right];
  if (!walkRaf) walkRaf = window.requestAnimationFrame(tickWalk);
}

function stopWalk() {
  walkDir = [0, 0];
  if (walkRaf) {
    window.cancelAnimationFrame(walkRaf);
    walkRaf = 0;
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (!hasLoadedFile.value) return;
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') viewer?.walkMove(0.16, 0);
  else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') viewer?.walkMove(-0.16, 0);
  else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') viewer?.walkMove(0, -0.16);
  else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') viewer?.walkMove(0, 0.16);
}

onMounted(() => {
  initViewer();
  window.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  stopWalk();
  window.removeEventListener('keydown', onKeyDown);
  if (toastTimer) window.clearTimeout(toastTimer);
  viewer?.dispose();
  viewer = null;
});
</script>

<style scoped>
.lab-page {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #14110f;
}

.lab-canvas {
  width: 100%;
  height: 100%;
  touch-action: none;
}

.lab-topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 25;
  padding: calc(var(--sat) + 12px) 14px 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}

.tb-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.lab-brand {
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(20, 17, 15, 0.78);
  border: 1px solid rgba(255, 248, 236, 0.14);
  backdrop-filter: blur(12px);
  color: #f6efe3;
  font-size: 12px;
  font-weight: 700;
}

.lab-stats {
  padding: 6px 11px;
  border-radius: 999px;
  background: rgba(82, 126, 108, 0.85);
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
}

.tb-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  pointer-events: auto;
}

.tb-btn {
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(20, 17, 15, 0.78);
  border: 1px solid rgba(255, 248, 236, 0.2);
  backdrop-filter: blur(12px);
  color: #f6efe3;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.tb-btn.primary {
  background: linear-gradient(135deg, #d8b578, #b58946);
  color: #1c1815;
  border-color: transparent;
  font-weight: 700;
}

.hidden-file {
  display: none;
}

.drop-hero {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: radial-gradient(circle at 50% 35%, rgba(44, 37, 32, 0.86), rgba(16, 14, 12, 0.96));
}

.dh-card {
  width: 100%;
  max-width: 440px;
  padding: 26px 22px;
  border-radius: 26px;
  background: rgba(247, 245, 240, 0.96);
  color: #1c1c1e;
  text-align: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.42);
}

.dh-kicker {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #b89253;
  font-weight: 700;
}

.dh-title {
  margin: 8px 0 8px;
  font-size: 20px;
  color: #1c1c1e;
}

.dh-desc {
  margin: 0 0 18px;
  font-size: 12.5px;
  line-height: 1.65;
  color: #6e6e73;
}

.dh-desc code {
  padding: 1px 5px;
  border-radius: 5px;
  background: #ebe6dc;
  color: #1c1c1e;
  font-family: var(--font-mono);
  font-size: 11px;
}

.dh-btns {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.dh-primary-btn {
  display: block;
  width: 100%;
  padding: 13px 16px;
  border-radius: 999px;
  background: #1c1c1e;
  color: #fcfaf5;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.dh-ghost-btn {
  width: 100%;
  padding: 10px 14px;
  border-radius: 999px;
  background: #ece7dd;
  color: #3a3a3c;
  font-size: 12px;
  font-weight: 600;
}

.dh-tips {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  font-size: 11px;
  color: #8e8c87;
}

.loading-mask {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(16, 14, 12, 0.72);
  backdrop-filter: blur(8px);
}

.lm-box {
  width: min(300px, 84vw);
  padding: 18px;
  border-radius: 20px;
  background: #fcfaf5;
  text-align: center;
  color: #1c1c1e;
}

.lm-title {
  font-size: 15px;
  font-weight: 700;
}

.lm-bar {
  margin: 12px 0 8px;
  height: 6px;
  border-radius: 999px;
  background: #e8e2d7;
  overflow: hidden;
}

.lm-fill {
  height: 100%;
  background: linear-gradient(90deg, #527e6c, #b89253);
  transition: width 0.2s ease;
}

.lm-sub {
  font-size: 11px;
  color: #6e6e73;
}

.drag-overlay {
  position: absolute;
  inset: 14px;
  z-index: 40;
  border-radius: 24px;
  border: 2.5px dashed #d8b578;
  background: rgba(20, 17, 15, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.do-inner {
  font-size: 20px;
  color: #f6efe3;
}

.walk-pad {
  position: absolute;
  right: 16px;
  bottom: calc(var(--sab) + 22px);
  z-index: 25;
  padding: 9px;
  border-radius: 18px;
  background: rgba(20, 17, 15, 0.68);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 248, 236, 0.16);
  user-select: none;
  touch-action: none;
}

.wp-label {
  text-align: center;
  font-size: 9px;
  color: #e6caa0;
  margin-bottom: 5px;
  font-weight: 600;
}

.wp-grid {
  display: grid;
  grid-template-columns: repeat(3, 34px);
  grid-template-rows: repeat(3, 34px);
  gap: 4px;
}

.wp-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 250, 242, 0.14);
  color: #fcfaf5;
  border: 1px solid rgba(255, 250, 242, 0.18);
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wp-btn:active {
  background: #d8b578;
  color: #1c1c1e;
}

.wp-btn.center {
  color: #e6caa0;
}

.lab-toast {
  position: absolute;
  bottom: calc(var(--sab) + 26px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 35;
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(20, 17, 15, 0.9);
  color: #fcfaf5;
  font-size: 12px;
  white-space: nowrap;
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
