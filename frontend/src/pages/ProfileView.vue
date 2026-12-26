<template>
  <main class="profile-page">
    <WechatCapsuleBar
      title="我的"
      city-text="大连 · 个人中心"
      @more="openLoginModal('merchant')"
      @home="goHome"
    />

    <div class="page-scroll scrollable-y">
      <!-- 1. 顶部个人信息 + 咖啡等级成长卡片（ISHO 静谧无压卡片风） -->
      <section class="profile-hero-card">
        <template v-if="state.userProfile">
          <div class="user-row">
            <div
              class="avatar-circle"
              :style="{ background: state.userProfile.avatar_color || '#527E6C' }"
            >
              {{ state.userProfile.avatar_initial }}
            </div>
            <div class="user-meta">
              <div class="name-line">
                <h2 class="user-name editorial-title">{{ state.userProfile.nickname }}</h2>
                <button type="button" class="edit-profile-chip" @click="openEditProfile">
                  编辑资料
                </button>
              </div>
              <div class="user-sub">
                常驻大连 · {{ state.userProfile.home_district }} · {{ state.userProfile.phone }}
              </div>
              <p v-if="state.userProfile.bio" class="user-bio">{{ state.userProfile.bio }}</p>
            </div>
          </div>

          <div v-if="state.userProfile.taste_tags.length > 0" class="taste-tags">
            <span v-for="tag in state.userProfile.taste_tags" :key="tag" class="taste-pill">
              # {{ tag }}
            </span>
          </div>

          <!-- 咖啡等级成长条 -->
          <div class="level-panel" @click="levelModalVisible = true">
            <div class="lp-top">
              <span class="lp-badge">✦ {{ state.userProfile.level_title }}</span>
              <span class="lp-next">
                {{
                  userLevelInfo.nextTier
                    ? `距 Lv.${userLevelInfo.nextTier.level} 还差 ${userLevelInfo.expToNext} EXP ›`
                    : '已达最高荣誉等级 ›'
                }}
              </span>
            </div>
            <div class="lp-track">
              <div class="lp-fill" :style="{ width: `${userLevelInfo.progressPct}%` }" />
            </div>
            <div class="lp-perk">当前权益：{{ userLevelInfo.tier.perk }}</div>
          </div>

          <!-- 核心统计四格 -->
          <div class="stat-grid">
            <button type="button" class="stat-cell" @click="goPassport">
              <span class="stat-num">{{ uniqueCheckedShopCount }}</span>
              <span class="stat-label">咖啡贴纸</span>
            </button>
            <button type="button" class="stat-cell" @click="goCollection">
              <span class="stat-num">{{ state.favoriteShopIds.length }}</span>
              <span class="stat-label">想去清单</span>
            </button>
            <button type="button" class="stat-cell" @click="scrollToHistory">
              <span class="stat-num">{{ historyItems.length }}</span>
              <span class="stat-label">查看记录</span>
            </button>
            <button type="button" class="stat-cell" @click="levelModalVisible = true">
              <span class="stat-num">{{ state.userProfile.exp }}</span>
              <span class="stat-label">成长经验</span>
            </button>
          </div>
        </template>

        <template v-else>
          <div class="guest-row">
            <div class="avatar-circle guest">✦</div>
            <div class="user-meta">
              <h2 class="user-name editorial-title">点击登录咖星图</h2>
              <div class="user-sub">解锁大连咖啡等级、贴纸护照、想去清单与个人资料</div>
            </div>
            <button type="button" class="wx-login-pill" @click="openLoginModal('user')">
              微信登录
            </button>
          </div>
          <div class="guest-level-teaser" @click="levelModalVisible = true">
            <span>✦ Lv.1 见习闻香客 → Lv.5 大连风味主理人</span>
            <span>查看等级说明 ›</span>
          </div>
        </template>
      </section>

      <!-- 2. 最近查看记录（已从收藏页移入「我的」中） -->
      <section ref="historySectionRef" class="section-card">
        <div class="sec-head">
          <h3 class="sec-title editorial-title">最近查看记录 ({{ historyItems.length }})</h3>
          <button
            v-if="historyItems.length > 0"
            type="button"
            class="sec-action"
            @click="clearViewHistory"
          >
            清空
          </button>
        </div>

        <div v-if="historyItems.length === 0" class="empty-history">
          暂无查看记录，去「星图」逛逛大连的精品咖啡馆吧
        </div>

        <div v-else class="history-strip scrollable-x">
          <article
            v-for="item in historyItems"
            :key="item.shop.id"
            class="history-card"
            @click="goShop(item.shop.id, item.mode === '3d')"
          >
            <div class="hc-img-wrap">
              <img :src="item.shop.poster_url" :alt="item.shop.short_name" />
              <span class="hc-tag">{{ item.mode === '3d' ? '3D 看座' : '看菜单' }}</span>
            </div>
            <div class="hc-name">{{ item.shop.short_name }}</div>
            <div class="hc-meta">
              {{ item.shop.district }} · {{ formatDistance(item.shop.distance_m) }}
            </div>
            <div class="hc-time">{{ item.viewed_at }}</div>
          </article>
        </div>
      </section>

      <!-- 3. 成熟小程序常用服务四宫格 -->
      <section class="service-grid">
        <button type="button" class="svc-item" @click="openEditProfile">
          <span class="svc-icon">☺</span>
          <span class="svc-label">个人信息</span>
          <span class="svc-sub">口味与签名</span>
        </button>

        <button type="button" class="svc-item" @click="toggleAppTheme">
          <span class="svc-icon">{{ state.themeMode === 'dawn' ? '☀' : '☾' }}</span>
          <span class="svc-label">界面主题</span>
          <span class="svc-sub">{{ state.themeMode === 'dawn' ? '晨曦柔米' : '谧夜曙光' }}</span>
        </button>

        <button type="button" class="svc-item" @click="openFeedback('recommend_shop')">
          <span class="svc-icon">✦</span>
          <span class="svc-label">推荐好店</span>
          <span class="svc-sub">提报大连新店</span>
        </button>

        <button type="button" class="svc-item" @click="supportModalVisible = true">
          <span class="svc-icon">💬</span>
          <span class="svc-label">联系客服</span>
          <span class="svc-sub">帮助与反馈</span>
        </button>
      </section>

      <!-- 4. B 端咖啡馆主理人入口 -->
      <section class="merchant-portal-card">
        <div class="portal-kicker">FOR DALIAN CAFE OWNERS · 商家中心</div>
        <h3 class="portal-title editorial-title">
          {{
            state.merchantAccount
              ? `已登录门店：${state.merchantAccount.shop_name.split('·')[0].trim()}`
              : '我是大连咖啡馆主理人'
          }}
        </h3>
        <p class="portal-desc">
          进入商家工作台：制作可爱手绘/拍照菜单、更新当季豆单与实时空位、管理 3D 实景空间。
        </p>
        <button
          v-if="state.merchantAccount"
          type="button"
          class="portal-btn"
          @click="enterMerchantWorkbench"
        >
          ✦ 进入商家工作台 →
        </button>
        <button v-else type="button" class="portal-btn" @click="openLoginModal('merchant')">
          🏪 商家登录 / 大连新店入驻 →
        </button>
      </section>

      <!-- 5. 常规设置与关于列表 -->
      <section class="section-card list-only">
        <div class="menu-row" @click="levelModalVisible = true">
          <span>🏅 我的等级与成长规则</span>
          <span class="row-right">{{ state.userProfile?.level_title || 'Lv.1' }} ›</span>
        </div>
        <div class="menu-row" @click="goAdmin">
          <span>⚙ 平台运营 · 1 分钟 3D 锚点打点工具</span>
          <span class="row-right">›</span>
        </div>
        <div class="menu-row" @click="aboutModalVisible = true">
          <span>ⓘ 关于咖星图 · 大连版 & 隐私说明</span>
          <span class="row-right">v2.0 ›</span>
        </div>
        <div class="menu-row" @click="resetDemoState">
          <span>↺ 重置大连演示数据</span>
          <span class="row-right">›</span>
        </div>
        <div v-if="state.userProfile" class="menu-row danger" @click="logoutAll">
          <span>退出当前账号</span>
          <span class="row-right">›</span>
        </div>
      </section>
    </div>

    <!-- 弹窗 1：个人信息编辑抽屉 -->
    <Transition name="fade">
      <div v-if="editModalVisible" class="modal-backdrop" @click.self="editModalVisible = false">
        <div class="modal-sheet">
          <div class="ms-head">
            <h3 class="editorial-title">编辑个人信息</h3>
            <button type="button" class="ms-close" @click="editModalVisible = false">✕</button>
          </div>

          <div class="form-group">
            <label>头像底色</label>
            <div class="color-row">
              <button
                v-for="col in avatarColors"
                :key="col"
                type="button"
                class="color-dot"
                :class="{ active: draftColor === col }"
                :style="{ background: col }"
                @click="draftColor = col"
              />
            </div>
          </div>

          <div class="form-group">
            <label>昵称</label>
            <input v-model.trim="draftNickname" type="text" class="f-input" maxlength="20" />
          </div>

          <div class="form-group">
            <label>常驻大连区域</label>
            <select v-model="draftDistrict" class="f-input">
              <option v-for="d in DALIAN_DISTRICTS_META" :key="d.name" :value="d.name">
                {{ d.name }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label>咖啡口味与探店偏好（多选）</label>
            <div class="tag-picker">
              <button
                v-for="t in allTasteTags"
                :key="t"
                type="button"
                class="tp-chip"
                :class="{ active: draftTasteTags.includes(t) }"
                @click="toggleTasteTag(t)"
              >
                {{ t }}
              </button>
            </div>
          </div>

          <div class="form-group">
            <label>个性签名</label>
            <textarea v-model.trim="draftBio" rows="2" class="f-input" maxlength="60" />
          </div>

          <button type="button" class="ms-primary-btn" @click="saveProfile">保存个人信息</button>
        </div>
      </div>
    </Transition>

    <!-- 弹窗 2：5 级咖啡等级体系说明 -->
    <Transition name="fade">
      <div v-if="levelModalVisible" class="modal-backdrop" @click.self="levelModalVisible = false">
        <div class="modal-sheet">
          <div class="ms-head">
            <h3 class="editorial-title">✦ 咖星图等级成长体系</h3>
            <button type="button" class="ms-close" @click="levelModalVisible = false">✕</button>
          </div>

          <p class="ms-desc">
            点亮咖啡贴纸 (+80 EXP) · 收藏想去 (+20 EXP) · 推荐好店 (+20 EXP) · 3D 实景看座 (+10 EXP)
          </p>

          <div class="tier-list">
            <div
              v-for="t in COFFEE_LEVEL_TIERS"
              :key="t.level"
              class="tier-row"
              :class="{ current: userLevelInfo.tier.level === t.level }"
            >
              <div class="tr-left">
                <span class="tr-lv">Lv.{{ t.level }}</span>
                <div>
                  <div class="tr-title">{{ t.title }}</div>
                  <div class="tr-perk">{{ t.perk }}</div>
                </div>
              </div>
              <span class="tr-exp">{{ t.minExp }}+ EXP</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 弹窗 3：客服中心（参考成熟小程序客服体系） -->
    <Transition name="fade">
      <div v-if="supportModalVisible" class="modal-backdrop" @click.self="supportModalVisible = false">
        <div class="modal-sheet">
          <div class="ms-head">
            <h3 class="editorial-title">💬 咖星图客服中心</h3>
            <button type="button" class="ms-close" @click="supportModalVisible = false">✕</button>
          </div>

          <div class="support-banner">
            <div>
              <div class="sb-title">大连专属人工客服（09:00 - 21:00）</div>
              <div class="sb-wx">微信号：CafeAtlas_DL</div>
            </div>
            <button type="button" class="copy-wx-btn" @click="copySupportWechat">复制微信</button>
          </div>

          <div class="faq-list">
            <div class="faq-item">
              <div class="faq-q">Q：如何点亮大连咖啡护照里的贴纸？</div>
              <div class="faq-a">进入门店详情页点底部「点亮足迹」，或在「咖啡护照」点击未解锁贴纸即可收集。</div>
            </div>
            <div class="faq-item">
              <div class="faq-q">Q：我是大连咖啡馆主理人，怎么上传自己的菜单和 3D 空间？</div>
              <div class="faq-a">点击「我的 → 商家登录 / 大连新店入驻」，认证后即可在菜单工坊拍照上传或 AI 生成可爱菜单。</div>
            </div>
          </div>

          <button
            type="button"
            class="ms-primary-btn"
            @click="
              supportModalVisible = false;
              openFeedback('bug_or_advice');
            "
          >
            提交问题或产品建议
          </button>
        </div>
      </div>
    </Transition>

    <!-- 弹窗 4：推荐大连好店 / 意见反馈 -->
    <Transition name="fade">
      <div v-if="feedbackModalVisible" class="modal-backdrop" @click.self="feedbackModalVisible = false">
        <div class="modal-sheet">
          <div class="ms-head">
            <h3 class="editorial-title">
              {{ feedbackCategory === 'recommend_shop' ? '✦ 推荐大连宝藏咖啡馆' : '提交意见与反馈' }}
            </h3>
            <button type="button" class="ms-close" @click="feedbackModalVisible = false">✕</button>
          </div>
          <div class="form-group">
            <label>{{ feedbackCategory === 'recommend_shop' ? '咖啡馆名称、所在区域及推荐理由' : '问题描述或功能建议' }}</label>
            <textarea
              v-model.trim="feedbackContent"
              rows="3"
              class="f-input"
              :placeholder="
                feedbackCategory === 'recommend_shop'
                  ? '例如：中山区南山街有一家很安静的手冲小店，阳光超棒...'
                  : '请告诉我们你希望改进的体验...'
              "
            />
          </div>
          <div class="form-group">
            <label>联系方式（选填，方便回访）</label>
            <input v-model.trim="feedbackContact" type="text" class="f-input" placeholder="微信号或手机号" />
          </div>
          <button type="button" class="ms-primary-btn" @click="handleSubmitFeedback">
            确认提交
          </button>
        </div>
      </div>
    </Transition>

    <!-- 弹窗 5：关于咖星图 -->
    <Transition name="fade">
      <div v-if="aboutModalVisible" class="modal-backdrop" @click.self="aboutModalVisible = false">
        <div class="modal-sheet">
          <div class="ms-head">
            <h3 class="editorial-title">关于咖星图 · 大连版</h3>
            <button type="button" class="ms-close" @click="aboutModalVisible = false">✕</button>
          </div>
          <p class="ms-desc">
            「咖星图（CafeAtlas）」致力于用 3D 实景空间与手绘可爱画册菜单，帮你在出发前就看清每一家大连独立精品咖啡馆的阳光、插座与当季豆单。
          </p>
          <p class="ms-desc">
            声明：应用内「咖啡护照」为原创文创集章手账功能，仅用于记录咖啡探店足迹，不构成任何官方证件。
          </p>
          <button type="button" class="ms-primary-btn" @click="aboutModalVisible = false">
            知道了
          </button>
        </div>
      </div>
    </Transition>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { DALIAN_DISTRICTS_META, formatDistance } from '@/data/mockShops';
import WechatCapsuleBar from '@/components/WechatShell/WechatCapsuleBar.vue';
import {
  COFFEE_LEVEL_TIERS,
  clearViewHistory,
  logoutAll,
  openLoginModal,
  requireUserAuth,
  resetDemoState,
  setThemeMode,
  showToast,
  submitUserFeedback,
  switchActiveRole,
  updateUserProfile,
  useAppStore,
} from '@/stores/appStore';
import type { DalianDistrict, ShopDetail } from '@/types/cafe';

const router = useRouter();
const { state, uniqueCheckedShopCount, userLevelInfo } = useAppStore();

const historySectionRef = ref<HTMLElement | null>(null);
const editModalVisible = ref(false);
const levelModalVisible = ref(false);
const supportModalVisible = ref(false);
const feedbackModalVisible = ref(false);
const aboutModalVisible = ref(false);

const avatarColors = ['#527E6C', '#1C1C1E', '#B89253', '#607B8B', '#8C5E48'];
const allTasteTags = ['浅烘花香', '深烘醇厚', '冰美式续命', '海景落地窗', '安静办公', '复古特调', '自烘焙控'];

const draftNickname = ref('');
const draftColor = ref('#527E6C');
const draftDistrict = ref<Exclude<DalianDistrict, '全部区域'>>('中山区');
const draftTasteTags = ref<string[]>([]);
const draftBio = ref('');

const feedbackCategory = ref<'recommend_shop' | 'bug_or_advice'>('recommend_shop');
const feedbackContent = ref('');
const feedbackContact = ref('');

const historyItems = computed(() =>
  state.viewHistory
    .map((h) => {
      const shop = state.shops.find((s) => s.id === h.shop_id);
      return shop ? { ...h, shop } : null;
    })
    .filter((x): x is { shop_id: string; viewed_at: string; mode: 'detail' | '3d'; shop: ShopDetail } => Boolean(x))
);

function openEditProfile() {
  requireUserAuth(() => {
    if (!state.userProfile) return;
    draftNickname.value = state.userProfile.nickname;
    draftColor.value = state.userProfile.avatar_color || '#527E6C';
    draftDistrict.value = state.userProfile.home_district || '中山区';
    draftTasteTags.value = [...(state.userProfile.taste_tags || [])];
    draftBio.value = state.userProfile.bio || '';
    editModalVisible.value = true;
  });
}

function toggleTasteTag(tag: string) {
  const idx = draftTasteTags.value.indexOf(tag);
  if (idx >= 0) draftTasteTags.value.splice(idx, 1);
  else if (draftTasteTags.value.length < 4) draftTasteTags.value.push(tag);
  else showToast('最多选择 4 个咖啡偏好标签');
}

function saveProfile() {
  updateUserProfile({
    nickname: draftNickname.value,
    avatar_color: draftColor.value,
    home_district: draftDistrict.value,
    taste_tags: draftTasteTags.value,
    bio: draftBio.value,
  });
  editModalVisible.value = false;
}

function toggleAppTheme() {
  setThemeMode(state.themeMode === 'dawn' ? 'midnight' : 'dawn');
}

function openFeedback(cat: 'recommend_shop' | 'bug_or_advice') {
  feedbackCategory.value = cat;
  feedbackContent.value = '';
  feedbackContact.value = '';
  feedbackModalVisible.value = true;
}

function handleSubmitFeedback() {
  if (!feedbackContent.value) {
    showToast('请先填写内容');
    return;
  }
  submitUserFeedback({
    category: feedbackCategory.value,
    content: feedbackContent.value,
    contact: feedbackContact.value || undefined,
  });
  feedbackModalVisible.value = false;
}

async function copySupportWechat() {
  try {
    await navigator.clipboard.writeText('CafeAtlas_DL');
  } catch {
    // ignore clipboard restrictions
  }
  showToast('已复制客服微信号：CafeAtlas_DL');
}

function scrollToHistory() {
  historySectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function goHome() {
  void router.push({ name: 'home' });
}

function goPassport() {
  void router.push({ name: 'discover' });
}

function goCollection() {
  void router.push({ name: 'collection' });
}

function goAdmin() {
  void router.push({ name: 'admin-editor' });
}

function goShop(shopId: string, direct3d: boolean) {
  void router.push({
    name: 'shop-detail',
    params: { id: shopId },
    query: direct3d ? { mode: '3d' } : undefined,
  });
}

function enterMerchantWorkbench() {
  if (switchActiveRole('merchant')) {
    void router.push({ name: 'merchant-hub' });
  }
}
</script>

<style scoped>
.profile-page {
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

.profile-hero-card {
  padding: 18px 16px;
  border-radius: 24px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.user-row,
.guest-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.avatar-circle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  color: #ffffff;
  font-size: 21px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-circle.guest {
  background: var(--ca-surface-alt);
  color: var(--ca-accent);
}

.user-meta {
  flex: 1;
  min-width: 0;
}

.name-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.user-name {
  margin: 0;
  font-size: 17px;
  color: var(--ca-espresso);
}

.edit-profile-chip {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 11px;
  font-weight: 600;
}

.user-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--ca-muted);
}

.user-bio {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--ca-espresso-soft);
  line-height: 1.45;
}

.taste-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.taste-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--ca-sage-soft);
  color: var(--ca-sage);
  font-size: 10px;
  font-weight: 600;
}

