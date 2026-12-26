import type { MapAdapter, MapAdapterOptions } from '@/adapters/mapBase';
import {
  DALIAN_DEFAULT_USER_POS,
  DALIAN_DISTRICTS_META,
  formatDistance,
} from '@/data/mockShops';
import type { DalianDistrict, ShopCard } from '@/types/cafe';

const TILE_SIZE = 256;

function lngToWorldX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * TILE_SIZE * Math.pow(2, zoom);
}

function latToWorldY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  const n = Math.log(Math.tan(rad) + 1 / Math.cos(rad));
  return ((1 - n / Math.PI) / 2) * TILE_SIZE * Math.pow(2, zoom);
}

function worldXToLng(wx: number, zoom: number): number {
  return (wx / (TILE_SIZE * Math.pow(2, zoom))) * 360 - 180;
}

function worldYToLat(wy: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * wy) / (TILE_SIZE * Math.pow(2, zoom));
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

/**
 * 大连半岛（辽东半岛南端）真实地理经纬度多边形轮廓 [lng, lat]
 * 覆盖：旅顺口老铁山 -> 渤海西岸（营城子/金州湾/普兰店湾/瓦房店）-> 庄河北部 -> 黄海东岸（庄河/皮口/金石滩/开发区/大连湾/东港/棒棰岛/老虎滩/星海湾/高新凌水/塔河湾）
 */
const DALIAN_MAINLAND_POLY: [number, number][] = [
  [121.13, 38.73], // 旅顺老铁山西南角
  [121.15, 38.82], // 旅顺西岸
  [121.24, 38.91], // 羊头洼/双岛湾
  [121.33, 38.98], // 营城子渤海湾
  [121.48, 39.03], // 夏家河子
  [121.62, 39.1], // 金州湾南
  [121.67, 39.17], // 金州湾北
  [121.62, 39.26], // 三十里堡西
  [121.74, 39.35], // 普兰店湾南
  [121.68, 39.46], // 瓦房店复州湾南
  [121.55, 39.58], // 将军石海岸
  [121.7, 39.85], // 瓦房店北
  [122.25, 39.96], // 普兰店/盖州界
  [122.95, 39.98], // 庄河北部山脉
  [123.38, 39.82], // 庄河东界
  [123.16, 39.67], // 庄河港黄海海岸
  [122.84, 39.58], // 庄河青堆子/黑岛
  [122.46, 39.44], // 城子坦
  [122.28, 39.34], // 皮口港
  [122.14, 39.22], // 登沙河
  [122.04, 39.08], // 金石滩东角
  [121.92, 39.04], // 金石滩南岸
  [121.82, 39.0], // 大窑湾/开发区
  [121.73, 39.02], // 大连湾北岸
  [121.62, 39.01], // 甘井子湾内
  [121.66, 38.94], // 东港/大连港
  [121.71, 38.91], // 棒棰岛东角
  [121.68, 38.87], // 老虎滩
  [121.62, 38.87], // 付家庄
  [121.58, 38.88], // 星海湾
  [121.53, 38.85], // 黑石礁/凌水湾
  [121.45, 38.82], // 河口/龙王塘
  [121.33, 38.8], // 塔河湾
  [121.25, 38.79], // 旅顺军港口
  [121.18, 38.74], // 老铁山南岸
];

// 庄河与长海方向点缀岛屿（长兴岛 / 广鹿岛 / 大长山岛）
const DALIAN_ISLANDS: [number, number][][] = [
  [
    [121.3, 39.5],
    [121.48, 39.56],
    [121.56, 39.5],
    [121.44, 39.42],
    [121.28, 39.45],
  ], // 长兴岛
  [
    [122.34, 39.18],
    [122.42, 39.21],
    [122.44, 39.16],
    [122.36, 39.14],
  ], // 广鹿岛
  [
    [122.56, 39.26],
    [122.68, 39.29],
    [122.69, 39.24],
    [122.58, 39.22],
  ], // 大长山岛
];

