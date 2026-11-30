<template>
  <div class="space-y-6 p-3 sm:p-4 md:p-6">
    <!-- En-tête -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-gray-900">Audience de BOX</h1>
        <p class="text-sm text-gray-500">
          Combien de personnes découvrent et utilisent BOX (site, page de présentation et application), et d'où elles viennent.
        </p>
      </div>
      <div class="flex flex-wrap items-end gap-2">
        <div v-if="store.properties.length > 1" class="flex rounded-lg border border-gray-300 overflow-hidden">
          <button
            v-for="p in store.properties"
            :key="p"
            @click="selectProperty(p)"
            class="px-3 py-2 text-sm font-medium"
            :class="store.property === p ? 'bg-primary text-white' : 'bg-white text-gray-700 hover:bg-gray-50'"
          >
            {{ propertyLabel(p) }}
          </button>
        </div>
        <select v-model="preset" @change="applyPreset" class="filter-input text-sm">
          <option value="today">Aujourd'hui</option>
          <option value="yesterday">Hier</option>
          <option value="7">7 derniers jours</option>
          <option value="28">28 derniers jours</option>
          <option value="90">3 derniers mois</option>
          <option value="365">12 derniers mois</option>
          <option value="custom">Choisir des dates</option>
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
      <p class="font-semibold mb-1"><i class="fas fa-plug mr-2"></i>Les statistiques ne sont pas encore disponibles</p>
      Le suivi d'audience n'est pas encore branché. Contactez l'équipe technique pour l'activer.
    </div>

    <div v-if="store.error" class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800 text-sm">
      <i class="fas fa-exclamation-triangle mr-2"></i>Les statistiques n'ont pas pu être chargées. Réessayez dans quelques minutes.
    </div>

    <!-- En ce moment -->
    <div v-if="store.realtime" class="bg-white rounded-lg shadow-sm p-4">
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-sm font-semibold text-gray-700">
          <span class="inline-block w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
          En ce moment (30 dernières minutes)
        </h2>
        <span class="text-xs text-gray-400">Mis à jour chaque minute</span>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div>
          <p class="text-4xl font-bold text-gray-900 tabular-nums">{{ fmt(store.realtime.active_users) }}</p>
          <p class="text-xs text-gray-500 mb-3">personnes sur BOX</p>
          <div class="h-20"><Bar :data="realtimeChart" :options="sparkOptions" /></div>
        </div>
        <MiniList title="Ce qu'elles regardent" :rows="store.realtime.pages" label="unifiedScreenName" value="activeUsers" kind="screen" />
        <MiniList title="Depuis quel pays" :rows="store.realtime.countries" label="country" value="activeUsers" kind="country" />
        <MiniList title="Ce qu'elles font" :rows="store.realtime.events" label="eventName" value="eventCount" kind="event" />
      </div>
    </div>

    <template v-if="o">
      <!-- Résumé en clair -->
      <div v-if="summary.length" class="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <h2 class="text-sm font-semibold text-gray-800 mb-2"><i class="fas fa-lightbulb mr-2 text-primary"></i>En résumé</h2>
        <ul class="space-y-1 text-sm text-gray-700 list-disc pl-5">
          <li v-for="(line, i) in summary" :key="i" v-html="line"></li>
        </ul>
      </div>

      <!-- Chiffres clés -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div v-for="kpi in kpis" :key="kpi.label" class="bg-white rounded-lg shadow-sm p-4">
          <p class="text-xs text-gray-500 uppercase tracking-wide">{{ kpi.label }}</p>
          <p class="text-2xl font-bold mt-1 tabular-nums text-gray-900">{{ kpi.value }}</p>
          <p class="text-xs text-gray-500 mt-1 leading-snug">{{ kpi.help }}</p>
        </div>
      </div>

      <!-- Évolution -->
      <div v-if="o.timeseries.length > 1" class="bg-white rounded-lg shadow-sm p-4">
        <h2 class="text-sm font-semibold text-gray-700">Jour après jour</h2>
        <p class="text-xs text-gray-500 mb-3">Nombre de visiteurs et de nouveaux visiteurs chaque jour.</p>
        <div class="h-72"><Line :data="timeseriesChart" :options="lineOptions" /></div>
      </div>

      <!-- Acquisition -->
      <h2 class="section-title"><i class="fas fa-route mr-2"></i>Comment les gens nous trouvent</h2>
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h2 class="text-sm font-semibold text-gray-700">Répartition des visites</h2>
          <p class="text-xs text-gray-500 mb-3">Par quel moyen les visiteurs arrivent sur BOX.</p>
          <div v-if="o.channels.length" class="h-64"><Doughnut :data="channelsChart" :options="doughnutOptions" /></div>
          <p v-else class="text-sm text-gray-400 py-6 text-center">Pas encore de données</p>
        </div>
        <GATable class="xl:col-span-2" title="Par moyen d'arrivée" icon="fas fa-stream"
          hint="Recherche Google, réseaux sociaux, lien direct… et ce que font ces visiteurs ensuite."
          :rows="o.channels" :columns="[
          { key: 'sessionDefaultChannelGroup', label: 'Moyen', kind: 'channel' },
          { key: 'sessions', label: 'Visites', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
          { key: 'engagementRate', label: 'Visites utiles', numeric: true, format: 'percent', tip: 'Part des visites où la personne est vraiment restée : plus de 10 secondes, au moins 2 pages, ou une action importante.' },
          { key: 'averageSessionDuration', label: 'Temps moyen', numeric: true, format: 'duration', tip: 'Durée moyenne d’une visite.' },
        ]" />
      </div>
      <GATable title="D'où viennent nos nouveaux utilisateurs" icon="fas fa-user-plus"
        hint="Par où chaque nouvelle personne nous a découverts la toute première fois (installation de l'app ou première visite)."
        :rows="o.first_sources || []" :columns="[
          { key: 'firstUserSource', label: 'Origine', kind: 'source' },
          { key: 'firstUserMedium', label: 'Type', kind: 'medium' },
          { key: 'newUsers', label: 'Nouveaux', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Encore actifs', numeric: true, tip: 'Parmi eux, combien ont utilisé BOX sur la période.' },
        ]" />
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <GATable title="Sites et applis qui nous envoient du monde" icon="fas fa-link"
          hint="Facebook, WhatsApp, Play Store, Google… Le « Type » indique si c'est gratuit, un lien ou de la publicité."
          :rows="o.sources" :columns="[
          { key: 'sessionSource', label: 'Origine', kind: 'source' },
          { key: 'sessionMedium', label: 'Type', kind: 'medium' },
          { key: 'sessions', label: 'Visites', numeric: true, bar: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
        ]" />
        <GATable title="Campagnes marketing" icon="fas fa-bullhorn"
          hint="Résultats des liens de campagne (publicité, SMS, e-mailing…) qui ont été marqués avec un nom de campagne."
          :rows="o.campaigns" :columns="[
          { key: 'sessionCampaignName', label: 'Campagne' },
          { key: 'sessions', label: 'Visites', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
        ]" />
      </div>

      <!-- Contenu -->
      <h2 class="section-title"><i class="fas fa-file-alt mr-2"></i>Ce qui les intéresse</h2>
      <GATable title="Pages et écrans les plus vus" icon="fas fa-eye" :limit="10"
        hint="Les pages du site et les écrans de l'app les plus consultés."
        :rows="o.pages" :columns="[
          { key: 'unifiedScreenName', label: 'Page / écran', kind: 'screen' },
          { key: 'screenPageViews', label: 'Vues', numeric: true, bar: true },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true },
          { key: 'avgEngagementPerUser', label: 'Temps passé', numeric: true, format: 'duration', tip: 'Temps moyen passé par visiteur sur cette page.' },
        ]" />
      <GATable title="Ce que font les visiteurs" icon="fas fa-mouse-pointer" :limit="10"
        hint="Les actions enregistrées : inscriptions, connexions, ouvertures de l'app, notifications…"
        :rows="o.events" :columns="[
        { key: 'eventName', label: 'Action', kind: 'event' },
        { key: 'eventCount', label: 'Nombre de fois', numeric: true, bar: true },
        { key: 'totalUsers', label: 'Personnes', numeric: true },
      ]" />

      <!-- Géographie -->
      <h2 class="section-title"><i class="fas fa-globe-africa mr-2"></i>Où sont nos visiteurs</h2>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <GATable title="Pays" icon="fas fa-flag" :rows="o.countries" :columns="[
          { key: 'country', label: 'Pays', kind: 'country' },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true, bar: true },
          { key: 'newUsers', label: 'Nouveaux', numeric: true },
        ]" />
        <GATable title="Villes" icon="fas fa-city" :rows="o.cities" :columns="[
          { key: 'city', label: 'Ville' },
          { key: 'country', label: 'Pays', kind: 'country' },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true, bar: true },
        ]" />
      </div>

      <!-- Profil -->
      <h2 class="section-title"><i class="fas fa-users mr-2"></i>Qui sont nos visiteurs</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <GATable title="Nouveaux ou fidèles" hint="Première venue, ou déjà venus avant." :rows="newVsReturning" :columns="[
          { key: 'newVsReturning', label: 'Visiteurs' },
          { key: 'activeUsers', label: 'Nombre', numeric: true, bar: true },
          { key: 'averageSessionDuration', label: 'Temps moyen', numeric: true, format: 'duration' },
        ]" />
        <GATable title="Site ou application" hint="Sur quoi les visiteurs utilisent BOX." :rows="o.platforms" :columns="[
          { key: 'platform', label: 'Support', kind: 'platform' },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true, bar: true },
          { key: 'averageSessionDuration', label: 'Temps moyen', numeric: true, format: 'duration' },
        ]" />
        <GATable title="Téléphone ou ordinateur" :rows="o.devices" :columns="[
          { key: 'deviceCategory', label: 'Appareil', kind: 'device' },
          { key: 'operatingSystem', label: 'Système' },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true, bar: true },
        ]" />
      </div>
      <GATable v-if="o.age_gender.length" title="Âge et sexe"
        hint="Estimation fournie par Google, seulement quand il y a assez de visiteurs."
        :rows="ageGender" :columns="[
          { key: 'userAgeBracket', label: 'Âge' },
          { key: 'userGender', label: 'Sexe' },
          { key: 'activeUsers', label: 'Visiteurs', numeric: true, bar: true },
        ]" />

      <!-- Comportement -->
      <h2 class="section-title"><i class="fas fa-clock mr-2"></i>Quand ils viennent</h2>
      <p class="text-xs text-gray-500 -mt-4">Utile pour choisir le meilleur moment pour publier ou envoyer une notification.</p>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h2 class="text-sm font-semibold text-gray-700 mb-3">Selon l'heure de la journée</h2>
          <div class="h-56"><Bar :data="hoursChart" :options="barOptions" /></div>
        </div>
        <div class="bg-white rounded-lg shadow-sm p-4">
          <h2 class="text-sm font-semibold text-gray-700 mb-3">Selon le jour de la semaine</h2>
          <div class="h-56"><Bar :data="weekdaysChart" :options="barOptions" /></div>
        </div>
      </div>

      <!-- Détails techniques -->
      <details class="bg-white rounded-lg shadow-sm">
        <summary class="cursor-pointer select-none p-4 text-sm font-semibold text-gray-600">
          <i class="fas fa-cog mr-2 text-gray-400"></i>Détails techniques (pour l'équipe tech)
        </summary>
        <div class="p-4 pt-0 space-y-4">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div v-for="kpi in techKpis" :key="kpi.label" class="rounded-lg border border-gray-100 p-3">
              <p class="text-xs text-gray-500">{{ kpi.label }}</p>
              <p class="text-base font-semibold tabular-nums text-gray-900">{{ kpi.value }}</p>
            </div>
          </div>
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <GATable title="Pages d'entrée" hint="Première page vue de la session" :rows="o.landing_pages" :columns="[
              { key: 'landingPage', label: 'Page' },
              { key: 'sessions', label: 'Sessions', numeric: true, bar: true },
              { key: 'bounceRate', label: 'Rebond', numeric: true, format: 'percent' },
            ]" />
            <GATable title="Sites référents" :rows="o.referrers" :columns="[
              { key: 'pageReferrer', label: 'Référent' },
              { key: 'screenPageViews', label: 'Vues', numeric: true, bar: true },
            ]" />
            <GATable title="Chemins des pages" :rows="o.pages" :columns="[
              { key: 'unifiedPagePathScreen', label: 'Chemin' },
              { key: 'screenPageViews', label: 'Vues', numeric: true, bar: true },
              { key: 'bounceRate', label: 'Rebond', numeric: true, format: 'percent' },
            ]" />
            <GATable title="Événements (noms bruts)" :rows="o.events" :columns="[
              { key: 'eventName', label: 'Événement' },
              { key: 'eventCount', label: 'Nombre', numeric: true, bar: true },
              { key: 'eventCountPerUser', label: 'Par utilisateur', numeric: true, format: 'decimal' },
            ]" />
            <GATable title="Navigateurs" :rows="o.browsers" :columns="[
              { key: 'browser', label: 'Navigateur' },
              { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
            ]" />
            <GATable title="Versions de l'app" :rows="o.app_versions" :columns="[
              { key: 'appVersion', label: 'Version' },
              { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
            ]" />
            <GATable title="Langues" :rows="o.languages" :columns="[
              { key: 'language', label: 'Langue', kind: 'language' },
              { key: 'activeUsers', label: 'Utilisateurs', numeric: true, bar: true },
            ]" />
          </div>
        </div>
      </details>
    </template>

    <div v-else-if="store.isLoading" class="text-center text-gray-500 py-12">
      <i class="fas fa-spinner animate-spin mr-2"></i>Chargement des statistiques…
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
import { humanize, type GAKind } from '../components/analytics/labels'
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
    kind: { type: String as PropType<GAKind>, default: undefined },
  },
  setup(p) {
    return () =>
      h('div', { class: 'min-w-0' }, [
        h('p', { class: 'text-xs text-gray-500 uppercase tracking-wide mb-2' }, p.title),
        p.rows.length
          ? h('ul', { class: 'space-y-1 text-sm' }, p.rows.slice(0, 6).map((r) =>
              h('li', { class: 'flex justify-between gap-2' }, [
                h('span', { class: 'truncate', title: String(r[p.label]) }, humanize(r[p.label], p.kind)),
                h('span', { class: 'tabular-nums font-medium' }, formatGA(r[p.value], 'int')),
              ])))
          : h('p', { class: 'text-sm text-gray-400' }, 'Rien en ce moment'),
      ])
  },
})

