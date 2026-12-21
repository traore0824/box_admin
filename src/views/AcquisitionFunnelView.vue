<template>
  <div class="space-y-6 p-3 sm:p-4 md:p-6">
    <!-- En-tête -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-gray-900">Acquisition & cohortes</h1>
        <p class="text-sm text-gray-500">
          Pour chaque canal : des visiteurs (Google Analytics) jusqu'aux dépôts, à la fidélité et aux objectifs d'épargne.
        </p>
      </div>
      <div class="flex flex-wrap items-end gap-2">
        <select v-if="ga.properties.length > 1" v-model="property" @change="reload()" class="filter-input text-sm"
          title="Source Google Analytics utilisée pour compter les prospects">
          <option v-for="p in ga.properties" :key="p" :value="p">Prospects : {{ p }}</option>
        </select>
        <select v-model="preset" @change="applyPreset" class="filter-input text-sm">
          <option value="30">Inscrits des 30 derniers jours</option>
          <option value="90">Inscrits des 3 derniers mois</option>
          <option value="180">Inscrits des 6 derniers mois</option>
          <option value="365">Inscrits des 12 derniers mois</option>
          <option value="custom">Choisir des dates</option>
        </select>
        <template v-if="preset === 'custom'">
          <input v-model="customStart" type="date" class="filter-input text-sm" />
          <input v-model="customEnd" type="date" class="filter-input text-sm" />
          <button @click="applyCustom" class="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50">Appliquer</button>
        </template>
        <button @click="reload(true)" class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:opacity-90">
          <i class="fas fa-sync-alt mr-2" :class="{ 'animate-spin': store.isLoading }"></i>Actualiser
        </button>
      </div>
    </div>

    <div v-if="store.error" class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800 text-sm">
      <i class="fas fa-exclamation-triangle mr-2"></i>{{ store.error }}
    </div>

    <template v-if="d">
      <div v-if="!d.ga.available" class="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-900 text-sm">
        <i class="fas fa-plug mr-2"></i>Prospects indisponibles : {{ d.ga.message || 'Google Analytics ne répond pas.' }}
        Les autres indicateurs (inscriptions, dépôts…) viennent de la base BOX et restent fiables.
      </div>

      <!-- Résumé -->
      <div v-if="summary.length" class="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <h2 class="text-sm font-semibold text-gray-800 mb-2"><i class="fas fa-lightbulb mr-2 text-primary"></i>En résumé</h2>
        <ul class="space-y-1 text-sm text-gray-700 list-disc pl-5">
          <li v-for="(line, i) in summary" :key="i" v-html="line"></li>
        </ul>
      </div>

      <!-- KPIs -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div v-for="k in kpis" :key="k.label" class="bg-white rounded-lg shadow-sm p-4">
          <p class="text-xs text-gray-500 uppercase tracking-wide">{{ k.label }}</p>
          <p class="text-2xl font-bold mt-1 tabular-nums text-gray-900">{{ k.value }}</p>
          <p class="text-xs text-gray-500 mt-1 leading-snug">{{ k.help }}</p>
        </div>
      </div>

      <!-- Entonnoir global -->
      <div class="bg-white rounded-lg shadow-sm p-4">
        <h2 class="text-sm font-semibold text-gray-700">Entonnoir (tous canaux)</h2>
        <p class="text-xs text-gray-500 mb-3">Combien de personnes passent chaque étape. Le % est calculé par rapport à l'étape précédente.</p>
        <div class="space-y-2">
          <div v-for="(s, i) in funnelSteps" :key="s.label" class="flex items-center gap-3 text-sm">
            <span class="w-40 shrink-0 text-gray-600">{{ s.label }}</span>
            <div class="flex-1 h-6 bg-gray-100 rounded">
              <div class="h-6 rounded bg-primary/80" :style="{ width: barWidth(s.value) + '%' }"></div>
            </div>
            <span class="w-20 text-right tabular-nums font-medium">{{ int(s.value) }}</span>
            <span class="w-16 text-right tabular-nums text-xs text-gray-500">{{ i ? stepRate(i) : '' }}</span>
          </div>
        </div>
      </div>

      <!-- Tableau par canal -->
      <h2 class="section-title"><i class="fas fa-route mr-2"></i>Par canal d'acquisition</h2>
      <div class="bg-white rounded-lg shadow-sm p-4 overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead>
            <tr class="text-left text-xs text-gray-500 uppercase tracking-wide border-b">
              <th v-for="c in columns" :key="c.key" class="py-2 pr-3 font-medium whitespace-nowrap"
                :class="c.key !== 'label' ? 'text-right' : ''" :title="c.tip">
                {{ c.label }}<i v-if="c.tip" class="fas fa-info-circle ml-1 text-gray-300"></i>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in d.channels" :key="r.channel" class="border-b hover:bg-gray-50 cursor-pointer"
              :class="{ 'bg-primary/5': selected === r.channel }" @click="selected = selected === r.channel ? 'total' : r.channel">
              <td v-for="c in columns" :key="c.key" class="py-2 pr-3 whitespace-nowrap"
                :class="c.key !== 'label' ? 'text-right tabular-nums' : 'font-medium text-gray-800'">
                {{ c.get(r) }}
              </td>
            </tr>
            <tr class="font-semibold bg-gray-50">
              <td v-for="c in columns" :key="c.key" class="py-2 pr-3 whitespace-nowrap"
                :class="c.key !== 'label' ? 'text-right tabular-nums' : ''">
                {{ c.key === 'label' ? 'Total' : c.get(d.total) }}
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!d.channels.length" class="text-sm text-gray-400 py-6 text-center">Aucun inscrit sur cette période</p>
        <p class="text-xs text-gray-400 mt-2">Cliquez sur une ligne pour voir le détail du comportement de ce canal ci-dessous.</p>
      </div>

      <!-- Comportement -->
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h2 class="section-title"><i class="fas fa-piggy-bank mr-2"></i>Après l'inscription : {{ cur.label === 'Total' ? 'tous canaux' : cur.label }}</h2>
        <select v-model="selected" class="filter-input text-sm">
          <option value="total">Tous canaux</option>
          <option v-for="r in d.channels" :key="r.channel" :value="r.channel">{{ r.label }}</option>
        </select>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div v-for="k in behaviourKpis" :key="k.label" class="bg-white rounded-lg shadow-sm p-4">
          <p class="text-xs text-gray-500 uppercase tracking-wide">{{ k.label }}</p>
          <p class="text-xl font-bold mt-1 tabular-nums text-gray-900">{{ k.value }}</p>
          <p class="text-xs text-gray-500 mt-1 leading-snug">{{ k.help }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h3 class="text-sm font-semibold text-gray-700">Nombre de dépôts par déposant</h3>
          <p class="text-xs text-gray-500 mb-3">Combien font 1 seul dépôt, 2, 3 à 5…</p>
          <div class="h-56"><Bar :data="frequencyChart" :options="barOptions" /></div>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h3 class="text-sm font-semibold text-gray-700">Rétention</h3>
          <p class="text-xs text-gray-500 mb-3">Part des inscrits qui déposent encore 30, 60, 90 jours après l'inscription.</p>
          <div class="h-56"><Bar :data="retentionChart" :options="percentOptions" /></div>
          <p class="text-xs text-gray-400 mt-2">
            Calculé seulement sur les inscrits assez anciens
            ({{ int(cur.retention.d30.eligible) }} / {{ int(cur.retention.d60.eligible) }} / {{ int(cur.retention.d90.eligible) }}).
          </p>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h3 class="text-sm font-semibold text-gray-700">Rythme de dépôt</h3>
          <p class="text-xs text-gray-500 mb-3">Écart moyen entre deux dépôts (déposants avec 2 dépôts ou plus).</p>
          <div class="h-56"><Doughnut :data="rhythmChart" :options="doughnutOptions" /></div>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h3 class="text-sm font-semibold text-gray-700 mb-3"><i class="fas fa-bullseye mr-2 text-gray-400"></i>Objectifs d'épargne</h3>
          <dl class="grid grid-cols-2 gap-3 text-sm">
            <Stat label="Ont créé une caisse" :value="int(cur.goals.users_with_goal)" />
            <Stat label="Caisses créées" :value="int(cur.goals.goals_created)" />
            <Stat label="Ont atteint un objectif" :value="int(cur.goals.users_goal_reached)" :sub="pct(cur.goals.goal_reach_rate)" />
            <Stat label="Caisses arrivées à terme" :value="int(cur.goals.goals_reached)" />
          </dl>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h3 class="text-sm font-semibold text-gray-700 mb-1"><i class="fas fa-flag-checkered mr-2 text-gray-400"></i>Après l'objectif atteint</h3>
          <p class="text-xs text-gray-500 mb-3">Sur {{ int(cur.after_goal.users) }} utilisateur(s), à partir de leur premier objectif atteint.</p>
          <dl class="grid grid-cols-2 gap-3 text-sm">
            <Stat label="Ont retiré l'argent" :value="int(cur.after_goal.withdrew)" :sub="pct(cur.after_goal.withdrew_rate)" />
            <Stat label="Délai moyen avant retrait" :value="days(cur.after_goal.avg_days_to_withdraw)" />
            <Stat label="Ont continué à déposer" :value="int(cur.after_goal.kept_depositing)" :sub="pct(cur.after_goal.kept_depositing_rate)" />
            <Stat label="Ont créé un nouvel objectif" :value="int(cur.after_goal.new_goal)" :sub="pct(cur.after_goal.new_goal_rate)" />
            <Stat label="Argent pas encore retiré" :value="int(cur.after_goal.still_saving)" />
          </dl>
        </div>
      </div>

      <!-- Dépenses -->
      <h2 class="section-title"><i class="fas fa-coins mr-2"></i>Dépenses marketing par canal</h2>
      <div class="bg-white rounded-lg shadow-sm p-4 space-y-4">
        <p class="text-xs text-gray-500">
          Saisissez ce qui a été dépensé sur chaque canal (publicité, influenceurs, flyers…). Une dépense est répartie au prorata des jours
          sur la période affichée, pour calculer le coût par inscrit et par déposant.
        </p>
        <form @submit.prevent="submitSpend" class="grid grid-cols-1 md:grid-cols-6 gap-2 items-end">
          <label class="text-xs text-gray-600 md:col-span-1">Canal
            <select v-model="form.channel" required class="filter-input text-sm w-full mt-1">
              <option v-for="c in store.channels" :key="c.value" :value="c.value">{{ c.label }}</option>
            </select>
          </label>
          <label class="text-xs text-gray-600">Du<input v-model="form.start_date" type="date" required class="filter-input text-sm w-full mt-1" /></label>
          <label class="text-xs text-gray-600">Au<input v-model="form.end_date" type="date" required class="filter-input text-sm w-full mt-1" /></label>
          <label class="text-xs text-gray-600">Montant (XOF)<input v-model="form.amount" type="number" min="0" step="1" required class="filter-input text-sm w-full mt-1" /></label>
          <label class="text-xs text-gray-600">Note<input v-model="form.note" type="text" maxlength="255" class="filter-input text-sm w-full mt-1" /></label>
          <div class="flex gap-2">
            <button type="submit" :disabled="saving" class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:opacity-90 disabled:opacity-50">
              {{ editingId ? 'Modifier' : 'Ajouter' }}
            </button>
            <button v-if="editingId" type="button" @click="resetForm" class="px-3 py-2 text-sm border border-gray-300 rounded-lg">Annuler</button>
          </div>
        </form>
        <p v-if="spendError" class="text-sm text-red-600">{{ spendError }}</p>
        <div class="overflow-x-auto">
          <table v-if="store.spends.length" class="min-w-full text-sm">
            <thead>
              <tr class="text-left text-xs text-gray-500 uppercase tracking-wide border-b">
                <th class="py-2 pr-3">Canal</th><th class="py-2 pr-3">Période</th>
                <th class="py-2 pr-3 text-right">Montant</th><th class="py-2 pr-3">Note</th><th class="py-2 pr-3">Saisi par</th><th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in store.spends" :key="s.id" class="border-b last:border-0">
                <td class="py-2 pr-3">{{ s.channel_label }}</td>
                <td class="py-2 pr-3 whitespace-nowrap">{{ frDate(s.start_date) }} → {{ frDate(s.end_date) }}</td>
                <td class="py-2 pr-3 text-right tabular-nums">{{ money(s.amount) }}</td>
                <td class="py-2 pr-3 max-w-xs truncate" :title="s.note">{{ s.note }}</td>
                <td class="py-2 pr-3 text-xs text-gray-500">{{ s.created_by }}</td>
                <td class="py-2 text-right whitespace-nowrap">
                  <button @click="editSpend(s)" class="text-primary text-xs mr-3 hover:underline">Modifier</button>
                  <button @click="removeSpend(s)" class="text-red-600 text-xs hover:underline">Supprimer</button>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-else class="text-sm text-gray-400 py-4 text-center">Aucune dépense saisie : le coût par déposant ne peut pas encore être calculé.</p>
        </div>
      </div>

      <!-- Sources GA -->
      <details v-if="d.ga.available && d.ga.sources.length" class="bg-white rounded-lg shadow-sm">
        <summary class="cursor-pointer select-none p-4 text-sm font-semibold text-gray-600">
          <i class="fas fa-search mr-2 text-gray-400"></i>Comment les origines Google Analytics sont rangées dans les canaux
        </summary>
        <div class="p-4 pt-0 overflow-x-auto">
          <table class="min-w-full text-sm">
            <thead><tr class="text-left text-xs text-gray-500 uppercase border-b">
              <th class="py-2 pr-3">Origine</th><th class="py-2 pr-3">Type</th><th class="py-2 pr-3">Campagne</th>
              <th class="py-2 pr-3">Canal BOX</th><th class="py-2 pr-3 text-right">Nouveaux</th>
            </tr></thead>
            <tbody>
              <tr v-for="(s, i) in d.ga.sources" :key="i" class="border-b last:border-0">
                <td class="py-1 pr-3">{{ s.source }}</td><td class="py-1 pr-3">{{ s.medium }}</td>
                <td class="py-1 pr-3">{{ s.campaign }}</td><td class="py-1 pr-3">{{ channelLabel(String(s.channel)) }}</td>
                <td class="py-1 pr-3 text-right tabular-nums">{{ int(s.new_users) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <!-- Définitions -->
      <details class="bg-white rounded-lg shadow-sm">
        <summary class="cursor-pointer select-none p-4 text-sm font-semibold text-gray-600">
          <i class="fas fa-book mr-2 text-gray-400"></i>Comment sont calculés ces chiffres
        </summary>
        <ul class="p-4 pt-0 space-y-1 text-sm text-gray-600 list-disc pl-8">
          <li v-for="(v, k) in d.definitions" :key="k">{{ v }}</li>
          <li>Les dépôts et la rétention sont comptés jusqu'à aujourd'hui : une cohorte récente a naturellement des chiffres plus bas.</li>
          <li>Le canal d'un inscrit vient du code parrain ou du lien Branch qui a amené l'installation ; sans lien, il est « Direct / inconnu ».</li>
        </ul>
      </details>
      <p class="text-xs text-gray-400">Calculé le {{ new Date(d.computed_at).toLocaleString('fr-FR') }} — mis en cache 10 minutes.</p>
    </template>

    <div v-else-if="store.isLoading" class="text-center text-gray-500 py-12">
      <i class="fas fa-spinner animate-spin mr-2"></i>Calcul en cours…
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, reactive, ref } from 'vue'
import { Bar, Doughnut } from 'vue-chartjs'
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from 'chart.js'
import { useAcquisitionFunnelStore, type FunnelRow, type Spend } from '../stores/acquisitionFunnel'
import { useAnalyticsStore } from '../stores/analytics'

ChartJS.register(ArcElement, BarElement, CategoryScale, Legend, LinearScale, Tooltip)

const store = useAcquisitionFunnelStore()
const ga = useAnalyticsStore()
const d = computed(() => store.data)

const preset = ref('90')
const customStart = ref('')
const customEnd = ref('')
const start = ref('90daysAgo')
const end = ref('today')
const property = ref('')
const selected = ref('total')

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const df = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const int = (v: unknown) => (v === null || v === undefined ? '—' : nf.format(Number(v)))
const money = (v: unknown) => (v === null || v === undefined ? '—' : `${nf.format(Number(v))} XOF`)
const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${df.format(v * 100)} %`)
const days = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${df.format(v)} j`)
const frDate = (s: string) => s.split('-').reverse().join('/')
const channelLabel = (k: string) => store.channels.find((c) => c.value === k)?.label || d.value?.channels.find((c) => c.channel === k)?.label || k

const Stat = defineComponent({
  props: { label: String, value: String, sub: String },
  setup(p) {
    return () =>
      h('div', { class: 'rounded-lg border border-gray-100 p-3' }, [
        h('dt', { class: 'text-xs text-gray-500' }, p.label),
        h('dd', { class: 'text-base font-semibold tabular-nums text-gray-900' }, [
          p.value,
          p.sub && p.sub !== '—' ? h('span', { class: 'ml-2 text-xs font-normal text-gray-500' }, p.sub) : null,
        ]),
      ])
  },
})

const cur = computed<FunnelRow>(() => {
  const data = d.value!
  return selected.value === 'total' ? data.total : data.channels.find((c) => c.channel === selected.value) || data.total
})

const columns: { key: string; label: string; tip?: string; get: (r: FunnelRow) => string }[] = [
  { key: 'label', label: 'Canal', get: (r) => r.label },
  { key: 'prospects', label: 'Prospects', tip: 'Nouveaux visiteurs / installations vus par Google Analytics', get: (r) => int(r.prospects) },
  { key: 'signups', label: 'Inscrits', get: (r) => int(r.signups) },
  { key: 'conv1', label: 'Conv. inscription', tip: 'Inscrits ÷ prospects', get: (r) => pct(r.conversion_prospect_to_signup) },
  { key: 'first_depositors', label: '1ers dépôts', get: (r) => int(r.first_depositors) },
  { key: 'conv2', label: 'Conv. dépôt', tip: 'Premiers déposants ÷ inscrits', get: (r) => pct(r.conversion_signup_to_deposit) },
  { key: 'spend', label: 'Dépense', get: (r) => (r.spend ? money(r.spend) : '—') },
  { key: 'cac', label: 'Coût / déposant', tip: 'Dépense ÷ premiers déposants', get: (r) => money(r.cac_per_depositor) },
  { key: 'avg', label: 'Dépôt moyen', get: (r) => money(r.avg_deposit_amount) },
  { key: 'second', label: '2e dépôt', tip: 'Déposants ayant fait au moins 2 dépôts', get: (r) => pct(r.second_deposit_rate) },
  { key: 'recurring', label: 'Récurrents', tip: 'Déposants ayant fait au moins 3 dépôts', get: (r) => pct(r.recurring_deposit_rate) },
  { key: 'r30', label: 'J30', tip: 'Rétention à 30 jours', get: (r) => pct(r.retention.d30.rate) },
  { key: 'r60', label: 'J60', tip: 'Rétention à 60 jours', get: (r) => pct(r.retention.d60.rate) },
  { key: 'r90', label: 'J90', tip: 'Rétention à 90 jours', get: (r) => pct(r.retention.d90.rate) },
  { key: 'rpu', label: 'Revenu / inscrit', tip: 'Commissions BOX ÷ inscrits', get: (r) => money(r.revenue_per_user) },
]

const kpis = computed(() => {
  const t = d.value!.total
  return [
    { label: 'Prospects', value: int(t.prospects), help: 'Nouveaux visiteurs ou installations (Google Analytics).' },
    { label: 'Inscriptions', value: int(t.signups), help: `Conversion : ${pct(t.conversion_prospect_to_signup)} des prospects.` },
    { label: 'Premiers dépôts', value: int(t.first_depositors), help: `${pct(t.conversion_signup_to_deposit)} des inscrits ont déposé.` },
    { label: 'Coût par déposant', value: money(t.cac_per_depositor), help: `Pour ${money(t.spend)} dépensés sur la période.` },
    { label: 'Dépôt moyen', value: money(t.avg_deposit_amount), help: `Premier dépôt moyen : ${money(t.avg_first_deposit_amount)}.` },
    { label: 'Revenu par inscrit', value: money(t.revenue_per_user), help: `Soit ${money(t.revenue_per_depositor)} par déposant.` },
  ]
})

const behaviourKpis = computed(() => {
  const r = cur.value
  return [
    { label: 'Deuxième dépôt', value: int(r.second_depositors), help: `${pct(r.second_deposit_rate)} des déposants.` },
    { label: 'Dépôts par déposant', value: r.avg_deposits_per_depositor === null ? '—' : df.format(r.avg_deposits_per_depositor), help: `Un dépôt tous les ${days(r.median_days_between_deposits)} (médiane).` },
    { label: 'Durée d\'activité', value: days(r.avg_active_days), help: `Entre le 1er et le dernier dépôt (médiane ${days(r.median_active_days)}).` },
    { label: 'Encore actifs', value: int(r.active_last_30d), help: `${pct(r.active_last_30d_rate)} des déposants ont déposé ces 30 derniers jours.` },
  ]
})

const funnelSteps = computed(() => {
  const t = d.value!.total
  const steps = [
    { label: 'Prospects', value: t.prospects },
    { label: 'Inscriptions', value: t.signups },
    { label: '1er dépôt', value: t.first_depositors },
    { label: '2e dépôt', value: t.second_depositors },
    { label: 'Récurrents (3+)', value: t.recurring_depositors },
  ]
  return steps.filter((s) => s.value !== null) as { label: string; value: number }[]
})
const barWidth = (v: number) => {
  const max = Math.max(1, ...funnelSteps.value.map((s) => s.value))
  return Math.max(1, Math.round((v / max) * 100))
}
const stepRate = (i: number) => {
  const prev = funnelSteps.value[i - 1].value
  return prev ? pct(funnelSteps.value[i].value / prev) : '—'
}

const summary = computed(() => {
  const data = d.value!
  const t = data.total
  const lines: string[] = []
  if (!t.signups) return ['Aucune inscription sur cette période.']
  lines.push(`<b>${int(t.signups)}</b> inscriptions, dont <b>${int(t.first_depositors)}</b> ont fait un premier dépôt (${pct(t.conversion_signup_to_deposit)}).`)
  const withSignups = data.channels.filter((c) => c.signups >= 5)
  const best = [...withSignups].sort((a, b) => (b.conversion_signup_to_deposit ?? 0) - (a.conversion_signup_to_deposit ?? 0))[0]
  if (best) lines.push(`Canal qui convertit le mieux en déposants : <b>${best.label}</b> (${pct(best.conversion_signup_to_deposit)}).`)
  const top = data.channels[0]
  if (top) lines.push(`Canal qui amène le plus d'inscrits : <b>${top.label}</b> (${int(top.signups)}).`)
  const paid = data.channels.filter((c) => c.cac_per_depositor !== null)
  const cheapest = [...paid].sort((a, b) => (a.cac_per_depositor ?? 0) - (b.cac_per_depositor ?? 0))[0]
  if (cheapest) lines.push(`Déposant le moins cher : <b>${cheapest.label}</b> (${money(cheapest.cac_per_depositor)}).`)
  if (t.second_deposit_rate !== null) lines.push(`<b>${pct(t.second_deposit_rate)}</b> des déposants ont refait un dépôt.`)
  if (t.goals.users_goal_reached) {
    lines.push(`<b>${int(t.goals.users_goal_reached)}</b> ont atteint un objectif ; ensuite ${pct(t.after_goal.kept_depositing_rate)} ont continué à déposer et ${pct(t.after_goal.new_goal_rate)} ont créé un nouvel objectif.`)
  }
  return lines
})

const frequencyChart = computed(() => {
  const f = cur.value.deposit_frequency
  const labels = ['1', '2', '3-5', '6-10', '11+']
  return { labels: labels.map((l) => `${l} dépôt${l === '1' ? '' : 's'}`), datasets: [{ label: 'Déposants', data: labels.map((l) => f[l] || 0), backgroundColor: '#2563eb' }] }
})
const retentionChart = computed(() => {
  const r = cur.value.retention
  return {
    labels: ['30 jours', '60 jours', '90 jours'],
    datasets: [{ label: 'Rétention', data: [r.d30.rate, r.d60.rate, r.d90.rate].map((v) => (v === null ? 0 : Math.round(v * 1000) / 10)), backgroundColor: '#16a34a' }],
  }
})
const rhythmChart = computed(() => {
  const r = cur.value.deposit_rhythm
  return {
    labels: ['Chaque semaine (≤ 8 j)', 'Chaque mois (≤ 35 j)', 'Plus rarement'],
    datasets: [{ data: [r.weekly, r.monthly, r.rare], backgroundColor: ['#2563eb', '#f59e0b', '#94a3b8'] }],
  }
})
const barOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
const percentOptions = {
  responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v: number | string) => `${v} %` } } },
}
const doughnutOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const } } }

