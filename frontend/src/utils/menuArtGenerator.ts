import type { IllustratedMenuStyle, MenuCategory } from '@/types/cafe';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface PaletteSpec {
  paper: string;
  paperInner: string;
  ink: string;
  sub: string;
  accent: string;
  softBlob: string;
  border: string;
  styleTag: string;
  doodleCaption: string;
}

const STYLE_MAP: Record<IllustratedMenuStyle, PaletteSpec> = {
  cream_cute: {
    paper: '#FBF6EC',
    paperInner: '#FFFDF8',
    ink: '#3A261A',
    sub: '#8C7460',
    accent: '#C4834B',
    softBlob: '#F3E3CA',
    border: '#DFC7A5',
    styleTag: '日系奶油手绘风',
    doodleCaption: 'HAND-DRAWN CAFE MENU',
  },
  seaside_sketch: {
    paper: '#F5F2EB',
    paperInner: '#FCFBF8',
    ink: '#29323B',
    sub: '#6F7B82',
    accent: '#688FA1',
    softBlob: '#E1EAEB',
    border: '#C6D4D6',
    styleTag: '大连海风插画风',
    doodleCaption: 'DALIAN COASTAL EDITION',
  },
  vintage_print: {
    paper: '#F2E8D8',
    paperInner: '#F9F3E8',
    ink: '#352116',
    sub: '#7E6452',
    accent: '#A95C38',
    softBlob: '#E7D5BC',
    border: '#CFAF8B',
    styleTag: '复古洋房版画风',
    doodleCaption: 'ARTISAN ROASTERY MENU',
  },
};

/**
 * 依据店铺名字、商家描述与当季菜单，生成可爱的高颜值手绘风菜单封面与内页图片（Data SVG）
 * 商家在工作台可一键切换风格、输入描述重新生成，或直接上传实拍菜单照片替换
 */
