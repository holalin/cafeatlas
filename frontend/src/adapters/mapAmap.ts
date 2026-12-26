import type { MapAdapter, MapAdapterOptions } from '@/adapters/mapBase';
import { DALIAN_DISTRICTS_META, formatDistance } from '@/data/mockShops';
import type { DalianDistrict, ShopCard } from '@/types/cafe';

interface AMapWindow extends Window {
  AMap?: {
    Map: new (container: HTMLElement, opts: Record<string, unknown>) => AMapInstance;
    Marker: new (opts: Record<string, unknown>) => AMapMarker;
  };
  _AMapSecurityConfig?: { securityJsCode: string };
}

interface AMapBounds {
  contains: (pos: [number, number]) => boolean;
}

interface AMapInstance {
  add: (markers: AMapMarker[]) => void;
  remove: (markers: AMapMarker[]) => void;
  setCenter: (pos: [number, number], immediately?: boolean) => void;
  setZoomAndCenter: (zoom: number, pos: [number, number]) => void;
  getZoom: () => number;
  setZoom: (zoom: number) => void;
  getBounds: () => AMapBounds;
  setMapStyle: (style: string) => void;
  on: (event: string, handler: () => void) => void;
  destroy: () => void;
}

interface AMapMarker {
  on: (event: string, handler: () => void) => void;
  setContent: (html: string) => void;
  setzIndex?: (z: number) => void;
}

let amapScriptPromise: Promise<void> | null = null;

function loadAMapScript(key: string, securityCode?: string): Promise<void> {
  const win = window as unknown as AMapWindow;
  if (win.AMap) return Promise.resolve();
  if (amapScriptPromise) return amapScriptPromise;
  if (securityCode) win._AMapSecurityConfig = { securityJsCode: securityCode };

  amapScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('高德地图 JS API 加载失败'));
    document.head.appendChild(script);
  });
  return amapScriptPromise;
}

function buildMarkerHtml(shop: ShopCard, isActive: boolean, showBrief: boolean): string {
  const bg = isActive ? '#1C1C1E' : 'rgba(255,255,255,0.96)';
  const fg = isActive ? '#FFFFFF' : '#1C1C1E';
  const sub = isActive ? '#E4C68E' : '#527E6C';
  const border = isActive ? '#C9A76C' : 'rgba(82,126,108,0.34)';

  if (!showBrief && !isActive) {
    return `
      <div style="
        display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;
        background:${bg};color:${fg};border:1px solid ${border};
        box-shadow:0 6px 16px rgba(28,28,30,0.14);font-size:11px;font-weight:600;
        white-space:nowrap;transform:translate(-50%,-100%);
      ">
        <span style="color:#527E6C;">✦</span><span>${shop.short_name}</span>
      </div>
    `;
  }

  return `
    <div style="
      padding:7px 11px;border-radius:13px;background:${bg};color:${fg};
      border:1.2px solid ${border};box-shadow:0 10px 24px rgba(28,28,30,0.18);
      white-space:nowrap;transform:translate(-50%,-100%);max-width:200px;
    ">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;">
        <span>✦ ${shop.short_name}</span>
        <span style="font-size:10px;color:${sub};font-family:monospace;">${formatDistance(shop.distance_m)}</span>
      </div>
      <div style="margin-top:2px;font-size:10px;opacity:0.8;overflow:hidden;text-overflow:ellipsis;">
        ${shop.brief}
      </div>
    </div>
  `;
}

export class AmapAdapter implements MapAdapter {
  readonly kind = 'amap' as const;
  private map: AMapInstance | null = null;
  private markers: AMapMarker[] = [];
  private shops: ShopCard[] = [];
  private activeShopId: string | null = null;
  private hasActiveFilters = false;
  private onSelectShop: (shopId: string) => void = () => {};
  private onSelectDistrict?: (district: DalianDistrict) => void;
  private onClearSelect?: () => void;
  private onViewportChange?: MapAdapterOptions['onViewportChange'];
  private readonly key: string;
  private readonly securityCode?: string;

  constructor(key: string, securityCode?: string) {
    this.key = key;
    this.securityCode = securityCode;
  }

