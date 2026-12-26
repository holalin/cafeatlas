import { generateCuteMenuArtwork } from '@/utils/menuArtGenerator';
import type {
  BuiltinSceneStyle,
  ConcreteDalianDistrict,
  CrowdLevel,
  DalianDistrict,
  IllustratedMenuStyle,
  MenuCategory,
  ShopDetail,
  SmokingPolicy,
} from '@/types/cafe';

export interface DalianDistrictMeta {
  name: ConcreteDalianDistrict;
  center: [number, number]; // [lng, lat]
  zoom: number;
  landmark: string;
  catalogTotal: number; // 贝壳式全区总览显示的大连该区已收录咖啡馆参考量级
}

export const DALIAN_DISTRICTS_META: DalianDistrictMeta[] = [
  { name: '中山区', center: [121.658, 38.918], zoom: 13.4, landmark: '南山 · 东港', catalogTotal: 48 },
  { name: '西岗区', center: [121.615, 38.915], zoom: 13.8, landmark: '长春路 · 俄罗斯风情街', catalogTotal: 29 },
  { name: '沙河口区', center: [121.576, 38.885], zoom: 13.4, landmark: '星海广场 · 黑石礁', catalogTotal: 62 },
  { name: '甘井子区', center: [121.595, 38.965], zoom: 12.8, landmark: '华南 · 钻石湾', catalogTotal: 35 },
  { name: '高新园区', center: [121.524, 38.864], zoom: 13.5, landmark: '七贤岭 · 凌水湾', catalogTotal: 31 },
  { name: '旅顺口区', center: [121.262, 38.818], zoom: 12.6, landmark: '太阳沟 · 旅顺港', catalogTotal: 18 },
  { name: '金普新区', center: [121.795, 39.065], zoom: 12.2, landmark: '开发区 · 金石滩', catalogTotal: 26 },
  { name: '普兰店区', center: [121.966, 39.396], zoom: 12.2, landmark: '中心街 · 莲山', catalogTotal: 9 },
  { name: '瓦房店市', center: [122.002, 39.627], zoom: 12.0, landmark: '复州城 · 将军石', catalogTotal: 11 },
  { name: '庄河市', center: [122.971, 39.698], zoom: 11.8, landmark: '黄海海滨', catalogTotal: 8 },
];

export const ALL_DALIAN_DISTRICTS: DalianDistrict[] = [
  '全部区域',
  ...DALIAN_DISTRICTS_META.map((d) => d.name),
];

export const DALIAN_DEFAULT_USER_POS: [number, number] = [121.622, 38.914];

export function calcDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

function createPosterSvg(
  title: string,
  subtitle: string,
  accent: string,
  bgStart: string,
  bgEnd: string,
  badge: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}" />
        <stop offset="100%" stop-color="${bgEnd}" />
      </linearGradient>
      <radialGradient id="sun" cx="78%" cy="22%" r="52%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.42" />
        <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="640" height="400" fill="url(#g)" />
    <rect width="640" height="400" fill="url(#sun)" />
    <circle cx="515" cy="96" r="70" fill="none" stroke="${accent}" stroke-opacity="0.38" stroke-width="1.5" stroke-dasharray="5 5"/>
    <path d="M515 62 L522 89 L549 96 L522 103 L515 130 L508 103 L481 96 L508 89 Z" fill="${accent}" opacity="0.86"/>
    <rect x="38" y="36" width="164" height="30" rx="15" fill="#FFFFFF" fill-opacity="0.88" stroke="${accent}" stroke-opacity="0.4"/>
    <text x="120" y="56" text-anchor="middle" fill="#1C1C1E" font-size="13" font-family="sans-serif" font-weight="600">${badge}</text>
    <path d="M38 278 H602" stroke="${accent}" stroke-opacity="0.32" stroke-width="1.2"/>
    <text x="38" y="324" fill="#1C1C1E" font-size="30" font-family="Georgia, serif" font-weight="700">${title}</text>
    <text x="38" y="356" fill="#5D5B57" font-size="14" font-family="sans-serif" letter-spacing="1">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface RawShopSeed {
  id: string;
  name: string;
  short_name: string;
  brief: string;
  subtitle: string;
  address: string;
  district: ConcreteDalianDistrict;
  landmark: string;
  phone: string;
  lat: number;
  lng: number;
  business_hours: string;
  open_hour: number;
  close_hour: number;
  avg_price: number;
  crowd_level: CrowdLevel;
  wifi_speed: string;
  pet_friendly: boolean;
  smoking_policy: SmokingPolicy;
  has_outdoor_seating: boolean;
  has_pastry: boolean;
  own_cup_discount: boolean;
  facilities: string[];
  tags: string[];
  scene_style: BuiltinSceneStyle;
  menu_style: IllustratedMenuStyle;
  accent: string;
  bgStart: string;
  bgEnd: string;
  signature_note: string;
  outlet_count: string;
  views_3d: number;
  nav_clicks: number;
  categories: MenuCategory[];
}

