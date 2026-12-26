import { computed, reactive } from 'vue';
import {
  DALIAN_DEFAULT_USER_POS,
  calcDistanceMeters,
  loadMockShopsWithOverrides,
  saveMockShopHotspots,
} from '@/data/mockShops';
import {
  createSimulatedDalianLocation,
  formatArrivalTimestamp,
  requestRealGeolocation,
  type GeoVerifyResult,
} from '@/utils/geoLocation';
import { generateCuteMenuArtwork } from '@/utils/menuArtGenerator';
import type {
  AppThemeMode,
  CheckInRecord,
  CheckInVerifyMethod,
  ConcreteDalianDistrict,
  CrowdLevel,
  DalianDistrict,
  FeedbackSubmission,
  IllustratedMenuStyle,
  MenuItem,
  MerchantAccount,
  MerchantApplication,
  MerchantStampCode,
  PassportCoverTheme,
  PassportEmblemId,
  PassportFrameStyle,
  PassportInfo,
  ShopDetail,
  ShopFilterState,
  ShopHotspot,
  UserLocationState,
  UserRole,
  ViewHistoryRecord,
  WechatUserProfile,
} from '@/types/cafe';

const PERSIST_KEY = 'cafeatlas_dalian_isho_v6';

export interface LevelTier {
  level: number;
  title: string;
  minExp: number;
  maxExp: number;
  perk: string;
}

export const COFFEE_LEVEL_TIERS: LevelTier[] = [
  { level: 1, title: '见习闻香客', minExp: 0, maxExp: 100, perk: '核验大连定位即可定制并领取专属咖啡护照' },
  { level: 2, title: '街巷寻豆师', minExp: 100, maxExp: 260, perk: '解锁全大连 10 区探索统计与口味标签' },
  { level: 3, title: '海岸冲煮家', minExp: 260, maxExp: 500, perk: '解锁城市专属抵达纪念印章与高阶徽章' },
  { level: 4, title: '星图鉴赏家', minExp: 500, maxExp: 850, perk: '解锁高清无水印门店数字名片导出' },
  { level: 5, title: '大连风味主理人', minExp: 850, maxExp: 1500, perk: '解锁大连全城满贯金标荣誉印章' },
];

export function createDefaultFilters(): ShopFilterState {
  return {
    sortBy: 'distance',
    styles: [],
    priceRange: 'all',
    facilities: [],
    policies: [],
    hoursFilter: 'all',
    crowdFilter: 'all',
  };
}

export function resolveLevelTier(exp: number): {
  tier: LevelTier;
  nextTier: LevelTier | null;
  progressPct: number;
  expToNext: number;
} {
  let current = COFFEE_LEVEL_TIERS[0];
  for (const t of COFFEE_LEVEL_TIERS) {
    if (exp >= t.minExp) current = t;
  }
  const idx = COFFEE_LEVEL_TIERS.findIndex((t) => t.level === current.level);
  const next = COFFEE_LEVEL_TIERS[idx + 1] ?? null;
  if (!next) {
    return { tier: current, nextTier: null, progressPct: 100, expToNext: 0 };
  }
  const span = Math.max(1, next.minExp - current.minExp);
  const pct = Math.min(100, Math.round(((exp - current.minExp) / span) * 100));
  return {
    tier: current,
    nextTier: next,
    progressPct: pct,
    expToNext: Math.max(0, next.minExp - exp),
  };
}

function generatePassportNumber(cityCode = 'DL'): string {
  const ym = new Date().toISOString().slice(2, 7).replace('-', '');
  const seq = Math.floor(1000 + Math.random() * 9000);
  return `CA-${cityCode}-${ym}-${seq}`;
}

interface PersistedDalianState {
  role: UserRole;
  themeMode: AppThemeMode;
  location: UserLocationState;
  passport: PassportInfo;
  selectedDistrict: DalianDistrict;
  userCoords: [number, number];
  userProfile: WechatUserProfile | null;
  merchantAccount: MerchantAccount | null;
  favoriteShopIds: string[];
  viewHistory: ViewHistoryRecord[];
  checkIns: CheckInRecord[];
  merchantStampCodes: MerchantStampCode[];
  merchantApplications: MerchantApplication[];
  feedbacks: FeedbackSubmission[];
  shops: ShopDetail[];
}

