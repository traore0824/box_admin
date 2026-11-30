<template>
  <div class="space-y-6 p-3 sm:p-4 md:p-6">
    <!-- En-tête -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-gray-900">Google Analytics</h1>
        <p class="text-sm text-gray-500">
          Audience du site, de la landing page et de l'application mobile. Données mises en cache 10 min.
        </p>
      </div>
      <div class="flex flex-wrap items-end gap-2">
        <div v-if="store.properties.length > 1" class="flex rounded-lg border border-gray-300 overflow-hidden">
          <button
            v-for="p in store.properties"
            :key="p"
            @click="selectProperty(p)"
            class="px-3 py-2 text-sm font-medium capitalize"
            :class="store.property === p ? 'bg-primary text-white' : 'bg-white text-gray-700 hover:bg-gray-50'"
          >
            {{ p }}
          </button>
        </div>
        <select v-model="preset" @change="applyPreset" class="filter-input text-sm">
          <option value="today">Aujourd'hui</option>
          <option value="yesterday">Hier</option>
          <option value="7">7 derniers jours</option>
          <option value="28">28 derniers jours</option>
          <option value="90">90 derniers jours</option>
          <option value="365">12 derniers mois</option>
          <option value="custom">Personnalisé</option>
        </select>
        <template v-if="preset === 'custom'">
          <input v-model="customStart" type="date" class="filter-input text-sm" />
          <input v-model="customEnd" type="date" class="filter-input text-sm" />
          <button @click="applyCustom" class="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50">
            Appliquer
          </button>
        </template>
        <button
          @click="reload(true)"
          class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:opacity-90"
        >
          <i class="fas fa-sync-alt mr-2" :class="{ 'animate-spin': store.isLoading }"></i>
          Actualiser
        </button>
      </div>
    </div>

    <!-- Non configuré -->
    <div v-if="store.notConfigured" class="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-900 text-sm">
      <p class="font-semibold mb-1"><i class="fas fa-plug mr-2"></i>Google Analytics n'est pas encore connecté</p>
      Renseigner <code>GA_PROPERTIES</code> et <code>GA_CREDENTIALS_FILE</code> dans le <code>.env</code> du backend,
      puis redémarrer le serveur.
    </div>

    <div v-if="store.error" class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800 text-sm">
      <i class="fas fa-exclamation-triangle mr-2"></i>{{ store.error }}
    </div>

    <!-- Temps réel -->
    <div v-if="store.realtime" class="bg-white rounded-lg shadow-sm p-4">
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-sm font-semibold text-gray-700">
          <span class="inline-block w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
          Temps réel — 30 dernières minutes
        </h2>
        <span class="text-xs text-gray-400">Actualisé chaque minute</span>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div>
          <p class="text-4xl font-bold text-gray-900 tabular-nums">{{ fmt(store.realtime.active_users) }}</p>
          <p class="text-xs text-gray-500 mb-3">utilisateurs actifs</p>
          <div class="h-20"><Bar :data="realtimeChart" :options="sparkOptions" /></div>
        </div>
        <MiniList title="Pages / écrans" :rows="store.realtime.pages" label="unifiedScreenName" value="activeUsers" />
        <MiniList title="Pays" :rows="store.realtime.countries" label="country" value="activeUsers" />
        <MiniList title="Événements" :rows="store.realtime.events" label="eventName" value="eventCount" />
      </div>
    </div>

    <template v-if="o">
      <!-- KPIs -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <div v-for="kpi in kpis" :key="kpi.label" class="bg-white rounded-lg shadow-sm p-4" :title="kpi.help">
          <p class="text-xs text-gray-500 uppercase tracking-wide">{{ kpi.label }}</p>
          <p class="text-lg font-bold mt-1 tabular-nums text-gray-900">{{ kpi.value }}</p>
          <p v-if="kpi.help" class="text-xs text-gray-400 mt-1">{{ kpi.help }}</p>
        </div>
      </div>

      <!-- Évolution -->
      <div v-if="o.timeseries.length > 1" class="bg-white rounded-lg shadow-sm p-4">
        <h2 class="text-sm font-semibold text-gray-700 mb-3">Évolution quotidienne</h2>
        <div class="h-72"><Line :data="timeseriesChart" :options="lineOptions" /></div>
      </div>

      <!-- Acquisition -->
      <h2 class="section-title"><i class="fas fa-route mr-2"></i>D'où viennent les visiteurs</h2>
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h2 class="text-sm font-semibold text-gray-700 mb-3">Canaux d'acquisition</h2>
          <div v-if="o.channels.length" class="h-64"><Doughnut :data="channelsChart" :options="doughnutOptions" /></div>
          <p v-else class="text-sm text-gray-400 py-6 text-center">Aucune donnée</p>
        </div>
        <GATable class="xl:col-span-2" title="Canaux" icon="fas fa-stream" :rows="o.channels" :columns="[
          { key: 'sessionDefaultChannelGroup', label: 'Canal' },
          { key: 'sessions', label: 'Sessions', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
          { key: 'engagementRate', label: 'Engagement', numeric: true, format: 'percent' },
          { key: 'averageSessionDuration', label: 'Durée moy.', numeric: true, format: 'duration' },
        ]" />
      </div>
      <GATable title="D'où viennent les nouveaux utilisateurs (1re visite / installation)" icon="fas fa-user-plus"
        hint="Source d'origine de chaque nouvel utilisateur : google-play = Play Store, m.facebook.com = Facebook, boxbg = lien de parrainage…"
        :rows="o.first_sources || []" :columns="[
          { key: 'firstUserSource', label: 'Source' },
          { key: 'firstUserMedium', label: 'Support' },
          { key: 'newUsers', label: 'Nouveaux', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Encore actifs', numeric: true },
        ]" />
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <GATable title="Source / support" icon="fas fa-link" :rows="o.sources" :columns="[
          { key: 'sessionSource', label: 'Source' },
          { key: 'sessionMedium', label: 'Support' },
          { key: 'sessions', label: 'Sessions', numeric: true, bar: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
          { key: 'averageSessionDuration', label: 'Durée moy.', numeric: true, format: 'duration' },
        ]" />
        <GATable title="Sites référents" icon="fas fa-external-link-alt" hint="Page d'où venait le visiteur avant d'arriver" :rows="o.referrers" :columns="[
          { key: 'pageReferrer', label: 'Référent' },
          { key: 'screenPageViews', label: 'Vues', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true },
        ]" />
        <GATable title="Campagnes" icon="fas fa-bullhorn" hint="Liens avec paramètres utm_campaign" :rows="o.campaigns" :columns="[
          { key: 'sessionCampaignName', label: 'Campagne' },
          { key: 'sessions', label: 'Sessions', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
        ]" />
        <GATable title="Pages d'entrée" icon="fas fa-sign-in-alt" hint="Première page vue de la session" :rows="o.landing_pages" :columns="[
          { key: 'landingPage', label: 'Page' },
          { key: 'sessions', label: 'Sessions', numeric: true, bar: true },
          { key: 'bounceRate', label: 'Rebond', numeric: true, format: 'percent' },
          { key: 'averageSessionDuration', label: 'Durée moy.', numeric: true, format: 'duration' },
        ]" />
      </div>

      <!-- Contenu -->
      <h2 class="section-title"><i class="fas fa-file-alt mr-2"></i>Pages et écrans visités</h2>
      <GATable title="Pages / écrans" icon="fas fa-eye" :limit="15"
        hint="Temps moyen = durée d'engagement (onglet au premier plan) ÷ utilisateurs"
        :rows="o.pages" :columns="[
          { key: 'unifiedScreenName', label: 'Titre / écran' },
          { key: 'unifiedPagePathScreen', label: 'Chemin' },
          { key: 'screenPageViews', label: 'Vues', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true },
          { key: 'avgEngagementPerUser', label: 'Temps moyen', numeric: true, format: 'duration' },
          { key: 'bounceRate', label: 'Rebond', numeric: true, format: 'percent' },
        ]" />
      <GATable title="Événements (clics, inscriptions, connexions…)" icon="fas fa-mouse-pointer" :limit="15" :rows="o.events" :columns="[
        { key: 'eventName', label: 'Événement' },
        { key: 'eventCount', label: 'Nombre', numeric: true, bar: true },
        { key: 'totalUsers', label: 'Utilisateurs', numeric: true },
        { key: 'eventCountPerUser', label: 'Par utilisateur', numeric: true, format: 'decimal' },
      ]" />

      <!-- Géographie -->
      <h2 class="section-title"><i class="fas fa-globe-africa mr-2"></i>Géographie</h2>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <GATable title="Pays" icon="fas fa-flag" :rows="o.countries" :columns="[
          { key: 'country', label: 'Pays' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
          { key: 'sessions', label: 'Sessions', numeric: true },
          { key: 'averageSessionDuration', label: 'Durée moy.', numeric: true, format: 'duration' },
        ]" />
        <GATable title="Villes" icon="fas fa-city" :rows="o.cities" :columns="[
          { key: 'city', label: 'Ville' },
          { key: 'country', label: 'Pays' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
          { key: 'sessions', label: 'Sessions', numeric: true },
        ]" />
      </div>

      <!-- Technologie -->
      <h2 class="section-title"><i class="fas fa-mobile-alt mr-2"></i>Appareils et technologie</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <GATable title="Appareil / système" :rows="o.devices" :columns="[
          { key: 'deviceCategory', label: 'Appareil' },
          { key: 'operatingSystem', label: 'Système' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
        ]" />
        <GATable title="Navigateurs" :rows="o.browsers" :columns="[
          { key: 'browser', label: 'Navigateur' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
        ]" />
        <GATable title="Plateformes" :rows="o.platforms" :columns="[
          { key: 'platform', label: 'Plateforme' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
          { key: 'averageSessionDuration', label: 'Durée moy.', numeric: true, format: 'duration' },
        ]" />
        <GATable title="Versions de l'app" :rows="o.app_versions" :columns="[
          { key: 'appVersion', label: 'Version' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
        ]" />
        <GATable title="Langues" :rows="o.languages" :columns="[
          { key: 'language', label: 'Langue' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
        ]" />
        <GATable title="Nouveaux vs connus" :rows="newVsReturning" :columns="[
          { key: 'newVsReturning', label: 'Type' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
          { key: 'averageSessionDuration', label: 'Durée moy.', numeric: true, format: 'duration' },
        ]" />
      </div>

      <!-- Comportement -->
      <h2 class="section-title"><i class="fas fa-clock mr-2"></i>Quand ils viennent</h2>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h2 class="text-sm font-semibold text-gray-700 mb-3">Par heure de la journée</h2>
          <div class="h-56"><Bar :data="hoursChart" :options="barOptions" /></div>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h2 class="text-sm font-semibold text-gray-700 mb-3">Par jour de la semaine</h2>
          <div class="h-56"><Bar :data="weekdaysChart" :options="barOptions" /></div>
        </div>
      </div>
      <GATable v-if="o.age_gender.length" title="Âge et sexe"
        hint="Nécessite l'activation des Signaux Google ; masqué par GA sous un certain volume"
        :rows="o.age_gender" :columns="[
          { key: 'userAgeBracket', label: 'Âge' },
          { key: 'userGender', label: 'Sexe' },
          { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
        ]" />
    </template>

    <div v-else-if="store.isLoading" class="text-center text-gray-500 py-12">
      <i class="fas fa-spinner animate-spin mr-2"></i>Chargement des données Google Analytics…
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, onUnmounted, ref, type PropType } from 'vue'
import { Bar, Doughnut, Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import GATable from '../components/analytics/GATable.vue'
import { formatDuration, formatGA } from '../components/analytics/format'
import { useAnalyticsStore, type Row } from '../stores/analytics'

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip)

