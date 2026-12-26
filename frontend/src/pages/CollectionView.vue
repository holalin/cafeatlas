<template>
  <main class="collection-page">
    <WechatCapsuleBar
      title="收藏 · 想去"
      city-text="大连清单"
      @more="openLoginModal('user')"
      @home="goHome"
    />

    <div class="seg-bar">
      <button
        type="button"
        class="seg-btn"
        :class="{ active: activeTab === 'fav' }"
        @click="activeTab = 'fav'"
      >
        想去清单 ({{ favoriteShops.length }})
      </button>
      <button
        type="button"
        class="seg-btn"
        :class="{ active: activeTab === 'stamped' }"
        @click="activeTab = 'stamped'"
      >
        已贴贴纸 ({{ state.checkIns.length }})
      </button>
    </div>

    <div class="page-scroll scrollable-y">
      <section v-if="!state.userProfile && activeTab === 'fav'" class="login-guide-card">
        <div class="guide-star">✦</div>
        <h2 class="guide-title editorial-title">保存你的大连咖啡清单</h2>
        <p class="guide-sub">微信一键登录后，同步收藏想去的独立咖啡馆</p>
        <button type="button" class="wx-btn" @click="openLoginModal('user')">
          微信一键登录
        </button>
      </section>

      <section v-else-if="activeTab === 'fav'" class="list-wrap">
        <div v-if="favoriteShops.length === 0" class="empty-state">
          <div class="empty-icon">♡</div>
          <div>还没有收藏的咖啡馆，去「星图」探索大连各区吧</div>
          <button type="button" class="espresso-sm-btn" @click="goHome">返回星图</button>
        </div>

        <article
          v-for="shop in favoriteShops"
          :key="shop.id"
          class="saved-card"
          @click="goShop(shop.id, false)"
        >
          <img :src="shop.poster_url" :alt="shop.name" class="saved-img" />
          <div class="saved-body">
            <div class="saved-top">
              <span class="saved-dist">{{ shop.district }} · {{ shop.landmark }}</span>
              <span class="saved-km">{{ formatDistance(shop.distance_m) }}</span>
            </div>
            <h3 class="saved-name editorial-title">{{ shop.name }}</h3>
            <p class="saved-addr">{{ shop.brief }}</p>
            <div class="saved-foot">
              <span class="saved-crowd" :style="{ color: crowdMeta(shop.crowd_level).color }">
                ● {{ crowdMeta(shop.crowd_level).label }}
              </span>
              <div class="saved-actions">
                <button type="button" class="text-btn" @click.stop="toggleFavorite(shop.id)">
                  移除
                </button>
                <button type="button" class="espresso-mini-btn" @click.stop="goShop(shop.id, true)">
                  ✦ 3D 看座
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section v-else class="list-wrap">
        <div v-if="state.checkIns.length === 0" class="empty-state">
          <div class="empty-icon">✦</div>
          <div>暂未收集咖啡贴纸，前往「咖啡护照」查看贴纸图鉴</div>
          <button type="button" class="espresso-sm-btn" @click="goPassport">打开咖啡护照</button>
        </div>

        <article
          v-for="item in state.checkIns"
          :key="item.id"
          class="checkin-card"
          @click="goShop(item.shop_id, false)"
        >
          <div class="chk-head">
            <span class="chk-stamp">✦ 已贴入护照 · {{ item.district }}</span>
            <span class="chk-date">{{ item.visited_at }}</span>
          </div>
          <h3 class="chk-shop editorial-title">{{ item.shop_name }}</h3>
          <p class="chk-note">{{ item.note }}</p>
        </article>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { formatDistance } from '@/data/mockShops';
import WechatCapsuleBar from '@/components/WechatShell/WechatCapsuleBar.vue';
import { crowdMeta, openLoginModal, toggleFavorite, useAppStore } from '@/stores/appStore';

const router = useRouter();
const { state } = useAppStore();

const activeTab = ref<'fav' | 'stamped'>('fav');

const favoriteShops = computed(() =>
  state.favoriteShopIds
    .map((id) => state.shops.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
);

function goHome() {
  void router.push({ name: 'home' });
}

function goPassport() {
  void router.push({ name: 'discover' });
}

function goShop(shopId: string, direct3d: boolean) {
  void router.push({
    name: 'shop-detail',
    params: { id: shopId },
    query: direct3d ? { mode: '3d' } : undefined,
  });
}
</script>

<style scoped>
.collection-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ca-bg);
}

.seg-bar {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 10px 14px;
  background: var(--ca-surface);
  border-bottom: 1px solid var(--ca-border);
}

.seg-btn {
  padding: 8px 6px;
  border-radius: 10px;
  background: var(--ca-bg);
  color: var(--ca-muted);
  font-size: 12px;
}

.seg-btn.active {
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-weight: 600;
}

.page-scroll {
  flex: 1;
  min-height: 0;
  padding: 14px;
}

.login-guide-card {
  margin-top: 24px;
  padding: 28px 20px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  text-align: center;
  box-shadow: var(--ca-shadow-sm);
}

.guide-star {
  font-size: 28px;
  color: var(--ca-accent);
  margin-bottom: 8px;
}

.guide-title {
  margin: 0 0 6px;
  font-size: 18px;
  color: var(--ca-espresso);
}

.guide-sub {
  margin: 0 0 18px;
  font-size: 12px;
  color: var(--ca-muted);
}

.wx-btn {
  padding: 11px 28px;
  border-radius: 999px;
  background: #07c160;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.list-wrap {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.empty-state {
  padding: 46px 20px;
  text-align: center;
  color: var(--ca-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}

.empty-icon {
  font-size: 26px;
  color: var(--ca-accent);
}

.espresso-sm-btn {
  margin-top: 4px;
  padding: 8px 18px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 12px;
  font-weight: 600;
}

.saved-card {
  display: flex;
  gap: 12px;
  padding: 11px;
  border-radius: 18px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.saved-img {
  width: 84px;
  height: 84px;
  border-radius: 12px;
  object-fit: cover;
  flex-shrink: 0;
}

.saved-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.saved-top {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
}

.saved-dist {
  color: var(--ca-accent);
  font-weight: 600;
}

.saved-km {
  font-family: var(--font-mono);
  color: var(--ca-muted);
}

.saved-name {
  margin: 2px 0 0;
  font-size: 14px;
  color: var(--ca-espresso);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.saved-addr {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--ca-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.saved-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
}

.saved-crowd {
  font-size: 11px;
}

.saved-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.text-btn {
  font-size: 11px;
  color: var(--ca-muted);
}

.espresso-mini-btn {
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: var(--ca-surface);
  font-size: 11px;
  font-weight: 600;
}

.checkin-card {
  padding: 14px;
  border-radius: 18px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.chk-head {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}

.chk-stamp {
  color: var(--ca-sage);
  font-weight: 700;
}

.chk-date {
  color: var(--ca-muted-light);
  font-family: var(--font-mono);
}

.chk-shop {
  margin: 5px 0 3px;
  font-size: 15px;
  color: var(--ca-espresso);
}

.chk-note {
  margin: 0;
  font-size: 12px;
  color: var(--ca-muted);
}
</style>