.level-panel {
  margin-top: 14px;
  padding: 12px 13px;
  border-radius: 16px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  cursor: pointer;
}

.lp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  margin-bottom: 7px;
}

.lp-badge {
  color: var(--ca-espresso);
  font-weight: 700;
}

.lp-next {
  color: var(--ca-accent);
  font-weight: 600;
}

.lp-track {
  height: 6px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  overflow: hidden;
}

.lp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--ca-sage), var(--ca-accent));
  transition: width 0.35s ease;
}

.lp-perk {
  margin-top: 6px;
  font-size: 10px;
  color: var(--ca-muted);
}

.stat-grid {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--ca-border);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}

.stat-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.stat-num {
  font-family: var(--font-mono);
  font-size: 17px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.stat-label {
  font-size: 10px;
  color: var(--ca-muted);
}

.wx-login-pill {
  flex-shrink: 0;
  padding: 8px 14px;
  border-radius: 999px;
  background: #07c160;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
}

.guest-level-teaser {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 13px;
  background: var(--ca-bg);
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ca-muted);
  cursor: pointer;
}

/* 查看记录 */
.section-card {
  padding: 15px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.section-card.list-only {
  padding: 4px 16px;
}

.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.sec-title {
  margin: 0;
  font-size: 14px;
  color: var(--ca-espresso);
}

.sec-action {
  font-size: 11px;
  color: var(--ca-muted);
}

.empty-history {
  padding: 14px 6px;
  text-align: center;
  font-size: 12px;
  color: var(--ca-muted);
}

.history-strip {
  display: flex;
  gap: 10px;
}

.history-card {
  flex: 0 0 124px;
  cursor: pointer;
}

.hc-img-wrap {
  position: relative;
  width: 124px;
  height: 80px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--ca-border);
}

