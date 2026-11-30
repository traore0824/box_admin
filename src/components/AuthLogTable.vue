<template>
  <div class="space-y-3">
    <!-- Filtres -->
    <div class="flex flex-col lg:flex-row gap-2 lg:items-end">
      <input
        v-if="!userId"
        v-model="search"
        @keyup.enter="apply"
        type="text"
        placeholder="Email, téléphone, request-id, modèle…"
        class="filter-input flex-1"
      />
      <select v-model="store.filters.event" @change="apply" class="filter-input">
        <option value="">Tous les événements</option>
        <option v-for="(label, key) in AUTH_EVENTS" :key="key" :value="key">{{ label }}</option>
      </select>
      <select v-model="store.filters.success" @change="apply" class="filter-input">
        <option value="">Succès + échecs</option>
        <option value="false">Échecs uniquement</option>
        <option value="true">Succès uniquement</option>
      </select>
      <input v-model="ip" @keyup.enter="apply" type="text" placeholder="IP" class="filter-input lg:w-36" />
      <input v-model="deviceId" @keyup.enter="apply" type="text" placeholder="Device ID" class="filter-input lg:w-44" />
      <input type="date" v-model="store.filters.date_from" @change="apply" class="filter-input" />
      <input type="date" v-model="store.filters.date_to" @change="apply" class="filter-input" />
      <button @click="reset" class="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white hover:bg-gray-50">
        <i class="fas fa-times mr-1"></i>Réinitialiser
      </button>
    </div>

    <div v-if="store.error" class="bg-red-50 border border-red-200 rounded-lg p-3 text-red-800 text-sm">
      {{ store.error }}
    </div>

    <div class="overflow-x-auto border border-gray-200 rounded-lg">
      <table class="min-w-full divide-y divide-gray-200 text-sm">
        <thead class="bg-gray-50">
          <tr>
            <th class="th">Date</th>
            <th class="th">Événement</th>
            <th v-if="!userId" class="th">Compte</th>
            <th class="th">Résultat</th>
            <th class="th">IP / Localisation</th>
            <th class="th">Appareil</th>
            <th class="th">App</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 bg-white">
          <tr v-if="store.isLoading">
            <td colspan="7" class="px-3 py-8 text-center text-gray-500">Chargement…</td>
          </tr>
          <tr v-else-if="store.logs.length === 0">
            <td colspan="7" class="px-3 py-8 text-center text-gray-500">Aucun événement</td>
          </tr>
          <template v-else v-for="log in store.logs" :key="log.id">
            <tr class="hover:bg-gray-50 cursor-pointer align-top" @click="toggle(log.id)">
              <td class="td whitespace-nowrap">{{ formatDateTime(log.created_at) }}</td>
              <td class="td">
                <div class="font-medium text-gray-900">{{ log.event_label }}</div>
                <div v-if="log.method" class="text-xs text-gray-500">{{ log.method }}</div>
              </td>
              <td v-if="!userId" class="td">
                <router-link
                  v-if="log.user"
                  :to="`/users/${log.user}`"
                  class="text-primary hover:underline"
                  @click.stop
                >{{ log.user_email || log.identifier }}</router-link>
                <span v-else class="text-gray-600">{{ log.identifier || '—' }}</span>
              </td>
              <td class="td">
                <span :class="log.success ? 'badge-ok' : 'badge-ko'">{{ log.success ? 'Succès' : 'Échec' }}</span>
                <div v-if="log.reason" class="text-xs text-gray-500 mt-1 max-w-[14rem] truncate" :title="log.reason">
                  {{ log.reason }}
                </div>
              </td>
              <td class="td whitespace-nowrap">
                <button class="font-mono text-gray-900 hover:text-primary" title="Filtrer sur cette IP" @click.stop="filterIp(log.ip)">
                  {{ log.ip || '—' }}
                </button>
                <div class="text-xs text-gray-500">{{ location(log) }}</div>
              </td>
              <td class="td">
                <div class="text-gray-900">{{ deviceLabel(log) }}</div>
                <div class="text-xs text-gray-500">{{ log.os_version || log.platform || '' }}</div>
                <div v-if="log.is_physical_device === false" class="text-xs text-red-600 font-semibold">Émulateur</div>
              </td>
              <td class="td whitespace-nowrap">
                <span v-if="log.app_version">{{ log.app_version }}<span class="text-gray-400">+{{ log.app_build }}</span></span>
                <span v-else class="text-gray-400">—</span>
              </td>
            </tr>
            <tr v-if="expanded === log.id" class="bg-gray-50">
              <td colspan="7" class="px-4 py-3">
                <dl class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-xs">
                  <template v-for="row in details(log)" :key="row[0]">
                    <div class="flex gap-2">
                      <dt class="text-gray-500 w-40 shrink-0">{{ row[0] }}</dt>
                      <dd class="text-gray-900 font-mono break-all">
                        <button
                          v-if="row[0] === 'Device ID' && log.device_id"
                          class="text-primary hover:underline"
                          @click.stop="filterDevice(log.device_id)"
                        >{{ row[1] }}</button>
                        <span v-else>{{ row[1] }}</span>
                      </dd>
                    </div>
                  </template>
                </dl>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <div v-if="store.total > store.pageSize" class="flex items-center justify-between text-sm">
      <span class="text-gray-600">Page {{ store.page }} / {{ totalPages }} — {{ store.total }} événements</span>
      <div class="space-x-2">
        <button class="page-btn" :disabled="store.page === 1" @click="store.fetchLogs(store.page - 1)">Précédent</button>
        <button class="page-btn" :disabled="store.page >= totalPages" @click="store.fetchLogs(store.page + 1)">Suivant</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { AUTH_EVENTS, useAuthLogsStore, useUserAuthLogsStore, type AuthLog } from '../stores/authLogs'

