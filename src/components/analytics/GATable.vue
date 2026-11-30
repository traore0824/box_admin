<template>
  <div class="bg-white rounded-lg shadow-sm p-4 flex flex-col min-w-0">
    <div class="flex items-center justify-between gap-2 mb-3">
      <h2 class="text-sm font-semibold text-gray-700">
        <i v-if="icon" :class="icon" class="mr-2 text-gray-400"></i>{{ title }}
      </h2>
      <input
        v-if="rows.length > 8"
        v-model="search"
        type="search"
        placeholder="Filtrer…"
        class="px-2 py-1 text-xs border border-gray-300 rounded-md w-28 sm:w-40 focus:outline-none focus:ring-1 focus:ring-primary"
      />
    </div>
    <p v-if="hint" class="text-xs text-gray-500 -mt-2 mb-2">{{ hint }}</p>
    <div v-if="!rows.length" class="text-sm text-gray-400 py-6 text-center">Pas encore de données sur cette période</div>
    <div v-else class="overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead>
          <tr class="text-left text-xs text-gray-500 uppercase tracking-wide border-b">
            <th v-for="c in columns" :key="c.key" class="py-2 pr-3 font-medium whitespace-nowrap" :class="c.numeric ? 'text-right' : ''" :title="c.tip">
              {{ c.label }}<i v-if="c.tip" class="fas fa-info-circle ml-1 text-gray-300"></i>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in visibleRows" :key="i" class="border-b last:border-0 hover:bg-gray-50">
            <td
              v-for="c in columns"
              :key="c.key"
              class="py-2 pr-3"
              :class="c.numeric ? 'text-right tabular-nums whitespace-nowrap' : 'max-w-xs truncate'"
              :title="String(row[c.key] ?? '')"
            >
              <template v-if="c.bar && maxOf(c.key) > 0">
                <div class="flex items-center justify-end gap-2">
                  <div class="hidden sm:block w-16 h-1.5 bg-gray-100 rounded">
                    <div class="h-1.5 bg-primary rounded" :style="{ width: pct(row[c.key], c.key) + '%' }"></div>
                  </div>
                  <span>{{ format(row[c.key], c.format) }}</span>
                </div>
              </template>
              <template v-else-if="c.kind">{{ humanize(row[c.key], c.kind) }}</template>
              <template v-else>{{ format(row[c.key], c.format) }}</template>
            </td>
          </tr>
        </tbody>
      </table>
      <button
        v-if="filteredRows.length > limit"
        @click="expanded = !expanded"
        class="mt-2 text-xs text-primary hover:underline"
      >
        {{ expanded ? 'Réduire' : `Voir tout (${filteredRows.length})` }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Row } from '../../stores/analytics'
import { formatGA, type GAFormat } from './format'
import { humanize, type GAKind } from './labels'

export interface Column {
  key: string
  label: string
  numeric?: boolean
  bar?: boolean
  format?: GAFormat
  /** Traduit la valeur brute Google en libellé clair. */
  kind?: GAKind
  /** Explication affichée au survol de l'en-tête. */
  tip?: string
}

const props = withDefaults(
  defineProps<{ title: string; rows: Row[]; columns: Column[]; icon?: string; hint?: string; limit?: number }>(),
  { limit: 10 }
)

const search = ref('')
const expanded = ref(false)

const filteredRows = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.rows
  return props.rows.filter((r) =>
    props.columns.some((c) => {
      const v = c.kind ? humanize(r[c.key], c.kind) : String(r[c.key] ?? '')
      return v.toLowerCase().includes(q) || String(r[c.key] ?? '').toLowerCase().includes(q)
    })
  )
})
const visibleRows = computed(() => (expanded.value ? filteredRows.value : filteredRows.value.slice(0, props.limit)))

function maxOf(key: string) {
  return Math.max(0, ...props.rows.map((r) => Number(r[key]) || 0))
}
function pct(v: unknown, key: string) {
  const m = maxOf(key)
  return m ? Math.round(((Number(v) || 0) / m) * 100) : 0
}
const format = formatGA
</script>