export function generateCuteMenuArtwork(params: {
  shopName: string;
  district: string;
  promptNote: string;
  style: IllustratedMenuStyle;
  categories: MenuCategory[];
}): { coverUrl: string; innerUrl: string } {
  const p = STYLE_MAP[params.style] ?? STYLE_MAP.cream_cute;
  const title = esc(params.shopName.split('·')[0].trim());
  const subtitle = esc(params.promptNote || '现磨单品手冲 · 每日手工烘焙');
  const district = esc(`大连 · ${params.district}`);

  const featuredItems = params.categories
    .flatMap((c) => c.items)
    .filter((i) => i.is_available !== false)
    .slice(0, 5);

  // --- 封面插画菜单（带可爱拉花咖啡杯、蒸汽波浪、可颂与海鸥/星芒元素）---
  const coverSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 760" width="560" height="760">
    <rect width="560" height="760" rx="28" fill="${p.paper}"/>
    <rect x="20" y="20" width="520" height="720" rx="22" fill="none" stroke="${p.border}" stroke-width="2" stroke-dasharray="6 5"/>
    <circle cx="280" cy="296" r="144" fill="${p.softBlob}" opacity="0.88"/>

    <!-- 顶部微标 -->
    <text x="280" y="72" text-anchor="middle" fill="${p.accent}" font-size="13" font-family="monospace" letter-spacing="3">${p.doodleCaption}</text>
    <text x="280" y="100" text-anchor="middle" fill="${p.sub}" font-size="14" font-family="sans-serif">${district} · ${p.styleTag}</text>

    <!-- 可爱手绘风咖啡杯 + 奶泡拉花 + 飘香热气 -->
    <path d="M242 184 Q232 162 246 144" fill="none" stroke="${p.accent}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>
    <path d="M280 176 Q270 150 284 132" fill="none" stroke="${p.accent}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M318 184 Q308 162 322 144" fill="none" stroke="${p.accent}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>

    <!-- 咖啡碟 -->
    <ellipse cx="280" cy="364" rx="116" ry="22" fill="${p.paperInner}" stroke="${p.ink}" stroke-width="3"/>
    <!-- 杯体 -->
    <path d="M198 232 H362 L346 340 C342 358 318 368 280 368 C242 368 218 358 214 340 Z" fill="${p.paperInner}" stroke="${p.ink}" stroke-width="3.2" stroke-linejoin="round"/>
    <!-- 杯耳 -->
    <path d="M358 256 C394 256 396 312 352 318" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>
    <!-- 咖啡液面与可爱小熊拉花表情 -->
    <ellipse cx="280" cy="232" rx="82" ry="18" fill="#8B5A34" stroke="${p.ink}" stroke-width="2.5"/>
    <ellipse cx="280" cy="233" rx="34" ry="10" fill="#F8EBDC"/>
    <circle cx="268" cy="296" r="4.5" fill="${p.ink}"/>
    <circle cx="292" cy="296" r="4.5" fill="${p.ink}"/>
    <circle cx="256" cy="306" r="7" fill="${p.accent}" opacity="0.35"/>
    <circle cx="304" cy="306" r="7" fill="${p.accent}" opacity="0.35"/>
    <path d="M273 305 Q280 313 287 305" fill="none" stroke="${p.ink}" stroke-width="2.6" stroke-linecap="round"/>

    <!-- 周围点缀手绘星星与咖啡豆 -->
    <path d="M148 218 L153 230 L165 235 L153 240 L148 252 L143 240 L131 235 L143 230 Z" fill="${p.accent}"/>
    <path d="M412 204 L416 213 L425 217 L416 221 L412 230 L408 221 L399 217 L408 213 Z" fill="${p.accent}" opacity="0.8"/>
    <ellipse cx="164" cy="350" rx="14" ry="9" transform="rotate(-24 164 350)" fill="${p.ink}" opacity="0.85"/>
    <path d="M154 352 Q164 348 174 347" fill="none" stroke="${p.paper}" stroke-width="2"/>

    <!-- 店名与标语 -->
    <text x="280" y="476" text-anchor="middle" fill="${p.ink}" font-size="38" font-family="Georgia, serif" font-weight="700">${title}</text>
    <path d="M168 504 H392" stroke="${p.border}" stroke-width="1.5"/>
    <text x="280" y="542" text-anchor="middle" fill="${p.sub}" font-size="16" font-family="sans-serif">${subtitle.slice(0, 24)}</text>

    <!-- 招牌手绘印章 -->
    <rect x="132" y="590" width="296" height="62" rx="31" fill="${p.paperInner}" stroke="${p.accent}" stroke-width="1.8"/>
    <text x="280" y="627" text-anchor="middle" fill="${p.ink}" font-size="16" font-family="Georgia, serif" font-weight="600">✦ 点击翻开今日手绘菜单 ✦</text>

    <text x="280" y="706" text-anchor="middle" fill="${p.sub}" font-size="12" font-family="monospace" letter-spacing="2">CAFEATLAS DALIAN · ILLUSTRATED MENU</text>
  </svg>`;

  // --- 内页手绘菜单（展示精选饮品、价格与风味手写笔记）---
  const rowsSvg = featuredItems
    .map((item, idx) => {
      const y = 186 + idx * 102;
      const itemName = esc(item.name.slice(0, 18));
      const notes = esc(
        [item.origin, ...item.flavor_notes.slice(0, 2)].filter(Boolean).join(' · ').slice(0, 28)
      );
      const badge = item.is_recommended
        ? `<rect x="48" y="${y - 16}" width="44" height="20" rx="10" fill="${p.accent}"/><text x="70" y="${y - 2}" text-anchor="middle" fill="#FFFDF8" font-size="11" font-family="sans-serif">招牌</text>`
        : `<circle cx="62" cy="${y - 6}" r="5" fill="${p.accent}" opacity="0.55"/>`;

      return `
        <g>
          ${badge}
          <text x="104" y="${y}" fill="${p.ink}" font-size="20" font-family="Georgia, serif" font-weight="700">${itemName}</text>
          <text x="506" y="${y}" text-anchor="end" fill="${p.accent}" font-size="22" font-family="Georgia, serif" font-weight="700">¥${item.price}</text>
          <text x="104" y="${y + 28}" fill="${p.sub}" font-size="13" font-family="sans-serif">${notes}</text>
          <path d="M48 ${y + 52} H512" stroke="${p.border}" stroke-width="1.2" stroke-dasharray="4 5"/>
        </g>
      `;
    })
    .join('');

  const innerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 760" width="560" height="760">
    <rect width="560" height="760" rx="28" fill="${p.paperInner}"/>
    <rect x="18" y="18" width="524" height="724" rx="22" fill="none" stroke="${p.border}" stroke-width="1.8"/>

    <!-- 页眉 -->
    <rect x="44" y="42" width="472" height="84" rx="18" fill="${p.softBlob}" opacity="0.72"/>
    <text x="280" y="78" text-anchor="middle" fill="${p.ink}" font-size="24" font-family="Georgia, serif" font-weight="700">${title} · 今日菜单</text>
    <text x="280" y="106" text-anchor="middle" fill="${p.sub}" font-size="13" font-family="sans-serif">${subtitle.slice(0, 28)}</text>

    <!-- 精选饮品明细 -->
    ${rowsSvg}

    <!-- 底部主理人温馨贴士 -->
    <rect x="48" y="676" width="464" height="44" rx="14" fill="${p.paper}"/>
    <text x="280" y="703" text-anchor="middle" fill="${p.sub}" font-size="13" font-family="sans-serif">✦ 全店支持更换燕麦奶 / 冰热可选 · 更多单品请下拉查看完整豆单</text>
  </svg>`;

  return {
    coverUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(coverSvg)}`,
    innerUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(innerSvg)}`,
  };
}
