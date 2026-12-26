import { apiRequest, setAuthToken, USE_MOCK_MODE } from '@/api/client';
import { saveMockShopHotspots } from '@/data/mockShops';
import type { ParsedMenu, ShopHotspot } from '@/types/cafe';

export interface AdminLoginResult {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface UploadSignResult {
  provider: string;
  upload_url: string;
  object_key: string;
  public_url: string;
  headers: Record<string, string>;
  expires_in: number;
}

export async function adminLogin(username: string, password: string): Promise<AdminLoginResult> {
  if (USE_MOCK_MODE) {
    const fakeToken = `mock-jwt.${btoa(username)}.2026`;
    setAuthToken(fakeToken);
    return { access_token: fakeToken, token_type: 'bearer', expires_in: 86400 };
  }

  const data = await apiRequest<AdminLoginResult>('/api/v1/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAuthToken(data.access_token);
  return data;
}

export async function requestUploadSign(
  filename: string,
  assetType: 'splat' | 'poster' | 'menu' = 'splat',
  contentType = 'application/octet-stream'
): Promise<UploadSignResult> {
  if (USE_MOCK_MODE) {
    return {
      provider: 'mock_oss',
      upload_url: `https://oss.mock.cafeatlas.local/${assetType}/${encodeURIComponent(filename)}`,
      object_key: `cafeatlas/${assetType}/${filename}`,
      public_url: `https://cdn.mock.cafeatlas.local/${assetType}/${encodeURIComponent(filename)}`,
      headers: { 'Content-Type': contentType },
      expires_in: 900,
    };
  }

  return apiRequest<UploadSignResult>('/api/v1/admin/upload/sign', {
    method: 'POST',
    requireAuth: true,
    body: JSON.stringify({ filename, content_type: contentType, asset_type: assetType }),
  });
}

export async function saveShopHotspots(
  shopId: string,
  hotspots: ShopHotspot[]
): Promise<ShopHotspot[]> {
  if (USE_MOCK_MODE) {
    saveMockShopHotspots(shopId, hotspots);
    return hotspots;
  }

  return apiRequest<ShopHotspot[]>(`/api/v1/admin/shops/${encodeURIComponent(shopId)}/hotspots`, {
    method: 'PUT',
    requireAuth: true,
    body: JSON.stringify({
      hotspots: hotspots.map((h, idx) => ({
        type: h.type,
        title: h.title,
        detail: h.detail ?? '',
        pos_x: Number(h.pos_x.toFixed(3)),
        pos_y: Number(h.pos_y.toFixed(3)),
        pos_z: Number(h.pos_z.toFixed(3)),
        cam_pos: h.cam_pos?.map((n) => Number(n.toFixed(3))),
        sort_order: idx + 1,
      })),
    }),
  });
}

export async function parseMenuImages(
  imageUrls: string[],
  shopId: string,
  theme = 'warm_oak'
): Promise<ParsedMenu> {
  if (USE_MOCK_MODE) {
    return {
      shop_id: shopId,
      theme: theme as ParsedMenu['theme'],
      updated_at: new Date().toISOString().slice(0, 10),
      categories: [
        {
          name: '单品手冲 Single Origin（AI 解析预览）',
          items: [
            {
              name: '埃塞俄比亚 · 耶加雪菲 果丁丁',
              price: 42,
              unit: '杯',
              origin: '埃塞俄比亚 耶加雪菲',
              process: '水洗',
              tags: ['水洗', '浅烘'],
              flavor_notes: ['白花', '柑橘', '蜂蜜感'],
              is_recommended: true,
            },
            {
              name: '哥伦比亚 · 粉红波旁 厌氧日晒',
              price: 48,
              unit: '杯',
              origin: '哥伦比亚 慧兰',
              process: '厌氧日晒',
              tags: ['厌氧日晒', '中浅烘'],
              flavor_notes: ['水蜜桃', '玫瑰茶', '草莓果酱'],
              is_recommended: true,
            },
          ],
        },
      ],
    };
  }

  return apiRequest<ParsedMenu>('/api/v1/admin/menu/parse', {
    method: 'POST',
    requireAuth: true,
    body: JSON.stringify({ shop_id: shopId, image_urls: imageUrls, theme }),
  });
}
