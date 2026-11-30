import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchWithAuth, handleApiResponse } from './fetchwithtoken'

export interface AuthLog {
  id: number
  user: number | null
  user_email: string | null
  identifier: string
  event: string
  event_label: string
  method: string
  success: boolean
  status_code: number | null
  reason: string
  ip: string | null
  ip_chain: string
  country: string
  country_code: string
  city: string
  client_country: string
  client_city: string
  user_agent: string
  platform: string
  os_version: string
  device_model: string
  device_brand: string
  device_id: string
  is_physical_device: boolean | null
  app_version: string
  app_build: string
  locale: string
  timezone: string
  branch_data: Record<string, string>
  session_id: string
  request_id: string
  path: string
  duration_ms: number | null
  extra: Record<string, unknown>
  created_at: string
}

export interface AuthSummary {
  total_events: number
  failed_events: number
  failed_logins_30d: number
  last_login: AuthLog | null
  devices: {
    device_id: string
    device_model: string
    device_brand: string
    platform: string
    os_version: string
    count: number
    last_seen: string
  }[]
  ips: { ip: string; country: string; city: string; count: number; last_seen: string }[]
  shared_with_users: {
    user_id: number
    email: string
    events: number
    same_device_events: number
    last_seen: string
  }[]
}

export interface AuthLogFilters {
  user_id?: string
  event?: string
  success?: string
  ip?: string
  device_id?: string
  search?: string
  date_from?: string
  date_to?: string
}

export const AUTH_EVENTS: Record<string, string> = {
  login: 'Connexion',
  register: 'Inscription',
  logout: 'Déconnexion',
  token_refresh: 'Rafraîchissement session',
  otp_validation: 'Validation OTP',
  account_activation: 'Activation compte',
  activation_resend: 'Renvoi activation',
  pin_validation: 'Validation PIN',
  pin_create: 'Création PIN',
  pin_reset_request: 'Demande reset PIN',
  pin_unlock: 'Déblocage PIN',
  '2fa_setup': 'Activation 2FA',
  '2fa_verify': 'Vérification 2FA',
  '2fa_disable': 'Désactivation 2FA',
  password_change: 'Changement mot de passe',
  password_reset_request: 'Demande reset mot de passe',
  password_reset_confirm: 'Reset mot de passe',
  account_unlock: 'Déblocage compte',
  biometric_preference: 'Préférence biométrie'
}

/** Store générique : une instance par usage (page globale / fiche utilisateur). */
export function createAuthLogsStore(id: string) {
  return defineStore(id, () => {
    const logs = ref<AuthLog[]>([])
    const total = ref(0)
    const page = ref(1)
    const pageSize = 20
    const isLoading = ref(false)
    const error = ref<string | null>(null)
    const filters = ref<AuthLogFilters>({})
    const summary = ref<AuthSummary | null>(null)

    async function fetchLogs(p = 1) {
      isLoading.value = true
      error.value = null
      try {
        const params: Record<string, string> = { page: String(p), page_size: String(pageSize) }
        for (const [k, v] of Object.entries(filters.value)) if (v) params[k] = String(v)
        const res = await fetchWithAuth('/auth/auth-logs/', { queryParams: params })
        const data = await handleApiResponse<{ count: number; results: AuthLog[] }>(
          res,
          "Impossible de charger le journal d'authentification"
        )
        logs.value = data.results
        total.value = data.count
        page.value = p
      } catch (e) {
        error.value = e instanceof Error ? e.message : 'Erreur inconnue'
      } finally {
        isLoading.value = false
      }
    }

    async function fetchSummary(userId: string | number) {
      try {
        const res = await fetchWithAuth('/auth/auth-logs/summary/', { queryParams: { user_id: userId } })
        summary.value = await handleApiResponse<AuthSummary>(res, 'Résumé indisponible')
      } catch {
        summary.value = null
      }
    }

    return { logs, total, page, pageSize, isLoading, error, filters, summary, fetchLogs, fetchSummary }
  })
}

export const useAuthLogsStore = createAuthLogsStore('authLogs')
export const useUserAuthLogsStore = createAuthLogsStore('userAuthLogs')
