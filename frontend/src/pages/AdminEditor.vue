<template>
  <main class="admin-editor">
    <!-- 顶部栏 -->
    <header class="admin-topbar safe-top">
      <div class="topbar-left">
        <button type="button" class="back-btn" @click="goHome">← 星图</button>
        <h1 class="topbar-title editorial-title">1 分钟 3D 打点后台</h1>
      </div>

      <div class="topbar-right">
        <select v-model="selectedShopId" class="shop-select" @change="handleSwitchShop">
          <option v-for="s in allShops" :key="s.id" :value="s.id">
            {{ s.name.split('·')[0].trim() }}
          </option>
        </select>
        <button type="button" class="save-btn" :disabled="saving" @click="handleSaveAll">
          {{ saving ? '保存中...' : '保存锚点' }}
        </button>
      </div>
    </header>

    <!-- 上半区：带发光焦点辅助球的 3D 编辑视口 -->
    <section class="editor-viewport">
      <SplatViewer
        v-if="currentShop"
        ref="viewerRef"
        :splat-url="currentShop.splat_url"
        :scene-style="currentShop.scene_style || 'warm_oak'"
        :camera-config="currentShop.camera_config"
        :hotspots="draftHotspots"
        :editor-mode="true"
        :show-mode-controls="true"
        @select-hotspot="focusExistingHotspot"
        @target-move="handleTargetMove"
      />

      <!-- 实时焦点辅助球坐标 HUD -->
      <div class="coord-hud glass-panel">
        <div class="hud-row">
          <span class="hud-label">焦点辅助球 (Target)</span>
          <span class="hud-val">
            {{ liveTarget[0].toFixed(2) }}, {{ liveTarget[1].toFixed(2) }}, {{ liveTarget[2].toFixed(2) }}
          </span>
        </div>
        <div class="hud-row">
          <span class="hud-label">推荐机位 (CamPos)</span>
          <span class="hud-val">
            {{ liveCamPos[0].toFixed(2) }}, {{ liveCamPos[1].toFixed(2) }}, {{ liveCamPos[2].toFixed(2) }}
          </span>
        </div>
      </div>
    </section>

    <!-- 下半区：打点表单 / 锚点列表 / AI 菜单审核 切换面板 -->
    <section class="editor-panel scrollable-y safe-bottom">
      <div class="panel-tabs">
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'hotspot' }"
          @click="activeTab = 'hotspot'"
        >
          ✦ 焦点球打点 ({{ draftHotspots.length }})
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'menu' }"
          @click="activeTab = 'menu'"
        >
          ☕ AI 菜单解析审核
        </button>
      </div>

      <!-- Tab 1: 1 分钟焦点辅助球打点 -->
      <div v-if="activeTab === 'hotspot'" class="panel-content">
        <p class="guide-tip">
          操作提示：旋转/缩放/右键（双指）平移，将画面中央的<strong>金色发光辅助球</strong>精准移到插座、吧台或设备正上方，填写标题后点击添加即可自动捕获坐标与最佳机位。
        </p>

        <div class="form-grid">
          <div class="form-row-2">
            <select v-model="newType" class="field-input">
              <option value="outlet">⚡ 插座供电</option>
              <option value="menu">☕ 手冲/菜单吧台</option>
              <option value="equipment">⚙ 设备/黑胶</option>
              <option value="seat">✦ 推荐座位</option>
            </select>
            <input
              v-model.trim="newTitle"
              type="text"
              class="field-input"
              placeholder="输入锚点标题，如：靠窗五孔插座"
              maxlength="32"
            />
          </div>
          <input
            v-model.trim="newDetail"
            type="text"
            class="field-input"
            placeholder="补充细节说明（选填，如：带 65W 快充与柔和采光）"
            maxlength="120"
          />
          <button type="button" class="add-anchor-btn" @click="addAnchorAtHelperSphere">
            ✦ 在焦点辅助球处添加锚点
          </button>
        </div>

        <div class="anchor-list">
          <div v-for="hs in draftHotspots" :key="hs.id" class="anchor-item">
            <div class="anchor-main" @click="focusExistingHotspot(hs)">
              <div class="anchor-title">
                <span class="anchor-tag">{{ hs.type }}</span>
                <span>{{ hs.title }}</span>
              </div>
              <div class="anchor-coords">
                pos({{ hs.pos_x.toFixed(2) }}, {{ hs.pos_y.toFixed(2) }}, {{ hs.pos_z.toFixed(2) }})
              </div>
            </div>
            <button type="button" class="del-btn" @click="removeHotspot(hs.id)">删除</button>
          </div>
        </div>
      </div>

      <!-- Tab 2: AI 菜单识别预览审核 -->
      <div v-else class="panel-content">
        <p class="guide-tip">
          调用后端薄适配器 <code>MenuOCRProvider</code>（Qwen-VL / Gemini / GPT-4o），将手写黑板或纸质菜单照片一键转为结构化 JSON。
        </p>
        <div class="form-grid">
          <input
            v-model.trim="menuImageUrl"
            type="text"
            class="field-input"
            placeholder="输入菜单照片 URL（演示模式直接点击即可预览结果）"
          />
          <button type="button" class="add-anchor-btn" :disabled="parsingMenu" @click="handleParseMenu">
            {{ parsingMenu ? '多模态大模型解析中...' : '✦ 触发 AI 视觉解析菜单' }}
          </button>
        </div>
        <pre v-if="parsedMenuJson" class="json-preview">{{ parsedMenuJson }}</pre>
      </div>

      <div v-if="statusBanner" class="status-banner">{{ statusBanner }}</div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { parseMenuImages, saveShopHotspots } from '@/api/admin';