// 大连生态山体绿脉（柔和点缀）
const DALIAN_GREEN_HILLS: { lng: number; lat: number; rxKm: number; ryKm: number }[] = [
  { lng: 121.62, lat: 38.895, rxKm: 2.8, ryKm: 1.8 }, // 莲花山/白云山
  { lng: 121.84, lat: 39.11, rxKm: 4.5, ryKm: 3.2 }, // 大黑山
  { lng: 121.22, lat: 38.8, rxKm: 4.0, ryKm: 2.6 }, // 老铁山/白玉山
  { lng: 122.02, lat: 39.42, rxKm: 6.5, ryKm: 4.2 }, // 普兰店安波山脉
  { lng: 122.88, lat: 39.84, rxKm: 9.0, ryKm: 5.5 }, // 冰峪沟山脉
];

// 大连核心城市动脉（优雅发丝线描边：中山路 / 滨海路 / 旅顺南路 / 沈海走廊）
const DALIAN_ARTERIAL_ROADS: [number, number][][] = [
  [
    [121.26, 38.82],
    [121.44, 38.84],
    [121.53, 38.865],
    [121.585, 38.895],
    [121.635, 38.918],
    [121.682, 38.926],
  ], // 旅顺南路 -> 中山路 -> 人民路 -> 东港
  [
    [121.53, 38.855],
    [121.585, 38.875],
    [121.64, 38.868],
    [121.69, 38.885],
    [121.7, 38.915],
  ], // 星海跨海大桥 -> 滨海路海岸线
  [
    [121.59, 38.915],
    [121.605, 38.975],
    [121.72, 39.06],
    [121.79, 39.12],
    [121.95, 39.39],
    [122.0, 39.63],
  ], // 东北快速路 -> 金州 -> 普兰店 -> 瓦房店
  [
    [121.79, 39.08],
    [121.98, 39.08],
    [122.25, 39.34],
    [122.65, 39.53],
    [122.97, 39.7],
  ], // 丹大滨海走廊 -> 金石滩 -> 皮口 -> 庄河
];

/**
 * 大连高定建筑风混合地图引擎（ISHO 静谧审美 × 真实地理投影）：
 * - 底层 Canvas：严格按 Web Mercator 真实经纬度绘制大连半岛海岸线、等深波纹、山体绿脉与城市主干道
 * - 叠加层 Real Tiles：在放大到城区/街道级（zoom >= 11.4）时，将真实地图瓦片做「单色低对比宣纸素描化」轻盈正片叠底，
 *   保留 100% 真实道路与地标方位的同时，彻底消除原生瓦片刺眼的红蓝图标与丑陋绿块！
 * - 三级贝壳交互：
 *   1) zoom < 11.4：全大连 10 区磨砂松青圆形聚合气泡（显示各区咖啡馆数量）
 *   2) 11.4 <= zoom < 13.6：极简瓷白咖啡馆店名胶囊
 *   3) zoom >= 13.6：展开「店名 + 距离 + 一句话简介」高定卡片气泡
 */
export class AtlasStarMapAdapter implements MapAdapter {
  readonly kind = 'atlas' as const;
  private container: HTMLElement | null = null;
  private stageEl: HTMLDivElement | null = null;
  private baseCanvas: HTMLCanvasElement | null = null;
  private tileLayer: HTMLDivElement | null = null;
  private tintOverlay: HTMLDivElement | null = null;
  private markersLayer: HTMLDivElement | null = null;

  private shops: ShopCard[] = [];
  private activeShopId: string | null = null;
  private hasActiveFilters = false;
  private theme: 'dark' | 'warm' = 'warm';
  private userCoords: [number, number] = [...DALIAN_DEFAULT_USER_POS];

  private centerLng = 121.66;
  private centerLat = 39.04;
  private zoom = 10.2;

  private onSelectShop: (shopId: string) => void = () => {};
  private onSelectDistrict?: (district: DalianDistrict) => void;
  private onClearSelect?: () => void;
  private onViewportChange?: MapAdapterOptions['onViewportChange'];

  private dragging = false;
  private dragMoved = false;
  private startX = 0;
  private startY = 0;
  private originWorldX = 0;
  private originWorldY = 0;
  private activePointers: Map<number, { x: number; y: number }> = new Map();
  private pinchStartDist = 0;
  private pinchStartZoom = 10.2;

