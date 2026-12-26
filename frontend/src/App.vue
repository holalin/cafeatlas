<template>
  <div class="cafeatlas-shell">
    <div class="shell-main">
      <RouterView />
    </div>

    <WechatTabBar
      v-if="showUserTabBar"
      :tabs="userTabs"
      :active-key="activeRouteName"
      @select="handleSelectUserTab"
    />

    <AuthLoginModal />
    <LocationAuthModal />

    <Transition name="toast">
      <div v-if="uiState.toastText" class="global-toast">
        {{ uiState.toastText }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute, useRouter } from 'vue-router';
import AuthLoginModal from '@/components/WechatShell/AuthLoginModal.vue';
import LocationAuthModal from '@/components/WechatShell/LocationAuthModal.vue';
import WechatTabBar, { type TabBarItem } from '@/components/WechatShell/WechatTabBar.vue';
import { useAppStore } from '@/stores/appStore';

const route = useRoute();
const router = useRouter();
const { state, uiState } = useAppStore();

const userTabRouteNames = ['home', 'discover', 'collection', 'profile'];
const activeRouteName = computed(() => String(route.name || 'home'));
const showUserTabBar = computed(() => userTabRouteNames.includes(activeRouteName.value));

const userTabs = computed<TabBarItem[]>(() => [
  { key: 'home', label: '星图', icon: '✦' },
  { key: 'discover', label: '咖啡护照', icon: '📘' },
  {
    key: 'collection',
    label: '收藏',
    icon: '♥',
    badge: state.favoriteShopIds.length,
  },
  { key: 'profile', label: '我的', icon: '☺' },
]);

function handleSelectUserTab(key: string) {
  void router.push({ name: key });
}
</script>

<style scoped>
.cafeatlas-shell {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--ca-bg);
}

.shell-main {
  flex: 1;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.global-toast {
  position: fixed;
  top: calc(var(--sat) + 60px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 99;
  padding: 9px 16px;
  border-radius: 999px;
  background: rgba(44, 30, 22, 0.92);
  color: #fcfaf5;
  font-size: 12px;
  max-width: calc(100% - 36px);
  text-align: center;
  box-shadow: 0 10px 28px rgba(44, 30, 22, 0.25);
  pointer-events: none;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px);
}
</style>