function makeShop(seed: RawShopSeed): ShopDetail {
  const { coverUrl, innerUrl } = generateCuteMenuArtwork({
    shopName: seed.name,
    district: seed.district,
    promptNote: seed.signature_note,
    style: seed.menu_style,
    categories: seed.categories,
  });

  const isDaylight = seed.scene_style === 'daylight_studio';
  const isVinyl = seed.scene_style === 'midnight_vinyl';

  return {
    id: seed.id,
    name: seed.name,
    short_name: seed.short_name,
    brief: seed.brief,
    subtitle: seed.subtitle,
    address: seed.address,
    city: '大连',
    district: seed.district,
    landmark: seed.landmark,
    phone: seed.phone,
    lat: seed.lat,
    lng: seed.lng,
    distance_m: calcDistanceMeters(
      DALIAN_DEFAULT_USER_POS[1],
      DALIAN_DEFAULT_USER_POS[0],
      seed.lat,
      seed.lng
    ),
    business_hours: seed.business_hours,
    open_hour: seed.open_hour,
    close_hour: seed.close_hour,
    avg_price: seed.avg_price,
    crowd_level: seed.crowd_level,
    wifi_speed: seed.wifi_speed,
    pet_friendly: seed.pet_friendly,
    smoking_policy: seed.smoking_policy,
    has_outdoor_seating: seed.has_outdoor_seating,
    has_pastry: seed.has_pastry,
    own_cup_discount: seed.own_cup_discount,
    facilities: seed.facilities,
    tags: seed.tags,
    poster_url: createPosterSvg(
      seed.short_name,
      `${seed.district} · ${seed.landmark}`,
      seed.accent,
      seed.bgStart,
      seed.bgEnd,
      `${seed.district} · 3D实景`
    ),
    splat_url: `builtin://${seed.scene_style}`,
    splat_size_kb: isDaylight ? 7120 : 6480,
    menu_theme: seed.scene_style,
    scene_style: seed.scene_style,
    signature_note: seed.signature_note,
    outlet_count: seed.outlet_count,
    views_3d: seed.views_3d,
    nav_clicks: seed.nav_clicks,
    camera_config: isDaylight
      ? {
          initialPos: [4.1, 2.15, 4.3],
          target: [0, 1.0, 0],
          maxDistance: 8.8,
          minDistance: 1.4,
          minPolarAngle: 0.45,
          maxPolarAngle: 1.5,
          presets: [
            { id: 'overview', label: '空间全览', pos: [4.1, 2.15, 4.3], target: [0, 1.0, 0] },
            { id: 'desk', label: '办公长桌', pos: [1.3, 1.65, 2.9], target: [1.65, 0.85, 0.25] },
            { id: 'bar', label: '咖啡吧台', pos: [-1.45, 1.6, 2.25], target: [-1.35, 1.1, -1.2] },
          ],
        }
      : {
          initialPos: [3.8, 2.05, 4.5],
          target: [0, 1.0, 0],
          maxDistance: 8.2,
          minDistance: 1.35,
          minPolarAngle: 0.48,
          maxPolarAngle: 1.5,
          presets: [
            { id: 'overview', label: '入户全景', pos: [3.8, 2.05, 4.5], target: [0, 1.0, 0] },
            { id: 'bar', label: isVinyl ? '特调主吧' : '手冲吧台', pos: [-0.35, 1.62, 2.15], target: [-1.15, 1.08, -1.15] },
            { id: 'window', label: isVinyl ? '黑胶沙发' : '靠窗插座', pos: [1.45, 1.48, 2.05], target: [2.65, 0.85, -0.45] },
          ],
        },
    hotspots: [
      {
        id: `${seed.id}-hs1`,
        type: 'outlet',
        title: seed.outlet_count,
        detail: `${seed.signature_note}，电源分布清晰，支持电脑长时间专注办公。`,
        pos_x: isDaylight ? 1.65 : 2.65,
        pos_y: 0.92,
        pos_z: isDaylight ? 0.25 : -0.45,
        cam_pos: isDaylight ? [0.95, 1.6, 2.55] : [1.35, 1.45, 1.85],
        sort_order: 1,
      },
      {
        id: `${seed.id}-hs2`,
        type: 'menu',
        title: isVinyl ? '创意特调主吧' : '手冲品鉴吧台',
        detail: '开放式吧台可与咖啡师交流产区风味与冲煮参数，支持自带杯减免。',
        pos_x: -1.15,
        pos_y: 1.24,
        pos_z: -1.15,
        cam_pos: [-0.25, 1.6, 2.0],
        sort_order: 2,
      },
      {
        id: `${seed.id}-hs3`,
        type: 'seat',
        title: isDaylight ? '落地窗采光位' : '阳光双人卡座',
        detail: '桌距舒适不拥挤，自然光线柔和适合看书或小聚。',
        pos_x: isDaylight ? 2.75 : 0.9,
        pos_y: isDaylight ? 1.45 : 0.85,
        pos_z: isDaylight ? -0.9 : 1.55,
        cam_pos: isDaylight ? [0.85, 1.65, 1.65] : [-1.1, 1.75, 3.6],
        sort_order: 3,
      },
    ],
    menu: {
      shop_id: seed.id,
      theme: seed.scene_style,
      updated_at: '2026-12-19',
      categories: seed.categories,
    },
    visual_menu: {
      mode_default: '3d',
      source: 'ai_generated',
      style: seed.menu_style,
      prompt_note: seed.signature_note,
      cover_image_url: coverUrl,
      inner_image_url: innerUrl,
      updated_at: '2026-12-19',
    },
  };
}