const props = defineProps<{ userId?: string | number }>()

const store = props.userId ? useUserAuthLogsStore() : useAuthLogsStore()
const expanded = ref<number | null>(null)
const search = ref('')
const ip = ref('')
const deviceId = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(store.total / store.pageSize)))

function apply() {
  store.filters.search = search.value.trim() || undefined
  store.filters.ip = ip.value.trim() || undefined
  store.filters.device_id = deviceId.value.trim() || undefined
  store.filters.user_id = props.userId ? String(props.userId) : undefined
  store.fetchLogs(1)
}
function reset() {
  search.value = ''
  ip.value = ''
  deviceId.value = ''
  store.filters = {}
  apply()
}
function filterIp(value: string | null) {
  if (!value) return
  ip.value = value
  apply()
}
function filterDevice(value: string) {
  deviceId.value = value
  apply()
}
function toggle(id: number) {
  expanded.value = expanded.value === id ? null : id
}
function formatDateTime(d: string) {
  return new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })
}
function location(log: AuthLog) {
  const geo = [log.city, log.country].filter(Boolean).join(', ')
  const declared = [log.client_city, log.client_country].filter(Boolean).join(', ')
  if (geo && declared && declared !== geo) return `${geo} (app : ${declared})`
  return geo || (declared ? `app : ${declared}` : '')
}
function deviceLabel(log: AuthLog) {
  const label = [log.device_brand, log.device_model].filter(Boolean).join(' ')
  if (label) return label
  return log.user_agent ? log.user_agent.slice(0, 40) : '—'
}
function details(log: AuthLog): [string, string][] {
  const branch = Object.entries(log.branch_data || {}).map(([k, v]) => `${k}=${v}`).join(' · ')
  const extra = Object.keys(log.extra || {}).length ? JSON.stringify(log.extra) : ''
  return ([
    ['Identifiant saisi', log.identifier],
    ['Code HTTP', log.status_code ? String(log.status_code) : ''],
    ['Motif', log.reason],
    ['Chaîne IP (proxy)', log.ip_chain],
    ['Device ID', log.device_id],
    ['Plateforme / OS', [log.platform, log.os_version].filter(Boolean).join(' — ')],
    ['Langue / Fuseau', [log.locale, log.timezone].filter(Boolean).join(' · ')],
    ['Attribution Branch', branch],
    ['Session', log.session_id],
    ['Request ID', log.request_id],
    ['Endpoint', log.path],
    ['Durée', log.duration_ms !== null ? `${log.duration_ms} ms` : ''],
    ['User-Agent', log.user_agent],
    ['Indicateurs', extra]
  ] as [string, string][]).filter(([, v]) => v)
}

onMounted(apply)
watch(() => props.userId, apply)
</script>

<style scoped>
.filter-input {
  @apply px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary;
}
.th {
  @apply px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap;
}
.td {
  @apply px-3 py-2;
}
.badge-ok {
  @apply px-2 py-0.5 text-xs font-semibold rounded-full bg-green-100 text-green-800;
}
.badge-ko {
  @apply px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800;
}
.page-btn {
  @apply px-3 py-1.5 border border-gray-300 rounded-md bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed;
}
</style>