  private boundPointerDown: ((e: PointerEvent) => void) | null = null;
  private boundPointerMove: ((e: PointerEvent) => void) | null = null;
  private boundPointerUp: ((e: PointerEvent) => void) | null = null;
  private boundWheel: ((e: WheelEvent) => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private animFrame = 0;

  async mount(options: MapAdapterOptions): Promise<void> {
    this.container = options.container;
    this.onSelectShop = options.onSelectShop;
    this.onSelectDistrict = options.onSelectDistrict;
    this.onClearSelect = options.onClearSelect;
    this.onViewportChange = options.onViewportChange;
    if (options.userCoords) this.userCoords = [...options.userCoords];
    this.centerLng = options.center[0];
    this.centerLat = options.center[1];
    this.zoom = options.zoom ?? 10.2;
    this.container.innerHTML = '';

    const stage = document.createElement('div');
    stage.style.cssText = `
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      cursor: grab;
      background: #E2EAEB;
      touch-action: none;
    `;
    this.stageEl = stage;

    // 1. 高定建筑地形 Canvas 层（精准真实经纬度投影，永远清晰高级）
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    `;
    this.baseCanvas = canvas;

    // 2. 真实街道瓦片柔化层（仅放大进入城区后以单色素描质感轻盈淡入，告别丑陋原色）
    const tileLayer = document.createElement('div');
    tileLayer.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.35s ease;
      mix-blend-mode: multiply;
    `;
    this.tileLayer = tileLayer;

    // 3. 柔和暖雾纸感统合罩层（进一步抹平瓦片噪点，让整张地图拥有统一杂志级色调）
    const tintOverlay = document.createElement('div');
    tintOverlay.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle at 50% 42%, rgba(247,245,240,0) 45%, rgba(244,240,232,0.38) 100%);
    `;
    this.tintOverlay = tintOverlay;

    // 4. 交互星标与贝壳圆形聚合层
    const markersLayer = document.createElement('div');
    markersLayer.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
    `;
    this.markersLayer = markersLayer;

    stage.appendChild(canvas);
    stage.appendChild(tileLayer);
    stage.appendChild(tintOverlay);
    stage.appendChild(markersLayer);
    this.container.appendChild(stage);

    this.applyTileStyle();

    this.boundPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('[data-map-pin="true"]')) return;
      this.cancelAnim();
      stage.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 1) {
        this.dragging = true;
        this.dragMoved = false;
        this.startX = e.clientX;
        this.startY = e.clientY;
        this.originWorldX = lngToWorldX(this.centerLng, this.zoom);
        this.originWorldY = latToWorldY(this.centerLat, this.zoom);
        stage.style.cursor = 'grabbing';
      } else if (this.activePointers.size === 2) {
        this.dragging = false;
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.pinchStartZoom = this.zoom;
      }
    };

    this.boundPointerMove = (e: PointerEvent) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2 && this.pinchStartDist > 0) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const deltaZoom = Math.log2(Math.max(0.2, dist / this.pinchStartDist));
        this.zoom = Math.max(9.0, Math.min(16.5, this.pinchStartZoom + deltaZoom));
        this.dragMoved = true;
        this.render();
        return;
      }

      if (!this.dragging) return;
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;

      const nextLng = worldXToLng(this.originWorldX - dx, this.zoom);
      const nextLat = worldYToLat(this.originWorldY - dy, this.zoom);
      this.centerLng = Math.max(120.75, Math.min(123.45, nextLng));
      this.centerLat = Math.max(38.58, Math.min(40.12, nextLat));
      this.render();
    };

    this.boundPointerUp = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) {
        if (this.dragging && !this.dragMoved) {
          this.onClearSelect?.();
        }
        this.dragging = false;
        stage.style.cursor = 'grab';
      }
    };

    this.boundWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.cancelAnim();
      const step = e.deltaY < 0 ? 0.45 : -0.45;
      this.zoom = Math.max(9.0, Math.min(16.5, this.zoom + step));
      this.render();
    };

    stage.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerUp);
    stage.addEventListener('wheel', this.boundWheel, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.render());
    this.resizeObserver.observe(stage);

    this.render();
  }

  private cancelAnim(): void {
    if (this.animFrame) {
      window.cancelAnimationFrame(this.animFrame);
      this.animFrame = 0;
    }
  }

  private animateTo(targetLng: number, targetLat: number, targetZoom: number, durationMs = 460): void {
    this.cancelAnim();
    const fromLng = this.centerLng;
    const fromLat = this.centerLat;
    const fromZoom = this.zoom;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      this.centerLng = fromLng + (targetLng - fromLng) * eased;
      this.centerLat = fromLat + (targetLat - fromLat) * eased;
      this.zoom = fromZoom + (targetZoom - fromZoom) * eased;
      this.render();
      if (t < 1) {
        this.animFrame = window.requestAnimationFrame(tick);
      } else {
        this.animFrame = 0;
      }
    };
    this.animFrame = window.requestAnimationFrame(tick);
  }

  private projectToScreen(lng: number, lat: number): { sx: number; sy: number } {
    const vw = this.stageEl?.clientWidth || 390;
    const vh = this.stageEl?.clientHeight || 640;
    const cx = lngToWorldX(this.centerLng, this.zoom);
    const cy = latToWorldY(this.centerLat, this.zoom);
    const px = lngToWorldX(lng, this.zoom);
    const py = latToWorldY(lat, this.zoom);
    return {
      sx: vw / 2 + (px - cx),
      sy: vh / 2 + (py - cy),
    };
  }

  private applyTileStyle(): void {
    if (!this.tileLayer || !this.tintOverlay || !this.stageEl) return;
    const isDark = this.theme === 'dark';

    this.stageEl.style.background = isDark ? '#11161C' : '#E2EAEB';
    if (isDark) {
      // 暗夜 ISHO 蓝图质感：反相灰度 + 柔和提暗 + screen 融合
      this.tileLayer.style.filter = 'grayscale(100%) invert(100%) contrast(86%) brightness(58%)';
      this.tileLayer.style.mixBlendMode = 'screen';
      this.tintOverlay.style.background =
        'radial-gradient(circle at 50% 42%, rgba(17,22,28,0) 42%, rgba(14,17,22,0.5) 100%)';
    } else {
      // 日间 ISHO 建筑素描宣纸质感：彻底去色（消除丑绿/红蓝杂乱色）+ 轻柔 sepia 暖调 + multiply 印在暖米底纸上
      this.tileLayer.style.filter = 'grayscale(100%) sepia(18%) contrast(86%) brightness(105%)';
      this.tileLayer.style.mixBlendMode = 'multiply';
      this.tintOverlay.style.background =
        'radial-gradient(circle at 50% 42%, rgba(247,245,240,0) 48%, rgba(242,238,230,0.42) 100%)';
    }
  }

  /**
   * 绘制高定建筑风大连地理底图 Canvas（严格按 Web Mercator 真实坐标投影）
   */
  private renderArchitecturalCanvas(): void {
    if (!this.baseCanvas || !this.stageEl) return;
    const vw = Math.max(1, this.stageEl.clientWidth);
    const vh = Math.max(1, this.stageEl.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.baseCanvas.width !== Math.round(vw * dpr) || this.baseCanvas.height !== Math.round(vh * dpr)) {
      this.baseCanvas.width = Math.round(vw * dpr);
      this.baseCanvas.height = Math.round(vh * dpr);
    }

    const ctx = this.baseCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const isDark = this.theme === 'dark';
    const seaColor = isDark ? '#10151B' : '#E3EAEB';
    const seaRipple = isDark ? 'rgba(217,182,119,0.06)' : 'rgba(82,126,108,0.08)';
    const landFill = isDark ? '#1A1F27' : '#F5F1E9';
    const landStroke = isDark ? 'rgba(217,182,119,0.34)' : 'rgba(132,122,108,0.28)';
    const coastGlow = isDark ? 'rgba(107,179,152,0.12)' : 'rgba(255,255,255,0.75)';
    const hillFill = isDark ? 'rgba(82,126,108,0.12)' : 'rgba(195,210,196,0.32)';
    const roadStroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.88)';
    const roadHairline = isDark ? 'rgba(217,182,119,0.16)' : 'rgba(184,146,83,0.22)';
    const gridColor = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(28,28,30,0.03)';
    const seaLabelColor = isDark ? 'rgba(165,180,192,0.28)' : 'rgba(82,110,118,0.42)';

    // 1. 柔和海面底色
    ctx.fillStyle = seaColor;
    ctx.fillRect(0, 0, vw, vh);

    // 2. 极轻建筑经纬辅助网格
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    const gridGap = 68;
    for (let x = (vw % gridGap) / 2; x < vw; x += gridGap) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, vh);
      ctx.stroke();
    }
    for (let y = (vh % gridGap) / 2; y < vh; y += gridGap) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(vw, y);
      ctx.stroke();
    }

    const drawPoly = (coords: [number, number][]) => {
      if (coords.length < 3) return;
      ctx.beginPath();
      coords.forEach(([lng, lat], i) => {
        const { sx, sy } = this.projectToScreen(lng, lat);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
    };

    // 3. 大连半岛海岸等深光晕（双层柔美海浪轮廓）
    ctx.save();
    drawPoly(DALIAN_MAINLAND_POLY);
    ctx.strokeStyle = seaRipple;
    ctx.lineWidth = 22;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = coastGlow;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();

    // 4. 填充暖玉石米白大连半岛陆地 + 周边岛屿
    drawPoly(DALIAN_MAINLAND_POLY);
    ctx.fillStyle = landFill;
    ctx.fill();
    ctx.strokeStyle = landStroke;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.stroke();

    for (const isl of DALIAN_ISLANDS) {
      drawPoly(isl);
      ctx.fillStyle = landFill;
      ctx.fill();
      ctx.strokeStyle = landStroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 5. 生态山体绿脉柔和晕染
    const pxPerKm = (TILE_SIZE * Math.pow(2, this.zoom)) / 40075 / Math.cos((39 * Math.PI) / 180);
    for (const hill of DALIAN_GREEN_HILLS) {
      const { sx, sy } = this.projectToScreen(hill.lng, hill.lat);
      ctx.beginPath();
      ctx.ellipse(sx, sy, Math.max(8, hill.rxKm * pxPerKm), Math.max(6, hill.ryKm * pxPerKm), -0.25, 0, Math.PI * 2);
      ctx.fillStyle = hillFill;
      ctx.fill();
    }

    // 6. 大连标志性城市动脉描边（优雅细线，不抢咖啡馆星标主角）
    for (const road of DALIAN_ARTERIAL_ROADS) {
      ctx.beginPath();
      road.forEach(([lng, lat], i) => {
        const { sx, sy } = this.projectToScreen(lng, lat);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.strokeStyle = roadStroke;
      ctx.lineWidth = this.zoom >= 12 ? 4.5 : 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.strokeStyle = roadHairline;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // 7. 海域极简杂志水标（黄海 / 渤海）
    const yellowSea = this.projectToScreen(122.22, 38.86);
    const bohaiSea = this.projectToScreen(121.22, 39.24);
    ctx.fillStyle = seaLabelColor;
    ctx.font = '500 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('黄  海 · YELLOW SEA', yellowSea.sx, yellowSea.sy);
    ctx.fillText('渤  海 · BOHAI SEA', bohaiSea.sx, bohaiSea.sy);

    ctx.restore();
  }

  /**
   * 仅在放大进入城区（zoom >= 11.4）后，将真实大连地图瓦片以低透明单色素描质感光柔叠加
   */
  private renderTiles(): void {
    if (!this.tileLayer || !this.stageEl) return;

    if (this.zoom < 11.35) {
      // 全大连远景保持 100% 杂志级纯净建筑地图，彻底杜绝花哨瓦片
      this.tileLayer.style.opacity = '0';
      return;
    }

    // 随着放大平滑淡入单色素描街道肌理（0.24 ~ 0.44，既有真实路网又不喧宾夺主）
    const fadeProgress = Math.min(1, (this.zoom - 11.35) / 2.2);
    const targetOpacity = this.theme === 'dark' ? 0.22 + fadeProgress * 0.16 : 0.24 + fadeProgress * 0.22;
    this.tileLayer.style.opacity = targetOpacity.toFixed(2);

    const vw = this.stageEl.clientWidth || 390;
    const vh = this.stageEl.clientHeight || 640;

    const tz = Math.max(11, Math.min(16, Math.round(this.zoom)));
    const scaleFactor = Math.pow(2, this.zoom - tz);
    const tileRenderSize = TILE_SIZE * scaleFactor;

    const centerPx = lngToWorldX(this.centerLng, tz);
    const centerPy = latToWorldY(this.centerLat, tz);

    const halfWInTz = vw / 2 / scaleFactor;
    const halfHInTz = vh / 2 / scaleFactor;

    const minTileX = Math.floor((centerPx - halfWInTz) / TILE_SIZE);
    const maxTileX = Math.floor((centerPx + halfWInTz) / TILE_SIZE);
    const minTileY = Math.floor((centerPy - halfHInTz) / TILE_SIZE);
    const maxTileY = Math.floor((centerPy + halfHInTz) / TILE_SIZE);

    const maxIdx = Math.pow(2, tz) - 1;
    const activeKeys = new Set<string>();

    for (let tx = minTileX; tx <= maxTileX; tx++) {
      for (let ty = minTileY; ty <= maxTileY; ty++) {
        if (tx < 0 || ty < 0 || tx > maxIdx || ty > maxIdx) continue;
        const key = `${tz}_${tx}_${ty}`;
        activeKeys.add(key);

        const left = vw / 2 + (tx * TILE_SIZE - centerPx) * scaleFactor;
        const top = vh / 2 + (ty * TILE_SIZE - centerPy) * scaleFactor;

        let img = this.tileLayer.querySelector<HTMLImageElement>(`img[data-tile="${key}"]`);
        if (!img) {
          img = document.createElement('img');
          img.dataset.tile = key;
          const server = ((tx + ty) % 4) + 1;
          img.src = `https://webrd0${server}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=8&x=${tx}&y=${ty}&z=${tz}`;
          img.draggable = false;
          img.decoding = 'async';
          img.style.cssText = `
            position: absolute;
            left: 0;
            top: 0;
            user-select: none;
            pointer-events: none;
          `;
          this.tileLayer.appendChild(img);
        }

        img.style.width = `${Math.ceil(tileRenderSize) + 1}px`;
        img.style.height = `${Math.ceil(tileRenderSize) + 1}px`;
        img.style.transform = `translate3d(${Math.floor(left)}px, ${Math.floor(top)}px, 0)`;
      }
    }

    const existing = this.tileLayer.querySelectorAll<HTMLImageElement>('img[data-tile]');
    existing.forEach((node) => {
      if (!activeKeys.has(node.dataset.tile || '')) {
        node.remove();
      }
    });
  }

  private renderMarkers(): void {
    if (!this.markersLayer || !this.stageEl) return;
    this.markersLayer.innerHTML = '';

    const vw = this.stageEl.clientWidth || 390;
    const vh = this.stageEl.clientHeight || 640;
    const isDark = this.theme === 'dark';

    // 我的定位呼吸点
    const userPos = this.projectToScreen(this.userCoords[0], this.userCoords[1]);
    if (userPos.sx > -20 && userPos.sx < vw + 20 && userPos.sy > -20 && userPos.sy < vh + 20) {
      const me = document.createElement('div');
      me.style.cssText = `
        position: absolute;
        left: 0;
        top: 0;
        transform: translate3d(${userPos.sx}px, ${userPos.sy}px, 0) translate(-50%, -50%);
        width: 13px;
        height: 13px;
        border-radius: 50%;
        background: #467896;
        border: 2.5px solid #FFFFFF;
        box-shadow: 0 0 0 7px rgba(70, 120, 150, 0.22);
        z-index: 12;
      `;
      this.markersLayer.appendChild(me);
    }

    const detailLevel: 'district' | 'compact' | 'brief' =
      this.zoom < 11.4 ? 'district' : this.zoom < 13.6 ? 'compact' : 'brief';

    const visibleShopIds: string[] = [];

    if (detailLevel === 'district') {
      // 层级 1：高定磨砂松青圆形区聚合章（全大连 10 区）
      for (const dist of DALIAN_DISTRICTS_META) {
        const shopsInDist = this.shops.filter((s) => s.district === dist.name);
        if (this.hasActiveFilters && shopsInDist.length === 0) continue;

        const { sx, sy } = this.projectToScreen(dist.center[0], dist.center[1]);
        if (sx < -50 || sx > vw + 50 || sy < -50 || sy > vh + 50) continue;

        for (const s of shopsInDist) visibleShopIds.push(s.id);

        const displayCount = this.hasActiveFilters ? shopsInDist.length : dist.catalogTotal;
        const size = displayCount >= 40 ? 70 : displayCount >= 20 ? 64 : 58;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.mapPin = 'true';
        btn.style.cssText = `
          position: absolute;
          left: 0;
          top: 0;
          pointer-events: auto;
          transform: translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%);
          width: ${size}px;
          height: ${size}px;
          border-radius: 50%;
          background: ${
            isDark
              ? 'linear-gradient(145deg, rgba(64,106,92,0.92), rgba(38,66,57,0.94))'
              : 'linear-gradient(145deg, rgba(72,114,98,0.93), rgba(49,81,69,0.95))'
          };
          color: #FFFFFF;
          border: 1.8px solid rgba(255, 255, 255, 0.85);
          box-shadow: 0 10px 26px rgba(34, 58, 49, 0.24), inset 0 0 0 2px rgba(255,255,255,0.14);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1px;
          z-index: 25;
        `;
        btn.innerHTML = `
          <span style="font-size:11px;font-weight:700;letter-spacing:0.02em;">${dist.name.replace('园区', '园')}</span>
          <span style="font-size:10px;opacity:0.9;font-family:monospace;">${displayCount}家</span>
        `;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.onSelectDistrict?.(dist.name);
          this.animateTo(dist.center[0], dist.center[1], dist.zoom);
        });
        this.markersLayer.appendChild(btn);
      }
    } else {
      const showBrief = detailLevel === 'brief';

      for (const shop of this.shops) {
        const { sx, sy } = this.projectToScreen(shop.lng, shop.lat);
        if (sx < -60 || sx > vw + 60 || sy < -40 || sy > vh + 40) continue;

        visibleShopIds.push(shop.id);
        const isActive = shop.id === this.activeShopId;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.mapPin = 'true';
        btn.style.cssText = `
          position: absolute;
          left: 0;
          top: 0;
          pointer-events: auto;
          transform: translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%);
          z-index: ${isActive ? 45 : showBrief ? 28 : 20};
          display: flex;
          flex-direction: column;
          align-items: center;
        `;

        const pill = document.createElement('div');
        const cardBg = isDark ? 'rgba(26, 30, 38, 0.95)' : 'rgba(255, 255, 255, 0.97)';
        const cardInk = isDark ? '#F3F1EC' : '#1C1C1E';
        const cardSub = isDark ? '#9DA2AC' : '#6E6E73';
        const cardBorder = isDark ? 'rgba(217, 182, 119, 0.34)' : 'rgba(28, 28, 30, 0.09)';

        if (isActive) {
          pill.style.cssText = `
            padding: 8px 12px;
            border-radius: 14px;
            background: #1C1C1E;
            color: #FFFFFF;
            border: 1.4px solid #C9A76C;
            box-shadow: 0 14px 30px rgba(24, 24, 28, 0.34);
            animation: softGlow 2.4s infinite;
            text-align: left;
            max-width: 210px;
          `;
          pill.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;white-space:nowrap;">
              <span>✦ ${shop.short_name}</span>
              <span style="font-size:10px;color:#E4C68E;font-family:monospace;">${formatDistance(shop.distance_m)}</span>
            </div>
            <div style="margin-top:2px;font-size:10px;color:#D4D1CA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${shop.brief}
            </div>
          `;
        } else if (showBrief) {
          pill.style.cssText = `
            padding: 7px 11px;
            border-radius: 14px;
            background: ${cardBg};
            color: ${cardInk};
            border: 1px solid ${cardBorder};
            box-shadow: 0 8px 24px rgba(28, 28, 30, 0.12);
            text-align: left;
            max-width: 196px;
          `;
          pill.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;white-space:nowrap;">
              <span><span style="color:#B89253;">✦</span> ${shop.short_name}</span>
              <span style="font-size:10px;color:#527E6C;font-family:monospace;">${formatDistance(shop.distance_m)}</span>
            </div>
            <div style="margin-top:2px;font-size:10px;color:${cardSub};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${shop.brief}
            </div>
          `;
        } else {
          pill.style.cssText = `
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 5px 11px;
            border-radius: 999px;
            background: ${cardBg};
            color: ${cardInk};
            border: 1px solid ${cardBorder};
            box-shadow: 0 6px 18px rgba(28, 28, 30, 0.11);
            font-size: 11px;
            font-weight: 600;
            white-space: nowrap;
          `;
          pill.innerHTML = `<span style="color:#B89253;font-size:10px;">✦</span><span>${shop.short_name}</span>`;
        }

        const stem = document.createElement('div');
        stem.style.cssText = `
          width: 8px;
          height: 8px;
          margin-top: -4px;
          transform: rotate(45deg);
          background: ${isActive ? '#1C1C1E' : isDark ? '#1A1E26' : '#FFFFFF'};
          border-right: 1px solid ${isActive ? '#C9A76C' : cardBorder};
          border-bottom: 1px solid ${isActive ? '#C9A76C' : cardBorder};
        `;

        btn.appendChild(pill);
        btn.appendChild(stem);
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.onSelectShop(shop.id);
        });
        this.markersLayer.appendChild(btn);
      }
    }

    this.onViewportChange?.({
      zoom: Number(this.zoom.toFixed(1)),
      visibleShopIds,
      detailLevel,
    });
  }

  private render(): void {
    this.renderArchitecturalCanvas();
    this.renderTiles();
    this.renderMarkers();
  }

  setShops(shops: ShopCard[], activeShopId: string | null, hasActiveFilters = false): void {
    this.shops = shops;
    this.activeShopId = activeShopId;
    this.hasActiveFilters = hasActiveFilters;
    this.renderMarkers();
  }

  focusShop(shopId: string | null): void {
    this.activeShopId = shopId;
    if (shopId) {
      const target = this.shops.find((s) => s.id === shopId);
      if (target) {
        const nextZoom = Math.max(this.zoom, 13.8);
        this.animateTo(target.lng, target.lat - 0.004, nextZoom);
        return;
      }
    }
    this.renderMarkers();
  }

  focusDistrict(district: DalianDistrict): void {
    if (district === '全部区域') {
      this.animateTo(121.66, 39.04, 10.2);
      return;
    }
    const meta = DALIAN_DISTRICTS_META.find((d) => d.name === district);
    if (meta) {
      this.animateTo(meta.center[0], meta.center[1], meta.zoom);
    }
  }

  zoomBy(delta: number): void {
    const next = Math.max(9.0, Math.min(16.5, this.zoom + delta * 0.9));
    this.animateTo(this.centerLng, this.centerLat, next, 260);
  }

  resetView(): void {
    this.focusDistrict('全部区域');
  }

  setTheme(theme: 'dark' | 'warm'): void {
    this.theme = theme;
    this.applyTileStyle();
    this.render();
  }

  destroy(): void {
    this.cancelAnim();
    if (this.stageEl && this.boundPointerDown) {
      this.stageEl.removeEventListener('pointerdown', this.boundPointerDown);
    }
    if (this.stageEl && this.boundWheel) {
      this.stageEl.removeEventListener('wheel', this.boundWheel);
    }
    if (this.boundPointerMove) window.removeEventListener('pointermove', this.boundPointerMove);
    if (this.boundPointerUp) {
      window.removeEventListener('pointerup', this.boundPointerUp);
      window.removeEventListener('pointercancel', this.boundPointerUp);
    }
    this.resizeObserver?.disconnect();
    if (this.container) this.container.innerHTML = '';
    this.container = null;
    this.stageEl = null;
    this.baseCanvas = null;
    this.tileLayer = null;
    this.tintOverlay = null;
    this.markersLayer = null;
  }
}
