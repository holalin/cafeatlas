import { AmapAdapter } from '@/adapters/mapAmap';
import { AtlasStarMapAdapter } from '@/adapters/mapAtlas';
import type { MapAdapter } from '@/adapters/mapBase';

/**
 * 地图适配器工厂（防返工铁律 3）：
 * - 已配置 VITE_AMAP_KEY -> 返回高德地图 JS API 2.0 适配器
 * - 未配置 Key（零配置演示模式）-> 自动切换高颜值交互式城市星图坐标地图
 */
export function createMapAdapter(): MapAdapter {
  const amapKey = (import.meta.env.VITE_AMAP_KEY ?? '').trim();
  const securityCode = (import.meta.env.VITE_AMAP_SECURITY_CODE ?? '').trim();
  const provider = (import.meta.env.VITE_MAP_PROVIDER ?? 'amap').toLowerCase();

  if (provider === 'amap' && amapKey.length > 0) {
    return new AmapAdapter(amapKey, securityCode || undefined);
  }
  return new AtlasStarMapAdapter();
}
