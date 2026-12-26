<template>
  <Transition name="sheet">
    <div v-if="uiState.loginModalVisible" class="auth-backdrop" @click.self="closeLoginModal">
      <div class="auth-sheet">
        <div class="sheet-handle" />

        <div class="sheet-header">
          <div>
            <div class="sheet-brand editorial-title">✦ 咖星图 · 大连精品咖啡指南</div>
            <div class="sheet-sub">支持用户端与商家端一键切换</div>
          </div>
          <button type="button" class="close-btn" @click="closeLoginModal">✕</button>
        </div>

        <div class="role-tabs">
          <button
            type="button"
            class="role-tab"
            :class="{ active: activeTab === 'user' }"
            @click="activeTab = 'user'"
          >
            ☕ 咖啡客 · 微信登录
          </button>
          <button
            type="button"
            class="role-tab"
            :class="{ active: activeTab === 'merchant' }"
            @click="activeTab = 'merchant'"
          >
            🏪 商家登录 / 入驻
          </button>
        </div>

        <!-- Tab 1: C 端微信一键登录 -->
        <div v-if="activeTab === 'user'" class="auth-body">
          <div class="wx-quick-card">
            <div class="wx-logo">微信</div>
            <div class="wx-copy">
              <div class="wx-title">微信小程序一键授权登录</div>
              <div class="wx-desc">同步大连想去清单、点亮足迹与个性化咖啡地图</div>
            </div>
          </div>

          <div class="form-group">
            <label class="field-label">微信昵称</label>
            <input
              v-model.trim="userNickname"
              type="text"
              class="field-input"
              placeholder="例如：星海湾午后手冲"
              maxlength="20"
            />
          </div>

          <div class="form-group">
            <label class="field-label">手机号</label>
            <input
              v-model.trim="userPhone"
              type="tel"
              class="field-input"
              placeholder="138****6219"
              maxlength="16"
            />
          </div>

          <button type="button" class="wx-primary-btn" @click="handleWechatLogin">
            微信一键登录
          </button>

          <p class="agree-note">登录即同意《咖星图用户协议》与《隐私保护指引》</p>
        </div>

        <!-- Tab 2: B 端商家登录 / 新店入驻 -->
        <div v-else class="auth-body">
          <div class="merchant-sub-switch">
            <button
              type="button"
              class="sub-pill"
              :class="{ active: merchantMode === 'login' }"
              @click="merchantMode = 'login'"
            >
              已有门店登录
            </button>
            <button
              type="button"
              class="sub-pill"
              :class="{ active: merchantMode === 'apply' }"
              @click="merchantMode = 'apply'"
            >
              大连新店申请入驻
            </button>
          </div>

          <template v-if="merchantMode === 'login'">
            <div class="form-group">
              <label class="field-label">选择大连演示门店（登录即体验商家工作台）</label>
              <select v-model="selectedMerchantShopId" class="field-input">
                <option v-for="shop in state.shops" :key="shop.id" :value="shop.id">
                  {{ shop.district }} · {{ shop.short_name }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label class="field-label">主理人手机号 / 商家账号</label>
              <input v-model.trim="merchantPhone" type="text" class="field-input" />
            </div>

            <div class="form-group">
              <label class="field-label">密码（演示模式可直接登录）</label>
              <input v-model.trim="merchantPass" type="password" class="field-input" />
            </div>

            <button type="button" class="espresso-primary-btn" @click="handleMerchantLogin">
              ✦ 进入主理人工作台
            </button>
          </template>

          <template v-else>
            <div class="form-row-2">
              <input
                v-model.trim="applyShopName"
                type="text"
                class="field-input"
                placeholder="咖啡馆名称"
              />
              <select v-model="applyDistrict" class="field-input">
                <option value="中山区">中山区</option>
                <option value="西岗区">西岗区</option>
                <option value="沙河口区">沙河口区</option>
                <option value="甘井子区">甘井子区</option>
                <option value="高新园区">高新园区</option>
                <option value="旅顺口区">旅顺口区</option>
                <option value="金普新区">金普新区</option>
                <option value="普兰店区">普兰店区</option>
                <option value="瓦房店市">瓦房店市</option>
                <option value="庄河市">庄河市</option>
              </select>
            </div>
            <input
              v-model.trim="applyAddress"
              type="text"
              class="field-input"
              placeholder="详细地址（如：中山区南山街 XX 号）"
            />
            <div class="form-row-2">
              <input
                v-model.trim="applyContact"
                type="text"
                class="field-input"
                placeholder="主理人称呼"
              />
              <input
                v-model.trim="applyPhone"
                type="tel"
                class="field-input"
                placeholder="联系电话"
              />
            </div>
            <label class="check-row">
              <input v-model="applyNeed3d" type="checkbox" />
              <span>同步预约大连团队上门 3D 实景拍摄与可爱画册菜单定制</span>
            </label>
            <button type="button" class="espresso-primary-btn" @click="handleMerchantApply">
              提交免费入驻申请
            </button>
          </template>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  closeLoginModal,
  loginAsMerchant,
  loginAsWechatUser,
  showToast,
  submitMerchantApplication,
  useAppStore,
} from '@/stores/appStore';

