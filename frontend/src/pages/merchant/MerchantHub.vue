<template>
  <main class="merchant-hub">
    <WechatCapsuleBar
      :title="hubTitle"
      city-text="商家端"
      @more="handleSwitchToUser"
      @home="handleSwitchToUser"
    />

    <div v-if="!merchantShop" class="unauth-box">
      <div class="unauth-icon">🏪</div>
      <h2 class="editorial-title">请先登录大连咖啡馆商家账号</h2>
      <p>登录后可制作可爱手绘/拍照菜单、更新当季豆单、切换实时空位并管理 3D 实景空间。</p>
      <button type="button" class="espresso-btn" @click="openLoginModal('merchant')">
        立即登录商家工作台
      </button>
      <button type="button" class="text-back" @click="handleSwitchToUser">
        ← 返回 C 端用户视图
      </button>
    </div>

    <template v-else>
      <div class="hub-scroll scrollable-y">
        <!-- 顶部门店身份卡 -->
        <section class="shop-banner-card">
          <div class="sb-top">
            <div>
              <div class="sb-plan">✦ {{ state.merchantAccount?.plan_name }}</div>
              <h1 class="sb-name editorial-title">{{ merchantShop.name }}</h1>
            </div>
            <button type="button" class="switch-user-pill" @click="handleSwitchToUser">
              切回 C 端 ⇄
            </button>
          </div>
          <div class="sb-meta">
            <span>{{ merchantShop.district }} · {{ merchantShop.landmark }}</span>
            <span>营业 {{ merchantShop.business_hours }}</span>
          </div>
        </section>

        <!-- TAB 1：工作台（实时空位 + 3D 浏览转化看板） -->
        <template v-if="activeTab === 'dashboard'">
          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">实时客流与营业状态</h2>
              <span class="live-dot">● 实时同步至 C 端</span>
            </div>
            <div class="crowd-grid">
              <button
                v-for="opt in crowdOptions"
                :key="opt.value"
                type="button"
                class="crowd-btn"
                :class="{ active: merchantShop.crowd_level === opt.value }"
                @click="merchantUpdateCrowdLevel(merchantShop.id, opt.value)"
              >
                <span class="c-dot" :style="{ background: opt.dot }" />
                <span>{{ opt.label }}</span>
              </button>
            </div>
          </section>

          <section class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">3D 实景看座人次</div>
              <div class="kpi-val">{{ merchantShop.views_3d }}</div>
              <div class="kpi-trend">大连同区排名前 10%</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">地图导航点击</div>
              <div class="kpi-val">{{ merchantShop.nav_clicks }}</div>
              <div class="kpi-trend">
                进店转化 {{ (((merchantShop.nav_clicks || 0) / Math.max(merchantShop.views_3d || 1, 1)) * 100).toFixed(1) }}%
              </div>
            </div>
          </section>

          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">3D 空间锚点关注热力</h2>
              <span class="block-sub">顾客出发前最常点击</span>
            </div>
            <div v-for="(hs, idx) in merchantShop.hotspots" :key="hs.id" class="heat-row">
              <span class="heat-rank">{{ idx + 1 }}</span>
              <span class="heat-name">{{ hs.title }}</span>
              <div class="heat-bar-track">
                <div class="heat-bar-fill" :style="{ width: `${Math.max(28, 92 - idx * 18)}%` }" />
              </div>
              <span class="heat-pct">{{ Math.max(18, 68 - idx * 14) }}%</span>
            </div>
          </section>
        </template>

        <!-- TAB 2：菜单工坊（AI 依店名与描述生成可爱手绘菜单 + 拍照上传菜单图） -->
        <template v-else-if="activeTab === 'studio'">
          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">当前已发布画册菜单</h2>
              <span class="block-sub">
                {{ merchantShop.visual_menu.source === 'merchant_upload' ? '实拍上传' : 'AI 手绘生成' }}
              </span>
            </div>
            <div class="menu-preview-pair">
              <div class="mp-item">
                <img :src="merchantShop.visual_menu.cover_image_url" alt="菜单封面" />
                <span>立体封面页</span>
              </div>
              <div class="mp-item">
                <img :src="merchantShop.visual_menu.inner_image_url" alt="菜单内页" />
                <span>今日菜单内页</span>
              </div>
            </div>
          </section>

          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">✦ AI 按店名与描述生成可爱菜单</h2>
            </div>
            <p class="studio-tip">
              只需选择插画风格、简单描述店铺氛围（系统会自动结合「{{ merchantShop.short_name }}」与当前豆单），一键生成平面与 3D 立体菜单。
            </p>

            <div class="style-grid">
              <button
                v-for="st in menuStyleOptions"
                :key="st.id"
                type="button"
                class="style-chip"
                :class="{ active: draftMenuStyle === st.id }"
                @click="draftMenuStyle = st.id"
              >
                <span class="st-title">{{ st.label }}</span>
                <span class="st-sub">{{ st.desc }}</span>
              </button>
            </div>

            <textarea
              v-model.trim="draftPromptNote"
              rows="2"
              class="m-input"
              placeholder="描述一下你的门店特色，如：南山老洋房暖木阳光、主打清透花香手冲与手作巴斯克..."
            />

            <button type="button" class="espresso-btn full" @click="handleGenerateAiMenu">
              ✦ 一键生成可爱菜单并同步 C 端
            </button>
          </section>

          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">📷 拍照或相册上传实拍菜单</h2>
            </div>
            <p class="studio-tip">
              如果你已经设计或手绘了纸质/黑板菜单，直接拍照上传即可作为门店平面与 3D 菜单展示。
            </p>
            <label class="upload-box">
              <span>选择手机相册 / 拍照上传菜单图</span>
              <input
                type="file"
                accept="image/*"
                class="hidden-input"
                @change="handleUploadPhoto"
              />
            </label>
          </section>
        </template>

        <!-- TAB 3：当季豆单管理（上架 / 今日售罄 / AI 识黑板） -->
        <template v-else-if="activeTab === 'beans'">
          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">上架今日新豆 / 饮品</h2>
              <button type="button" class="ai-ocr-btn" :disabled="aiLoading" @click="handleAiMenuDemo">
                {{ aiLoading ? 'AI 解析中...' : '📷 AI 识黑板填表' }}
              </button>
            </div>
            <div class="form-stack">
              <div class="form-row-2">
                <input
                  v-model.trim="newDrinkName"
                  type="text"
                  class="m-input"
                  placeholder="豆名/饮品，如：云南保山微批次"
                />
                <input
                  v-model.number="newDrinkPrice"
                  type="number"
                  class="m-input"
                  placeholder="价格 ¥"
                />
              </div>
              <div class="form-row-2">
                <input
                  v-model.trim="newDrinkOrigin"
                  type="text"
                  class="m-input"
                  placeholder="产区与海拔（如：埃塞 · 2050m）"
                />
                <input
                  v-model.trim="newDrinkFlavors"
                  type="text"
                  class="m-input"
                  placeholder="风味（空格分隔，如：白桃 茉莉）"
                />
              </div>
              <button type="button" class="espresso-btn" @click="handleAddDrink">
                + 上架至当季豆单
              </button>
            </div>
          </section>

          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">当季豆单管理（一键标售罄）</h2>
              <span class="block-sub">更新于 {{ merchantShop.menu.updated_at }}</span>
            </div>

            <div v-for="cat in merchantShop.menu.categories" :key="cat.name" class="m-cat">
              <div class="m-cat-title">✦ {{ cat.name }}</div>
              <div v-for="item in cat.items" :key="item.name" class="m-drink-row">
                <div class="m-drink-info">
                  <div class="m-drink-name">{{ item.name }}</div>
                  <div class="m-drink-price">¥{{ item.price }} / {{ item.unit }}</div>
                </div>
                <button
                  type="button"
                  class="stock-toggle"
                  :class="{ soldout: item.is_available === false }"
                  @click="merchantToggleMenuItemAvailability(merchantShop.id, cat.name, item.name)"
                >
                  {{ item.is_available === false ? '已售罄（恢复）' : '在售（标售罄）' }}
                </button>
              </div>
            </div>
          </section>
        </template>

        <!-- TAB 4：门店与 3D 空间 -->
        <template v-else>
          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">3D 实景空间资产</h2>
              <span class="block-sub">
                {{ (merchantShop.splat_size_kb / 1024).toFixed(1) }} MB · {{ merchantShop.hotspots.length }} 个锚点
              </span>
            </div>
            <p class="studio-tip">
              你的大连门店 3D 实景已上线至咖星图。可随时预览效果，或进入 1 分钟打点后台更新插座/吧台标注。
            </p>
            <div class="two-btns">
              <button type="button" class="outline-btn" @click="previewShop3d">
                预览本店 3D
              </button>
              <button type="button" class="espresso-btn" @click="open3dEditor">
                1 分钟微调锚点
              </button>
            </div>
          </section>

          <section class="card-block">
            <div class="block-head">
              <h2 class="block-title editorial-title">门店服务与账号切换</h2>
            </div>
            <div class="setting-row" @click="previewShopDetail">
              <span>📖 前往 C 端查看本店最新菜单与豆单</span>
              <span>›</span>
            </div>
            <div class="setting-row" @click="bookRescan">
              <span>📷 预约大连团队上门 3DGS 空间重拍</span>
              <span>›</span>
            </div>
            <div class="setting-row" @click="openLoginModal('merchant')">
              <span>⇄ 切换其他大连演示门店</span>
              <span>›</span>
            </div>
            <div class="setting-row" @click="handleSwitchToUser">
              <span>☕ 切回 C 端咖啡客浏览</span>
              <span>›</span>
            </div>
          </section>
        </template>
      </div>

      <WechatTabBar :tabs="merchantTabs" :active-key="activeTab" @select="handleSelectTab" />
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { parseMenuImages } from '@/api/admin';
import WechatCapsuleBar from '@/components/WechatShell/WechatCapsuleBar.vue';
import WechatTabBar, { type TabBarItem } from '@/components/WechatShell/WechatTabBar.vue';
import {
  merchantAddMenuItem,
  merchantGenerateCuteMenu,
  merchantToggleMenuItemAvailability,
  merchantUpdateCrowdLevel,
  merchantUploadMenuPhoto,
  openLoginModal,
  showToast,
  switchActiveRole,
  useAppStore,
} from '@/stores/appStore';
import type { CrowdLevel, IllustratedMenuStyle } from '@/types/cafe';