.hc-img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hc-tag {
  position: absolute;
  left: 5px;
  bottom: 5px;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(28, 28, 30, 0.78);
  color: #fff;
  font-size: 9px;
}

.hc-name {
  margin-top: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ca-espresso);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hc-meta {
  font-size: 10px;
  color: var(--ca-muted);
}

.hc-time {
  font-family: var(--font-mono);
  font-size: 9px;
  color: var(--ca-muted-light);
}

/* 四宫格服务 */
.service-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 9px;
}

.svc-item {
  padding: 13px 6px;
  border-radius: 18px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.svc-icon {
  font-size: 18px;
  color: var(--ca-accent);
}

.svc-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.svc-sub {
  font-size: 9.5px;
  color: var(--ca-muted);
}

/* 商家入口 */
.merchant-portal-card {
  padding: 17px 16px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border-strong);
  box-shadow: var(--ca-shadow-sm);
}

.portal-kicker {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.12em;
  color: var(--ca-accent);
}

.portal-title {
  margin: 5px 0 4px;
  font-size: 16px;
  color: var(--ca-espresso);
}

.portal-desc {
  margin: 0 0 13px;
  font-size: 12px;
  color: var(--ca-muted);
  line-height: 1.5;
}

.portal-btn {
  width: 100%;
  padding: 11px 14px;
  border-radius: 13px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 13px;
  font-weight: 700;
}

.menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 0;
  font-size: 13px;
  color: var(--ca-espresso);
  border-bottom: 1px solid var(--ca-border);
  cursor: pointer;
}

.menu-row:last-child {
  border-bottom: none;
}

.menu-row.danger {
  color: #c25743;
}

.row-right {
  font-size: 12px;
  color: var(--ca-muted-light);
}

/* 通用底部弹窗 */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 88;
  background: rgba(18, 20, 24, 0.5);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.modal-sheet {
  width: 100%;
  max-width: 480px;
  max-height: 82vh;
  overflow-y: auto;
  border-top-left-radius: 26px;
  border-top-right-radius: 26px;
  background: var(--ca-surface);
  color: var(--ca-espresso);
  padding: 16px 18px calc(var(--sab) + 22px);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ms-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ms-head h3 {
  margin: 0;
  font-size: 16px;
}

.ms-close {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.ms-desc {
  margin: 0;
  font-size: 12px;
  color: var(--ca-muted);
  line-height: 1.55;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 11px;
  color: var(--ca-muted);
}

.f-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-size: 13px;
  outline: none;
}

.color-row {
  display: flex;
  gap: 10px;
}

.color-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid transparent;
}

.color-dot.active {
  border-color: var(--ca-accent);
  transform: scale(1.1);
}