const store = useAnalyticsStore()
const o = computed(() => store.overview)
const fmt = (v: unknown) => formatGA(v, 'int')

const preset = ref('28')
const customStart = ref('')
const customEnd = ref('')
let rtTimer: number | undefined

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#64748b']

const MiniList = defineComponent({
  props: {
    title: String,
    rows: { type: Array as PropType<Row[]>, default: () => [] },
    label: { type: String, required: true },
    value: { type: String, required: true },
  },
  setup(p) {
    return () =>
      h('div', { class: 'min-w-0' }, [
        h('p', { class: 'text-xs text-gray-500 uppercase tracking-wide mb-2' }, p.title),
        p.rows.length
          ? h('ul', { class: 'space-y-1 text-sm' }, p.rows.slice(0, 6).map((r) =>
              h('li', { class: 'flex justify-between gap-2' }, [
                h('span', { class: 'truncate', title: String(r[p.label]) }, formatGA(r[p.label], 'text')),
                h('span', { class: 'tabular-nums font-medium' }, formatGA(r[p.value], 'int')),
              ])))
          : h('p', { class: 'text-sm text-gray-400' }, 'Personne en ce moment'),
      ])
  },
})

const kpis = computed(() => {
  const t = o.value?.totals || {}
  return [
    { label: 'Utilisateurs actifs', value: fmt(t.activeUsers) },
    { label: 'Nouveaux utilisateurs', value: fmt(t.newUsers) },
    { label: 'Sessions', value: fmt(t.sessions), help: `${formatGA(t.sessionsPerUser, 'decimal')} par utilisateur` },
    { label: 'Pages / écrans vus', value: fmt(t.screenPageViews), help: `${formatGA(t.screenPageViewsPerSession, 'decimal')} par session` },
    { label: 'Événements', value: fmt(t.eventCount) },
    { label: 'Durée moy. session', value: formatDuration(t.averageSessionDuration) },
    { label: 'Temps moyen / utilisateur', value: formatDuration(t.avgEngagementPerUser), help: 'Temps réellement actif' },
    { label: "Taux d'engagement", value: formatGA(t.engagementRate, 'percent'), help: 'Sessions > 10 s, 2 pages ou conversion' },
    { label: 'Taux de rebond', value: formatGA(t.bounceRate, 'percent') },
    { label: 'Sessions engagées', value: fmt(t.engagedSessions) },
  ]
})

