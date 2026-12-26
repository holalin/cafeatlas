import type { ShopCard } from '@/types/cafe';

interface StickerStyleSpec {
  bg: string;
  ring: string;
  accent: string;
  iconSvg: string;
  tag: string;
}

const STICKER_STYLES: Record<string, StickerStyleSpec> = {
  '550e8400-e29b-41d4-a716-446655440001': {
    // 屿光手冲馆：南山暖木手冲壶贴纸
    bg: '#FBF5EA',
    ring: '#C4A265',
    accent: '#9C6B3B',
    tag: '南山手冲',
    iconSvg: `
      <path d="M58 58 H102 L95 92 C93 99 87 103 80 103 C73 103 67 99 65 92 Z" fill="#FFFFFF" stroke="#2C2621" stroke-width="3"/>
      <path d="M100 66 C113 66 113 85 98 87" fill="none" stroke="#2C2621" stroke-width="3" stroke-linecap="round"/>
      <path d="M72 48 Q69 39 74 33 M86 46 Q83 37 88 31" fill="none" stroke="#C4A265" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="75" cy="78" r="2.2" fill="#2C2621"/><circle cx="85" cy="78" r="2.2" fill="#2C2621"/>
      <path d="M77 84 Q80 88 83 84" fill="none" stroke="#2C2621" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  '550e8400-e29b-41d4-a716-446655440002': {
    // 浪屿海景咖啡：东港海浪冷萃瓶贴纸
    bg: '#F0F5F4',
    ring: '#527E6C',
    accent: '#4C7A8A',
    tag: '东港观海',
    iconSvg: `
      <rect x="65" y="45" width="30" height="54" rx="10" fill="#FFFFFF" stroke="#243036" stroke-width="3"/>
      <rect x="72" y="37" width="16" height="9" rx="3" fill="#C4A265" stroke="#243036" stroke-width="2.4"/>
      <path d="M67 74 Q74 69 80 74 T93 74 V91 C93 95 90 97 86 97 H74 C70 97 67 95 67 91 Z" fill="#85A7B3" opacity="0.55"/>
      <path d="M44 50 Q50 44 56 50 Q61 44 66 50" fill="none" stroke="#527E6C" stroke-width="2.4" stroke-linecap="round"/>
    `,
  },
  '550e8400-e29b-41d4-a716-446655440003': {
    // 琥珀巷弄：黑胶唱片与特调杯贴纸
    bg: '#F7EFE7',
    ring: '#A86744',
    accent: '#7A462B',
    tag: '长春黑胶',
    iconSvg: `
      <circle cx="80" cy="70" r="30" fill="#262220" stroke="#A86744" stroke-width="2.5"/>
      <circle cx="80" cy="70" r="21" fill="none" stroke="#544B46" stroke-width="1.2"/>
      <circle cx="80" cy="70" r="14" fill="none" stroke="#544B46" stroke-width="1.2"/>
      <circle cx="80" cy="70" r="10" fill="#D4A66A"/>
      <circle cx="80" cy="70" r="3" fill="#262220"/>
    `,
  },
  '550e8400-e29b-41d4-a716-446655440004': {
    // 白昼画室：星海落日拱窗贴纸
    bg: '#FAF4EA',
    ring: '#C49A5B',
    accent: '#B57B45',
    tag: '星海落日',
    iconSvg: `
      <path d="M56 98 V66 A24 24 0 0 1 104 66 V98 Z" fill="#FFFFFF" stroke="#2C2621" stroke-width="3"/>
      <circle cx="80" cy="74" r="12" fill="#E9B872"/>
      <path d="M58 88 Q70 83 80 88 T102 88" fill="none" stroke="#527E6C" stroke-width="2.5" stroke-linecap="round"/>
    `,
  },
  '550e8400-e29b-41d4-a716-446655440005': {
    // 礁石烘豆室：双颗烘焙咖啡豆与星芒贴纸
    bg: '#F5EFE6',
    ring: '#8C6239',
    accent: '#6F4A27',
    tag: '黑石烘豆',
    iconSvg: `
      <ellipse cx="70" cy="74" rx="16" ry="22" transform="rotate(-18 70 74)" fill="#5C3D28" stroke="#2C1E16" stroke-width="2.5"/>
      <path d="M64 56 Q72 74 75 91" fill="none" stroke="#F5EFE6" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="94" cy="78" rx="14" ry="19" transform="rotate(22 94 78)" fill="#8C5E34" stroke="#2C1E16" stroke-width="2.5"/>
      <path d="M98 62 Q92 78 89 93" fill="none" stroke="#F5EFE6" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  '550e8400-e29b-41d4-a716-446655440006': {
    // 北纬38°书咖：极简护眼灯与书页贴纸
    bg: '#F1F4F2',
    ring: '#527E6C',
    accent: '#3F6556',
    tag: '凌水38°N',
    iconSvg: `
      <path d="M54 94 Q68 88 80 94 Q92 88 106 94 V64 Q92 58 80 64 Q68 58 54 64 Z" fill="#FFFFFF" stroke="#26312D" stroke-width="2.8" stroke-linejoin="round"/>
      <line x1="80" y1="64" x2="80" y2="94" stroke="#26312D" stroke-width="2.2"/>
      <circle cx="80" cy="46" r="7" fill="#D9B677"/>
      <path d="M80 34 V37 M69 40 L72 42 M91 40 L88 42" stroke="#C4A265" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
};

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 为大连每家咖啡馆生成专属可爱白边贴纸（Data SVG）
 * 贴在 3D 咖啡巡礼手账本与贴纸图鉴墙中
 */
export function buildCafeStickerSvg(
  shop: ShopCard,
  visitedDate?: string,
  options?: { isGoldVerified?: boolean; drinkName?: string }
): string {
  const allSpecs = Object.values(STICKER_STYLES);
  const hashIdx =
    shop.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % allSpecs.length;
  const spec = STICKER_STYLES[shop.id] ?? allSpecs[hashIdx];
  const name = esc(shop.short_name);
  const district = esc(shop.district);
  const tagText = STICKER_STYLES[shop.id] ? spec.tag : esc(shop.landmark.slice(0, 4));
  const dateLabel = esc(visitedDate ? visitedDate.replace(/-/g, '.') : 'DALIAN');
  const isGold = Boolean(options?.isGoldVerified);
  const outerRingColor = isGold ? '#C9A258' : spec.ring;
  const outerRingWidth = isGold ? '3.2' : '2.2';
  const goldRibbon = isGold
    ? `<rect x="44" y="142" width="72" height="15" rx="7.5" fill="#1C1C1E" stroke="#E4C68E" stroke-width="1"/>
       <text x="80" y="152.5" text-anchor="middle" fill="#F0D9AD" font-size="8" font-family="sans-serif" font-weight="700">✦ 实店金标认证</text>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 164" width="160" height="164">
    <!-- 贴纸厚白边外轮廓 -->
    <circle cx="80" cy="80" r="75" fill="#FFFFFF"/>
    <circle cx="80" cy="80" r="68" fill="${spec.bg}" stroke="${outerRingColor}" stroke-width="${outerRingWidth}"/>
    <circle cx="80" cy="80" r="61" fill="none" stroke="${outerRingColor}" stroke-width="1" stroke-dasharray="3 3" opacity="0.68"/>

    <!-- 顶部城区印章字 -->
    <text x="80" y="29" text-anchor="middle" fill="${spec.accent}" font-size="10" font-family="sans-serif" font-weight="700" letter-spacing="1.5">✦ ${district} · ${tagText}</text>

    <!-- 专属咖啡手绘图案 -->
    ${spec.iconSvg}

    <!-- 底部店名与打卡日期 -->
    <text x="80" y="122" text-anchor="middle" fill="#1C1C1E" font-size="13" font-family="Georgia, serif" font-weight="700">${name}</text>
    <text x="80" y="137" text-anchor="middle" fill="${spec.accent}" font-size="9.2" font-family="monospace" letter-spacing="1">${dateLabel}</text>
    ${goldRibbon}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
