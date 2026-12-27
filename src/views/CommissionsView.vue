<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between">
      <h1 class="text-2xl font-bold text-gray-900">Gestion des Commissions</h1>
      <div class="mt-4 sm:mt-0">
        <button 
          @click="openWithdrawModal"
          :disabled="commissionsStore.isLoading || !canOpenWithdrawModal"
          class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <i class="fas fa-money-bill-wave mr-2"></i>
          Retirer Commission
        </button>
      </div>
    </div>

    <!-- Commission Totale -->
    <div class="bg-white rounded-lg shadow-sm p-6">
      <h2 class="text-lg font-semibold text-gray-800 mb-4">Commission Totale</h2>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-primary-50 p-4 rounded-lg">
          <p class="text-sm text-gray-600">Total généré</p>
          <p class="text-xs text-gray-500 mt-0.5">Disponible + Retiré</p>
          <p class="text-2xl font-bold text-primary">
            {{ formatCurrency(totalGenerated) }}
          </p>
        </div>
        <div class="bg-green-50 p-4 rounded-lg">
          <p class="text-sm text-gray-600">Disponible</p>
          <p class="text-2xl font-bold text-green-600">
            {{ formatCurrency(availableAmount) }}
          </p>
        </div>
        <div class="bg-orange-50 p-4 rounded-lg">
          <p class="text-sm text-gray-600">Montant retiré</p>
          <p class="text-2xl font-bold text-orange-600">
            {{ formatCurrency(withdrawnAmount) }}
          </p>
        </div>
      </div>
    </div>

    <!-- Filtres -->
    <div class="bg-white rounded-lg shadow-sm p-4">
      <div class="flex flex-wrap gap-4">
        <input
          v-model="transactionsSearch"
          type="search"
          aria-label="Rechercher une commission"
          placeholder="Référence, client, téléphone, caisse, montant..."
          class="flex-1 min-w-[240px] px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <select 
          v-model="isWithdrawnFilter"
          @change="loadTransactions(1)"
          class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option :value="null">Toutes les commissions</option>
          <option :value="false">Non retirées</option>
          <option :value="true">Retirées</option>
        </select>
      </div>
    </div>

    <!-- Liste des Transactions de Commission -->
    <div class="bg-white rounded-lg shadow-sm overflow-hidden">
      <div class="p-4 border-b border-gray-200">
        <h2 class="text-lg font-semibold text-gray-800">Transactions de Commission</h2>
      </div>
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Référence
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Client
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Montant Transaction
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Commission
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Taux
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Notes
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="transaction in commissionsStore.commissionTransactions" :key="transaction.id">
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {{ transaction.transaction?.public_reference || 'N/A' }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                <p class="text-gray-900">{{ clientName(transaction.transaction) }}</p>
                <p v-if="transaction.transaction?.phone" class="text-xs text-gray-400">
                  {{ transaction.transaction.phone }}
                </p>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ transaction.transaction?.amount ? formatCurrency(parseFloat(transaction.transaction.amount)) : 'N/A' }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                {{ formatCurrency(parseFloat(transaction.commission)) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ transaction.commission_rate }}%
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span 
                  :class="[
                    'px-2 inline-flex text-xs leading-5 font-semibold rounded-full',
                    transaction.is_withdrawn ? 'bg-gray-100 text-gray-800' : 'bg-green-100 text-green-800'
                  ]"
                >
                  {{ transaction.is_withdrawn ? 'Retirée' : 'Disponible' }}
                </span>
              </td>
              <td class="px-6 py-4 text-sm text-gray-500 max-w-xs">
                <span v-if="transaction.notes" :title="transaction.notes" class="truncate block max-w-[200px]">
                  {{ transaction.notes }}
                </span>
                <span v-else class="text-gray-300">—</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ formatDate(transaction.created_at) }}
              </td>
            </tr>
            <tr v-if="commissionsStore.commissionTransactions.length === 0">
              <td colspan="8" class="px-6 py-10 text-center text-sm text-gray-500">
                {{ commissionsStore.isLoadingTransactions ? 'Chargement...' : 'Aucune commission trouvée' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <TablePagination
        :page="commissionsStore.currentPage"
        :total="commissionsStore.totalTransactions"
        :loading="commissionsStore.isLoadingTransactions"
        @change="loadTransactions"
      />
    </div>

    <!-- Historique des Retraits -->
    <div class="bg-white rounded-lg shadow-sm overflow-hidden">
      <div class="p-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 class="text-lg font-semibold text-gray-800">Historique des Retraits</h2>
        <input
          v-model="withdrawalsSearch"
          type="search"
          aria-label="Rechercher un retrait"
          placeholder="N°, notes, email, montant..."
          class="w-full sm:w-80 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ID
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Montant
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Retiré par
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Notes
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="withdrawal in commissionsStore.withdrawals" :key="withdrawal.id">
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                #{{ withdrawal.id }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                {{ formatCurrency(parseFloat(withdrawal.total_amount)) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex flex-col gap-1">
                  <span 
                    :class="[
                      'px-2 inline-flex text-xs leading-5 font-semibold rounded-full w-fit',
                      withdrawal.status === 'completed' ? 'bg-green-100 text-green-800' :
                      withdrawal.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    ]"
                  >
                    {{ withdrawal.status === 'completed' ? 'Complété' : 
                       withdrawal.status === 'pending' ? 'En attente' : 'Annulé' }}
                  </span>
                  <span
                    v-if="withdrawal.is_fund_transfer"
                    class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full w-fit bg-blue-100 text-blue-800"
                  >
                    FeexPay → banque
                  </span>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ withdrawal.withdrawn_by_email }}
              </td>
              <td class="px-6 py-4 text-sm text-gray-500 max-w-xs">
                <span v-if="withdrawal.notes" :title="withdrawal.notes" class="truncate block max-w-[200px]">
                  {{ withdrawal.notes }}
                </span>
                <span v-else class="text-gray-300">—</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ formatDate(withdrawal.created_at) }}
              </td>
            </tr>
            <tr v-if="commissionsStore.withdrawals.length === 0">
              <td colspan="6" class="px-6 py-10 text-center text-sm text-gray-500">
                {{ commissionsStore.isLoadingWithdrawals ? 'Chargement...' : 'Aucun retrait trouvé' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination
        :page="commissionsStore.withdrawalsPage"
        :total="commissionsStore.totalWithdrawals"
        :loading="commissionsStore.isLoadingWithdrawals"
        @change="loadWithdrawals"
      />
    </div>

    <!-- Modal de Retrait -->
    <Teleport to="body">
      <div v-if="showWithdrawModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
        <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
          <h3 class="text-xl font-semibold text-gray-800 mb-4">
            {{ withdrawIsFundTransfer ? 'Déplacer des fonds' : 'Retirer des Commissions' }}
          </h3>
          
          <div class="mb-4">
            <p class="text-sm text-gray-600 mb-2">
              {{ withdrawIsFundTransfer ? 'Solde FeexPay courant:' : 'Commission disponible:' }}
            </p>
            <p class="text-2xl font-bold text-green-600">
              {{ formatCurrency(withdrawLimit) }}
            </p>
          </div>

          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Montant à {{ withdrawIsFundTransfer ? 'déplacer' : 'retirer' }} <span class="text-red-500">*</span>
            </label>
            <input 
              v-model.number="withdrawAmount"
              type="number"
              step="0.01"
              min="0"
              :max="withdrawLimit"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Entrez le montant"
            />
            <p v-if="withdrawAmountError" class="mt-1 text-sm text-red-600">{{ withdrawAmountError }}</p>
          </div>

          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Notes (optionnel)</label>
            <textarea 
              v-model="withdrawNotes"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows="3"
              placeholder="Raison du retrait..."
            ></textarea>
          </div>

          <div class="mb-6">
            <label class="flex items-start gap-3 cursor-pointer">
              <input
                v-model="withdrawIsFundTransfer"
                type="checkbox"
                class="mt-1 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span>
                <span class="block text-sm font-medium text-gray-800">
                  Déplacement de fonds (FeexPay → banque)
                </span>
                <span class="block text-xs text-gray-500 mt-0.5">
                  Les fonds restent comptés dans la liquidité / déficit (pas une dépense).
                </span>
              </span>
            </label>
          </div>

          <div class="flex justify-end space-x-3">
            <button 
              @click="closeWithdrawModal"
              class="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Annuler
            </button>
            <button 
              @click="handleWithdraw"
              :disabled="commissionsStore.isLoading || !isValidWithdrawAmount"
              class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i v-if="commissionsStore.isLoading" class="fas fa-spinner fa-spin mr-2"></i>
              {{ withdrawIsFundTransfer ? 'Confirmer le déplacement' : 'Confirmer le retrait' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { watchDebounced } from '@vueuse/core'
import TablePagination from '../components/common/TablePagination.vue'
import { useCommissionsStore } from '../stores/commissions'
import { useDashboardStore } from '../stores/dashboard'
import { formatCurrency } from '../utils/currency'

const commissionsStore = useCommissionsStore()
const dashboardStore = useDashboardStore()
const { feexpayStats } = storeToRefs(dashboardStore)
const isWithdrawnFilter = ref<boolean | null>(null)
const transactionsSearch = ref('')
const withdrawalsSearch = ref('')
const showWithdrawModal = ref(false)
const withdrawAmount = ref<number>(0)
const withdrawNotes = ref('')
const withdrawIsFundTransfer = ref(false)
const withdrawAmountError = ref('')

const loadTransactions = (page: number) =>
  commissionsStore.fetchCommissionTransactions(page, isWithdrawnFilter.value, transactionsSearch.value)

const loadWithdrawals = (page: number) =>
  commissionsStore.fetchWithdrawals(page, withdrawalsSearch.value)

watchDebounced(transactionsSearch, () => loadTransactions(1), { debounce: 400 })
watchDebounced(withdrawalsSearch, () => loadWithdrawals(1), { debounce: 400 })

type CommissionSource = (typeof commissionsStore.commissionTransactions)[number]['transaction']

const clientName = (transaction: CommissionSource): string => {
  const client = transaction?.created_by
  return [client?.first_name, client?.last_name].filter(Boolean).join(' ') || client?.email || 'N/A'
}

onMounted(async () => {
  await Promise.all([
    commissionsStore.fetchCommission(),
    loadTransactions(1),
    loadWithdrawals(1),
    dashboardStore.fetchFeexpayStats(),
  ])
})

const availableAmount = computed(() =>
  parseFloat(String(commissionsStore.commission?.available_amount || '0'))
)

const feexpayBalance = computed(() =>
  Number(feexpayStats.value?.total_balance || 0)
)

const withdrawLimit = computed(() =>
  withdrawIsFundTransfer.value ? feexpayBalance.value : availableAmount.value
)

const withdrawnAmount = computed(() =>
  parseFloat(String(commissionsStore.commission?.withdrawn_amount || '0'))
)

const totalGenerated = computed(() =>
  parseFloat(String(commissionsStore.commission?.total_amount || '0'))
    || availableAmount.value + withdrawnAmount.value
)

const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const canOpenWithdrawModal = computed(() =>
  availableAmount.value > 0 || feexpayBalance.value > 0
)

const isValidWithdrawAmount = computed(() => {
  if (!withdrawAmount.value || withdrawAmount.value <= 0) {
    return false
  }
  return withdrawAmount.value <= withdrawLimit.value
})

const openWithdrawModal = async () => {
  withdrawAmount.value = 0
  withdrawNotes.value = ''
  withdrawIsFundTransfer.value = false
  withdrawAmountError.value = ''
  showWithdrawModal.value = true
  await dashboardStore.fetchFeexpayStats()
}

const closeWithdrawModal = () => {
  showWithdrawModal.value = false
  withdrawAmount.value = 0
  withdrawNotes.value = ''
  withdrawIsFundTransfer.value = false
  withdrawAmountError.value = ''
}

const handleWithdraw = async () => {
  try {
    // Validation
    withdrawAmountError.value = ''
    
    if (!withdrawAmount.value || withdrawAmount.value <= 0) {
      withdrawAmountError.value = 'Le montant doit être supérieur à 0'
      return
    }
    
    const limit = withdrawLimit.value
    if (withdrawAmount.value > limit) {
      const label = withdrawIsFundTransfer.value
        ? 'le solde FeexPay courant'
        : 'la commission disponible'
      withdrawAmountError.value = `Le montant ne peut pas dépasser ${formatCurrency(limit)} (${label})`
      return
    }
    
    await commissionsStore.withdrawCommissions(
      withdrawAmount.value,
      withdrawNotes.value,
      withdrawIsFundTransfer.value
    )
    
    closeWithdrawModal()
    await dashboardStore.fetchFeexpayStats()
  } catch (error) {
    // L'erreur est déjà gérée dans le store
  }
}
</script>

