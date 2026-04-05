<template>
  <div class="dashboard">
    <!-- 核心指标卡片 -->
    <div class="metrics-grid">
      <div class="metric-card primary">
        <div class="metric-icon">
          <el-icon size="24"><Wallet /></el-icon>
        </div>
        <div class="metric-content">
          <span class="metric-label">库存货值</span>
          <span class="metric-value">¥{{ store.stockValue.toFixed(0) }}</span>
        </div>
      </div>
      
      <div class="metric-card success">
        <div class="metric-icon">
          <el-icon size="24"><TrendCharts /></el-icon>
        </div>
        <div class="metric-content">
          <span class="metric-label">预计毛利</span>
          <span class="metric-value">¥{{ store.futureProfit.toFixed(0) }}</span>
        </div>
      </div>
      
      <div class="metric-card warning">
        <div class="metric-icon">
          <el-icon size="24"><Money /></el-icon>
        </div>
        <div class="metric-content">
          <span class="metric-label">历史总利</span>
          <span class="metric-value">¥{{ store.totalProfit.toFixed(0) }}</span>
        </div>
      </div>
    </div>

    <!-- 本月概览 -->
    <el-card class="overview-card">
      <template #header>
        <div class="card-header">
          <span>本月概览</span>
          <el-tag size="small" type="info">{{ currentMonth }}</el-tag>
        </div>
      </template>
      
      <div class="overview-grid">
        <div class="overview-item">
          <span class="overview-label">入库</span>
          <span class="overview-value">{{ monthlyImportCurrent.count }} 张</span>
          <span class="overview-sub">¥{{ monthlyImportCurrent.totalCost.toFixed(0) }}</span>
        </div>
        <div class="overview-divider"></div>
        <div class="overview-item">
          <span class="overview-label">销售</span>
          <span class="overview-value">{{ monthlyReportCurrent.count }} 张</span>
          <span class="overview-sub">¥{{ monthlyReportCurrent.rev.toFixed(0) }}</span>
        </div>
        <div class="overview-divider"></div>
        <div class="overview-item">
          <span class="overview-label">利润</span>
          <span class="overview-value" :class="{ 'positive': monthlyReportCurrent.profit > 0 }">
            ¥{{ monthlyReportCurrent.profit.toFixed(0) }}
          </span>
          <span class="overview-sub">利润率 {{ profitRate }}%</span>
        </div>
      </div>
    </el-card>

    <!-- 库存建议 -->
    <el-card class="advice-card" :class="adviceType">
      <div class="advice-content">
        <el-icon size="20"><InfoFilled /></el-icon>
        <span>{{ inventoryAdvice }}</span>
      </div>
    </el-card>

    <!-- 销量趋势（与上月对比） -->
    <el-card class="chart-card">
      <template #header>
        <div class="card-header">
          <span>未来7天销量预测</span>
          <el-tag size="small" type="info">本月 vs 上月同期</el-tag>
        </div>
      </template>
      <div class="compare-chart">
        <div
          v-for="(item, index) in next7DaysComparison"
          :key="index"
          class="compare-bar-group"
        >
          <div class="compare-bars">
            <div
              class="chart-bar current"
              :style="{ height: item.currentPercent + '%' }"
            >
              <span class="bar-value" v-if="item.current > 0">{{ item.current }}</span>
            </div>
            <div
              class="chart-bar previous"
              :style="{ height: item.previousPercent + '%' }"
            >
              <span class="bar-value" v-if="item.previous > 0">{{ item.previous }}</span>
            </div>
          </div>
          <span class="bar-day" :class="{ 'is-today': item.isToday }">
            {{ item.day }}
            <span v-if="item.isToday" class="today-badge">今</span>
          </span>
        </div>
      </div>
      <div class="chart-legend">
        <div class="legend-item">
          <div class="legend-color current"></div>
          <span>本月</span>
        </div>
        <div class="legend-item">
          <div class="legend-color previous"></div>
          <span>上月同期</span>
        </div>
      </div>
    </el-card>

    <!-- 品类占比 -->
    <el-card class="sku-card">
      <template #header>
        <div class="card-header">
          <span>品类占比</span>
        </div>
      </template>
      <div class="sku-list">
        <div
          v-for="(value, type) in store.skuRevenue"
          :key="type"
          class="sku-item"
        >
          <span class="sku-name">{{ type }}</span>
          <div class="sku-bar">
            <div
              class="sku-progress"
              :style="{ width: (value / maxSkuRevenue * 100) + '%' }"
            ></div>
          </div>
          <span class="sku-value">¥{{ value.toFixed(0) }}</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Wallet, TrendCharts, Money, InfoFilled } from '@element-plus/icons-vue'
