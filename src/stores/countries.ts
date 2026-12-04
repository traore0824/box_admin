import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchWithAuth, handleApiResponse } from './fetchwithtoken'
import { useNotification } from '../services/notification'

export interface Country {
  id: number
  name: string
  code: string
  phone_prefix: string
  phone_length: number | null
  regulator_name: string
  currency: string
  is_active: boolean
  done_commission: number
  cancellation_commission: number
  cancel_block_commission: number
  operation_fee: number
  referral_bonus_amount: number
  welcome_bonus_amount: number
  welcome_bonus_min_savings: number
  minimum_amount: number
  minimum_amount_obj: number
  minimum_withdrawal: number
  minimum_commission_withdrawal: number
  minimum_partial_withdrawal: number
  minimum_remaining_balance: number
  created_at?: string
  updated_at?: string
}

export type CountryPayload = Omit<Country, 'id' | 'created_at' | 'updated_at'>

function emptyCountry(): CountryPayload {
  return {
    name: '',
    code: '',
    phone_prefix: '+229',
    phone_length: null,
    regulator_name: '',
    currency: 'XOF',
    is_active: true,
    done_commission: 10,
    cancellation_commission: 10,
    cancel_block_commission: 15,
    operation_fee: 1,
    referral_bonus_amount: 150,
    welcome_bonus_amount: 0,
    welcome_bonus_min_savings: 0,
    minimum_amount: 1000,
    minimum_amount_obj: 100000,
    minimum_withdrawal: 1000,
    minimum_commission_withdrawal: 1000,
    minimum_partial_withdrawal: 500,
    minimum_remaining_balance: 0,
  }
}

export const useCountriesStore = defineStore('countries', () => {
  const countries = ref<Country[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchCountries() {
    try {
      isLoading.value = true
      error.value = null
      const response = await fetchWithAuth('/box/countries', { method: 'GET' })
      const data = await handleApiResponse<Country[] | { results: Country[] }>(
        response,
        'Erreur lors de la récupération des pays'
      )
      countries.value = Array.isArray(data) ? data : (data.results || [])
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Une erreur est survenue'
      console.error('Error fetching countries:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function createCountry(payload: CountryPayload) {
    try {
      isLoading.value = true
      error.value = null
      const response = await fetchWithAuth('/box/countries', {
        method: 'POST',
        body: payload,
      })
      await handleApiResponse(response, 'Erreur lors de la création du pays')
      const notification = useNotification()
      notification.addNotification('Pays créé avec succès', 'success')
      await fetchCountries()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Une erreur est survenue'
      const notification = useNotification()
      notification.addNotification(error.value, 'error')
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function updateCountry(id: number, payload: Partial<CountryPayload>) {
    try {
      isLoading.value = true
      error.value = null
      const response = await fetchWithAuth(`/box/countries/${id}`, {
        method: 'PATCH',
        body: payload,
      })
      await handleApiResponse(response, 'Erreur lors de la mise à jour du pays')
      const notification = useNotification()
      notification.addNotification('Pays mis à jour', 'success')
      await fetchCountries()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Une erreur est survenue'
      const notification = useNotification()
      notification.addNotification(error.value, 'error')
      throw err
    } finally {
      isLoading.value = false
    }
  }

  return {
    countries,
    isLoading,
    error,
    emptyCountry,
    fetchCountries,
    createCountry,
    updateCountry,
  }
})
