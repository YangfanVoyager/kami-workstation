<template>
  <div class="trend-badge" :class="direction">
    <template v-if="direction === 'up'">↑ {{ formattedValue }}%</template>
    <template v-else-if="direction === 'down'">↓ {{ formattedValue }}%</template>
    <template v-else>- 持平</template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  trend: {
    value: number
    direction: 'up' | 'down' | 'flat'
  }
}>()

const direction = computed(() => props.trend.direction)
const formattedValue = computed(() => props.trend.value.toFixed(1))
</script>

<style scoped>
.trend-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  font-size: 12px;
  font-weight: bold;
}

.trend-badge.up {
  color: #f56c6c;
}

.trend-badge.down {
  color: #67c23a;
}

.trend-badge.flat {
  color: #999;
}
</style>
