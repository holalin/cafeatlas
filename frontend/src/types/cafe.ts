export type HotspotType = 'outlet' | 'menu' | 'seat' | 'equipment';

export type MenuTheme = 'warm_oak' | 'daylight_studio' | 'midnight_vinyl';

export type BuiltinSceneStyle = 'warm_oak' | 'daylight_studio' | 'midnight_vinyl';

export type CrowdLevel = 'spacious' | 'moderate' | 'busy' | 'closed';

export type UserRole = 'guest' | 'user' | 'merchant';

export type DalianDistrict =
  | '全部区域'
  | '中山区'
  | '西岗区'
  | '沙河口区'
  | '甘井子区'
  | '高新园区'
  | '旅顺口区'
  | '金普新区'
  | '普兰店区'
  | '瓦房店市'
  | '庄河市';

export type ConcreteDalianDistrict = Exclude<DalianDistrict, '全部区域'>;

export type IllustratedMenuStyle = 'cream_cute' | 'seaside_sketch' | 'vintage_print';

export type AppThemeMode = 'dawn' | 'midnight';

export type PassportCoverTheme = 'burgundy' | 'pine' | 'parchment' | 'navy';

export type PassportEmblemId =
  | 'seagull_wave'
  | 'vintage_tram'
  | 'xinghai_lighthouse'
  | 'nanshan_ginkgo';

export type PassportFrameStyle = 'double_line' | 'wave_crest' | 'minimal';

export type SmokingPolicy = 'no_smoking' | 'outdoor_only';

export type PriceRangeKey = 'all' | 'under30' | '30to50' | '50to80' | 'over80';

export type HoursFilterKey = 'all' | 'open_now' | 'early_bird' | 'late_night';

export type SortModeKey = 'distance' | 'popular' | 'price_asc';

export interface ShopFilterState {
  sortBy: SortModeKey;
  styles: string[];       // 精品手冲 / 自家烘焙 / 创意特调 / 海景落地窗 / 复古洋房 / 暖木极简 / 黑胶音乐
  priceRange: PriceRangeKey;
  facilities: string[];   // 有插座 / 安静办公 / 高速Wi-Fi / 有外摆 / 多人卡座 / 采光出片
  policies: string[];     // 宠物友好 / 全程禁烟 / 允许室外吸烟 / 有甜点简餐 / 自带杯减免
  hoursFilter: HoursFilterKey;
  crowdFilter: 'all' | 'spacious' | 'moderate';
}

export interface PassportInfo {
  claimed: boolean;
  city_code: string;
  city_name: string;
  passport_no: string;
  issued_at: string;
  first_arrived_at: string;       // 首次抵达大连时间（精确到时分）
  first_arrived_district: string; // 首次抵达定位城区
  first_arrived_coords: string;   // 首次抵达经纬度
  cover_theme: PassportCoverTheme;
  emblem_id: PassportEmblemId;
  frame_style: PassportFrameStyle;
}

export interface UserLocationState {
  status: 'idle' | 'granted' | 'denied';
  lng: number;
  lat: number;
  inDalian: boolean;
  cityName: string;
  nearestDistrict: ConcreteDalianDistrict;
  isSimulated: boolean;
  verifiedAt: string;
  firstArrivedDalianAt: string;
}

export interface ViewHistoryRecord {
  shop_id: string;
  viewed_at: string;
  mode: 'detail' | '3d';
}

export interface FeedbackSubmission {
  id: string;
  category: 'recommend_shop' | 'bug_or_advice';
  content: string;
  contact?: string;
  created_at: string;
}

export interface VisualMenuConfig {
  mode_default: 'flat' | '3d';
  source: 'ai_generated' | 'merchant_upload';
  style: IllustratedMenuStyle;
  prompt_note: string;
  cover_image_url: string;
  inner_image_url: string;
  updated_at: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export interface CameraConfig {
  initialPos: [number, number, number];
  target: [number, number, number];
  maxDistance: number;
  minDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  presets: CameraPreset[];
}

export interface ShopHotspot {
  id: string;
  type: HotspotType;
  title: string;
  detail?: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  cam_pos?: [number, number, number];
  sort_order?: number;
}

export interface MenuItem {
  id?: string;
  name: string;
  price: number;
  unit: string;
  origin?: string;
  process?: string;
  roast_level?: string;
  tags: string[];
  flavor_notes: string[];
  is_recommended: boolean;
  is_available?: boolean;
}

export interface MenuCategory {
  name: string;
  items: MenuItem[];
}

export interface ParsedMenu {
  shop_id: string;
  theme: MenuTheme;
  updated_at: string;
  categories: MenuCategory[];
}

export type CheckInVerifyMethod = 'receipt_ai' | 'cup_photo' | 'merchant_code';

export interface CheckInRecord {
  id: string;
  shop_id: string;
  shop_name: string;
  district: ConcreteDalianDistrict;
  visited_at: string;
  drink_name: string;
  verify_method: CheckInVerifyMethod;
  is_gold_verified: boolean;
  photo_url?: string;
  note: string;
}

export interface MerchantStampCode {
  code: string;
  shop_id: string;
  shop_name: string;
  drink_name: string;
  created_at: number;
  expires_at: number;
  used: boolean;
}

export interface ShopCard {
  id: string;
  name: string;
  short_name: string;
  brief: string;
  subtitle?: string;
  address: string;
  city: string;
  district: ConcreteDalianDistrict;
  landmark: string;
  phone?: string;
  lat: number;
  lng: number;
  distance_m: number;
  business_hours: string;
  open_hour: number;       // 如 8.5 表示 08:30
  close_hour: number;      // 如 22 表示 22:00
  avg_price: number;
  crowd_level: CrowdLevel;
  wifi_speed?: string;
  pet_friendly: boolean;
  smoking_policy: SmokingPolicy;
  has_outdoor_seating: boolean;
  has_pastry: boolean;
  own_cup_discount: boolean;
  facilities: string[];
  tags: string[];
  poster_url: string;
  splat_size_kb: number;
  menu_theme: MenuTheme;
  scene_style?: BuiltinSceneStyle;
  signature_note?: string;
  outlet_count?: string;
  views_3d?: number;
  nav_clicks?: number;
}

export interface ShopDetail extends ShopCard {
  splat_url: string;
  camera_config: CameraConfig;
  hotspots: ShopHotspot[];
  menu: ParsedMenu;
  visual_menu: VisualMenuConfig;
}

export interface ProjectedHotspot {
  hotspot: ShopHotspot;
  x: number;
  y: number;
  visible: boolean;
  depth: number;
}

export interface WechatUserProfile {
  openid: string;
  nickname: string;
  phone: string;
  avatar_initial: string;
  avatar_color: string;
  bio: string;
  home_district: ConcreteDalianDistrict;
  taste_tags: string[];
  level_title: string;
  exp: number;
  joined_at: string;
}

export interface MerchantAccount {
  merchant_id: string;
  shop_id: string;
  shop_name: string;
  owner_name: string;
  phone: string;
  verified: boolean;
  plan_name: string;
}

export interface MerchantApplication {
  id: string;
  shop_name: string;
  district: string;
  address: string;
  contact_name: string;
  phone: string;
  need_3d_scan: boolean;
  status: 'pending' | 'approved';
  submitted_at: string;
}

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export type AnalyticsEventName =
  | 'splat_loaded'
  | 'stay_duration'
  | 'hotspot_click'
  | 'nav_click'
  | 'menu_open'
  | 'share_card_generate';
