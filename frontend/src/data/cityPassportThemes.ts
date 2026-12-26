import type { PassportCoverTheme, PassportEmblemId, PassportFrameStyle } from '@/types/cafe';

export interface CityEmblemSpec {
  id: PassportEmblemId;
  label: string;
  desc: string;
  svgInner: string; // 绘制在 100x100 viewBox 内，使用 currentColor 实现高定烫金质感
}

export interface CityPassportCulture {
  cityCode: string;
  cityName: string;
  englishName: string;
  tagline: string;
  emblems: CityEmblemSpec[];
}

export const DALIAN_PASSPORT_CULTURE: CityPassportCulture = {
  cityCode: 'DL',
  cityName: '大连',
  englishName: 'DALIAN',
  tagline: '山海相逢 · 浪漫之都的慢焙巡礼',
  emblems: [
    {
      id: 'seagull_wave',
      label: '海浪海鸥',
      desc: '黄渤海浪纹与展翅海鸥',
      svgInner: `
        <path d="M22 42 Q32 31 44 40 Q52 29 66 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M56 26 Q64 19 72 25 Q79 18 87 23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
        <circle cx="50" cy="50" r="9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2.5"/>
        <path d="M16 66 Q28 57 40 66 T64 66 T86 66" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M22 76 Q34 69 46 76 T70 76 T82 76" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
      `,
    },
    {
      id: 'vintage_tram',
      label: '201 有轨电车',
      desc: '大连百年木质老电车剪影',
      svgInner: `
        <path d="M50 18 L40 28 H60 Z" fill="none" stroke="currentColor" stroke-width="2"/>
        <line x1="22" y1="18" x2="78" y2="18" stroke="currentColor" stroke-width="1.4" opacity="0.65"/>
        <rect x="26" y="29" width="48" height="40" rx="8" fill="none" stroke="currentColor" stroke-width="2.4"/>
        <rect x="33" y="36" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <rect x="53" y="36" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <circle cx="36" cy="60" r="3" fill="currentColor"/>
        <circle cx="64" cy="60" r="3" fill="currentColor"/>
        <line x1="22" y1="76" x2="78" y2="76" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="35" y1="69" x2="31" y2="76" stroke="currentColor" stroke-width="2"/>
        <line x1="65" y1="69" x2="69" y2="76" stroke="currentColor" stroke-width="2"/>
      `,
    },
    {
      id: 'xinghai_lighthouse',
      label: '星海灯塔',
      desc: '海岸守望灯塔与星芒微光',
      svgInner: `
        <path d="M44 74 L47 36 H53 L56 74 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="45" y="29" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>
        <path d="M44 29 L50 21 L56 29 Z" fill="currentColor"/>
        <line x1="30" y1="32" x2="41" y2="33" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
        <line x1="59" y1="33" x2="70" y2="32" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
        <line x1="34" y1="24" x2="42" y2="29" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
        <line x1="66" y1="24" x2="58" y2="29" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
        <path d="M18 76 Q36 69 50 75 T82 75" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      `,
    },
    {
      id: 'nanshan_ginkgo',
      label: '南山银杏',
      desc: '南山与太阳沟百年银杏叶',
      svgInner: `
        <path d="M50 78 V52" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M50 54 C30 50 22 36 28 24 C36 20 44 26 48 34 C50 25 58 18 70 24 C78 34 70 50 50 54 Z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M50 52 L38 33 M50 52 L50 31 M50 52 L62 33" stroke="currentColor" stroke-width="1.4" opacity="0.72" stroke-linecap="round"/>
        <circle cx="50" cy="83" r="2" fill="currentColor" opacity="0.75"/>
      `,
    },
  ],
};

export const PASSPORT_COVER_COLORS: {
  id: PassportCoverTheme;
  label: string;
  swatch: string;
  subtitle: string;
}[] = [
  { id: 'burgundy', label: '暮光酒红', swatch: '#5E242D', subtitle: '复古丝绒皮' },
  { id: 'pine', label: '雾松青黛', swatch: '#2D4A41', subtitle: '海雾松青皮' },
  { id: 'parchment', label: '燕麦羊皮', swatch: '#E6DAC6', subtitle: '奶油羊皮纸' },
  { id: 'navy', label: '深海藏蓝', swatch: '#1F3046', subtitle: '黄渤夜海蓝' },
];

export const PASSPORT_FRAME_STYLES: { id: PassportFrameStyle; label: string }[] = [
  { id: 'double_line', label: '典雅双线框' },
  { id: 'wave_crest', label: '大连海浪边' },
  { id: 'minimal', label: '无框极简' },
];

export const UPCOMING_CITY_PASSPORTS = [
  { code: 'QD', name: '青岛', theme: '红瓦绿树 · 栈桥海风' },
  { code: 'XM', name: '厦门', theme: '鼓浪屿琴声 · 三角梅' },
  { code: 'SH', name: '上海', theme: '梧桐洋房 · 永康路' },
  { code: 'CD', name: '成都', theme: '竹影茶咖 · 玉林慢时光' },
];
