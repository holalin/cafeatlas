import { apiRequest, USE_MOCK_MODE } from '@/api/client';
import { useAppStore } from '@/stores/appStore';
import type { DalianDistrict, ShopCard, ShopDetail, ShopFilterState } from '@/types/cafe';

export interface NearbyQuery {
  lat?: number;
  lng?: number;
  radius?: number;
  district?: DalianDistrict;
  keyword?: string;
  filters?: ShopFilterState;
}

export function applyShopFilters(shops: ShopDetail[], filters?: ShopFilterState): ShopDetail[] {
  if (!filters) return [...shops];

  let list = [...shops];

  if (filters.styles.length > 0) {
    list = list.filter((s) => filters.styles.some((st) => s.tags.includes(st)));
  }

  if (filters.priceRange !== 'all') {
    list = list.filter((s) => {
      const p = s.avg_price ?? 40;
      if (filters.priceRange === 'under30') return p < 30;
      if (filters.priceRange === '30to50') return p >= 30 && p <= 50;
      if (filters.priceRange === '50to80') return p > 50 && p <= 80;
      return p > 80;
    });
  }

  if (filters.facilities.length > 0) {
    list = list.filter((s) =>
      filters.facilities.every((f) => s.facilities.includes(f) || s.tags.includes(f))
    );
  }

  if (filters.policies.length > 0) {
    list = list.filter((s) =>
      filters.policies.every((p) => {
        if (p === '宠物友好') return s.pet_friendly;
        if (p === '全程禁烟') return s.smoking_policy === 'no_smoking';
        if (p === '允许室外吸烟') return s.smoking_policy === 'outdoor_only';
        if (p === '有甜点简餐') return s.has_pastry;
        if (p === '自带杯减免') return s.own_cup_discount;
        return true;
      })
    );
  }

  if (filters.hoursFilter !== 'all') {
    list = list.filter((s) => {
      if (filters.hoursFilter === 'open_now') return s.crowd_level !== 'closed';
      if (filters.hoursFilter === 'early_bird') return s.open_hour <= 8.5;
      if (filters.hoursFilter === 'late_night') return s.close_hour >= 21;
      return true;
    });
  }

  if (filters.crowdFilter !== 'all') {
    list = list.filter((s) => s.crowd_level === filters.crowdFilter);
  }

  if (filters.sortBy === 'popular') {
    list.sort((a, b) => (b.views_3d ?? 0) - (a.views_3d ?? 0));
  } else if (filters.sortBy === 'price_asc') {
    list.sort((a, b) => a.avg_price - b.avg_price);
  } else {
    list.sort((a, b) => a.distance_m - b.distance_m);
  }

  return list;
}

export async function fetchNearbyShops(query: NearbyQuery = {}): Promise<ShopCard[]> {
  if (USE_MOCK_MODE) {
    const { state } = useAppStore();
    let list = [...state.shops];

    if (query.district && query.district !== '全部区域') {
      list = list.filter((s) => s.district === query.district);
    }

    if (query.keyword?.trim()) {
      const kw = query.keyword.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(kw) ||
          s.address.toLowerCase().includes(kw) ||
          s.district.toLowerCase().includes(kw) ||
          s.landmark.toLowerCase().includes(kw) ||
          s.tags.some((t) => t.toLowerCase().includes(kw)) ||
          s.menu.categories.some((c) =>
            c.items.some(
              (i) =>
                i.name.toLowerCase().includes(kw) ||
                i.flavor_notes.some((f) => f.toLowerCase().includes(kw))
            )
          )
      );
    }

    return applyShopFilters(list, query.filters);
  }

  const params = new URLSearchParams();
  params.set('lat', String(query.lat ?? 38.914));
  params.set('lng', String(query.lng ?? 121.6147));
  params.set('radius', String(query.radius ?? 50000));
  return apiRequest<ShopCard[]>(`/api/v1/shops/nearby?${params.toString()}`);
}

export async function fetchShopDetail(shopId: string): Promise<ShopDetail> {
  if (USE_MOCK_MODE) {
    const { state } = useAppStore();
    return state.shops.find((s) => s.id === shopId) ?? state.shops[0];
  }

  return apiRequest<ShopDetail>(`/api/v1/shops/${encodeURIComponent(shopId)}`);
}
