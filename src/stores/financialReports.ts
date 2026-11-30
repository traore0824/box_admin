import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchWithAuth, handleApiResponse } from './fetchwithtoken'

export interface FlowAgg {
  count: number
  sum: number
}

export interface FinancialReport {
  id: number
  kind: 'snapshot' | 'daily'
  kind_label: string
  status: 'success' | 'partial' | 'error'
  status_label: string
  period_start: string
  period_end: string
  generated_at: string
  feexpay_balance: string | null
  feexpay_detail: Record<string, number>
  devices_balance: string | null
  devices_detail: { network: string; amount: number; error?: string }[]
  fund_transfers_balance: string | null
  liquidity: string | null
  caisse_active_amount: string | null
  commission_available: string | null
  float_loss_total: string | null
  baseline_deficit: string | null
  current_deficit: string | null
  deficit_variation: string | null
  previous_report: number | null
  flows: {
    deposits?: FlowAgg
    withdrawals?: FlowAgg
    withdrawals_by_type?: Record<string, FlowAgg>
    withdrawals_gross?: FlowAgg
    failed_transactions?: FlowAgg
    deposits_by_mode?: Record<string, FlowAgg>
    commissions?: FlowAgg
    new_users?: number
    new_caisses?: number
    pending_now?: FlowAgg
    pending_withdrawals_now?: FlowAgg
    suspect_transactions?: FlowAgg
    net?: number
  }
  errors: { step: string; error: string }[]
  duration_ms: number | null
  task_id: string
}

export interface TrendPoint {
  id: number
  period_end: string
  status: string
  liquidity: string | null
  current_deficit: string | null
  caisse_active_amount: string | null
  feexpay_balance: string | null
  devices_balance: string | null
}

interface Paginated<T> {
  count: number
  results: T[]
}

export const useFinancialReportsStore = defineStore('financialReports', () => {
  const reports = ref<FinancialReport[]>([])
  const trend = ref<TrendPoint[]>([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = 20
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const filters = ref({ kind: 'snapshot', status: '', date_from: '', date_to: '' })

  async function fetchReports(p = 1) {
    isLoading.value = true
    error.value = null
    try {
      const params: Record<string, string> = { page: String(p), page_size: String(pageSize) }
      for (const [k, v] of Object.entries(filters.value)) if (v) params[k] = v
      const res = await fetchWithAuth('/box/financial-reports/', { queryParams: params })
      const data = await handleApiResponse<Paginated<FinancialReport>>(
        res,
        'Impossible de charger les rapports financiers'
      )
      reports.value = data.results
      total.value = data.count
      page.value = p
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchTrend(limit = 96) {
    try {
      const res = await fetchWithAuth('/box/financial-reports/trend/', { queryParams: { limit } })
      const data = await handleApiResponse<{ results: TrendPoint[] }>(res, 'Tendance indisponible')
      trend.value = data.results
    } catch {
      trend.value = []
    }
  }

  return { reports, trend, total, page, pageSize, isLoading, error, filters, fetchReports, fetchTrend }
})
