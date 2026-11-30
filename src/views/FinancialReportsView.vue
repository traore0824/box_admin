<template>
  <div class="space-y-6 p-3 sm:p-4 md:p-6">
    <!-- En-tête -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-gray-900">Rapports financiers</h1>
        <p class="text-sm text-gray-500">
          Généré automatiquement toutes les 30 minutes (rapport quotidien à 00h05).
          <span v-if="latest">Dernier : {{ formatDateTime(latest.period_end) }}</span>
        </p>
      </div>
      <button
        @click="reload"
        class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:opacity-90 self-start"
      >
        <i class="fas fa-sync-alt mr-2" :class="{ 'animate-spin': store.isLoading }"></i>
        Actualiser
      </button>
    </div>

    <!-- Alerte fraîcheur : aucun rapport depuis > 45 min -->
    <div
      v-if="latest && isStale"
      class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800 text-sm"
    >
      <i class="fas fa-exclamation-triangle mr-2"></i>
      Aucun rapport depuis {{ minutesSince(latest.period_end) }} min : vérifier que Celery beat tourne.
    </div>

    <!-- Dernier rapport -->
    <div v-if="latest" class="space-y-3">
      <div
        v-if="latest.status !== 'success'"
        class="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-900 text-sm"
      >
        <p class="font-semibold mb-1">
          <i class="fas fa-exclamation-circle mr-2"></i>
          Dernier rapport {{ latest.status_label.toLowerCase() }} — déficit non calculé si une source manque
        </p>
        <ul class="list-disc ml-6">
          <li v-for="(err, i) in latest.errors" :key="i">
            <strong>{{ err.step }}</strong> : {{ err.error }}
          </li>
        </ul>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div v-for="kpi in latestKpis" :key="kpi.label" class="bg-white rounded-lg shadow-sm p-4">
          <p class="text-xs text-gray-500 uppercase tracking-wide">{{ kpi.label }}</p>
          <p class="text-lg font-bold mt-1 tabular-nums" :class="kpi.class || 'text-gray-900'">
            {{ kpi.value }}
          </p>
          <p v-if="kpi.sub" class="text-xs mt-1 tabular-nums" :class="kpi.subClass || 'text-gray-500'">
            {{ kpi.sub }}
          </p>
        </div>
      </div>
      <p class="text-xs text-gray-500">
        Déficit = (FeexPay + Devices + Déplacements banque) − (Montant actif + Commissions disponibles).
        Une valeur négative signifie que la liquidité ne couvre pas les engagements.
      </p>
    </div>

    <!-- Tendance 48h -->
    <div v-if="store.trend.length > 1" class="bg-white rounded-lg shadow-sm p-4">
      <h2 class="text-sm font-semibold text-gray-700 mb-3">Évolution sur les 48 dernières heures</h2>
      <div class="h-64">
        <Line :data="trendData" :options="trendOptions" />
      </div>
    </div>

    <!-- Filtres -->
    <div class="bg-white rounded-lg shadow-sm p-4 flex flex-col sm:flex-row gap-3 sm:items-end">
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">Type</span>
        <select v-model="store.filters.kind" @change="store.fetchReports(1)" class="filter-input">
          <option value="snapshot">Toutes les 30 min</option>
          <option value="daily">Quotidien</option>
          <option value="">Tous</option>
        </select>
      </label>
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">Statut</span>
        <select v-model="store.filters.status" @change="store.fetchReports(1)" class="filter-input">
          <option value="">Tous</option>
          <option value="success">Complet</option>
          <option value="partial">Partiel</option>
          <option value="error">Erreur</option>
        </select>
      </label>
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">Du</span>
        <input type="date" v-model="store.filters.date_from" @change="store.fetchReports(1)" class="filter-input" />
      </label>
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">Au</span>
        <input type="date" v-model="store.filters.date_to" @change="store.fetchReports(1)" class="filter-input" />
      </label>
    </div>

    <div v-if="store.error" class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
      {{ store.error }}
    </div>

    <!-- Tableau -->
    <div class="bg-white rounded-lg shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50">
            <tr>
              <th v-for="h in headers" :key="h" class="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                {{ h }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="!store.isLoading && store.reports.length === 0">
              <td :colspan="headers.length" class="px-3 py-10 text-center text-gray-500">
                Aucun rapport pour ces filtres
              </td>
            </tr>
            <tr
              v-for="r in store.reports"
              :key="r.id"
              class="hover:bg-gray-50 cursor-pointer"
              @click="selected = r"
            >
              <td class="px-3 py-2 whitespace-nowrap">
                <div class="font-medium text-gray-900">{{ formatDateTime(r.period_end) }}</div>
                <div class="text-xs text-gray-500">{{ r.kind === 'daily' ? 'Journée' : `depuis ${formatTime(r.period_start)}` }}</div>
              </td>
              <td class="px-3 py-2"><span :class="statusClass(r.status)">{{ r.status_label }}</span></td>
              <td class="px-3 py-2 text-right tabular-nums">{{ money(r.liquidity) }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ money(r.caisse_active_amount) }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ money(r.commission_available) }}</td>
              <td class="px-3 py-2 text-right tabular-nums font-semibold" :class="signClass(r.current_deficit)">
                {{ money(r.current_deficit) }}
              </td>
              <td class="px-3 py-2 text-right tabular-nums" :class="signClass(r.deficit_variation)">
                {{ variation(r.deficit_variation) }}
              </td>
              <td class="px-3 py-2 text-right tabular-nums whitespace-nowrap">{{ flow(r.flows.deposits) }}</td>
              <td class="px-3 py-2 text-right tabular-nums whitespace-nowrap">{{ flow(r.flows.withdrawals) }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ r.flows.pending_now?.count ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="store.total > store.pageSize" class="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm">
        <span class="text-gray-600">Page {{ store.page }} / {{ totalPages }} — {{ store.total }} rapports</span>
        <div class="space-x-2">
          <button class="page-btn" :disabled="store.page === 1" @click="store.fetchReports(store.page - 1)">Précédent</button>
          <button class="page-btn" :disabled="store.page >= totalPages" @click="store.fetchReports(store.page + 1)">Suivant</button>
        </div>
      </div>
    </div>

    <!-- Détail -->
    <Teleport to="body">
      <div v-if="selected" class="fixed inset-0 z-50 flex justify-end bg-black/40" @click.self="selected = null">
        <div class="w-full max-w-2xl h-full overflow-y-auto bg-white p-6 space-y-5">
          <div class="flex items-start justify-between">
            <div>
              <h2 class="text-lg font-bold text-gray-900">{{ selected.kind_label }} #{{ selected.id }}</h2>
              <p class="text-sm text-gray-500">
                {{ formatDateTime(selected.period_start) }} → {{ formatDateTime(selected.period_end) }}
              </p>
            </div>
            <button class="text-gray-400 hover:text-gray-700" @click="selected = null" aria-label="Fermer">
              <i class="fas fa-times text-xl"></i>
            </button>
          </div>

          <section v-if="selected.errors.length" class="bg-amber-50 border border-amber-200 rounded p-3 text-sm text-amber-900">
            <p class="font-semibold mb-1">Sources en échec</p>
            <p v-for="(e, i) in selected.errors" :key="i"><strong>{{ e.step }}</strong> : {{ e.error }}</p>
          </section>

          <section>
            <h3 class="detail-title">Soldes</h3>
            <dl class="detail-grid">
              <template v-for="row in balanceRows(selected)" :key="row[0]">
                <dt>{{ row[0] }}</dt><dd :class="row[2]">{{ row[1] }}</dd>
              </template>
            </dl>
          </section>

          <section v-if="Object.keys(selected.feexpay_detail || {}).length">
            <h3 class="detail-title">FeexPay par opérateur</h3>
            <dl class="detail-grid">
              <template v-for="(v, k) in selected.feexpay_detail" :key="k">
                <dt>{{ k }}</dt><dd>{{ money(v) }}</dd>
              </template>
            </dl>
          </section>

          <section v-if="selected.devices_detail?.length">
            <h3 class="detail-title">Devices par réseau</h3>
            <dl class="detail-grid">
              <template v-for="d in selected.devices_detail" :key="d.network">
                <dt>{{ d.network }}</dt><dd>{{ money(d.amount) }}</dd>
              </template>
            </dl>
          </section>

          <section>
            <h3 class="detail-title">Flux sur la période</h3>
            <dl class="detail-grid">
              <dt>Dépôts acceptés</dt><dd>{{ flow(selected.flows.deposits) }}</dd>
              <dt>Retraits acceptés (net)</dt><dd>{{ flow(selected.flows.withdrawals) }}</dd>
              <template v-for="(v, k) in selected.flows.withdrawals_by_type || {}" :key="k">
                <dt class="pl-4">↳ {{ k }}</dt><dd>{{ flow(v) }}</dd>
              </template>
              <dt>Net (dépôts − retraits)</dt><dd :class="signClass(selected.flows.net)">{{ money(selected.flows.net) }}</dd>
              <dt>Commissions générées</dt><dd>{{ flow(selected.flows.commissions) }}</dd>
              <dt>Transactions en échec</dt><dd>{{ flow(selected.flows.failed_transactions) }}</dd>
              <dt>Transactions suspectes</dt><dd>{{ flow(selected.flows.suspect_transactions) }}</dd>
              <dt>Nouveaux utilisateurs</dt><dd>{{ selected.flows.new_users ?? '—' }}</dd>
              <dt>Nouvelles caisses</dt><dd>{{ selected.flows.new_caisses ?? '—' }}</dd>
              <dt>En attente (à l'instant T)</dt><dd>{{ flow(selected.flows.pending_now) }}</dd>
              <dt>Retraits en attente</dt><dd>{{ flow(selected.flows.pending_withdrawals_now) }}</dd>
            </dl>
          </section>

          <section v-if="Object.keys(selected.flows.deposits_by_mode || {}).length">
            <h3 class="detail-title">Dépôts par moyen de paiement</h3>
            <dl class="detail-grid">
              <template v-for="(v, k) in selected.flows.deposits_by_mode" :key="k">
                <dt>{{ k }}</dt><dd>{{ flow(v) }}</dd>
              </template>
            </dl>
          </section>

          <section class="text-xs text-gray-500 space-y-1">
            <p>Généré le {{ formatDateTime(selected.generated_at) }} en {{ selected.duration_ms ?? '?' }} ms</p>
            <p v-if="selected.task_id">Tâche Celery : <code>{{ selected.task_id }}</code></p>
            <p>Logs serveur : <code>grep "FIN_REPORT\] id={{ selected.id }} " logs/reconciliation.log</code></p>
          </section>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
} from 'chart.js'
import { useFinancialReportsStore, type FinancialReport, type FlowAgg } from '../stores/financialReports'
import { fetchWithAuth, handleApiResponse } from '../stores/fetchwithtoken'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

const store = useFinancialReportsStore()
const selected = ref<FinancialReport | null>(null)
const latestSnapshot = ref<FinancialReport | null>(null)
const now = ref(Date.now())
let timer: number | undefined

const headers = ['Période', 'Statut', 'Liquidité', 'Montant actif', 'Commissions', 'Déficit', 'Variation', 'Dépôts', 'Retraits', 'En attente']

const latest = computed(() => latestSnapshot.value)
const totalPages = computed(() => Math.max(1, Math.ceil(store.total / store.pageSize)))
const isStale = computed(() => latest.value && minutesSince(latest.value.period_end) > 45)

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

function num(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
function money(v: string | number | null | undefined) {
  const n = num(v)
  return n === null ? '—' : `${nf.format(n)} F`
}
function variation(v: string | null) {
  const n = num(v)
  if (n === null) return '—'
  return `${n > 0 ? '+' : ''}${nf.format(n)} F`
}
function flow(f?: FlowAgg) {
  if (!f) return '—'
  return `${f.count} · ${nf.format(f.sum)} F`
}
function signClass(v: string | number | null | undefined) {
  const n = num(v)
  if (n === null || n === 0) return 'text-gray-700'
  return n < 0 ? 'text-red-600' : 'text-green-700'
}
function statusClass(s: string) {
  const base = 'px-2 py-0.5 text-xs font-semibold rounded-full whitespace-nowrap '
  if (s === 'success') return base + 'bg-green-100 text-green-800'
  if (s === 'partial') return base + 'bg-amber-100 text-amber-800'
  return base + 'bg-red-100 text-red-800'
}
function formatDateTime(d: string) {
  return new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}
function minutesSince(d: string) {
  return Math.round((now.value - new Date(d).getTime()) / 60000)
}

function balanceRows(r: FinancialReport): [string, string, string][] {
  return [
    ['Solde FeexPay', money(r.feexpay_balance), ''],
    ['Soldes devices / réseaux', money(r.devices_balance), ''],
    ['Déplacements FeexPay → banque', money(r.fund_transfers_balance), ''],
    ['Liquidité totale', money(r.liquidity), 'font-semibold'],
    ['Montant actif (caisses)', money(r.caisse_active_amount), ''],
    ['Commissions disponibles', money(r.commission_available), ''],
    ['Pertes float', money(r.float_loss_total), ''],
    ['Déficit de référence', money(r.baseline_deficit), ''],
    ['Déficit actuel', money(r.current_deficit), 'font-semibold ' + signClass(r.current_deficit)],
    ['Variation vs rapport précédent', variation(r.deficit_variation), signClass(r.deficit_variation)]
  ]
}

const latestKpis = computed(() => {
  const r = latest.value
  if (!r) return []
  return [
    { label: 'Liquidité', value: money(r.liquidity), sub: `FeexPay ${money(r.feexpay_balance)}` },
    { label: 'Montant actif', value: money(r.caisse_active_amount) },
    { label: 'Commissions dispo.', value: money(r.commission_available) },
    {
      label: 'Déficit actuel',
      value: money(r.current_deficit),
      class: signClass(r.current_deficit),
      sub: `${variation(r.deficit_variation)} en 30 min`,
      subClass: signClass(r.deficit_variation)
    },
    { label: 'Déficit de référence', value: money(r.baseline_deficit) }
  ]
})

const trendData = computed(() => ({
  labels: store.trend.map((p) => formatDateTime(p.period_end)),
  datasets: [
    {
      label: 'Déficit actuel',
      data: store.trend.map((p) => num(p.current_deficit)),
      borderColor: '#dc2626',
      backgroundColor: '#dc2626',
      pointRadius: 0,
      borderWidth: 2,
      spanGaps: false
    },
    {
      label: 'Liquidité',
      data: store.trend.map((p) => num(p.liquidity)),
      borderColor: '#2563eb',
      backgroundColor: '#2563eb',
      pointRadius: 0,
      borderWidth: 2,
      spanGaps: false
    }
  ]
}))

const trendOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: {
    legend: { position: 'top' as const, align: 'end' as const },
    tooltip: {
      callbacks: {
        label: (ctx: any) => `${ctx.dataset.label} : ${ctx.parsed.y === null ? '—' : nf.format(ctx.parsed.y) + ' F'}`
      }
    }
  },
  scales: {
    x: { ticks: { maxTicksLimit: 8 }, grid: { display: false } },
    y: { ticks: { callback: (v: any) => nf.format(Number(v)) } }
  }
}

async function loadLatest() {
  try {
    const res = await fetchWithAuth('/box/financial-reports/', { queryParams: { kind: 'snapshot', page_size: 1 } })
    const data = await handleApiResponse<{ results: FinancialReport[] }>(res, 'Dernier rapport indisponible')
    latestSnapshot.value = data.results[0] ?? null
  } catch {
    latestSnapshot.value = null
  }
}

async function reload() {
  now.value = Date.now()
  await Promise.all([loadLatest(), store.fetchTrend(), store.fetchReports(store.page)])
}

onMounted(() => {
  reload()
  // Les rapports arrivent toutes les 30 min : rafraîchissement auto toutes les 5 min
  timer = window.setInterval(reload, 5 * 60 * 1000)
})
onUnmounted(() => window.clearInterval(timer))
</script>

<style scoped>
.filter-input {
  @apply px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary;
}
.page-btn {
  @apply px-3 py-1.5 border border-gray-300 rounded-md bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed;
}
.detail-title {
  @apply text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide;
}
.detail-grid {
  @apply grid grid-cols-2 gap-x-4 gap-y-1 text-sm;
}
.detail-grid dt {
  @apply text-gray-600;
}
.detail-grid dd {
  @apply text-right tabular-nums text-gray-900;
}
</style>
