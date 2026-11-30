<template>
  <div class="bg-white rounded-lg shadow p-6 space-y-5">
    <h3 class="text-lg font-semibold text-gray-900 flex items-center">
      <i class="fas fa-fingerprint mr-2 text-primary"></i>
      Journal d'authentification
    </h3>

    <div v-if="summary" class="space-y-4">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div class="stat">
          <p class="stat-label">Événements</p>
          <p class="stat-value">{{ summary.total_events }}</p>
        </div>
        <div class="stat">
          <p class="stat-label">Échecs (total)</p>
          <p class="stat-value" :class="summary.failed_events ? 'text-red-600' : ''">{{ summary.failed_events }}</p>
        </div>
        <div class="stat">
          <p class="stat-label">Connexions échouées 30 j</p>
          <p class="stat-value" :class="summary.failed_logins_30d ? 'text-red-600' : ''">{{ summary.failed_logins_30d }}</p>
        </div>
        <div class="stat">
          <p class="stat-label">Dernière connexion</p>
          <p class="text-sm font-medium text-gray-900">
            {{ summary.last_login ? formatDateTime(summary.last_login.created_at) : '—' }}
          </p>
          <p v-if="summary.last_login" class="text-xs text-gray-500">
            {{ summary.last_login.ip }} · {{ summary.last_login.device_model || summary.last_login.platform }}
          </p>
        </div>
      </div>

      <div
        v-if="summary.shared_with_users.length"
        class="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-900"
      >
        <p class="font-semibold mb-1">
          <i class="fas fa-user-friends mr-1"></i>
          Autres comptes vus sur le même appareil ou la même IP
        </p>
        <ul class="space-y-0.5">
          <li v-for="u in summary.shared_with_users" :key="u.user_id">
            <router-link :to="`/users/${u.user_id}`" class="underline">{{ u.email }}</router-link>
            — {{ u.same_device_events ? `${u.same_device_events} fois sur le même appareil` : 'même IP uniquement' }},
            vu le {{ formatDateTime(u.last_seen) }}
          </li>
        </ul>
      </div>

      <div class="grid md:grid-cols-2 gap-4 text-sm">
        <div>
          <p class="font-semibold text-gray-700 mb-1">Appareils ({{ summary.devices.length }})</p>
          <p v-if="!summary.devices.length" class="text-gray-500 text-xs">
            Aucun appareil identifié (versions de l'app antérieures aux en-têtes appareil).
          </p>
          <ul class="divide-y divide-gray-100">
            <li v-for="d in summary.devices" :key="d.device_id" class="py-1.5">
              <span class="font-medium">{{ [d.device_brand, d.device_model].filter(Boolean).join(' ') || d.platform }}</span>
              <span class="text-gray-500"> · {{ d.os_version }}</span>
              <div class="text-xs text-gray-500">
                {{ d.count }} évts · dernier {{ formatDateTime(d.last_seen) }} · <code>{{ d.device_id.slice(0, 12) }}…</code>
              </div>
            </li>
          </ul>
        </div>
        <div>
          <p class="font-semibold text-gray-700 mb-1">Adresses IP ({{ summary.ips.length }})</p>
          <ul class="divide-y divide-gray-100">
            <li v-for="i in summary.ips" :key="i.ip" class="py-1.5">
              <span class="font-mono">{{ i.ip }}</span>
              <span class="text-gray-500"> · {{ [i.city, i.country].filter(Boolean).join(', ') || 'inconnue' }}</span>
              <div class="text-xs text-gray-500">{{ i.count }} évts · dernier {{ formatDateTime(i.last_seen) }}</div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <AuthLogTable :user-id="userId" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import AuthLogTable from './AuthLogTable.vue'
import { useUserAuthLogsStore } from '../stores/authLogs'

const props = defineProps<{ userId: string | number }>()
const store = useUserAuthLogsStore()
const summary = computed(() => store.summary)

function formatDateTime(d: string) {
  return new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

onMounted(() => store.fetchSummary(props.userId))
watch(() => props.userId, (id) => store.fetchSummary(id))
</script>

<style scoped>
.stat {
  @apply bg-gray-50 rounded-lg p-3;
}
.stat-label {
  @apply text-xs text-gray-500 uppercase tracking-wide;
}
.stat-value {
  @apply text-xl font-bold text-gray-900 tabular-nums;
}
</style>
