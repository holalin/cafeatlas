<template>
  <div class="splat-viewer-root">
    <!-- WebGL 3D 渲染画布容器 -->
    <div ref="canvasHost" class="canvas-host" />

    <!-- 2D DOM 金色悬浮交互锚点层（导入本地实拍文件时在非编辑态自动隐藏模拟门店锚点） -->
    <HotspotLayer
      v-if="renderMode === 'builtin' || editorMode"
      :items="projectedHotspots"
      :active-id="activeHotspotId"
      :editor-mode="editorMode"
      @select="handleSelectHotspot"
    />

    <!-- 顶部状态与本地 .sog/.spz/.ply 导入按钮（方便周末实拍真机直测） -->
    <div v-if="showModeControls" class="viewer-mode-bar">
      <div class="mode-badge">
        <span class="mode-dot" :class="renderMode" />
        <span>{{ modeLabel }}</span>
      </div>
      <div class="mode-actions">
        <template v-if="renderMode === 'splat'">
          <button type="button" class="mode-action-btn" @click="handleFlipY">
            ↕ 翻转
          </button>
          <button type="button" class="mode-action-btn" @click="handleRecenter">
            ⌖ 起点
          </button>
          <button type="button" class="mode-action-btn" @click="restoreBuiltin">
            内置
          </button>
        </template>
        <label class="mode-action-btn primary">
          导入本地 3D (.spz/.ply/.sog)
          <input
            ref="fileInputRef"
            type="file"
            accept=".sog,.spz,.ply,.splat,.ksplat"
            class="hidden-file-input"
            @change="handleLocalFileChange"
          />
        </label>
      </div>
    </div>

    <!-- 实拍漫步走动控制垫（按住平滑前进/后退/左右漫步，单指拖动随时 360° 环视） -->
    <div v-if="renderMode === 'splat'" class="walk-pad" aria-label="室内漫步移动控制">
      <div class="wp-title">漫步走动</div>
      <div class="wp-grid">
        <span />
        <button
          type="button"
          class="wp-btn"
          aria-label="向前走"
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
          aria-label="向左移"
          @pointerdown.prevent="startWalk(0, -1)"
          @pointerup="stopWalk"
          @pointerleave="stopWalk"
          @pointercancel="stopWalk"
        >
          ←
        </button>
        <button
          type="button"
          class="wp-btn center"
          aria-label="回到起点"
          @click="handleRecenter"
        >
          ⌖
        </button>
        <button
          type="button"
          class="wp-btn"
          aria-label="向右移"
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
          aria-label="向后退"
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

    <!-- 底部 3 个快捷机位胶囊（仅内置实景显示，避免本地实拍测试误触把镜头拉偏） -->
    <div v-if="presets.length > 0 && !editorMode && renderMode === 'builtin'" class="preset-dock">
      <button
        v-for="preset in presets"
        :key="preset.id"
        type="button"
        class="preset-pill"
        :class="{ active: activePresetId === preset.id }"
        @click="selectPreset(preset)"
      >
        <span class="pill-star">✦</span>
        <span>{{ preset.label }}</span>
      </button>
    </div>

    <!-- 加载进度与错误轻提示 -->
    <Transition name="fade">
      <div v-if="loadingPercent > 0 && loadingPercent < 100" class="loading-overlay">
        <div class="loading-card glass-panel">
          <div class="loading-title editorial-title">正在展开咖啡空间</div>
          <div class="loading-bar-track">
            <div class="loading-bar-fill" :style="{ width: `${loadingPercent}%` }" />
          </div>
          <div class="loading-sub">{{ loadingLabel }}</div>
        </div>
      </div>
    </Transition>

    <Transition name="fade">
      <div v-if="toastMessage" class="viewer-toast glass-panel">
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import HotspotLayer from '@/components/HotspotLayer/HotspotLayer.vue';
import {
  createCafeViewer,
  type CafeViewerController,
} from '@/components/SplatViewer/cafeViewer';
import type {
  BuiltinSceneStyle,
  CameraConfig,
  CameraPreset,
  ProjectedHotspot,
  ShopHotspot,
} from '@/types/cafe';

const props = withDefaults(
  defineProps<{
    splatUrl: string;
    sceneStyle?: BuiltinSceneStyle;
    cameraConfig: CameraConfig;
    hotspots: ShopHotspot[];
    activeHotspotId?: string | null;
    editorMode?: boolean;
    showModeControls?: boolean;
  }>(),
  {
    sceneStyle: 'warm_oak',
    activeHotspotId: null,
    editorMode: false,
    showModeControls: true,
  }
);