const kpis = computed(() => {
  const t = o.value?.totals || {}
  return [
    { label: 'Visiteurs', value: fmt(t.activeUsers), help: 'Personnes différentes venues sur la période.' },
    { label: 'Nouveaux visiteurs', value: fmt(t.newUsers), help: 'Venues pour la toute première fois.' },
    { label: 'Visites', value: fmt(t.sessions), help: `Soit ${formatGA(t.sessionsPerUser, 'decimal')} visite(s) par personne en moyenne.` },
    { label: 'Temps passé', value: formatDuration(t.avgEngagementPerUser), help: 'Temps moyen réellement passé par personne.' },
    { label: 'Visites utiles', value: formatGA(t.engagementRate, 'percent'), help: 'Visites où la personne est vraiment restée (plus de 10 s ou plusieurs pages).' },
    { label: 'Pages et écrans vus', value: fmt(t.screenPageViews), help: `Soit ${formatGA(t.screenPageViewsPerSession, 'decimal')} par visite.` },
  ]
})

/** Indicateurs bruts, réservés à l'équipe technique. */
const techKpis = computed(() => {
  const t = o.value?.totals || {}
  return [
    { label: 'Événements', value: fmt(t.eventCount) },
    { label: 'Durée moy. session', value: formatDuration(t.averageSessionDuration) },
    { label: 'Taux de rebond', value: formatGA(t.bounceRate, 'percent') },
    { label: 'Sessions engagées', value: fmt(t.engagedSessions) },
  ]
})

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

