<template>
  <div class="space-y-6 p-3 sm:p-4 md:p-6">
    <div>
      <h1 class="text-xl sm:text-2xl font-bold text-gray-900">Journal d'authentification</h1>
      <p class="text-sm text-gray-500">
        Connexions, PIN, 2FA, réinitialisations… avec IP, localisation et appareil.
        Cliquez sur une ligne pour le détail, sur une IP ou un Device ID pour filtrer.
      </p>
    </div>
    <div class="bg-white rounded-lg shadow-sm p-4">
      <AuthLogTable />
    </div>
  </div>
</template>

<script setup lang="ts">
import AuthLogTable from '../components/AuthLogTable.vue'
</script>