  async mount(options: MapAdapterOptions): Promise<void> {
    this.onSelectShop = options.onSelectShop;
    this.onSelectDistrict = options.onSelectDistrict;
    this.onClearSelect = options.onClearSelect;
    this.onViewportChange = options.onViewportChange;
    await loadAMapScript(this.key, this.securityCode);
    const win = window as unknown as AMapWindow;
    if (!win.AMap) throw new Error('AMap 不可用');

    this.map = new win.AMap.Map(options.container, {
      zoom: options.zoom ?? 10.6,
      center: options.center,
      mapStyle: 'amap://styles/whitesmoke',
      // 隐藏杂乱的商业 POI 图标，仅保留干净的地形、道路与建筑轮廓
      features: ['bg', 'road', 'building'],
      viewMode: '2D',
      showLabel: false,
    });

    this.map.on('click', () => this.onClearSelect?.());
    this.map.on('moveend', () => this.notifyViewport());
    this.map.on('zoomend', () => {
      this.rebuildMarkers();
      this.notifyViewport();
    });
  }

  private notifyViewport(): void {
    if (!this.map || !this.onViewportChange) return;
    const zoom = this.map.getZoom();
    const bounds = this.map.getBounds();
    const visibleShopIds = this.shops
      .filter((s) => bounds.contains([s.lng, s.lat]))
      .map((s) => s.id);
    const detailLevel = zoom < 11.4 ? 'district' : zoom < 13.6 ? 'compact' : 'brief';
    this.onViewportChange({ zoom, visibleShopIds, detailLevel });
  }

  private rebuildMarkers(): void {
    const win = window as unknown as AMapWindow;
    if (!this.map || !win.AMap) return;
    if (this.markers.length > 0) {
      this.map.remove(this.markers);
      this.markers = [];
    }

    const zoom = this.map.getZoom();
    const created: AMapMarker[] = [];

    if (zoom < 11.4) {
      for (const dist of DALIAN_DISTRICTS_META) {
        const shopsInDist = this.shops.filter((s) => s.district === dist.name);
        if (this.hasActiveFilters && shopsInDist.length === 0) continue;
        const count = this.hasActiveFilters ? shopsInDist.length : dist.catalogTotal;
        const marker = new win.AMap.Marker({
          position: dist.center,
          content: `
            <div style="
              width:66px;height:66px;border-radius:50%;background:rgba(58,98,84,0.92);color:#fff;
              border:2px solid rgba(255,255,255,0.88);box-shadow:0 8px 20px rgba(0,0,0,0.22);
              display:flex;flex-direction:column;align-items:center;justify-content:center;
              transform:translate(-50%,-50%);
            ">
              <span style="font-size:11px;font-weight:700;">${dist.name.replace('园区', '园')}</span>
              <span style="font-size:10px;font-family:monospace;">${count}家</span>
            </div>
          `,
          zIndex: 110,
        });
        marker.on('click', () => {
          this.onSelectDistrict?.(dist.name);
          this.map?.setZoomAndCenter(dist.zoom, dist.center);
        });
        created.push(marker);
      }
    } else {
      const showBrief = zoom >= 13.6;
      for (const shop of this.shops) {
        const isActive = shop.id === this.activeShopId;
        const marker = new win.AMap.Marker({
          position: [shop.lng, shop.lat],
          content: buildMarkerHtml(shop, isActive, showBrief),
          zIndex: isActive ? 140 : 100,
        });
        marker.on('click', () => this.onSelectShop(shop.id));
        created.push(marker);
      }
    }

    this.markers = created;
    if (created.length > 0) this.map.add(created);
  }

  setShops(shops: ShopCard[], activeShopId: string | null, hasActiveFilters = false): void {
    this.shops = shops;
    this.activeShopId = activeShopId;
    this.hasActiveFilters = hasActiveFilters;
    this.rebuildMarkers();
    this.notifyViewport();
  }

  focusShop(shopId: string | null): void {
    this.activeShopId = shopId;
    if (shopId && this.map) {
      const target = this.shops.find((s) => s.id === shopId);
      if (target) {
        this.map.setZoomAndCenter(Math.max(this.map.getZoom(), 13.8), [target.lng, target.lat]);
      }
    }
    this.rebuildMarkers();
  }

  focusDistrict(district: DalianDistrict): void {
    if (district === '全部区域') {
      this.map?.setZoomAndCenter(10.2, [121.66, 39.04]);
      return;
    }
    const meta = DALIAN_DISTRICTS_META.find((d) => d.name === district);
    if (meta) this.map?.setZoomAndCenter(meta.zoom, meta.center);
  }

  zoomBy(delta: number): void {
    if (!this.map) return;
    this.map.setZoom(this.map.getZoom() + delta);
  }

  resetView(): void {
    this.focusDistrict('全部区域');
  }

  setTheme(theme: 'dark' | 'warm'): void {
    this.map?.setMapStyle(theme === 'dark' ? 'amap://styles/dark' : 'amap://styles/whitesmoke');
  }

  destroy(): void {
    if (this.map) {
      this.map.destroy();
      this.map = null;
    }
    this.markers = [];
  }
}
