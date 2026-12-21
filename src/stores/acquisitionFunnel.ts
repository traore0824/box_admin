import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchWithAuth, handleApiResponse } from './fetchwithtoken'

export interface RetentionPoint {
  eligible: number
  retained: number
  rate: number | null
}

export interface FunnelRow {
  channel: string
  label: string
  prospects: number | null
  signups: number
  first_depositors: number
  second_depositors: number
  recurring_depositors: number
  conversion_prospect_to_signup: number | null
  conversion_signup_to_deposit: number | null
  conversion_prospect_to_deposit: number | null
  spend: number
  cost_per_signup: number | null
  cac_per_depositor: number | null
  deposits_count: number
  deposits_amount: number
  avg_deposit_amount: number | null
  avg_first_deposit_amount: number | null
  second_deposit_rate: number | null
  recurring_deposit_rate: number | null
  avg_deposits_per_depositor: number | null
  avg_days_between_deposits: number | null
  median_days_between_deposits: number | null
  median_days_to_first_deposit: number | null
  avg_active_days: number | null
  median_active_days: number | null
  active_last_30d: number
  active_last_30d_rate: number | null
  deposit_frequency: Record<string, number>
  deposit_rhythm: { weekly: number; monthly: number; rare: number }
  retention: { d30: RetentionPoint; d60: RetentionPoint; d90: RetentionPoint }
  revenue_total: number
  revenue_per_user: number | null
  revenue_per_depositor: number | null
  goals: {
    users_with_goal: number
    goals_created: number
    goals_reached: number
    users_goal_reached: number
    goal_reach_rate: number | null
  }
  after_goal: {
    users: number
    withdrew: number
    withdrew_rate: number | null
    avg_days_to_withdraw: number | null
    still_saving: number
    kept_depositing: number
    kept_depositing_rate: number | null
    new_goal: number
    new_goal_rate: number | null
  }
}

export interface FunnelData {
  start: string
  end: string
  computed_at: string
  ga: { property: string | null; available: boolean; message: string | null; sources: Record<string, string | number>[] }
  channels: FunnelRow[]
  total: FunnelRow
  definitions: Record<string, string>
}

export interface Spend {
  id: number
  channel: string
  channel_label: string
  start_date: string
  end_date: string
  amount: number
  note: string
  created_by: string | null
  created_at: string
}

export interface SpendInput {
  channel: string
  start_date: string
  end_date: string
  amount: number | string
  note: string
}

export const useAcquisitionFunnelStore = defineStore('acquisitionFunnel', () => {
  const data = ref<FunnelData | null>(null)
  const spends = ref<Spend[]>([])
  const channels = ref<{ value: string; label: string }[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchFunnel(params: { start: string; end: string; property?: string }, refresh = false) {
    isLoading.value = true
    error.value = null
    try {
      const q: Record<string, string> = { start: params.start, end: params.end }
      if (params.property) q.property = params.property
      if (refresh) q.refresh = '1'
      const res = await fetchWithAuth('/box/analytics/acquisition-funnel', { queryParams: q })
      const body = await handleApiResponse<{ data: FunnelData }>(res, "Impossible de charger l'entonnoir d'acquisition")
      data.value = body.data
    } catch (e) {
      data.value = null
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchSpends() {
    const res = await fetchWithAuth('/box/analytics/acquisition-spends')
    const body = await handleApiResponse<{ spends: Spend[]; channels: { value: string; label: string }[] }>(
      res, 'Dépenses indisponibles'
    )
    spends.value = body.spends
    channels.value = body.channels
  }

  async function saveSpend(input: SpendInput, id?: number) {
    const res = await fetchWithAuth(
      id ? `/box/analytics/acquisition-spends/${id}` : '/box/analytics/acquisition-spends',
      { method: id ? 'PUT' : 'POST', body: { ...input } }
    )
    await handleApiResponse(res, "Impossible d'enregistrer la dépense")
    await fetchSpends()
  }

  async function deleteSpend(id: number) {
    const res = await fetchWithAuth(`/box/analytics/acquisition-spends/${id}`, { method: 'DELETE' })
    await handleApiResponse(res, 'Impossible de supprimer la dépense')
    await fetchSpends()
  }

  return { data, spends, channels, isLoading, error, fetchFunnel, fetchSpends, saveSpend, deleteSpend }
})