const emit = defineEmits<{
  (e: 'select-hotspot', hotspot: ShopHotspot): void;
  (
    e: 'loaded',
    info: { mode: 'builtin' | 'splat'; fromCache: boolean; elapsedMs: number; sizeKb: number }
  ): void;
  (e: 'target-move', target: [number, number, number], camPos: [number, number, number]): void;
}>();

const canvasHost = ref<HTMLElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const projectedHotspots = ref<ProjectedHotspot[]>([]);
const renderMode = ref<'builtin' | 'splat'>('builtin');
const modeLabel = ref('内置 3D 咖啡馆实景');
const loadingPercent = ref(0);
const loadingLabel = ref('');
const toastMessage = ref('');
const activePresetId = ref<string>(props.cameraConfig.presets[0]?.id ?? 'overview');

let viewer: CafeViewerController | null = null;
let toastTimer: number | null = null;

const presets = computed(() => props.cameraConfig.presets ?? []);

function showToast(msg: string) {
  toastMessage.value = msg;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMessage.value = '';
  }, 3200);
}

function mountViewer() {
  if (!canvasHost.value) return;
  viewer?.dispose();

  viewer = createCafeViewer({
    container: canvasHost.value,
    bounds: props.cameraConfig,
    hotspots: props.hotspots,
    initialStyle: props.sceneStyle,
    splatUrl: props.splatUrl,
    editorMode: props.editorMode,
    callbacks: {
      onProjectHotspots: (items) => {
        projectedHotspots.value = items;
      },
      onLoadProgress: (percent, label) => {
        loadingPercent.value = percent;
        loadingLabel.value = label;
      },
      onModeChange: (mode, label) => {
        renderMode.value = mode;
        modeLabel.value = label;
      },
      onLoaded: (info) => {
        emit('loaded', info);
      },
      onError: (msg) => {
        showToast(msg);
      },
      onTargetMove: (target, camPos) => {
        emit('target-move', target, camPos);
      },
    },
  });
}

function handleSelectHotspot(hotspot: ShopHotspot) {
  activePresetId.value = '';
  if (hotspot.cam_pos) {
    viewer?.flyTo(hotspot.cam_pos, [hotspot.pos_x, hotspot.pos_y, hotspot.pos_z], 650);
  }
  emit('select-hotspot', hotspot);
}

function selectPreset(preset: CameraPreset) {
  activePresetId.value = preset.id;
  viewer?.flyTo(preset.pos, preset.target, 700);
}