function topRow(rows: Row[] | undefined, key: string): Row | undefined {
  return [...(rows || [])].sort((x, y) => (Number(y[key]) || 0) - (Number(x[key]) || 0))[0]
}

/** Quelques phrases simples qui résument la période. */
const summary = computed(() => {
  const v = o.value
  if (!v) return []
  const t = v.totals || {}
  const lines: string[] = []
  const users = Number(t.activeUsers) || 0
  if (!users) return ['Aucun visiteur sur cette période.']
  const newU = Number(t.newUsers) || 0
  const pctNew = users ? Math.round((newU / users) * 100) : 0
  lines.push(`<b>${fmt(users)}</b> personnes sont venues sur BOX, dont <b>${fmt(newU)}</b> pour la première fois (${pctNew} %).`)

  const ch = topRow(v.channels, 'sessions')
  const totalSessions = (v.channels || []).reduce((n, r) => n + (Number(r.sessions) || 0), 0)
  if (ch && totalSessions) {
    const p = Math.round(((Number(ch.sessions) || 0) / totalSessions) * 100)
    lines.push(`Ils arrivent surtout par : <b>${humanize(ch.sessionDefaultChannelGroup, 'channel')}</b> (${p} % des visites).`)
  }
  const src = topRow(v.first_sources, 'newUsers')
  if (src && Number(src.newUsers)) {
    lines.push(`Les nouveaux nous découvrent surtout via <b>${humanize(src.firstUserSource, 'source')}</b>.`)
  }
  const country = topRow(v.countries, 'activeUsers')
  if (country) lines.push(`Pays le plus représenté : <b>${humanize(country.country, 'country')}</b>.`)
  const day = topRow(v.weekdays, 'activeUsers')
  const hour = topRow(v.hours, 'activeUsers')
  if (day && hour) {
    lines.push(`Moment le plus actif : le <b>${DAYS[Number(day.dayOfWeek)] ?? ''}</b>, vers <b>${Number(hour.hour)} h</b>.`)
  }
  return lines
})