const router = useRouter();
const { state, merchantShop } = useAppStore();

const activeTab = ref<'dashboard' | 'studio' | 'beans' | 'store'>('studio');

const crowdOptions: { value: CrowdLevel; label: string; dot: string }[] = [
  { value: 'spacious', label: '空位充足', dot: '#39A06B' },
  { value: 'moderate', label: '客流适中', dot: '#C9954A' },
  { value: 'busy', label: '即将满座', dot: '#D96448' },
  { value: 'closed', label: '今日打烊', dot: '#A39588' },
];

const menuStyleOptions: { id: IllustratedMenuStyle; label: string; desc: string }[] = [
  { id: 'cream_cute', label: '奶油手绘', desc: '暖杏可爱插画' },
  { id: 'seaside_sketch', label: '大连海风', desc: '清爽海雾笔触' },
  { id: 'vintage_print', label: '复古版画', desc: '老洋房纸感' },
];

const draftMenuStyle = ref<IllustratedMenuStyle>(
  merchantShop.value?.visual_menu.style ?? 'cream_cute'
);
const draftPromptNote = ref<string>(merchantShop.value?.visual_menu.prompt_note ?? '');

const newDrinkName = ref('');
const newDrinkPrice = ref(46);
const newDrinkOrigin = ref('');
const newDrinkFlavors = ref('');
const aiLoading = ref(false);

