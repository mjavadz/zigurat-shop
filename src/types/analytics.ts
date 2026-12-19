export type AnalyticsEventType = 'view' | 'cart_add' | 'phone_click' | 'whatsapp_click'

export interface AnalyticsSummary {
  totalViews: number
  totalCartAdds: number
  totalPhoneClicks: number
  totalWhatsappClicks: number
  topItems: Array<{
    targetId: string
    views: number
  }>
}