import { syncUpdatedHotspots, useAppStore } from '@/stores/appStore';
import SplatViewer from '@/components/SplatViewer/SplatViewer.vue';
import type { HotspotType, ShopDetail, ShopHotspot } from '@/types/cafe';

const router = useRouter();

const allShops = ref<ShopDetail[]>([]);
const selectedShopId = ref('');
const draftHotspots = ref<ShopHotspot[]>([]);

const viewerRef = ref<InstanceType<typeof SplatViewer> | null>(null);
const liveTarget = ref<[number, number, number]>([0, 1, 0]);
const liveCamPos = ref<[number, number, number]>([3.8, 2.05, 4.5]);

const activeTab = ref<'hotspot' | 'menu'>('hotspot');
const newType = ref<HotspotType>('outlet');
const newTitle = ref('');
const newDetail = ref('');
const saving = ref(false);
const statusBanner = ref('');

const menuImageUrl = ref('https://cdn.cafeatlas.example.com/menus/chalkboard_sample.jpg');
const parsingMenu = ref(false);
const parsedMenuJson = ref('');

const currentShop = computed(
  () => allShops.value.find((s) => s.id === selectedShopId.value) ?? allShops.value[0] ?? null
);

function setBanner(msg: string) {
  statusBanner.value = msg;
  window.setTimeout(() => {
    if (statusBanner.value === msg) statusBanner.value = '';
  }, 3000);
}

function syncDraftFromCurrent() {
  if (!currentShop.value) return;
  draftHotspots.value = JSON.parse(JSON.stringify(currentShop.value.hotspots)) as ShopHotspot[];
}

function handleSwitchShop() {
  syncDraftFromCurrent();
}

function handleTargetMove(target: [number, number, number], camPos: [number, number, number]) {
  liveTarget.value = target;
  liveCamPos.value = camPos;
}

function addAnchorAtHelperSphere() {
  const snapshot = viewerRef.value?.getAnchorSnapshot() ?? {
    target: liveTarget.value,
    camPos: liveCamPos.value,
  };
  const title = newTitle.value || `新增${newType.value === 'outlet' ? '插座' : '空间'}锚点`;
  const created: ShopHotspot = {
    id: `hs-custom-${Date.now().toString(36)}`,
    type: newType.value,
    title,
    detail: newDetail.value || '通过焦点辅助球标注的真实空间位置。',
    pos_x: snapshot.target[0],
    pos_y: snapshot.target[1],
    pos_z: snapshot.target[2],
    cam_pos: snapshot.camPos,
    sort_order: draftHotspots.value.length + 1,
  };
  draftHotspots.value = [...draftHotspots.value, created];
  newTitle.value = '';
  newDetail.value = '';
  setBanner(`已添加锚点「${created.title}」，点击右上角保存生效`);
}

function focusExistingHotspot(hs: ShopHotspot) {
  const cam: [number, number, number] = hs.cam_pos ?? [hs.pos_x + 1.4, hs.pos_y + 0.6, hs.pos_z + 1.8];
  viewerRef.value?.flyTo(cam, [hs.pos_x, hs.pos_y, hs.pos_z]);
}

function removeHotspot(id: string) {
  draftHotspots.value = draftHotspots.value.filter((h) => h.id !== id);
}