watch(
  () => merchantShop.value?.id,
  () => {
    if (merchantShop.value) {
      draftMenuStyle.value = merchantShop.value.visual_menu.style;
      draftPromptNote.value = merchantShop.value.visual_menu.prompt_note;
    }
  }
);

const hubTitle = computed(() => {
  const map = {
    dashboard: '商家工作台',
    studio: '可爱菜单工坊',
    beans: '当季豆单管理',
    store: '门店与 3D 空间',
  };
  return map[activeTab.value];
});

const merchantTabs: TabBarItem[] = [
  { key: 'dashboard', label: '工作台', icon: '📊' },
  { key: 'studio', label: '菜单工坊', icon: '🎨' },
  { key: 'beans', label: '豆单', icon: '☕' },
  { key: 'store', label: '门店', icon: '🏪' },
];

function handleSelectTab(key: string) {
  activeTab.value = key as typeof activeTab.value;
}

function handleSwitchToUser() {
  switchActiveRole('user');
  void router.push({ name: 'home' });
}

function handleGenerateAiMenu() {
  if (!merchantShop.value) return;
  merchantGenerateCuteMenu(
    merchantShop.value.id,
    draftMenuStyle.value,
    draftPromptNote.value || merchantShop.value.brief
  );
}

function handleUploadPhoto(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || !merchantShop.value) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string' && merchantShop.value) {
      merchantUploadMenuPhoto(merchantShop.value.id, reader.result, 'cover');
    }
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function handleAddDrink() {
  if (!merchantShop.value || !newDrinkName.value) {
    showToast('请填写饮品或单品豆名称');
    return;
  }
  const flavors = newDrinkFlavors.value
    .split(/[\s,，、]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  merchantAddMenuItem(merchantShop.value.id, '单品手冲 Single Origin', {
    name: newDrinkName.value,
    price: Number(newDrinkPrice.value) || 42,
    unit: '杯',
    origin: newDrinkOrigin.value || '当季精选微批次',
    process: '水洗',
    roast_level: '浅烘',
    tags: ['新品上架'],
    flavor_notes: flavors.length > 0 ? flavors : ['花香', '柑橘甜感'],
    is_recommended: true,
    is_available: true,
  });

  newDrinkName.value = '';
  newDrinkOrigin.value = '';
  newDrinkFlavors.value = '';
}

async function handleAiMenuDemo() {
  if (!merchantShop.value) return;
  aiLoading.value = true;
  try {
    const parsed = await parseMenuImages(
      ['https://cdn.cafeatlas.example.com/menus/live_board.jpg'],
      merchantShop.value.id,
      merchantShop.value.menu_theme
    );
    const firstItem = parsed.categories[0]?.items[0];
    if (firstItem) {
      newDrinkName.value = `${firstItem.name} (AI识别)`;
      newDrinkPrice.value = firstItem.price;
      newDrinkOrigin.value = firstItem.origin || '埃塞俄比亚';
      newDrinkFlavors.value = firstItem.flavor_notes.join(' ');
      showToast('✓ AI 已识别黑板豆单并填表，点击上方按钮即可上架');
    }
  } finally {
    aiLoading.value = false;
  }
}

function previewShopDetail() {
  if (!merchantShop.value) return;
  void router.push({ name: 'shop-detail', params: { id: merchantShop.value.id } });
}

function previewShop3d() {
  if (!merchantShop.value) return;
  void router.push({
    name: 'shop-detail',
    params: { id: merchantShop.value.id },
    query: { mode: '3d' },
  });
}

function open3dEditor() {
  void router.push({ name: 'admin-editor' });
}

function bookRescan() {
  showToast('已提交大连 3DGS 重拍预约，顾问将在 1 个工作日内联系');
}
</script>

<style scoped>
.merchant-hub {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ca-bg);
}

