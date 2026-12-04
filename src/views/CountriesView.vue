<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Pays</h1>
        <p class="text-sm text-gray-500 mt-1">
          Commissions, minimums et bonus d'inscription par marché.
        </p>
      </div>
      <button
        @click="openCreateModal"
        class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
      >
        <i class="fas fa-plus mr-2"></i>
        Ajouter un pays
      </button>
    </div>

    <div v-if="store.isLoading && !store.countries.length" class="text-center py-12 text-gray-500">
      Chargement...
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div
        v-for="country in store.countries"
        :key="country.id"
        class="bg-white rounded-lg shadow-sm border border-gray-100 p-5"
      >
        <div class="flex items-start justify-between mb-4">
          <div>
            <h2 class="text-lg font-semibold text-gray-900">
              {{ country.name }}
              <span class="text-sm font-normal text-gray-500">({{ country.code }})</span>
            </h2>
            <p class="text-sm text-gray-500">
              {{ country.phone_prefix }} · {{ country.currency }}
            </p>
          </div>
          <span
            :class="[
              'px-2 py-1 text-xs font-semibold rounded-full',
              country.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700',
            ]"
          >
            {{ country.is_active ? 'Actif' : 'Inactif' }}
          </span>
        </div>

        <div class="grid grid-cols-2 gap-2 text-sm text-gray-700 mb-4">
          <div>Done: <strong>{{ country.done_commission }}%</strong></div>
          <div>Annulation: <strong>{{ country.cancellation_commission }}%</strong></div>
          <div>Bloc. annuler: <strong>{{ country.cancel_block_commission }}%</strong></div>
          <div>Frais op.: <strong>{{ country.operation_fee }}%</strong></div>
          <div>Bonus parrainage: <strong>{{ country.referral_bonus_amount }}</strong></div>
          <div>Bonus inscription: <strong>{{ country.welcome_bonus_amount }}</strong></div>
          <div class="col-span-2">
            Seuil retrait bonus: <strong>{{ country.welcome_bonus_min_savings }}</strong>
          </div>
        </div>

        <button
          @click="openEditModal(country)"
          class="w-full px-3 py-2 border border-primary text-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
        >
          <i class="fas fa-edit mr-2"></i>
          Modifier
        </button>
      </div>
    </div>

    <!-- Modal -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeModal"
    >
      <div class="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div class="px-5 py-4 border-b flex items-center justify-between sticky top-0 bg-white">
          <h3 class="text-lg font-semibold text-gray-900">
            {{ editingId ? 'Modifier le pays' : 'Nouveau pays' }}
          </h3>
          <button @click="closeModal" class="text-gray-400 hover:text-gray-600">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form class="p-5 space-y-5" @submit.prevent="saveCountry">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Nom</label>
              <input v-model="form.name" required class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Code ISO</label>
              <input v-model="form.code" required maxlength="3" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary uppercase" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Indicatif</label>
              <input v-model="form.phone_prefix" required class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" placeholder="+229" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Nombre de chiffres du numéro</label>
              <input v-model.number="form.phone_length" type="number" min="4" max="15" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" placeholder="10" />
              <p class="text-xs text-gray-500 mt-1">Sans l'indicatif. Inscription et dépôt n'acceptent pas plus. Vide = pas de limite.</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Organisme des numéros</label>
              <input v-model="form.regulator_name" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" placeholder="ARCEP" />
              <p class="text-xs text-gray-500 mt-1">Cité quand un numéro ne correspond pas au réseau choisi (« d'après l'ARCEP »).</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Devise</label>
              <input v-model="form.currency" required class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div class="sm:col-span-2 flex items-center gap-2">
              <input id="is_active" v-model="form.is_active" type="checkbox" class="rounded" />
              <label for="is_active" class="text-sm text-gray-700">Pays actif (visible à l'inscription)</label>
            </div>
          </div>

          <div>
            <h4 class="font-medium text-gray-900 mb-3">Commissions (%)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Caisse terminée</label>
                <input v-model.number="form.done_commission" type="number" step="0.01" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Annulation libre</label>
                <input v-model.number="form.cancellation_commission" type="number" step="0.01" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Annulation caisse bloquée</label>
                <input v-model.number="form.cancel_block_commission" type="number" step="0.01" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Frais d'opération</label>
                <input v-model.number="form.operation_fee" type="number" step="0.01" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
          </div>

          <div>
            <h4 class="font-medium text-gray-900 mb-3">Bonus</h4>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Parrainage</label>
                <input v-model.number="form.referral_bonus_amount" type="number" step="1" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Inscription (X)</label>
                <input v-model.number="form.welcome_bonus_amount" type="number" step="1" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Seuil épargne (Y)</label>
                <input v-model.number="form.welcome_bonus_min_savings" type="number" step="1" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
          </div>

          <div>
            <h4 class="font-medium text-gray-900 mb-3">Minimums</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Montant min dépôt</label>
                <input v-model.number="form.minimum_amount" type="number" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Objectif min caisse</label>
                <input v-model.number="form.minimum_amount_obj" type="number" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Min retrait caisse</label>
                <input v-model.number="form.minimum_withdrawal" type="number" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Min retrait commission/bonus</label>
                <input v-model.number="form.minimum_commission_withdrawal" type="number" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Min retrait partiel</label>
                <input v-model.number="form.minimum_partial_withdrawal" type="number" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Solde restant min</label>
                <input v-model.number="form.minimum_remaining_balance" type="number" min="0" class="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-2 border-t">
            <button type="button" @click="closeModal" class="px-4 py-2 border rounded-lg text-gray-700">
              Annuler
            </button>
            <button
              type="submit"
              :disabled="store.isLoading"
              class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50"
            >
              {{ editingId ? 'Enregistrer' : 'Créer' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import {
  useCountriesStore,
  type Country,
  type CountryPayload,
} from '../stores/countries'

const store = useCountriesStore()
const showModal = ref(false)
const editingId = ref<number | null>(null)
const form = reactive<CountryPayload>(store.emptyCountry())

onMounted(() => {
  store.fetchCountries()
})

function resetForm(data?: Country | CountryPayload) {
  const source = data ? { ...data } : store.emptyCountry()
  Object.assign(form, {
    name: source.name,
    code: source.code,
    phone_prefix: source.phone_prefix,
    phone_length: source.phone_length ? Number(source.phone_length) : null,
    regulator_name: source.regulator_name || '',
    currency: source.currency,
    is_active: source.is_active,
    done_commission: Number(source.done_commission),
    cancellation_commission: Number(source.cancellation_commission),
    cancel_block_commission: Number(source.cancel_block_commission),
    operation_fee: Number(source.operation_fee),
    referral_bonus_amount: Number(source.referral_bonus_amount),
    welcome_bonus_amount: Number(source.welcome_bonus_amount),
    welcome_bonus_min_savings: Number(source.welcome_bonus_min_savings),
    minimum_amount: Number(source.minimum_amount),
    minimum_amount_obj: Number(source.minimum_amount_obj),
    minimum_withdrawal: Number(source.minimum_withdrawal),
    minimum_commission_withdrawal: Number(source.minimum_commission_withdrawal),
    minimum_partial_withdrawal: Number(source.minimum_partial_withdrawal),
    minimum_remaining_balance: Number(source.minimum_remaining_balance),
  })
}

function openCreateModal() {
  editingId.value = null
  resetForm()
  showModal.value = true
}

function openEditModal(country: Country) {
  editingId.value = country.id
  resetForm(country)
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingId.value = null
}

async function saveCountry() {
  const payload = {
    ...form,
    code: form.code.toUpperCase().trim(),
    phone_length: form.phone_length ? Number(form.phone_length) : null,
  }
  if (editingId.value) {
    await store.updateCountry(editingId.value, payload)
  } else {
    await store.createCountry(payload)
  }
  closeModal()
}
</script>