const newVsReturning = computed(() =>
  (o.value?.new_vs_returning || []).map((r) => ({
    ...r,
    newVsReturning: r.newVsReturning === 'new' ? 'Nouveaux' : r.newVsReturning === 'returning' ? 'Connus (reviennent)' : r.newVsReturning,
  }))
)

function gaDate(d: string) {
  return d.length === 8 ? `${d.slice(6, 8)}/${d.slice(4, 6)}` : d
}

const timeseriesChart = computed(() => {
  const rows = o.value?.timeseries || []
  const ds = (label: string, key: string, color: string, fill = false) => ({
    label, data: rows.map((r) => Number(r[key]) || 0), borderColor: color,
    backgroundColor: color + '22', fill, tension: 0.3, pointRadius: rows.length > 60 ? 0 : 2,
  })
  return {
    labels: rows.map((r) => gaDate(String(r.date))),
    datasets: [
      ds('Utilisateurs actifs', 'activeUsers', COLORS[0], true),
      ds('Nouveaux', 'newUsers', COLORS[1]),
      ds('Sessions', 'sessions', COLORS[2]),
      ds('Vues', 'screenPageViews', COLORS[4]),
    ],
  }
})

const channelsChart = computed(() => {
  const rows = o.value?.channels || []
  return {
    labels: rows.map((r) => formatGA(r.sessionDefaultChannelGroup, 'text')),
    datasets: [{ data: rows.map((r) => Number(r.sessions) || 0), backgroundColor: COLORS }],
  }
})

