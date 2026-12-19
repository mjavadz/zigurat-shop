import { AnalyticsEventType } from '../types/analytics'
import { trackAnalyticsApi } from './api'

const SITE_ID = 'zigurat-zafaraniyeh'

export function trackEvent(targetId: string, event: AnalyticsEventType): void {
  void trackAnalyticsApi(SITE_ID, targetId, event)
}
