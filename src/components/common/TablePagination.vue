<template>
  <div class="px-4 py-3 bg-white border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
    <div class="text-sm text-gray-700">
      <template v-if="total > 0">
        {{ firstItem }}–{{ lastItem }} sur {{ total }} · Page {{ page }} sur {{ totalPages }}
      </template>
      <template v-else>0 résultat</template>
    </div>
    <div class="flex space-x-2">
      <button
        v-for="button in buttons"
        :key="button.label"
        type="button"
        :title="button.label"
        :aria-label="button.label"
        :disabled="loading || button.disabled"
        class="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        @click="emit('change', button.target)"
      >
        {{ button.text }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{ page: number; total: number; pageSize?: number; loading?: boolean }>(),
  { pageSize: 10, loading: false }
)
const emit = defineEmits<{ change: [page: number] }>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const firstItem = computed(() => (props.page - 1) * props.pageSize + 1)
const lastItem = computed(() => Math.min(props.page * props.pageSize, props.total))

const buttons = computed(() => {
  const atStart = props.page <= 1
  const atEnd = props.page >= totalPages.value
  return [
    { label: 'Première page', text: '«', target: 1, disabled: atStart },
    { label: 'Page précédente', text: 'Précédent', target: props.page - 1, disabled: atStart },
    { label: 'Page suivante', text: 'Suivant', target: props.page + 1, disabled: atEnd },
    { label: 'Dernière page', text: '»', target: totalPages.value, disabled: atEnd },
  ]
})
</script>
