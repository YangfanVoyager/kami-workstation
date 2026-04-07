<template>
  <router-view />
  <LoadingOverlay :loading="store.loading" />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useKamiStore } from '@/stores/kami'
import LoadingOverlay from '@/components/LoadingOverlay.vue'

const store = useKamiStore()

onMounted(() => {
  store.loadData()
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
</style>