function buildDefaultState(): PersistedDalianState {
  const shops = loadMockShopsWithOverrides();
  const demoCheckIns: CheckInRecord[] = [
    {
      id: 'chk-init-1',
      shop_id: shops[0].id,
      shop_name: shops[0].name,
      district: shops[0].district,
      visited_at: '2026-12-16',
      drink_name: '埃塞俄比亚 · 耶加雪菲 果丁丁',
      verify_method: 'receipt_ai',
      is_gold_verified: false,
      note: '小票 AI 核验通过 · 南山老洋房午后手冲',
    },
    {
      id: 'chk-init-2',
      shop_id: shops[3].id,
      shop_name: shops[3].name,
      district: shops[3].district,
      visited_at: '2026-12-18',
      drink_name: '星海白昼拿铁 · 焦糖海盐',
      verify_method: 'merchant_code',
      is_gold_verified: true,
      note: '实店吧台动态码认证 · 星海湾落日落地窗',
    },
  ];
  return {
    role: 'guest',
    themeMode: 'dawn',
    location: {
      status: 'idle', // 首次进入请求定位权限
      lng: DALIAN_DEFAULT_USER_POS[0],
      lat: DALIAN_DEFAULT_USER_POS[1],
      inDalian: false,
      cityName: '未定位',
      nearestDistrict: '中山区',
      isSimulated: false,
      verifiedAt: '',
      firstArrivedDalianAt: '',
    },
    passport: {
      claimed: false,
      city_code: 'DL',
      city_name: '大连',
      passport_no: '',
      issued_at: '',
      first_arrived_at: '',
      first_arrived_district: '',
      first_arrived_coords: '',
      cover_theme: 'burgundy',
      emblem_id: 'seagull_wave',
      frame_style: 'double_line',
    },
    selectedDistrict: '全部区域',
    userCoords: [...DALIAN_DEFAULT_USER_POS],
    userProfile: null,
    merchantAccount: null,
    favoriteShopIds: [],
    viewHistory: [],
    checkIns: demoCheckIns,
    merchantStampCodes: [],
    merchantApplications: [],
    feedbacks: [],
    shops,
  };
}