.tag-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.tp-chip {
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-muted);
  font-size: 11px;
}

.tp-chip.active {
  background: var(--ca-sage);
  color: #fff;
  border-color: transparent;
}

.ms-primary-btn {
  padding: 12px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 13px;
  font-weight: 700;
}

/* 等级列表 */
.tier-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tier-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
}

.tier-row.current {
  border-color: var(--ca-sage);
  background: var(--ca-sage-soft);
}

.tr-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.tr-lv {
  padding: 3px 8px;
  border-radius: 8px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
}

.tr-title {
  font-size: 13px;
  font-weight: 700;
}

.tr-perk {
  font-size: 10px;
  color: var(--ca-muted);
}

.tr-exp {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--ca-accent);
  font-weight: 600;
}

/* 客服中心 */
.support-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--ca-sage-soft);
  border: 1px solid rgba(82, 126, 108, 0.25);
}

.sb-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.sb-wx {
  margin-top: 2px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--ca-sage);
}

.copy-wx-btn {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ca-sage);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
}

.faq-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.faq-item {
  padding: 10px 12px;
  border-radius: 13px;
  background: var(--ca-bg);
}

.faq-q {
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.faq-a {
  margin-top: 3px;
  font-size: 11px;
  color: var(--ca-muted);
  line-height: 1.5;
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
