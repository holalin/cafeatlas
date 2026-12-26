import { apiRequest, USE_MOCK_MODE } from '@/api/client';
import type { AnalyticsEventName } from '@/types/cafe';

const SESSION_ID = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export async function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  shopId?: string,
  payload: Record<string, unknown> = {}
): Promise<void> {
  if (USE_MOCK_MODE) {
    // 演示模式下静默记录在控制台便于调试，不触发真实网络错误
    console.debug('[CafeAtlas Analytics]', eventName, { shopId, ...payload });
    return;
  }

  try {
    await apiRequest('/api/v1/analytics/event', {
      method: 'POST',
      body: JSON.stringify({
        event_name: eventName,
        shop_id: shopId ?? null,
        session_id: SESSION_ID,
        payload,
      }),
    });
  } catch {
    // 埋点失败不影响主交互流程
  }
}