async function handleSaveAll() {
  if (!currentShop.value) return;
  saving.value = true;
  try {
    await saveShopHotspots(currentShop.value.id, draftHotspots.value);
    syncUpdatedHotspots(currentShop.value.id, draftHotspots.value);
    allShops.value = [...useAppStore().state.shops];
    setBanner('✓ 锚点已保存！返回单店 3D 页即可实时看到新标注');
  } catch (err) {
    setBanner(err instanceof Error ? err.message : '保存失败');
  } finally {
    saving.value = false;
  }
}

async function handleParseMenu() {
  if (!currentShop.value) return;
  parsingMenu.value = true;
  try {
    const parsed = await parseMenuImages(
      [menuImageUrl.value || 'https://example.com/menu.jpg'],
      currentShop.value.id,
      currentShop.value.menu_theme
    );
    parsedMenuJson.value = JSON.stringify(parsed, null, 2);
    setBanner('✓ AI 菜单识别结构化 JSON 生成完成');
  } catch (err) {
    setBanner(err instanceof Error ? err.message : 'AI 菜单解析失败');
  } finally {
    parsingMenu.value = false;
  }
}

function goHome() {
  void router.push({ name: 'home' });
}

onMounted(() => {
  allShops.value = [...useAppStore().state.shops];
  selectedShopId.value = allShops.value[0]?.id ?? '';
  syncDraftFromCurrent();
});
</script>

<style scoped>
.admin-editor {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ca-bg);
  color: var(--ca-espresso);
}

.admin-topbar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-left: 12px;
  padding-right: 12px;
  padding-bottom: 10px;
  background: var(--ca-surface);
  border-bottom: 1px solid var(--ca-border);
  z-index: 30;
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.back-btn {
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
}

.topbar-title {
  margin: 0;
  font-size: 15px;
  color: var(--ca-espresso);
}

.shop-select {
  background: var(--ca-bg);
  color: var(--ca-espresso);
  border: 1px solid var(--ca-border-strong);
  border-radius: 10px;
  padding: 6px 8px;
  font-size: 12px;
}

.save-btn {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: #fcfaf5;
  font-size: 12px;
  font-weight: 700;
}

.editor-viewport {
  position: relative;
  flex: 0 0 46%;
  min-height: 240px;
  border-bottom: 1px solid var(--ca-border);
}

.coord-hud {
  position: absolute;
  left: 12px;
  bottom: 10px;
  z-index: 25;
  padding: 7px 11px;
  border-radius: 12px;
  font-family: var(--font-mono);
  font-size: 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.hud-row {
  display: flex;
  gap: 8px;
}

.hud-label {
  color: var(--ca-muted);
}

.hud-val {
  color: var(--ca-espresso);
  font-weight: 700;
}

.editor-panel {
  flex: 1;
  padding: 12px 14px 20px;
  background: var(--ca-bg);
}

.panel-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.tab-btn {
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  font-size: 12px;
  color: var(--ca-muted);
}

.tab-btn.active {
  background: var(--ca-espresso);
  border-color: transparent;
  color: #fcfaf5;
  font-weight: 600;
}

.guide-tip {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ca-muted);
}

.guide-tip strong,
.guide-tip code {
  color: var(--ca-accent);
}

.form-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 14px;
}

.form-row-2 {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 8px;
}

.field-input {
  width: 100%;
  padding: 9px 11px;
  border-radius: 11px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-size: 12px;
  outline: none;
}

.field-input:focus {
  border-color: var(--ca-accent);
}

.add-anchor-btn {
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--ca-espresso);
  color: #fcfaf5;
  font-size: 13px;
  font-weight: 700;
}

.anchor-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.anchor-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
}

.anchor-main {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}

.anchor-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--ca-espresso);
}

.anchor-tag {
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--ca-surface-alt);
  color: var(--ca-accent);
  font-size: 10px;
  font-family: var(--font-mono);
}

.anchor-coords {
  margin-top: 2px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ca-muted);
}

.del-btn {
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(184, 84, 59, 0.14);
  color: #b8543b;
  font-size: 11px;
}

.json-preview {
  margin: 0;
  padding: 12px;
  border-radius: 12px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-family: var(--font-mono);
  font-size: 11px;
  overflow-x: auto;
  white-space: pre-wrap;
}

.status-banner {
  margin-top: 12px;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--ca-surface-alt);
  border: 1px solid var(--ca-border-strong);
  color: var(--ca-espresso);
  font-size: 12px;
  text-align: center;
}
</style>