const newVsReturning = computed(() =>
  (o.value?.new_vs_returning || []).map((r) => ({
    ...r,
    newVsReturning: r.newVsReturning === 'new' ? 'Nouveaux' : r.newVsReturning === 'returning' ? 'Fidèles (déjà venus)' : humanize(r.newVsReturning),
  }))
)

const ageGender = computed(() =>
  (o.value?.age_gender || []).map((r) => ({
    ...r,
    userAgeBracket: r.userAgeBracket === 'unknown' ? 'Inconnu' : `${r.userAgeBracket} ans`,
    userGender: r.userGender === 'male' ? 'Homme' : r.userGender === 'female' ? 'Femme' : 'Inconnu',
  }))
)

function propertyLabel(p: string) {
  const k = p.toLowerCase()
  if (k.includes('app') || k.includes('mobile')) return 'Application'
  if (k.includes('landing')) return 'Page de présentation'
  if (k.includes('site') || k.includes('web')) return 'Site web'
  return p.charAt(0).toUpperCase() + p.slice(1)
}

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
      ds('Visiteurs', 'activeUsers', COLORS[0], true),
      ds('Nouveaux visiteurs', 'newUsers', COLORS[1]),
    ],
  }
})

const channelsChart = computed(() => {
  const rows = o.value?.channels || []
  return {
    labels: rows.map((r) => humanize(r.sessionDefaultChannelGroup, 'channel')),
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
  datasets: [{ label: 'Visiteurs', data: fullSeries(o.value?.hours || [], 'hour', 24), backgroundColor: COLORS[0] }],
}))

const weekdaysChart = computed(() => {
  const data = fullSeries(o.value?.weekdays || [], 'dayOfWeek', 7) // 0 = dimanche
  return {
    labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    datasets: [{ label: 'Visiteurs', data: [...data.slice(1), data[0]], backgroundColor: COLORS[1] }],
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
    datasets: [{ label: 'Personnes', data, backgroundColor: '#16a34a' }],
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
