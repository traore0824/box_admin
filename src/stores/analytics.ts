import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchWithAuth, handleApiResponse } from './fetchwithtoken'

export type Row = Record<string, string | number>

export interface GAOverview {
  totals: Record<string, number>
  timeseries: Row[]
  channels: Row[]
  sources: Row[]
  pages: Row[]
  countries: Row[]
  cities: Row[]
  devices: Row[]
  events: Row[]
  landing_pages: Row[]
  browsers: Row[]
  platforms: Row[]
  new_vs_returning: Row[]
  languages: Row[]
  hours: Row[]
  campaigns: Row[]
  referrers: Row[]
  app_versions: Row[]
  weekdays: Row[]
  age_gender: Row[]
  first_sources: Row[]
}

export interface GARealtime {
  active_users: number
  countries: Row[]
  pages: Row[]
  devices: Row[]
  events: Row[]
  per_minute: Row[]
}

export const useAnalyticsStore = defineStore('analytics', () => {
  const properties = ref<string[]>([])
  const property = ref('')
  const start = ref('28daysAgo')
  const end = ref('today')
  const overview = ref<GAOverview | null>(null)
  const realtime = ref<GARealtime | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const notConfigured = ref(false)

  async function fetchProperties() {
    try {
      const res = await fetchWithAuth('/box/analytics/properties')
      const data = await handleApiResponse<{ properties: string[] }>(res, 'Propriétés GA indisponibles')
      properties.value = data.properties
      if (!property.value && data.properties.length) property.value = data.properties[0]
      notConfigured.value = data.properties.length === 0
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
    }
  }

  async function fetchOverview(refresh = false) {
    if (!property.value) return
    isLoading.value = true
    error.value = null
    try {
      const params: Record<string, string> = { property: property.value, start: start.value, end: end.value }
      if (refresh) params.refresh = '1'
      const res = await fetchWithAuth('/box/analytics/overview', { queryParams: params })
      const data = await handleApiResponse<{ data: GAOverview }>(res, 'Impossible de charger Google Analytics')
      overview.value = data.data
    } catch (e) {
      overview.value = null
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchRealtime() {
    if (!property.value) return
    try {
      const res = await fetchWithAuth('/box/analytics/realtime', { queryParams: { property: property.value } })
      const data = await handleApiResponse<{ data: GARealtime }>(res, 'Temps réel indisponible')
      realtime.value = data.data
    } catch {
      realtime.value = null
    }
  }

  return {
    properties, property, start, end, overview, realtime, isLoading, error, notConfigured,
    fetchProperties, fetchOverview, fetchRealtime,
  }
})