function loadPersisted(): PersistedDalianState {
  const defaults = buildDefaultState();
  try {
    const raw = window.localStorage.getItem(PERSIST_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedDalianState>;
    return {
      ...defaults,
      ...parsed,
      location: parsed.location ? { ...defaults.location, ...parsed.location } : defaults.location,
      passport: parsed.passport ? { ...defaults.passport, ...parsed.passport } : defaults.passport,
      shops: parsed.shops && parsed.shops.length > 0 ? parsed.shops : defaults.shops,
    };
  } catch {
    return defaults;
  }
}

const state = reactive<PersistedDalianState>(loadPersisted());

function applyDomTheme(mode: AppThemeMode): void {
  if (typeof document !== 'undefined') {
    if (mode === 'midnight') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
}
applyDomTheme(state.themeMode);

const uiState = reactive<{
  loginModalVisible: boolean;
  loginInitialTab: 'user' | 'merchant';
  pendingAction: (() => void) | null;
  locationModalVisible: boolean;
  locationReason: string;
  toastText: string;
}>({
  loginModalVisible: false,
  loginInitialTab: 'user',
  pendingAction: null,
  locationModalVisible: false,
  locationReason: '',
  toastText: '',
});

let toastTimer: number | null = null;

function persist(): void {
  try {
    window.localStorage.setItem(PERSIST_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function addUserExp(delta: number): void {
  if (!state.userProfile) return;
  state.userProfile.exp = Math.max(0, (state.userProfile.exp || 0) + delta);
  const { tier } = resolveLevelTier(state.userProfile.exp);
  state.userProfile.level_title = `Lv.${tier.level} ${tier.title}`;
}

export function showToast(text: string): void {
  uiState.toastText = text;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    uiState.toastText = '';
  }, 2600);
}

// --- 地理定位权限与大连围栏核验 ---

export function openLocationModal(reason = '为你精准计算大连咖啡馆距离，并核验城市护照领取资格'): void {
  uiState.locationReason = reason;
  uiState.locationModalVisible = true;
}

export function closeLocationModal(): void {
  uiState.locationModalVisible = false;
}

function applyGeoResult(res: GeoVerifyResult): void {
  const firstArrival =
    res.inDalian && !state.location.firstArrivedDalianAt
      ? res.verifiedAt
      : state.location.firstArrivedDalianAt;

  state.location = {
    status: 'granted',
    lng: res.lng,
    lat: res.lat,
    inDalian: res.inDalian,
    cityName: res.cityName,
    nearestDistrict: res.nearestDistrict,
    isSimulated: res.isSimulated,
    verifiedAt: res.verifiedAt,
    firstArrivedDalianAt: firstArrival,
  };
  state.userCoords = [res.lng, res.lat];
  for (const shop of state.shops) {
    shop.distance_m = calcDistanceMeters(res.lat, res.lng, shop.lat, shop.lng);
  }
  persist();
}

export async function authorizeRealLocation(): Promise<GeoVerifyResult> {
  try {
    const res = await requestRealGeolocation();
    applyGeoResult(res);
    closeLocationModal();
    if (res.inDalian) {
      showToast(`✓ 定位成功：大连 · ${res.nearestDistrict}，已解锁大连咖啡护照资格`);
    } else {
      showToast(`定位成功，但当前位于${res.cityName}（暂不可领取大连咖啡护照）`);
    }
    return res;
  } catch (err) {
    state.location.status = 'denied';
    persist();
    throw err;
  }
}

export function simulateDalianLocation(district: ConcreteDalianDistrict = '中山区'): GeoVerifyResult {
  const res = createSimulatedDalianLocation(district);
  applyGeoResult(res);
  closeLocationModal();
  showToast(`✓ 已定位至大连 · ${res.nearestDistrict}（演示定位）`);
  return res;
}

export function setThemeMode(mode: AppThemeMode): void {
  state.themeMode = mode;
  applyDomTheme(mode);
  persist();
  showToast(mode === 'dawn' ? '已切换「晨曦柔米」日间主题' : '已切换「谧夜曙光」暗夜主题');
}

/**
 * 仅在未领取护照前允许共创定制封面色、大连城市徽章与边框纹样；签发后永久锁定！
 */
export function updateDraftPassportDesign(patch: {
  cover_theme?: PassportCoverTheme;
  emblem_id?: PassportEmblemId;
  frame_style?: PassportFrameStyle;
}): void {
  if (state.passport.claimed) return;
  if (patch.cover_theme) state.passport.cover_theme = patch.cover_theme;
  if (patch.emblem_id) state.passport.emblem_id = patch.emblem_id;
  if (patch.frame_style) state.passport.frame_style = patch.frame_style;
  persist();
}

export function claimCoffeePassport(): boolean {
  // 1. 先强制核验是否在大连定位范围内
  if (state.location.status !== 'granted' || !state.location.inDalian) {
    openLocationModal('领取「大连咖啡护照」需先核验你的定位是否位于大连市范围内');
    return false;
  }

  // 2. 登录并签发永久护照编号与首次抵达大连时间戳
  requireUserAuth(() => {
    if (state.passport.claimed) return;
    const nowStr = formatArrivalTimestamp();
    const num = generatePassportNumber('DL');
    const arrivalAt = state.location.firstArrivedDalianAt || nowStr;

    state.passport = {
      ...state.passport,
      claimed: true,
      city_code: 'DL',
      city_name: '大连',
      passport_no: num,
      issued_at: nowStr.slice(0, 10),
      first_arrived_at: arrivalAt,
      first_arrived_district: state.location.nearestDistrict,
      first_arrived_coords: `${state.location.lat.toFixed(4)}°N, ${state.location.lng.toFixed(4)}°E`,
    };
    addUserExp(50);
    persist();
    showToast(`✦ 签发成功！你的专属大连护照号：${num}`);
  });
  return true;
}

export function setSelectedDistrict(district: DalianDistrict): void {
  state.selectedDistrict = district;
  persist();
}

export function openLoginModal(tab: 'user' | 'merchant' = 'user', onSuccess?: () => void): void {
  uiState.loginInitialTab = tab;
  uiState.pendingAction = onSuccess ?? null;
  uiState.loginModalVisible = true;
}

export function closeLoginModal(): void {
  uiState.loginModalVisible = false;
  uiState.pendingAction = null;
}

export function requireUserAuth(action: () => void): void {
  if (state.userProfile) {
    action();
    return;
  }
  openLoginModal('user', action);
}

export function loginAsWechatUser(nickname?: string, phone?: string): void {
  const cleanName = nickname?.trim() || '星海湾寻豆客';
  const cleanPhone = phone?.trim() || '138****6219';
  const baseExp = state.userProfile?.exp ?? 120;
  const { tier } = resolveLevelTier(baseExp);
  state.userProfile = {
    openid: `wx_dl_${Date.now().toString(36)}`,
    nickname: cleanName,
    phone: cleanPhone,
    avatar_initial: cleanName.slice(0, 1).toUpperCase(),
    avatar_color: '#527E6C',
    bio: '沿着大连海岸线，收集安静的阳光与好喝的浅烘手冲。',
    home_district: state.location.inDalian ? state.location.nearestDistrict : '中山区',
    taste_tags: ['浅烘花香', '海景落地窗', '安静办公'],
    level_title: `Lv.${tier.level} ${tier.title}`,
    exp: baseExp,
    joined_at: new Date().toISOString().slice(0, 10),
  };
  state.role = 'user';
  persist();
  const callback = uiState.pendingAction;
  closeLoginModal();
  showToast(`欢迎回到咖星图，${cleanName}`);
  callback?.();
}

export function updateUserProfile(patch: {
  nickname: string;
  avatar_color: string;
  bio: string;
  home_district: ConcreteDalianDistrict;
  taste_tags: string[];
}): void {
  if (!state.userProfile) return;
  state.userProfile.nickname = patch.nickname.trim() || state.userProfile.nickname;
  state.userProfile.avatar_initial = state.userProfile.nickname.slice(0, 1).toUpperCase();
  state.userProfile.avatar_color = patch.avatar_color;
  state.userProfile.bio = patch.bio.trim();
  state.userProfile.home_district = patch.home_district;
  state.userProfile.taste_tags = [...patch.taste_tags];
  addUserExp(15);
  persist();
  showToast('✓ 个人信息已更新');
}

export function loginAsMerchant(shopId: string, ownerName?: string, phone?: string): void {
  const shop = state.shops.find((s) => s.id === shopId) ?? state.shops[0];
  state.merchantAccount = {
    merchant_id: `mch_${shop.id.slice(-4)}`,
    shop_id: shop.id,
    shop_name: shop.name,
    owner_name: ownerName?.trim() || `${shop.short_name}主理人`,
    phone: phone?.trim() || shop.phone || '0411-8280-6612',
    verified: true,
    plan_name: '大连精品馆 · 3D 实景认证商家',
  };
  state.role = 'merchant';
  persist();
  const callback = uiState.pendingAction;
  closeLoginModal();
  showToast(`已进入商家工作台：${shop.short_name}`);
  callback?.();
}

export function submitMerchantApplication(payload: {
  shop_name: string;
  district: string;
  address: string;
  contact_name: string;
  phone: string;
  need_3d_scan: boolean;
}): MerchantApplication {
  const app: MerchantApplication = {
    id: `apply_${Date.now().toString(36)}`,
    ...payload,
    status: 'pending',
    submitted_at: new Date().toISOString().slice(0, 10),
  };
  state.merchantApplications.unshift(app);
  persist();
  showToast('入驻申请已提交，大连运营团队将在 24h 内联系');
  return app;
}

export function submitUserFeedback(payload: {
  category: 'recommend_shop' | 'bug_or_advice';
  content: string;
  contact?: string;
}): void {
  state.feedbacks.unshift({
    id: `fb_${Date.now().toString(36)}`,
    ...payload,
    created_at: formatArrivalTimestamp(),
  });
  addUserExp(20);
  persist();
  showToast(
    payload.category === 'recommend_shop'
      ? '✓ 感谢推荐大连宝藏咖啡馆！经验 +20'
      : '✓ 反馈已送达客服团队，感谢支持'
  );
}

export function switchActiveRole(targetRole: 'user' | 'merchant'): boolean {
  if (targetRole === 'merchant') {
    if (!state.merchantAccount) {
      openLoginModal('merchant');
      return false;
    }
    state.role = 'merchant';
    persist();
    showToast('已切换至商家工作台');
    return true;
  }
  state.role = state.userProfile ? 'user' : 'guest';
  persist();
  showToast('已切换回用户端');
  return true;
}

export function logoutAll(): void {
  state.role = 'guest';
  state.userProfile = null;
  state.merchantAccount = null;
  persist();
  showToast('已退出登录');
}

export function toggleFavorite(shopId: string): void {
  requireUserAuth(() => {
    const idx = state.favoriteShopIds.indexOf(shopId);
    if (idx >= 0) {
      state.favoriteShopIds.splice(idx, 1);
      showToast('已取消收藏');
    } else {
      state.favoriteShopIds.unshift(shopId);
      addUserExp(20);
      showToast('已收藏至「想去清单」· 经验 +20');
    }
    persist();
  });
}

export function recordShopView(shopId: string, mode: 'detail' | '3d' = 'detail'): void {
  const nowStr = new Date().toISOString().slice(5, 16).replace('T', ' ');
  state.viewHistory = state.viewHistory.filter((item) => item.shop_id !== shopId);
  state.viewHistory.unshift({ shop_id: shopId, viewed_at: nowStr, mode });
  state.viewHistory = state.viewHistory.slice(0, 20);
  if (mode === '3d') {
    const shop = state.shops.find((s) => s.id === shopId);
    if (shop) shop.views_3d = (shop.views_3d ?? 0) + 1;
    addUserExp(10);
  }
  persist();
}

export function clearViewHistory(): void {
  state.viewHistory = [];
  persist();
  showToast('已清空查看记录');
}

export function record3dVisit(shopId: string): void {
  recordShopView(shopId, '3d');
}

export function recordNavClick(shopId: string): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (shop) {
    shop.nav_clicks = (shop.nav_clicks ?? 0) + 1;
    persist();
  }
}

export function recordVerifiedCheckIn(payload: {
  shopId: string;
  drinkName: string;
  verifyMethod: CheckInVerifyMethod;
  photoUrl?: string;
  note?: string;
}): boolean {
  let ok = false;
  requireUserAuth(() => {
    const shop = state.shops.find((s) => s.id === payload.shopId);
    if (!shop) return;
    const isGold = payload.verifyMethod === 'merchant_code';
    const today = new Date().toISOString().slice(0, 10);
    const existingIdx = state.checkIns.findIndex((c) => c.shop_id === shop.id);

    const record: CheckInRecord = {
      id: `chk_${Date.now().toString(36)}`,
      shop_id: shop.id,
      shop_name: shop.name,
      district: shop.district,
      visited_at: today,
      drink_name: payload.drinkName,
      verify_method: payload.verifyMethod,
      is_gold_verified: isGold || Boolean(state.checkIns[existingIdx]?.is_gold_verified),
      photo_url: payload.photoUrl,
      note:
        payload.note?.trim() ||
        (isGold
          ? `实店动态码认证 · 品尝「${payload.drinkName}」`
          : payload.verifyMethod === 'receipt_ai'
            ? `AI 小票核验通过 · 品尝「${payload.drinkName}」`
            : `现场咖啡实拍核验 · 品尝「${payload.drinkName}」`),
    };

    if (existingIdx >= 0) {
      state.checkIns.splice(existingIdx, 1, record);
    } else {
      state.checkIns.unshift(record);
    }

    const expGain = isGold ? 120 : 80;
    addUserExp(expGain);
    persist();
    ok = true;
    showToast(
      isGold
        ? `✦ 获得「${shop.short_name}」实店金标认证贴纸！经验 +${expGain}`
        : `✦ 核验通过！已贴入「${shop.short_name}」贴纸（${payload.drinkName}）`
    );
  });
  return ok;
}

export function recordQuickCheckIn(shopId: string, customNote?: string): void {
  const shop = state.shops.find((s) => s.id === shopId);
  const firstDrink = shop?.menu.categories[0]?.items[0]?.name || '招牌单品手冲';
  recordVerifiedCheckIn({
    shopId,
    drinkName: firstDrink,
    verifyMethod: 'cup_photo',
    note: customNote,
  });
}

/**
 * [预留合作商家能力] 商家端生成 60 秒一次性动态盖章码（绑定具体消费饮品）
 */
export function merchantGenerateStampCode(shopId: string, drinkName: string): MerchantStampCode | null {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return null;
  const now = Date.now();
  const code = `DL-${Math.floor(1000 + Math.random() * 9000)}`;
  const stamp: MerchantStampCode = {
    code,
    shop_id: shop.id,
    shop_name: shop.name,
    drink_name: drinkName,
    created_at: now,
    expires_at: now + 60 * 1000,
    used: false,
  };
  // 清理过期动态码
  state.merchantStampCodes = state.merchantStampCodes.filter((c) => c.expires_at > now && !c.used);
  state.merchantStampCodes.unshift(stamp);
  persist();
  showToast(`已生成 60 秒动态盖章码：${code}`);
  return stamp;
}

/**
 * C 端验证商家动态盖章码 -> 核销成功直接签发「实店金标认证贴纸」
 */
export function verifyMerchantStampCode(
  shopId: string,
  codeInput: string
): { success: boolean; message: string; drinkName?: string } {
  const clean = codeInput.trim().toUpperCase();
  const now = Date.now();
  const found = state.merchantStampCodes.find((c) => c.code.toUpperCase() === clean);

  if (!found) {
    return { success: false, message: '未找到该动态盖章码，请在商家工作台重新生成' };
  }
  if (found.shop_id !== shopId) {
    return { success: false, message: `该盖章码归属「${found.shop_name}」，非当前门店` };
  }
  if (found.used) {
    return { success: false, message: '该一次性盖章码已被使用' };
  }
  if (found.expires_at < now) {
    return { success: false, message: '该动态盖章码已超过 60 秒有效期，请请店员刷新' };
  }

  found.used = true;
  persist();
  recordVerifiedCheckIn({
    shopId,
    drinkName: found.drink_name,
    verifyMethod: 'merchant_code',
  });
  return {
    success: true,
    message: `✦ 实店金标认证成功！已记录品尝「${found.drink_name}」`,
    drinkName: found.drink_name,
  };
}

// --- B 端商家经营同步 ---

export function merchantUpdateCrowdLevel(shopId: string, level: CrowdLevel): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return;
  shop.crowd_level = level;
  persist();
  showToast(`门店状态已同步：${crowdMeta(level).label}`);
}

export function merchantToggleMenuItemAvailability(
  shopId: string,
  categoryName: string,
  itemName: string
): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return;
  const cat = shop.menu.categories.find((c) => c.name === categoryName);
  const item = cat?.items.find((i) => i.name === itemName);
  if (!item) return;
  item.is_available = item.is_available === false ? true : false;
  shop.menu.updated_at = new Date().toISOString().slice(0, 10);
  persist();
  showToast(item.is_available ? `已恢复在售：${item.name}` : `已标今日售罄：${item.name}`);
}