const router = useRouter();
const { state, uiState } = useAppStore();

const activeTab = ref<'user' | 'merchant'>('user');
const merchantMode = ref<'login' | 'apply'>('login');

const userNickname = ref('星海湾午后手冲');
const userPhone = ref('138****6219');

const selectedMerchantShopId = ref(state.shops[0]?.id ?? '');
const merchantPhone = ref('13904118801');
const merchantPass = ref('123456');

const applyShopName = ref('');
const applyDistrict = ref('中山区');
const applyAddress = ref('');
const applyContact = ref('');
const applyPhone = ref('');
const applyNeed3d = ref(true);

watch(
  () => uiState.loginModalVisible,
  (visible) => {
    if (visible) {
      activeTab.value = uiState.loginInitialTab;
      if (!selectedMerchantShopId.value && state.shops[0]) {
        selectedMerchantShopId.value = state.shops[0].id;
      }
    }
  }
);

function handleWechatLogin() {
  loginAsWechatUser(userNickname.value, userPhone.value);
}

function handleMerchantLogin() {
  if (!selectedMerchantShopId.value) return;
  loginAsMerchant(selectedMerchantShopId.value, undefined, merchantPhone.value);
  void router.push({ name: 'merchant-hub' });
}

function handleMerchantApply() {
  if (!applyShopName.value || !applyPhone.value) {
    showToast('请至少填写咖啡馆名称与联系电话');
    return;
  }
  submitMerchantApplication({
    shop_name: applyShopName.value,
    district: applyDistrict.value,
    address: applyAddress.value || '待补充详细地址',
    contact_name: applyContact.value || '主理人',
    phone: applyPhone.value,
    need_3d_scan: applyNeed3d.value,
  });
  applyShopName.value = '';
  applyAddress.value = '';
  applyContact.value = '';
  applyPhone.value = '';
  closeLoginModal();
}
</script>

<style scoped>
.auth-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(44, 30, 22, 0.45);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.auth-sheet {
  width: 100%;
  max-width: 480px;
  border-top-left-radius: 26px;
  border-top-right-radius: 26px;
  background: var(--ca-surface);
  border-top: 1px solid var(--ca-border);
  padding: 10px 18px calc(var(--sab) + 22px);
  color: var(--ca-espresso);
  box-shadow: var(--ca-shadow-lg);
}

.sheet-handle {
  width: 40px;
  height: 4px;
  border-radius: 999px;
  background: rgba(156, 107, 59, 0.28);
  margin: 0 auto 14px;
}

.sheet-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 14px;
}

.sheet-brand {
  font-size: 18px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.sheet-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--ca-muted);
}

.close-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.role-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  border-radius: 14px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  margin-bottom: 14px;
}

.role-tab {
  padding: 9px 10px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ca-muted);
}

.role-tab.active {
  background: var(--ca-surface);
  color: var(--ca-espresso);
  box-shadow: var(--ca-shadow-sm);
}

.auth-body {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.wx-quick-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 14px;
  background: #eff7f1;
  border: 1px solid rgba(7, 193, 96, 0.25);
}

.wx-logo {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #07c160;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.wx-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.wx-desc {
  margin-top: 2px;
  font-size: 11px;
  color: var(--ca-muted);
}

.merchant-sub-switch {
  display: flex;
  gap: 8px;
}

.sub-pill {
  flex: 1;
  padding: 7px 8px;
  border-radius: 10px;
  font-size: 11px;
  background: var(--ca-bg);
  color: var(--ca-muted);
  border: 1px solid transparent;
}

.sub-pill.active {
  color: var(--ca-espresso);
  font-weight: 600;
  border-color: var(--ca-border-strong);
  background: var(--ca-surface-alt);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.form-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.field-label {
  font-size: 11px;
  color: var(--ca-muted);
}

.field-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--ca-bg);
  border: 1px solid var(--ca-border);
  color: var(--ca-espresso);
  font-size: 13px;
  outline: none;
}

.field-input:focus {
  border-color: var(--ca-accent);
  background: var(--ca-surface);
}

.check-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 11px;
  color: var(--ca-muted);
}

.wx-primary-btn {
  margin-top: 4px;
  padding: 13px;
  border-radius: 999px;
  background: #07c160;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
}

.espresso-primary-btn {
  margin-top: 4px;
  padding: 13px;
  border-radius: 999px;
  background: var(--ca-espresso);
  color: #fcfaf5;
  font-size: 14px;
  font-weight: 700;
}

.agree-note {
  margin: 0;
  text-align: center;
  font-size: 10px;
  color: var(--ca-muted-light);
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.22s ease;
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
</style>