export const INITIAL_MOCK_SHOPS: ShopDetail[] = [
  // 1. 中山区 - 南山
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440001',
    name: '屿光手冲馆 · Coast & Drip',
    short_name: '屿光手冲馆',
    brief: '南山老洋房暖木手冲 · 靠窗 8 组插座',
    subtitle: '中山区南山街老洋房 1 层 · 单品手冲空间',
    address: '大连市中山区南山街 66 号老洋房 1 层',
    district: '中山区',
    landmark: '南山老街',
    phone: '0411-8280-6612',
    lat: 38.9112,
    lng: 121.652,
    business_hours: '08:00 - 20:00',
    open_hour: 8,
    close_hour: 20,
    avg_price: 46,
    crowd_level: 'spacious',
    wifi_speed: '280 Mbps 实测',
    pet_friendly: true,
    smoking_policy: 'outdoor_only',
    has_outdoor_seating: true,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '安静办公', '高速Wi-Fi', '有外摆', '采光出片'],
    tags: ['精品手冲', '复古洋房', '暖木极简'],
    scene_style: 'warm_oak',
    menu_style: 'cream_cute',
    accent: '#B89253',
    bgStart: '#F6F1E7',
    bgEnd: '#E7DEC9',
    signature_note: '南山老洋房暖木吧台，午后阳光斜射百叶窗，手冲花香干净清透',
    outlet_count: '靠窗 8 组五孔 + USB-C',
    views_3d: 842,
    nav_clicks: 164,
    categories: [
      {
        name: '单品手冲 Single Origin',
        items: [
          {
            name: '埃塞俄比亚 · 耶加雪菲 果丁丁',
            price: 42,
            unit: '杯',
            origin: '埃塞俄比亚 盖德奥 · 2050m',
            process: '精致水洗',
            roast_level: '浅烘',
            tags: ['水洗', '浅烘'],
            flavor_notes: ['白花', '柑橘', '蜂蜜感'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '巴拿马 · 翡翠庄园绿标瑰夏',
            price: 68,
            unit: '杯',
            origin: '巴拿马 波奎特 · 1750m',
            process: '传统水洗',
            roast_level: '极浅烘',
            tags: ['瑰夏', '极浅烘'],
            flavor_notes: ['茉莉花茶', '佛手柑', '白桃汁'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
      {
        name: '意式与手作烘焙',
        items: [
          {
            name: '南山暖木 Dirty · 冰博克特浓',
            price: 36,
            unit: '杯',
            origin: '自烘中深拼配',
            process: '日晒拼配',
            roast_level: '中深烘',
            tags: ['招牌奶咖'],
            flavor_notes: ['太妃糖', '烘烤杏仁'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '焦糖海盐巴斯克芝士',
            price: 38,
            unit: '份',
            tags: ['每日现烤'],
            flavor_notes: ['流心芝士', '微焦表皮'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 2. 中山区 - 东港
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440002',
    name: '浪屿海景咖啡 · East Harbor',
    short_name: '浪屿海景咖啡',
    brief: '东港一线海景落地窗 · 每席 65W 快充',
    subtitle: '东港商务区港东五街 · 270° 观海安静办公',
    address: '大连市中山区港东五街 18 号海韵楼 2 层',
    district: '中山区',
    landmark: '东港海畔',
    phone: '0411-8271-5520',
    lat: 38.9268,
    lng: 121.6785,
    business_hours: '08:00 - 21:30',
    open_hour: 8,
    close_hour: 21.5,
    avg_price: 44,
    crowd_level: 'moderate',
    wifi_speed: '420 Mbps 企业光纤',
    pet_friendly: false,
    smoking_policy: 'no_smoking',
    has_outdoor_seating: false,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '安静办公', '高速Wi-Fi', '多人卡座', '采光出片'],
    tags: ['海景落地窗', '精品手冲', '暖木极简'],
    scene_style: 'daylight_studio',
    menu_style: 'seaside_sketch',
    accent: '#527E6C',
    bgStart: '#F2F5F4',
    bgEnd: '#E1E9E6',
    signature_note: '直面东港海平面，全席 65W 弹出式插座配柔光帘，静音不打扰',
    outlet_count: '每席 65W 弹出插座（18 组）',
    views_3d: 1120,
    nav_clicks: 238,
    categories: [
      {
        name: '海景冷萃与 SOE',
        items: [
          {
            name: '东港海风冷萃 · 哥斯达黎加音乐家',
            price: 38,
            unit: '瓶',
            origin: '哥斯达黎加 塔拉珠 · 1900m',
            process: '葡萄干蜜处理',
            roast_level: '浅中烘',
            tags: ['16h冰滴'],
            flavor_notes: ['熟草莓', '朗姆酒香', '奶油顺滑'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '海盐桂花乌龙拿铁',
            price: 40,
            unit: '杯',
            tags: ['低糖茶咖'],
            flavor_notes: ['金桂花蜜', '炭焙乌龙'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 3. 西岗区 - 长春路
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440003',
    name: '琥珀巷弄 · Amber Vinyl',
    short_name: '琥珀巷弄',
    brief: '长春路红砖复古院落 · 黑胶夜咖特调',
    subtitle: '西岗区长春路红砖院落 · 日咖夜酒黑胶空间',
    address: '大连市西岗区长春路 142 号红砖院落 1 层',
    district: '西岗区',
    landmark: '长春路老街',
    phone: '0411-8369-7712',
    lat: 38.9165,
    lng: 121.6152,
    business_hours: '10:00 - 23:30',
    open_hour: 10,
    close_hour: 23.5,
    avg_price: 54,
    crowd_level: 'spacious',
    wifi_speed: '180 Mbps',
    pet_friendly: true,
    smoking_policy: 'outdoor_only',
    has_outdoor_seating: true,
    has_pastry: false,
    own_cup_discount: false,
    facilities: ['有插座', '有外摆', '多人卡座'],
    tags: ['创意特调', '复古洋房', '黑胶音乐'],
    scene_style: 'midnight_vinyl',
    menu_style: 'vintage_print',
    accent: '#A86744',
    bgStart: '#F5EEE6',
    bgEnd: '#E5D5C4',
    signature_note: '黑胡桃木主吧配 2700K 暖光吊灯，日咖夜酒的黑胶听音院落',
    outlet_count: '吧台内侧 6 组黄铜插座',
    views_3d: 765,
    nav_clicks: 152,
    categories: [
      {
        name: '红砖院落特调 Signature',
        items: [
          {
            name: '琥珀陈皮冷萃 · Amber Peel',
            price: 48,
            unit: '杯',
            origin: '埃塞日晒冷萃基底',
            process: '低温慢浸 + 十年陈皮',
            roast_level: '中烘',
            tags: ['招牌特调'],
            flavor_notes: ['柑橘陈香', '乌梅酸甜', '雪松尾调'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '黑胶雪莉酒桶脏咖',
            price: 54,
            unit: '杯',
            origin: '洪都拉斯雪莉桶豆',
            process: '橡木桶发酵',
            roast_level: '中深烘',
            tags: ['酒香不含酒精'],
            flavor_notes: ['香草波本', '黑樱桃'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 4. 沙河口区 - 星海广场
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440004',
    name: '白昼画室 · Xinghai Loft',
    short_name: '白昼画室',
    brief: '星海湾落日落地窗 · 全程禁烟静音办公',
    subtitle: '沙河口区星海广场畔 2 层 · 设计师静谧据点',
    address: '大连市沙河口区星海广场东侧 12 号 2 层',
    district: '沙河口区',
    landmark: '星海广场',
    phone: '0411-8480-9102',
    lat: 38.8825,
    lng: 121.5882,
    business_hours: '08:30 - 21:00',
    open_hour: 8.5,
    close_hour: 21,
    avg_price: 40,
    crowd_level: 'spacious',
    wifi_speed: '350 Mbps 光纤',
    pet_friendly: false,
    smoking_policy: 'no_smoking',
    has_outdoor_seating: false,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '安静办公', '高速Wi-Fi', '采光出片'],
    tags: ['海景落地窗', '暖木极简', '精品手冲'],
    scene_style: 'daylight_studio',
    menu_style: 'cream_cute',
    accent: '#B5905B',
    bgStart: '#F7F4EE',
    bgEnd: '#EAE2D3',
    signature_note: '面向星海湾跨海大桥夕阳视角，低声交谈区与静音办公长桌分离',
    outlet_count: '全场 16 组桌面插座',
    views_3d: 910,
    nav_clicks: 194,
    categories: [
      {
        name: '星海窗畔精选',
        items: [
          {
            name: '星海白昼拿铁 · 焦糖海盐',
            price: 38,
            unit: '杯',
            origin: '巴西/埃塞拼配',
            process: '蜜处理拼配',
            roast_level: '中烘',
            tags: ['招牌奶咖'],
            flavor_notes: ['焦糖海盐', '烤榛果', '丝滑奶泡'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '危地马拉 · 薇薇特南果手冲',
            price: 44,
            unit: '杯',
            origin: '危地马拉 · 1700m',
            process: '水洗',
            roast_level: '浅中烘',
            tags: ['平衡百搭'],
            flavor_notes: ['烤坚果', '可可脂', '甜橙'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 5. 沙河口区 - 黑石礁
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440005',
    name: '礁石烘豆室 · Reef Roastery',
    short_name: '礁石烘豆室',
    brief: '黑石礁自家直火烘焙 · 12 支单品豆墙',
    subtitle: '沙河口区黑石礁尖山街 · 独立微批次烘焙工坊',
    address: '大连市沙河口区黑石礁尖山街 35 号',
    district: '沙河口区',
    landmark: '黑石礁海畔',
    phone: '0411-8467-2308',
    lat: 38.8758,
    lng: 121.5594,
    business_hours: '09:00 - 19:30',
    open_hour: 9,
    close_hour: 19.5,
    avg_price: 42,
    crowd_level: 'spacious',
    wifi_speed: '200 Mbps',
    pet_friendly: true,
    smoking_policy: 'no_smoking',
    has_outdoor_seating: true,
    has_pastry: false,
    own_cup_discount: true,
    facilities: ['有插座', '有外摆'],
    tags: ['自家烘焙', '精品手冲', '暖木极简'],
    scene_style: 'warm_oak',
    menu_style: 'vintage_print',
    accent: '#9C6B3B',
    bgStart: '#F5EFE6',
    bgEnd: '#E6D9C5',
    signature_note: '店内直火 3kg 烘焙机每周三出炉，现场闻香挑豆手冲',
    outlet_count: '窗台 6 组电源插座',
    views_3d: 628,
    nav_clicks: 129,
    categories: [
      {
        name: '自家微批次烘焙豆单',
        items: [
          {
            name: '埃塞俄比亚 · 花魁 7.0 日晒',
            price: 46,
            unit: '杯',
            origin: '埃塞俄比亚 古吉 · 2200m',
            process: '慢速日晒',
            roast_level: '浅烘',
            tags: ['自家烘焙'],
            flavor_notes: ['草莓奶油', '热带水果'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '云南保山 · 佐园微批次厌氧',
            price: 38,
            unit: '杯',
            origin: '中国 云南保山 · 1650m',
            process: '双重厌氧蜜处理',
            roast_level: '浅中烘',
            tags: ['国豆精品'],
            flavor_notes: ['红茶蜜桃', '焦糖杏干'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 6. 高新园区 - 凌水湾
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440006',
    name: '北纬38° 书咖 · 38°N Studio',
    short_name: '北纬38°书咖',
    brief: '凌水海畔静音自习书咖 · 全席 65W 快充',
    subtitle: '高新园区凌水路海畔 · 远程办公与阅读空间',
    address: '大连市高新园区凌水路 198 号观海裙楼 1 层',
    district: '高新园区',
    landmark: '七贤岭 · 凌水湾',
    phone: '0411-8479-3800',
    lat: 38.862,
    lng: 121.524,
    business_hours: '08:00 - 22:30',
    open_hour: 8,
    close_hour: 22.5,
    avg_price: 28,
    crowd_level: 'moderate',
    wifi_speed: '500 Mbps 双线千兆',
    pet_friendly: false,
    smoking_policy: 'no_smoking',
    has_outdoor_seating: false,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '安静办公', '高速Wi-Fi', '多人卡座'],
    tags: ['海景落地窗', '暖木极简'],
    scene_style: 'daylight_studio',
    menu_style: 'seaside_sketch',
    accent: '#527E6C',
    bgStart: '#F3F4F1',
    bgEnd: '#E2E6DF',
    signature_note: '面向凌水湾安静海岸，独立书架隔断 + 每座独立护眼台灯与快充',
    outlet_count: '全席 22 组五孔 + Type-C',
    views_3d: 715,
    nav_clicks: 148,
    categories: [
      {
        name: '高性价比办公续航',
        items: [
          {
            name: '北纬38° 冰萃椰青美式',
            price: 28,
            unit: '杯',
            origin: '哥伦比亚水洗 SOE',
            process: '水洗',
            roast_level: '浅中烘',
            tags: ['办公常点'],
            flavor_notes: ['清甜椰青', '青柠果酸'],
            is_recommended: true,
            is_available: true,
          },
          {
            name: '巴拿马 · 波奎特卡杜艾手冲',
            price: 36,
            unit: '杯',
            origin: '巴拿马 波奎特 · 1600m',
            process: '蜜处理',
            roast_level: '浅中烘',
            tags: ['柔和甜感'],
            flavor_notes: ['焦糖红茶', '甜橙'],
            is_recommended: false,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 7. 甘井子区 - 钻石湾
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440007',
    name: '潮汐烘焙咖啡 · Tide Bay',
    short_name: '潮汐烘焙咖啡',
    brief: '钻石湾海滨社区店 · 宠物友好大外摆',
    subtitle: '甘井子区钻石湾滨海公园旁 · 社区烘焙馆',
    address: '大连市甘井子区钻石湾滨海路 88 号底商',
    district: '甘井子区',
    landmark: '钻石湾海滨',
    phone: '0411-8655-1208',
    lat: 38.9625,
    lng: 121.628,
    business_hours: '08:00 - 20:30',
    open_hour: 8,
    close_hour: 20.5,
    avg_price: 29,
    crowd_level: 'spacious',
    wifi_speed: '220 Mbps',
    pet_friendly: true,
    smoking_policy: 'outdoor_only',
    has_outdoor_seating: true,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '有外摆', '多人卡座', '采光出片'],
    tags: ['自家烘焙', '海景落地窗', '暖木极简'],
    scene_style: 'warm_oak',
    menu_style: 'cream_cute',
    accent: '#688FA1',
    bgStart: '#F4F6F6',
    bgEnd: '#E3EAEB',
    signature_note: '面朝大连湾日出，超大草坪宠物友好外摆与现烤可颂',
    outlet_count: '室内长桌 10 组插座',
    views_3d: 512,
    nav_clicks: 118,
    categories: [
      {
        name: '社区招牌豆单',
        items: [
          {
            name: '钻石湾海盐冰拿铁',
            price: 28,
            unit: '杯',
            origin: '自家中烘拼配',
            process: '日晒/水洗',
            roast_level: '中烘',
            tags: ['高性价比'],
            flavor_notes: ['海盐奶盖', '烤榛果'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 8. 旅顺口区 - 太阳沟
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440008',
    name: '银杏院落咖啡 · Ginkgo Yard',
    short_name: '银杏院落咖啡',
    brief: '太阳沟百年历史街区 · 独立庭院手冲',
    subtitle: '旅顺口区太阳沟光荣街 · 老洋房银杏庭院',
    address: '大连市旅顺口区太阳沟光荣街 29 号独立院落',
    district: '旅顺口区',
    landmark: '太阳沟老街',
    phone: '0411-8638-4510',
    lat: 38.8185,
    lng: 121.258,
    business_hours: '09:30 - 19:30',
    open_hour: 9.5,
    close_hour: 19.5,
    avg_price: 48,
    crowd_level: 'spacious',
    wifi_speed: '160 Mbps',
    pet_friendly: true,
    smoking_policy: 'outdoor_only',
    has_outdoor_seating: true,
    has_pastry: true,
    own_cup_discount: false,
    facilities: ['有插座', '有外摆', '采光出片'],
    tags: ['复古洋房', '精品手冲', '创意特调'],
    scene_style: 'warm_oak',
    menu_style: 'vintage_print',
    accent: '#B68944',
    bgStart: '#F7F1E4',
    bgEnd: '#E9DCC0',
    signature_note: '藏在太阳沟百年老洋房与古银杏树下的静谧庭院手冲馆',
    outlet_count: '室内靠窗 6 组插座',
    views_3d: 488,
    nav_clicks: 96,
    categories: [
      {
        name: '太阳沟限定手冲',
        items: [
          {
            name: '旅顺秋桂冷萃特调',
            price: 44,
            unit: '杯',
            origin: '埃塞俄比亚水洗冷萃',
            process: '桂花冷浸',
            roast_level: '浅烘',
            tags: ['限定特调'],
            flavor_notes: ['银杏蜂蜜', '清甜秋桂'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 9. 金普新区 - 金石滩 / 开发区
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440009',
    name: '山海悬崖咖啡 · Cliff Roast',
    short_name: '山海悬崖咖啡',
    brief: '金石滩观海全景露台 · 宠物友好出片',
    subtitle: '金普新区金石滩海滨路 · 度假感海景咖啡',
    address: '大连市金普新区金石滩海滨东路 16 号观海露台',
    district: '金普新区',
    landmark: '金石滩海岸',
    phone: '0411-8790-2288',
    lat: 39.078,
    lng: 121.992,
    business_hours: '09:00 - 21:00',
    open_hour: 9,
    close_hour: 21,
    avg_price: 56,
    crowd_level: 'moderate',
    wifi_speed: '200 Mbps',
    pet_friendly: true,
    smoking_policy: 'outdoor_only',
    has_outdoor_seating: true,
    has_pastry: true,
    own_cup_discount: false,
    facilities: ['有外摆', '多人卡座', '采光出片'],
    tags: ['海景落地窗', '创意特调'],
    scene_style: 'daylight_studio',
    menu_style: 'seaside_sketch',
    accent: '#4F7B8A',
    bgStart: '#F2F5F7',
    bgEnd: '#DDE7EC',
    signature_note: '270° 俯瞰金石滩奇石海岸线，海风露台与特调冷萃',
    outlet_count: '室内落地窗 8 组插座',
    views_3d: 690,
    nav_clicks: 175,
    categories: [
      {
        name: '海滨特调与手冲',
        items: [
          {
            name: '金石落日西柚气泡美式',
            price: 46,
            unit: '杯',
            origin: '哥伦比亚水洗 SOE',
            process: '水洗',
            roast_level: '浅烘',
            tags: ['清爽拍照'],
            flavor_notes: ['鲜榨红柚', '绵密气泡'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 10. 普兰店区
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440010',
    name: '莲山慢焙 · Lotus Roasters',
    short_name: '莲山慢焙',
    brief: '普兰店独立自家烘焙 · 安静木质空间',
    subtitle: '普兰店区中心路 · 小城精品手冲与烘焙',
    address: '大连市普兰店区中心路二段 52 号',
    district: '普兰店区',
    landmark: '莲山街区',
    phone: '0411-8312-9090',
    lat: 39.394,
    lng: 121.964,
    business_hours: '08:30 - 20:00',
    open_hour: 8.5,
    close_hour: 20,
    avg_price: 27,
    crowd_level: 'spacious',
    wifi_speed: '240 Mbps',
    pet_friendly: false,
    smoking_policy: 'no_smoking',
    has_outdoor_seating: false,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '安静办公', '高速Wi-Fi'],
    tags: ['自家烘焙', '精品手冲', '暖木极简'],
    scene_style: 'warm_oak',
    menu_style: 'cream_cute',
    accent: '#9C7B52',
    bgStart: '#F7F3EC',
    bgEnd: '#E9DFCF',
    signature_note: '普兰店少见的精品自烘焙馆，安静舒适且价格亲民',
    outlet_count: '靠墙卡座 10 组插座',
    views_3d: 264,
    nav_clicks: 58,
    categories: [
      {
        name: '每日新鲜烘焙',
        items: [
          {
            name: '莲山蜜桃乌龙拿铁',
            price: 26,
            unit: '杯',
            tags: ['招牌'],
            flavor_notes: ['白桃清香', '丝绒牛奶'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 11. 瓦房店市
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440011',
    name: '复州旧时光 · Old Town Drip',
    short_name: '复州旧时光',
    brief: '瓦房店复古黑胶手冲 · 深夜微醺夜咖',
    subtitle: '瓦房店市西长春路 · 复古木质手冲与黑胶',
    address: '大连市瓦房店市西长春路 108 号',
    district: '瓦房店市',
    landmark: '瓦房店老城',
    phone: '0411-8561-3377',
    lat: 39.627,
    lng: 122.002,
    business_hours: '10:00 - 22:30',
    open_hour: 10,
    close_hour: 22.5,
    avg_price: 34,
    crowd_level: 'spacious',
    wifi_speed: '200 Mbps',
    pet_friendly: true,
    smoking_policy: 'outdoor_only',
    has_outdoor_seating: true,
    has_pastry: false,
    own_cup_discount: true,
    facilities: ['有插座', '有外摆', '多人卡座'],
    tags: ['复古洋房', '黑胶音乐', '精品手冲'],
    scene_style: 'midnight_vinyl',
    menu_style: 'vintage_print',
    accent: '#A87448',
    bgStart: '#F5EFE7',
    bgEnd: '#E5D8C7',
    signature_note: '老城红砖与黑胶音乐交织的静谧手冲小馆，营业至深夜',
    outlet_count: '吧台与窗位 8 组插座',
    views_3d: 290,
    nav_clicks: 64,
    categories: [
      {
        name: '经典手冲',
        items: [
          {
            name: '哥伦比亚 · 圣奥古斯丁手冲',
            price: 34,
            unit: '杯',
            origin: '哥伦比亚 · 1800m',
            process: '水洗',
            roast_level: '中浅烘',
            tags: ['顺滑甜感'],
            flavor_notes: ['烤坚果', '焦糖柑橘'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),

  // 12. 庄河市
  makeShop({
    id: '550e8400-e29b-41d4-a716-446655440012',
    name: '黄海微风咖啡 · Sea Breeze',
    short_name: '黄海微风咖啡',
    brief: '庄河黄海海滨落地窗 · 清爽水果特调',
    subtitle: '庄河市滨海大街 · 面海落地窗慢时光',
    address: '大连市庄河市滨海大街 36 号观海座',
    district: '庄河市',
    landmark: '庄河海滨',
    phone: '0411-8981-6620',
    lat: 39.696,
    lng: 122.971,
    business_hours: '08:30 - 20:30',
    open_hour: 8.5,
    close_hour: 20.5,
    avg_price: 32,
    crowd_level: 'spacious',
    wifi_speed: '180 Mbps',
    pet_friendly: true,
    smoking_policy: 'no_smoking',
    has_outdoor_seating: true,
    has_pastry: true,
    own_cup_discount: true,
    facilities: ['有插座', '有外摆', '采光出片'],
    tags: ['海景落地窗', '创意特调'],
    scene_style: 'daylight_studio',
    menu_style: 'seaside_sketch',
    accent: '#527E6C',
    bgStart: '#F2F6F4',
    bgEnd: '#DFE8E4',
    signature_note: '庄河黄海海风与现摘大草莓特调，轻松治愈的海畔小馆',
    outlet_count: '窗边 6 组五孔插座',
    views_3d: 235,
    nav_clicks: 49,
    categories: [
      {
        name: '庄河风物限定',
        items: [
          {
            name: '庄河红颜草莓冰拿铁',
            price: 32,
            unit: '杯',
            tags: ['本地风物'],
            flavor_notes: ['新鲜草莓果酱', '清甜牛乳'],
            is_recommended: true,
            is_available: true,
          },
        ],
      },
    ],
  }),
];

const LOCAL_HOTSPOTS_KEY = 'cafeatlas_dalian_hotspots_v4';

export function loadMockShopsWithOverrides(): ShopDetail[] {
  let overrides: Record<string, ShopDetail['hotspots']> = {};
  try {
    const raw = window.localStorage.getItem(LOCAL_HOTSPOTS_KEY);
    if (raw) {
      overrides = JSON.parse(raw) as Record<string, ShopDetail['hotspots']>;
    }
  } catch {
    overrides = {};
  }

  return INITIAL_MOCK_SHOPS.map((shop) => {
    const cloned: ShopDetail = JSON.parse(JSON.stringify(shop));
    if (overrides[shop.id]) {
      cloned.hotspots = overrides[shop.id];
    }
    return cloned;
  });
}

export function saveMockShopHotspots(shopId: string, hotspots: ShopDetail['hotspots']): void {
  try {
    const raw = window.localStorage.getItem(LOCAL_HOTSPOTS_KEY);
    const overrides: Record<string, ShopDetail['hotspots']> = raw ? JSON.parse(raw) : {};
    overrides[shopId] = hotspots;
    window.localStorage.setItem(LOCAL_HOTSPOTS_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage errors
  }
}