export function merchantAddMenuItem(shopId: string, categoryName: string, item: MenuItem): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return;
  let cat = shop.menu.categories.find((c) => c.name === categoryName);
  if (!cat) {
    cat = { name: categoryName, items: [] };
    shop.menu.categories.unshift(cat);
  }
  cat.items.unshift({ ...item, id: `m_${Date.now().toString(36)}`, is_available: true });
  shop.menu.updated_at = new Date().toISOString().slice(0, 10);
  persist();
  showToast(`已上架新品「${item.name}」至豆单`);
}

export function merchantGenerateCuteMenu(
  shopId: string,
  style: IllustratedMenuStyle,
  promptNote: string
): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return;
  const { coverUrl, innerUrl } = generateCuteMenuArtwork({
    shopName: shop.name,
    district: shop.district,
    promptNote: promptNote || shop.signature_note || '每日鲜烘精品手冲',
    style,
    categories: shop.menu.categories,
  });
  shop.visual_menu = {
    ...shop.visual_menu,
    source: 'ai_generated',
    style,
    prompt_note: promptNote,
    cover_image_url: coverUrl,
    inner_image_url: innerUrl,
    updated_at: new Date().toISOString().slice(0, 10),
  };
  persist();
  showToast('✦ 已生成可爱手绘菜单并同步至门店页');
}