.unauth-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  gap: 10px;
}

.unauth-icon {
  font-size: 36px;
}

.unauth-box p {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--ca-muted);
  max-width: 280px;
}

.text-back {
  margin-top: 6px;
  font-size: 12px;
  color: var(--ca-accent);
}

.hub-scroll {
  flex: 1;
  min-height: 0;
  padding: 12px 14px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.shop-banner-card {
  padding: 15px;
  border-radius: 20px;
  background: linear-gradient(155deg, #fcfaf5 0%, #ede3d2 100%);
  border: 1px solid var(--ca-border-strong);
  box-shadow: var(--ca-shadow-sm);
}

.sb-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.sb-plan {
  font-size: 10px;
  color: var(--ca-accent);
  font-weight: 600;
}

.sb-name {
  margin: 3px 0 0;
  font-size: 17px;
  color: var(--ca-espresso);
}

.switch-user-pill {
  flex-shrink: 0;
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border-strong);
  color: var(--ca-espresso);
  font-size: 11px;
  font-weight: 600;
}

.sb-meta {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ca-muted);
}

.card-block {
  padding: 15px;
  border-radius: 20px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.block-title {
  margin: 0;
  font-size: 14px;
  color: var(--ca-espresso);
}

.block-sub {
  font-size: 11px;
  color: var(--ca-muted);
}

.live-dot {
  font-size: 11px;
  color: #2e7d55;
  font-weight: 600;
}

.crowd-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.crowd-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  font-size: 12px;
  color: var(--ca-espresso);
}