async function handleLocalFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || !viewer) return;
  showToast(`正在导入 ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
  await viewer.loadLocalSplatFile(file);
  input.value = '';
}

function restoreBuiltin() {
  viewer?.switchToBuiltinScene(props.sceneStyle);
  const first = presets.value[0];
  if (first) {
    selectPreset(first);
  }
}

function handleFlipY() {
  const flipped = viewer?.toggleFlipY();
  showToast(flipped ? '已校正为 Y 轴翻转（适配 Scaniverse / Polycam）' : '已切换为标准正向坐标系');
}

function handleRecenter() {
  viewer?.recenterSplat();
  showToast('已回到实拍室内起点视角');
}

let walkRaf = 0;
let walkDir: [number, number] = [0, 0];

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
  if (!walkRaf) {
    walkRaf = window.requestAnimationFrame(tickWalk);
  }
}

function stopWalk() {
  walkDir = [0, 0];
  if (walkRaf) {
    window.cancelAnimationFrame(walkRaf);
    walkRaf = 0;
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (renderMode.value !== 'splat') return;
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') viewer?.walkMove(0.16, 0);
  else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') viewer?.walkMove(-0.16, 0);
  else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') viewer?.walkMove(0, -0.16);
  else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') viewer?.walkMove(0, 0.16);
}

defineExpose({
  flyTo(pos: [number, number, number], target: [number, number, number]) {
    viewer?.flyTo(pos, target);
  },
  getAnchorSnapshot() {
    return viewer?.getAnchorSnapshot() ?? { target: [0, 1, 0], camPos: [3, 2, 4] };
  },
  loadLocalFile(file: File) {
    return viewer?.loadLocalSplatFile(file);
  },
});

watch(
  () => props.hotspots,
  (next) => {
    viewer?.setHotspots(next);
  },
  { deep: true }
);

watch(
  () => [props.splatUrl, props.sceneStyle],
  () => {
    activePresetId.value = props.cameraConfig.presets[0]?.id ?? 'overview';
    mountViewer();
  }
);

watch(
  () => props.editorMode,
  (enabled) => {
    viewer?.setEditorMode(enabled);
  }
);

onMounted(() => {
  mountViewer();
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
.splat-viewer-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #14110f;
}

.canvas-host {
  width: 100%;
  height: 100%;
  touch-action: none;
}

.viewer-mode-bar {
  position: absolute;
  top: calc(var(--sat) + 64px);
  left: 14px;
  right: 14px;
  z-index: 22;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  pointer-events: none;
}

.mode-badge {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(23, 20, 18, 0.72);
  border: 1px solid rgba(214, 178, 110, 0.3);
  backdrop-filter: blur(12px);
  font-size: 11px;
  color: var(--ca-cream);
}

.mode-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ca-gold);
  box-shadow: 0 0 8px var(--ca-gold);
}

.mode-dot.splat {
  background: #7be0a5;
  box-shadow: 0 0 8px #7be0a5;
}

.mode-actions {
  pointer-events: auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
}

.mode-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(23, 20, 18, 0.78);
  border: 1px solid rgba(214, 178, 110, 0.42);
  backdrop-filter: blur(12px);
  color: var(--ca-gold-bright);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.16s ease, background 0.2s ease;
}

.mode-action-btn:active {
  transform: scale(0.96);
}

.mode-action-btn.primary {
  background: linear-gradient(135deg, rgba(214, 178, 110, 0.24), rgba(43, 29, 20, 0.88));
}

.mode-action-btn.sage-pill {
  background: rgba(82, 126, 108, 0.9);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.25);
  font-weight: 600;
}

.walk-pad {
  position: absolute;
  right: 14px;
  bottom: calc(var(--sab) + 120px);
  z-index: 24;
  padding: 8px;
  border-radius: 18px;
  background: rgba(24, 19, 16, 0.64);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 248, 236, 0.16);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  user-select: none;
  touch-action: none;
}

.wp-title {
  text-align: center;
  font-size: 9px;
  letter-spacing: 0.08em;
  color: #e6caa0;
  margin-bottom: 5px;
  font-weight: 600;
}

.wp-grid {
  display: grid;
  grid-template-columns: repeat(3, 32px);
  grid-template-rows: repeat(3, 32px);
  gap: 4px;
}

.wp-btn {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(255, 250, 242, 0.14);
  color: #fcfaf5;
  border: 1px solid rgba(255, 250, 242, 0.18);
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wp-btn:active {
  background: rgba(214, 178, 110, 0.85);
  color: #1c1c1e;
}

.wp-btn.center {
  font-size: 12px;
  color: #e6caa0;
}

.hidden-file-input {
  display: none;
}

.preset-dock {
  position: absolute;
  left: 50%;
  bottom: calc(var(--sab) + 126px);
  transform: translateX(-50%);
  z-index: 24;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 7px;
  border-radius: 999px;
  background: rgba(23, 20, 18, 0.72);
  border: 1px solid rgba(214, 178, 110, 0.26);
  backdrop-filter: blur(16px);
  max-width: calc(100% - 28px);
}

.preset-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  color: rgba(246, 241, 232, 0.85);
  white-space: nowrap;
  transition: all 0.22s ease;
}

.preset-pill.active {
  background: linear-gradient(135deg, #efd49d, #c69a4b);
  color: #171412;
  font-weight: 600;
  box-shadow: 0 4px 14px rgba(214, 178, 110, 0.35);
}

.pill-star {
  font-size: 10px;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 35;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(20, 17, 15, 0.55);
  backdrop-filter: blur(6px);
}

.loading-card {
  width: 240px;
  padding: 18px 20px;
  border-radius: 18px;
  text-align: center;
}

.loading-title {
  font-size: 15px;
  color: var(--ca-cream);
  margin-bottom: 12px;
}

.loading-bar-track {
  height: 5px;
  border-radius: 999px;
  background: rgba(246, 241, 232, 0.14);
  overflow: hidden;
}

.loading-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #c69a4b, #f3dca7);
  transition: width 0.2s ease;
}

.loading-sub {
  margin-top: 9px;
  font-size: 11px;
  color: var(--ca-ink-muted);
}

.viewer-toast {
  position: absolute;
  top: calc(var(--sat) + 114px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--ca-gold-bright);
  white-space: nowrap;
  max-width: calc(100% - 32px);
  overflow: hidden;
  text-overflow: ellipsis;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