function fullSeries(rows: Row[], key: string, count: number) {
  const out = Array(count).fill(0)
  for (const r of rows) {
    const i = Number(r[key])
    if (i >= 0 && i < count) out[i] = Number(r.activeUsers) || 0
  }
  return out
}

const hoursChart = computed(() => ({
  labels: Array.from({ length: 24 }, (_, i) => `${i}h`),
  datasets: [{ label: 'Utilisateurs', data: fullSeries(o.value?.hours || [], 'hour', 24), backgroundColor: COLORS[0] }],
}))

const weekdaysChart = computed(() => {
  const data = fullSeries(o.value?.weekdays || [], 'dayOfWeek', 7) // 0 = dimanche
  return {
    labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    datasets: [{ label: 'Utilisateurs', data: [...data.slice(1), data[0]], backgroundColor: COLORS[1] }],
  }
})

const realtimeChart = computed(() => {
  const data = Array(30).fill(0)
  for (const r of store.realtime?.per_minute || []) {
    const m = Number(r.minutesAgo)
    if (m >= 0 && m < 30) data[29 - m] = Number(r.activeUsers) || 0
  }
  return {
    labels: data.map((_, i) => `-${29 - i} min`),
    datasets: [{ label: 'Actifs', data, backgroundColor: '#16a34a' }],
  }
})

const lineOptions = {
  responsive: true, maintainAspectRatio: false,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: { legend: { position: 'bottom' as const } },
  scales: { y: { beginAtZero: true } },
}
const barOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true } },
}
const sparkOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
}
const doughnutOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' as const } },
}

function applyPreset() {
  if (preset.value === 'custom') return
  if (preset.value === 'today') { store.start = 'today'; store.end = 'today' }
  else if (preset.value === 'yesterday') { store.start = 'yesterday'; store.end = 'yesterday' }
  else { store.start = `${preset.value}daysAgo`; store.end = 'today' }
  store.fetchOverview()
}

function applyCustom() {
  if (!customStart.value || !customEnd.value) return
  store.start = customStart.value
  store.end = customEnd.value
  store.fetchOverview()
}

function selectProperty(p: string) {
  store.property = p
  reload()
}

function reload(refresh = false) {
  store.fetchOverview(refresh)
  store.fetchRealtime()
}

onMounted(async () => {
  await store.fetchProperties()
  if (store.property) reload()
  rtTimer = window.setInterval(() => {
    if (!document.hidden) store.fetchRealtime()
  }, 60_000)
})
onUnmounted(() => window.clearInterval(rtTimer))
</script>

<style scoped>
.filter-input {
  @apply px-3 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary;
}
.section-title {
  @apply text-base font-semibold text-gray-800 pt-2;
}
</style>
