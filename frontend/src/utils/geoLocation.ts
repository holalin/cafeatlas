import type { ConcreteDalianDistrict } from '@/types/cafe';
import { DALIAN_DISTRICTS_META, calcDistanceMeters } from '@/data/mockShops';

export type LocationPermissionStatus = 'idle' | 'granted' | 'denied' | 'unsupported';

export interface GeoVerifyResult {
  lng: number;
  lat: number;
  inDalian: boolean;
  cityName: string;
  nearestDistrict: ConcreteDalianDistrict;
  isSimulated: boolean;
  accuracyMeters?: number;
  verifiedAt: string;
}

/**
 * 大连市全境地理围栏（包含旅顺口、甘井子、金普新区、普兰店、瓦房店、庄河、长海）
 */
const DALIAN_GEO_BOX = {
  minLng: 120.85,
  maxLng: 123.58,
  minLat: 38.68,
  maxLat: 40.26,
};

export function isCoordInsideDalian(lng: number, lat: number): boolean {
  return (
    lng >= DALIAN_GEO_BOX.minLng &&
    lng <= DALIAN_GEO_BOX.maxLng &&
    lat >= DALIAN_GEO_BOX.minLat &&
    lat <= DALIAN_GEO_BOX.maxLat
  );
}

export function inferNearestDalianDistrict(lng: number, lat: number): ConcreteDalianDistrict {
  let best: ConcreteDalianDistrict = '中山区';
  let minDist = Number.POSITIVE_INFINITY;
  for (const dist of DALIAN_DISTRICTS_META) {
    const d = calcDistanceMeters(lat, lng, dist.center[1], dist.center[0]);
    if (d < minDist) {
      minDist = d;
      best = dist.name;
    }
  }
  return best;
}

export function formatArrivalTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * 请求浏览器/小程序原生 GPS 定位，并判定是否身处大连范围内
 */
export function requestRealGeolocation(): Promise<GeoVerifyResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('当前浏览器不支持定位接口'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lng = Number(pos.coords.longitude.toFixed(5));
        const lat = Number(pos.coords.latitude.toFixed(5));
        const inDalian = isCoordInsideDalian(lng, lat);
        resolve({
          lng,
          lat,
          inDalian,
          cityName: inDalian ? '大连市' : '非大连地区',
          nearestDistrict: inferNearestDalianDistrict(lng, lat),
          isSimulated: false,
          accuracyMeters: Math.round(pos.coords.accuracy || 50),
          verifiedAt: formatArrivalTimestamp(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('你拒绝了位置授权（或在非 HTTPS 局域网下浏览器限制了 GPS）'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('定位请求超时，请重试或使用演示定位'));
        } else {
          reject(new Error('暂无法获取 GPS 信号，请检查定位开关'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  });
}

/**
 * 演示/异地测试模式：模拟定位到大连指定区域（默认中山区南山/中山广场）
 */
export function createSimulatedDalianLocation(
  district: ConcreteDalianDistrict = '中山区'
): GeoVerifyResult {
  const meta =
    DALIAN_DISTRICTS_META.find((d) => d.name === district) ?? DALIAN_DISTRICTS_META[0];
  return {
    lng: meta.center[0],
    lat: meta.center[1],
    inDalian: true,
    cityName: '大连市',
    nearestDistrict: meta.name,
    isSimulated: true,
    accuracyMeters: 15,
    verifiedAt: formatArrivalTimestamp(),
  };
}
