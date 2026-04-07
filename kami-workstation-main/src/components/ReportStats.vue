<template>
  <div class="report-stats">
    <div class="stat-item">
      <div class="stat-label">期间单量 (张)</div>
      <div class="stat-value primary">{{ data.current.count }}</div>
      <trend-badge :trend="trend.count" />
    </div>
    <div class="stat-item">
      <div class="stat-label">期间流水</div>
      <div class="stat-value">¥{{ data.current.rev.toFixed(0) }}</div>
      <trend-badge :trend="trend.rev" />
    </div>
    <div class="stat-item">
      <div class="stat-label">净利润</div>
      <div class="stat-value success">¥{{ data.current.profit.toFixed(0) }}</div>
      <trend-badge :trend="trend.profit" />
    </div>
    <div class="stat-item">
      <div class="stat-label">单卡均利</div>
      <div class="stat-value">
        ¥{{ data.current.count ? (data.current.profit / data.current.count).toFixed(1) : 0 }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SalesMetrics } from '@/types/kami'
import TrendBadge from './TrendBadge.vue'

defineProps<{
  data: {
    current: SalesMetrics
    previous: SalesMetrics
  }
  trend: {
    count: { value: number; direction: 'up' | 'down' | 'flat' }
    rev: { value: number; direction: 'up' | 'down' | 'flat' }
    profit: { value: number; direction: 'up' | 'down' | 'flat' }
  }
}>()
</script>

<style scoped>
.report-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-item {
  background: #fafafa;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #f0f0f0;
  position: relative;
}

.stat-label {
  font-size: 12px;
  color: #999;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 22px;
  font-weight: bold;
  color: #333;
}

.stat-value.primary {
  color: #409eff;
}

.stat-value.success {
  color: #67c23a;
}

@media (max-width: 768px) {
  .report-stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