.crowd-btn.active {
  background: var(--ca-espresso);
  color: #fcfaf5;
  border-color: transparent;
  font-weight: 700;
}

.c-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.kpi-card {
  padding: 14px;
  border-radius: 18px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.kpi-label {
  font-size: 11px;
  color: var(--ca-muted);
}

.kpi-val {
  margin: 4px 0 2px;
  font-family: var(--font-mono);
  font-size: 22px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.kpi-trend {
  font-size: 10px;
  color: var(--ca-accent);
}

.heat-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
  font-size: 12px;
}

.heat-rank {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-accent);
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.heat-name {
  width: 112px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.heat-bar-track {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: var(--ca-bg);
  overflow: hidden;
}

.heat-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #c99d5e, #8c5e34);
}

.heat-pct {
  width: 32px;
  text-align: right;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--ca-accent);
}

/* 菜单工坊 */
.menu-preview-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.mp-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  text-align: center;
  font-size: 11px;
  color: var(--ca-muted);
}

.mp-item img {
  width: 100%;
  aspect-ratio: 56 / 76;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid var(--ca-border);
}

.studio-tip {
  margin: 0 0 11px;
  font-size: 12px;
  color: var(--ca-muted);
  line-height: 1.55;
}

.style-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
  margin-bottom: 10px;
}

.style-chip {
  padding: 9px 6px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.style-chip.active {
  background: var(--ca-espresso);
  color: #fcfaf5;
  border-color: transparent;
}

.st-title {
  font-size: 12px;
  font-weight: 700;
}

.st-sub {
  font-size: 9px;
  opacity: 0.75;
}

.upload-box {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  border-radius: 14px;
  border: 1.5px dashed var(--ca-border-strong);
  background: var(--ca-bg);
  color: var(--ca-espresso);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.hidden-input {
  display: none;
}

.ai-ocr-btn {
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 11px;
  font-weight: 600;
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.m-input {
  width: 100%;
  padding: 9px 11px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-size: 12px;
  outline: none;
}

.espresso-btn {
  padding: 11px 14px;
  border-radius: 12px;
  background: var(--ca-espresso);
  color: #fcfaf5;
  font-size: 13px;
  font-weight: 700;
}

.espresso-btn.full {
  width: 100%;
  margin-top: 10px;
}

.outline-btn {
  padding: 11px 14px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border-strong);
  color: var(--ca-espresso);
  font-size: 13px;
  font-weight: 600;
}

.m-cat {
  margin-bottom: 12px;
}

.m-cat-title {
  font-size: 11px;
  color: var(--ca-accent);
  font-weight: 700;
  margin-bottom: 6px;
}

.m-drink-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid var(--ca-border);
}

.m-drink-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ca-espresso);
}

.m-drink-price {
  font-size: 11px;
  color: var(--ca-muted);
}

.stock-toggle {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(46, 125, 85, 0.12);
  color: #2e7d55;
  font-size: 11px;
  font-weight: 600;
}

.stock-toggle.soldout {
  background: rgba(184, 84, 59, 0.14);
  color: #b8543b;
}

.two-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  font-size: 13px;
  color: var(--ca-espresso);
  border-bottom: 1px solid var(--ca-border);
  cursor: pointer;
}

.setting-row:last-child {
  border-bottom: none;
}
</style>