import { useKamiStore } from '@/stores/kami'

const store = useKamiStore()

const currentMonth = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月`
})

// 本月销售统计（简化版，直接使用 store 数据）
const monthlyReportCurrent = computed(() => {
  const now = new Date()
  const currentMonthSales = store.soldKami.filter(r => {
    if (!r.sold_at) return false
    const soldDate = new Date(r.sold_at)
    return soldDate.getMonth() === now.getMonth() && soldDate.getFullYear() === now.getFullYear()
  })
  
  return {
    count: currentMonthSales.length,
    rev: currentMonthSales.reduce((sum, r) => sum + Number(r.price || 0), 0),
    profit: currentMonthSales.reduce((sum, r) => sum + (Number(r.price || 0) - Number(r.cost || 0)), 0),
  }
})

// 本月入库统计
const monthlyImportCurrent = computed(() => {
  const now = new Date()
  const currentMonthImports = store.records.filter(r => {
    if (!r.created_at) return false
    const createdDate = new Date(r.created_at)
    return createdDate.getMonth() === now.getMonth() && createdDate.getFullYear() === now.getFullYear()
  })
  
  return {
    count: currentMonthImports.length,
    totalCost: currentMonthImports.reduce((sum, r) => sum + Number(r.cost || 0), 0),
  }
})

const profitRate = computed(() => {
  if (monthlyReportCurrent.value.rev === 0) return 0
  return ((monthlyReportCurrent.value.profit / monthlyReportCurrent.value.rev) * 100).toFixed(1)
})

// 库存建议
const inventoryAdvice = computed(() => {
  const stock = store.stockKami.length
  const sold = monthlyReportCurrent.value.count
  
  if (sold === 0) {
    return stock > 0 ? '本月暂无销售，库存充足' : '本月暂无销售，库存为空'
  }
  
  if (stock < sold * 0.5) {
    return '库存紧张，建议尽快补货'
  } else if (stock < sold) {
    return '库存偏低，关注补货时机'
  } else if (stock < sold * 2) {
    return '库存充足，销售正常'
  } else {
    return '库存积压，建议控制进货'
  }
})

const adviceType = computed(() => {
  const stock = store.stockKami.length
  const sold = monthlyReportCurrent.value.count
  
  if (sold === 0) return 'info'
  if (stock < sold * 0.5) return 'error'
  if (stock < sold) return 'warning'
  if (stock < sold * 2) return 'success'
  return 'info'
})

// 未来7天销量对比（今天+未来6天 vs 上月同期）
const next7DaysComparison = computed(() => {
  const days = ['日', '一', '二', '三', '四', '五', '六']
  const result = []
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  // 计算上月的同期日期（往前推30天左右）
  const lastMonthOffset = 30 * 24 * 60 * 60 * 1000

  // 显示今天及未来6天（共7天）
  for (let i = 0; i <= 6; i++) {
    const currentDate = new Date(now.getTime() + i * 86400000)
    const previousDate = new Date(currentDate.getTime() - lastMonthOffset)
    const isToday = currentDate.toDateString() === today.toDateString()

    // 本月销量（今天及未来）
    const currentSales = store.soldKami.filter(r => {
      if (!r.sold_at) return false
      const soldDate = new Date(r.sold_at)
      return soldDate.toDateString() === currentDate.toDateString()
    }).length

    // 上月同期销量
    const previousSales = store.soldKami.filter(r => {
      if (!r.sold_at) return false
      const soldDate = new Date(r.sold_at)
      return soldDate.toDateString() === previousDate.toDateString()
    }).length

    result.push({
      day: `${currentDate.getMonth() + 1}/${currentDate.getDate()}`,
      weekday: days[currentDate.getDay()],
      isToday,
      current: currentSales,
      previous: previousSales,
      currentPercent: 0,
      previousPercent: 0
    })
  }

  // 计算百分比（基于最大值）
  const maxCount = Math.max(...result.map(r => Math.max(r.current, r.previous)), 1)
  result.forEach(r => {
    r.currentPercent = Math.max((r.current / maxCount) * 70, r.current > 0 ? 8 : 4)
    r.previousPercent = Math.max((r.previous / maxCount) * 70, r.previous > 0 ? 8 : 4)
  })

  return result
})

const maxSkuRevenue = computed(() => {
  const values = Object.values(store.skuRevenue)
  return Math.max(...values, 1)
})
</script>

<style scoped>
.dashboard {
  padding: 16px;
  max-width: 600px;
  margin: 0 auto;
  padding-bottom: 80px;
}

/* 核心指标 */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.metric-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.metric-card.primary {
  background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
  color: #fff;
}

.metric-card.success {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  color: #fff;
}

.metric-card.warning {
  background: linear-gradient(135deg, #e6a23c 0%, #ebb563 100%);
  color: #fff;
}

.metric-icon {
  opacity: 0.9;
}

.metric-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.metric-label {
  font-size: 12px;
  opacity: 0.9;
}

.metric-value {
  font-size: 18px;
  font-weight: bold;
}

/* 本月概览 */
.overview-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.overview-grid {
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 8px 0;
}

.overview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  flex: 1;
}

.overview-label {
  font-size: 12px;
  color: #909399;
}

.overview-value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.overview-value.positive {
  color: #67c23a;
}

.overview-sub {
  font-size: 11px;
  color: #909399;
}

.overview-divider {
  width: 1px;
  height: 40px;
  background: #e4e7ed;
}

/* 库存建议 */
.advice-card {
  margin-bottom: 16px;
}

.advice-card :deep(.el-card__body) {
  padding: 12px 16px;
}

.advice-content {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.advice-card.success {
  background: #f0f9eb;
  border-color: #b3e19d;
}

.advice-card.warning {
  background: #fdf6ec;
  border-color: #f3d19e;
}

.advice-card.error {
  background: #fef0f0;
  border-color: #fab6b6;
}

.advice-card.info {
  background: #f4f4f5;
  border-color: #d3d4d6;
}

/* 对比图表 */
.chart-card {
  margin-bottom: 16px;
}

.compare-chart {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  height: 140px;
  padding: 20px 0 30px;
}

.compare-bar-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.compare-bars {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 100px;
}

.chart-bar {
  width: 16px;
  border-radius: 3px 3px 0 0;
  position: relative;
  min-height: 4px;
  transition: height 0.3s;
}

.chart-bar.current {
  background: linear-gradient(180deg, #409eff 0%, #66b1ff 100%);
}

.chart-bar.previous {
  background: linear-gradient(180deg, #909399 0%, #c0c4cc 100%);
}

.bar-value {
  position: absolute;
  top: -18px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  font-weight: bold;
  color: #409eff;
  white-space: nowrap;
}

.chart-bar.previous .bar-value {
  color: #909399;
}

.bar-day {
  font-size: 12px;
  color: #909399;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.bar-day.is-today {
  color: #409eff;
  font-weight: bold;
}

.today-badge {
  font-size: 10px;
  background: #409eff;
  color: #fff;
  padding: 1px 4px;
  border-radius: 3px;
}

.chart-legend {
  display: flex;
  justify-content: center;
  gap: 24px;
  padding-top: 8px;
  border-top: 1px solid #e4e7ed;
  margin-top: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #606266;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.legend-color.current {
  background: linear-gradient(180deg, #409eff 0%, #66b1ff 100%);
}

.legend-color.previous {
  background: linear-gradient(180deg, #909399 0%, #c0c4cc 100%);
}

/* 品类占比 */
.sku-card {
  margin-bottom: 16px;
}

.sku-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sku-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sku-name {
  width: 80px;
  font-size: 14px;
  color: #606266;
  flex-shrink: 0;
}

.sku-bar {
  flex: 1;
  height: 8px;
  background: #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}

.sku-progress {
  height: 100%;
  background: linear-gradient(90deg, #67c23a 0%, #85ce61 100%);
  border-radius: 4px;
  transition: width 0.3s;
}

.sku-value {
  width: 70px;
  text-align: right;
  font-size: 13px;
  color: #606266;
  flex-shrink: 0;
}

/* PC端适配 */
@media (min-width: 992px) {
  .dashboard {
    max-width: none;
    padding: 24px;
  }

  .metrics-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .metric-value {
    font-size: 24px;
  }

  .overview-grid {
    gap: 24px;
  }

  .compare-chart {
    height: 180px;
  }

  .compare-bars {
    height: 120px;
  }

  .sku-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}
</style>