function reload(refresh = false) {
  store.fetchFunnel({ start: start.value, end: end.value, property: property.value || undefined }, refresh)
}
function applyPreset() {
  if (preset.value === 'custom') return
  start.value = `${preset.value}daysAgo`
  end.value = 'today'
  reload()
}
function applyCustom() {
  if (!customStart.value || !customEnd.value) return
  start.value = customStart.value
  end.value = customEnd.value
  reload()
}

// --- Dépenses
const today = new Date().toISOString().slice(0, 10)
const form = reactive({ channel: 'facebook', start_date: today.slice(0, 8) + '01', end_date: today, amount: '' as number | string, note: '' })
const editingId = ref<number | null>(null)
const saving = ref(false)
const spendError = ref('')

function resetForm() {
  editingId.value = null
  Object.assign(form, { channel: 'facebook', start_date: today.slice(0, 8) + '01', end_date: today, amount: '', note: '' })
}
function editSpend(s: Spend) {
  editingId.value = s.id
  Object.assign(form, { channel: s.channel, start_date: s.start_date, end_date: s.end_date, amount: s.amount, note: s.note })
}
async function submitSpend() {
  saving.value = true
  spendError.value = ''
  try {
    await store.saveSpend({ ...form }, editingId.value ?? undefined)
    resetForm()
    reload()
  } catch (e) {
    spendError.value = e instanceof Error ? e.message : 'Erreur'
  } finally {
    saving.value = false
  }
}
async function removeSpend(s: Spend) {
  if (!confirm(`Supprimer la dépense ${s.channel_label} de ${money(s.amount)} ?`)) return
  try {
    await store.deleteSpend(s.id)
    reload()
  } catch (e) {
    spendError.value = e instanceof Error ? e.message : 'Erreur'
  }
}

onMounted(async () => {
  await ga.fetchProperties()
  property.value = ga.properties.find((p) => /app|mobile/i.test(p)) || ga.properties[0] || ''
  reload()
  store.fetchSpends().catch((e) => (spendError.value = e instanceof Error ? e.message : 'Erreur'))
})
</script>

<style scoped>
.filter-input {
  @apply px-3 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary;
}
.section-title {
  @apply text-base font-semibold text-gray-800 pt-2;
}
</style>