export function merchantUploadMenuPhoto(
  shopId: string,
  dataUrl: string,
  target: 'cover' | 'inner' = 'cover'
): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return;
  shop.visual_menu = {
    ...shop.visual_menu,
    source: 'merchant_upload',
    cover_image_url: target === 'cover' ? dataUrl : shop.visual_menu.cover_image_url,
    inner_image_url: target === 'inner' ? dataUrl : dataUrl,
    updated_at: new Date().toISOString().slice(0, 10),
  };
  persist();
  showToast('✓ 已上传实拍菜单图并同步至门店页');
}

export function syncUpdatedHotspots(shopId: string, hotspots: ShopHotspot[]): void {
  const shop = state.shops.find((s) => s.id === shopId);
  if (shop) {
    shop.hotspots = JSON.parse(JSON.stringify(hotspots)) as ShopHotspot[];
  }
  saveMockShopHotspots(shopId, hotspots);
  persist();
}

export function resetDemoState(): void {
  window.localStorage.removeItem(PERSIST_KEY);
  const fresh = buildDefaultState();
  Object.assign(state, fresh);
  applyDomTheme(state.themeMode);
  showToast('已重置大连演示数据');
}

export function crowdMeta(level?: CrowdLevel): { label: string; color: string; dot: string } {
  switch (level) {
    case 'spacious':
      return { label: '空位充足', color: '#4B7B68', dot: '#529379' };
    case 'moderate':
      return { label: '客流适中', color: '#B08543', dot: '#C99B52' };
    case 'busy':
      return { label: '即将满座', color: '#B85D43', dot: '#D16D51' };
    case 'closed':
      return { label: '已打烊', color: '#8A8985', dot: '#A3A29E' };
    default:
      return { label: '营业中', color: '#4B7B68', dot: '#529379' };
  }
}

export function useAppStore() {
  const isMerchantMode = computed(() => state.role === 'merchant' && Boolean(state.merchantAccount));
  const merchantShop = computed(() =>
    state.merchantAccount
      ? state.shops.find((s) => s.id === state.merchantAccount?.shop_id) ?? state.shops[0]
      : null
  );
  const uniqueCheckedShopCount = computed(
    () => new Set(state.checkIns.map((c) => c.shop_id)).size
  );
  const userLevelInfo = computed(() => resolveLevelTier(state.userProfile?.exp ?? 0));

  return {
    state,
    uiState,
    isMerchantMode,
    merchantShop,
    uniqueCheckedShopCount,
    userLevelInfo,
  };
}
