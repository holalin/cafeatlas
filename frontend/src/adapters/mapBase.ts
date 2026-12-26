import type { DalianDistrict, ShopCard } from '@/types/cafe';

export interface ViewportStatus {
  zoom: number;
  visibleShopIds: string[];
  detailLevel: 'district' | 'compact' | 'brief';
}

export interface MapAdapterOptions {
  container: HTMLElement;
  center: [number, number]; // [lng, lat]
  zoom?: number;
  userCoords?: [number, number];
  onSelectShop: (shopId: string) => void;
  onSelectDistrict?: (district: DalianDistrict) => void;
  onClearSelect?: () => void;
  onViewportChange?: (status: ViewportStatus) => void;
}

export interface MapAdapter {
  readonly kind: 'amap' | 'atlas';
  mount(options: MapAdapterOptions): Promise<void>;
  setShops(shops: ShopCard[], activeShopId: string | null, hasActiveFilters?: boolean): void;
  focusShop(shopId: string | null): void;
  focusDistrict(district: DalianDistrict): void;
  zoomBy(delta: number): void;
  resetView(): void;
  setTheme(theme: 'dark' | 'warm'): void;
  destroy(): void;
}
