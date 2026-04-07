<template>
  <div class="profit-report">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>成本利润分析</h2>
      <el-tag type="primary" size="large">{{ currentMonth }}</el-tag>
    </div>

    <!-- 核心指标卡片 -->
    <div class="metrics-grid">
      <div class="metric-card primary">
        <div class="metric-icon">
          <el-icon size="28"><Money /></el-icon>
        </div>
        <div class="metric-content">
          <span class="metric-label">本月利润</span>
          <span class="metric-value">¥{{ formatNumber(reportData.summary.total_profit) }}</span>
          <span class="metric-sub">利润率 {{ reportData.summary.profit_rate }}%</span>
        </div>
      </div>

      <div class="metric-card success">
        <div class="metric-icon">
          <el-icon size="28"><TrendCharts /></el-icon>
        </div>
        <div class="metric-content">
          <span class="metric-label">本月营收</span>
          <span class="metric-value">¥{{ formatNumber(reportData.summary.total_revenue) }}</span>
          <span class="metric-sub">售出 {{ reportData.summary.total_sold }} 张</span>
        </div>
      </div>

      <div class="metric-card warning">
        <div class="metric-icon">
          <el-icon size="28"><Wallet /></el-icon>
        </div>
        <div class="metric-content">
          <span class="metric-label">本月成本</span>
          <span class="metric-value">¥{{ formatNumber(reportData.summary.total_cost) }}</span>
          <span class="metric-sub">平均 ¥{{ averageCost }}/张</span>
        </div>
      </div>
    </div>

    <!-- 上月对比 -->
    <el-card class="comparison-card" v-if="monthlyComparison">
      <template #header>
        <div class="card-header">
          <span>上月 vs 本月</span>
        </div>
      </template>
      <div class="comparison-grid">
        <div class="comparison-item">
          <span class="label">销量</span>
          <div class="value-row">
            <span class="current">{{ monthlyComparison.current.count }} 张</span>
            <el-tag :type="salesChange >= 0 ? 'success' : 'danger'" size="small">
              {{ salesChange >= 0 ? '+' : '' }}{{ salesChange }}%
            </el-tag>
          </div>
          <span class="last">上月: {{ monthlyComparison.last.count }} 张</span>
        </div>
        <div class="divider"></div>
        <div class="comparison-item">
          <span class="label">利润</span>
          <div class="value-row">
            <span class="current">¥{{ formatNumber(monthlyComparison.current.profit) }}</span>
            <el-tag :type="profitChange >= 0 ? 'success' : 'danger'" size="small">
              {{ profitChange >= 0 ? '+' : '' }}{{ profitChange }}%
            </el-tag>
          </div>
          <span class="last">上月: ¥{{ formatNumber(monthlyComparison.last.profit) }}</span>
        </div>
        <div class="divider"></div>
        <div class="comparison-item">
          <span class="label">营收</span>
          <div class="value-row">
            <span class="current">¥{{ formatNumber(monthlyComparison.current.revenue) }}</span>
            <el-tag :type="revenueChange >= 0 ? 'success' : 'danger'" size="small">
              {{ revenueChange >= 0 ? '+' : '' }}{{ revenueChange }}%
            </el-tag>
          </div>
          <span class="last">上月: ¥{{ formatNumber(monthlyComparison.last.revenue) }}</span>
        </div>
      </div>
    </el-card>

    <!-- 本月每日趋势 -->
    <el-card class="chart-card">
      <template #header>
        <div class="card-header">
          <span>本月每日{{ chartType === 'count' ? '销量' : chartType === 'revenue' ? '营收' : '利润' }}对比</span>
          <div class="header-right">
            <div class="chart-legend">
              <span class="legend-item current">■ 本月</span>
              <span class="legend-item last">■ 上月</span>
              <span class="legend-item forecast">■ 预测</span>
            </div>
            <el-radio-group v-model="chartType" size="small">
              <el-radio-button label="profit">利润</el-radio-button>
              <el-radio-button label="revenue">营收</el-radio-button>
              <el-radio-button label="count">销量</el-radio-button>
            </el-radio-group>
          </div>
        </div>
      </template>
      <div class="trend-chart">
        <div
          v-for="(item, index) in chartData"
          :key="index"
          class="chart-bar-item"
          :class="{ 'is-today': item.isToday, 'is-forecast': item.isForecast }"
        >
          <div class="bar-wrapper">
            <div
              v-if="!item.isForecast && item.lastValue > 0"
              class="chart-bar last-month"
              :style="{ height: (item.lastValue || 0) / maxChartValue * 100 + '%' }"
            >
              <span class="bar-value last-value">{{ formatShortNumber(item.lastValue || 0) }}</span>
            </div>
            <div
              class="chart-bar current"
              :style="{ height: (item.currentValue || 0) / maxChartValue * 100 + '%' }"
            >
              <span class="bar-value" v-if="(item.currentValue || 0) / maxChartValue > 0.05">
                {{ formatShortNumber(item.currentValue || 0) }}
              </span>
            </div>
            <div
              v-if="item.isForecast && item.forecastValue > 0"
              class="chart-bar forecast"
              :style="{ height: (item.forecastValue || 0) / maxChartValue * 100 + '%' }"
            >
              <span class="bar-value forecast-value">{{ formatShortNumber(item.forecastValue || 0) }}</span>
            </div>
          </div>
          <span class="bar-label">
            {{ item.label }}
            <span v-if="item.isToday" class="today-tag">今</span>
            <span v-if="item.isForecast" class="forecast-tag">预</span>
          </span>
        </div>
      </div>
    </el-card>

    <!-- 品类利润分析 -->
    <el-card class="type-card">
      <template #header>
        <div class="card-header">
          <span>品类利润分析</span>
        </div>
      </template>
      <div class="type-list">
        <div
          v-for="item in reportData.byType"
          :key="item.type"
          class="type-item"
        >
          <div class="type-header">
            <span class="type-name">{{ item.type }}</span>
            <span class="type-profit" :class="{ 'positive': parseFloat(item.profit) > 0 }">
              ¥{{ formatNumber(item.profit) }}
            </span>
          </div>
          <div class="type-bar">
            <div
              class="type-progress"
              :style="{ width: (parseFloat(item.profit) / maxTypeProfit * 100) + '%' }"
            ></div>
          </div>
          <div class="type-stats">
            <span>售出 {{ item.count }} 张</span>
            <span>利润率 {{ item.profit_rate }}%</span>
            <span>营收 ¥{{ formatNumber(item.revenue) }}</span>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 库存成本 -->
    <el-card class="inventory-card">
      <template #header>
        <div class="card-header">
          <span>库存成本分析</span>
          <span class="header-value">
            总成本 ¥{{ formatNumber(reportData.inventory.totalCost) }}
          </span>
        </div>
      </template>
      <div class="inventory-list">
        <div
          v-for="item in reportData.inventory.byType"
          :key="item.type"
          class="inventory-item"
        >
          <span class="inventory-name">{{ item.type }}</span>
          <div class="inventory-bar">
            <div
              class="inventory-progress"
              :style="{ width: (parseFloat(item.stock_cost) / reportData.inventory.totalCost * 100) + '%' }"
            ></div>
          </div>
          <div class="inventory-stats">
            <span>{{ item.type_count }} 张</span>
            <span>¥{{ formatNumber(item.stock_cost) }}</span>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Money, TrendCharts, Wallet } from '@element-plus/icons-vue'
import { getProfitReport, getMonthlyComparison, type ProfitReport, type MonthlyComparison } from '@/config/api'

const chartType = ref<'profit' | 'revenue' | 'count'>('profit')
const loading = ref(false)

const currentMonth = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月`
})

interface DailyData {
  date: string
  count: string
  cost: string
  revenue: string
  profit: string
}

interface ChartItem {
  label: string
  currentValue: number
  lastValue: number
  forecastValue: number
  isToday: boolean
  isForecast: boolean
}

const reportData = ref<ProfitReport & { lastMonthDaily: DailyData[] }>({
  summary: {
    total_sold: '0',
    total_cost: '0',
    total_revenue: '0',
    total_profit: '0',
    profit_rate: '0'
  },
  daily: [],
  lastMonthDaily: [],
  byType: [],
  inventory: {
    totalCount: 0,
    totalCost: 0,
    byType: []
  }
})

const monthlyComparison = ref<MonthlyComparison | null>(null)

const averageCost = computed(() => {
  const sold = parseInt(reportData.value.summary.total_sold) || 1
  const cost = parseFloat(reportData.value.summary.total_cost) || 0
  return (cost / sold).toFixed(2)
})

const salesChange = computed(() => {
  if (!monthlyComparison.value) return 0
  const current = parseInt(monthlyComparison.value.current.count) || 0
  const last = parseInt(monthlyComparison.value.last.count) || 1
  return Math.round(((current - last) / last) * 100)
})

const profitChange = computed(() => {
  if (!monthlyComparison.value) return 0
  const current = parseFloat(monthlyComparison.value.current.profit) || 0
  const last = parseFloat(monthlyComparison.value.last.profit) || 1
  return Math.round(((current - last) / last) * 100)
})

const revenueChange = computed(() => {
  if (!monthlyComparison.value) return 0
  const current = parseFloat(monthlyComparison.value.current.revenue) || 0
  const last = parseFloat(monthlyComparison.value.last.revenue) || 1
  return Math.round(((current - last) / last) * 100)
})

const maxChartValue = computed(() => {
  const values = chartData.value.flatMap(d => [d.currentValue, d.lastValue, d.forecastValue])
  return Math.max(...values, 1)
})

const chartData = computed(() => {
  const result: ChartItem[] = []
  const now = new Date()
  const today = now.getDate()

  const currentMonthData = reportData.value.daily || []
  const lastMonthData = reportData.value.lastMonthDaily || []

  const lastMonthMap = new Map<string, number>()
  lastMonthData.forEach(d => {
    const day = new Date(d.date).getDate()
    let value = 0
    if (chartType.value === 'profit') value = parseFloat(d.profit)
    else if (chartType.value === 'revenue') value = parseFloat(d.revenue)
    else value = parseInt(d.count)
    lastMonthMap.set(String(day), value)
  })

  const currentMonthMap = new Map<string, number>()
  currentMonthData.forEach(d => {
    const day = new Date(d.date).getDate()
    let value = 0
    if (chartType.value === 'profit') value = parseFloat(d.profit)
    else if (chartType.value === 'revenue') value = parseFloat(d.revenue)
    else value = parseInt(d.count)
    currentMonthMap.set(String(day), value)
  })

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  let totalCurrent = 0
  let totalLast = 0
  let count = 0

  for (let day = 1; day <= today; day++) {
    const currentVal = currentMonthMap.get(String(day)) || 0
    const lastVal = lastMonthMap.get(String(day)) || 0
    totalCurrent += currentVal
    totalLast += lastVal
    if (currentVal > 0 || lastVal > 0) count++
  }

  const avgDaily = count > 0 ? totalCurrent / count : 0

  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = day === today
    const isFuture = day > today

    let currentVal = currentMonthMap.get(String(day)) || 0
    let lastVal = lastMonthMap.get(String(day)) || 0

    let forecastVal = 0
    if (isFuture) {
      forecastVal = lastMonthMap.get(String(day)) || Math.round(avgDaily)
    }

    result.push({
      label: `${now.getMonth() + 1}/${day}`,
      currentValue: currentVal,
      lastValue: lastVal,
      forecastValue: forecastVal,
      isToday,
      isForecast: isFuture
    })
  }

  return result
})

const maxTypeProfit = computed(() => {
  const profits = reportData.value.byType.map(t => parseFloat(t.profit))
  return Math.max(...profits, 1)
})

function formatNumber(val: string | number): string {
  const num = typeof val === 'string' ? parseFloat(val) : val
  return num.toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}

function formatShortNumber(val: number): string {
  if (val >= 1000) {
    return (val / 1000).toFixed(1) + 'k'
  }
  return val.toString()
}

async function loadData() {
  loading.value = true
  try {
    const [report, comparison] = await Promise.all([
      getProfitReport('current_month'),
      getMonthlyComparison()
    ])
    reportData.value = report
    monthlyComparison.value = comparison
  } catch (error) {
    ElMessage.error('加载报表数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.profit-report {
  padding: 16px;
  max-width: 800px;
  margin: 0 auto;
  padding-bottom: 80px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  color: #303133;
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
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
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
  flex: 1;
}

.metric-label {
  font-size: 12px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.metric-value {
  font-size: 20px;
  font-weight: bold;
}

.metric-sub {
  font-size: 11px;
  opacity: 0.8;
  margin-top: 2px;
}

/* 月度对比 */
.comparison-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.header-value {
  font-size: 14px;
  color: #909399;
  font-weight: normal;
}

.comparison-grid {
  display: flex;
  justify-content: space-around;
  align-items: center;
}

.comparison-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex: 1;
}

.comparison-item .label {
  font-size: 12px;
  color: #909399;
}

.comparison-item .value-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.comparison-item .current {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.comparison-item .last {
  font-size: 12px;
  color: #909399;
}

.divider {
  width: 1px;
  height: 40px;
  background: #e4e7ed;
}

/* 趋势图 */
.chart-card {
  margin-bottom: 16px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.chart-legend {
  display: flex;
  gap: 12px;
  font-size: 12px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.legend-item.current {
  color: #409eff;
}

.legend-item.last {
  color: #909399;
}

.legend-item.forecast {
  color: #e6a23c;
}

.trend-chart {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  height: 200px;
  padding: 20px 0 30px;
}

.chart-bar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 20px;
}

.chart-bar-item.is-forecast {
  opacity: 0.7;
}

.bar-wrapper {
  height: 120px;
  display: flex;
  align-items: flex-end;
  gap: 3px;
  position: relative;
}

.chart-bar {
  width: 12px;
  border-radius: 3px 3px 0 0;
  position: relative;
  min-height: 4px;
  transition: height 0.3s;
}

.chart-bar.current {
  background: linear-gradient(180deg, #409eff 0%, #66b1ff 100%);
}

.chart-bar.last-month {
  background: linear-gradient(180deg, #909399 0%, #c0c4cc 100%);
}

.chart-bar.forecast {
  background: linear-gradient(180deg, #e6a23c 0%, #ebb563 100%);
  border: 1px dashed #e6a23c;
}

.chart-bar.current .bar-value,
.chart-bar.last-month .bar-value,
.chart-bar.forecast .bar-value {
  position: absolute;
  top: -18px;
  font-size: 10px;
  font-weight: bold;
  color: #606266;
  white-space: nowrap;
}

.chart-bar.current .bar-value {
  left: 50%;
  transform: translateX(-50%);
}

.chart-bar.last-month .bar-value {
  right: 50%;
  transform: translateX(50%);
}

.chart-bar.forecast .bar-value {
  left: 50%;
  transform: translateX(-50%);
  color: #e6a23c;
}

.bar-label {
  font-size: 11px;
  color: #909399;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.bar-label .today-tag {
  font-size: 9px;
  background: #409eff;
  color: #fff;
  padding: 1px 3px;
  border-radius: 2px;
}

.bar-label .forecast-tag {
  font-size: 9px;
  background: #e6a23c;
  color: #fff;
  padding: 1px 3px;
  border-radius: 2px;
}

/* 品类分析 */
.type-card {
  margin-bottom: 16px;
}

.type-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.type-item {
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
}

.type-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.type-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.type-profit {
  font-size: 16px;
  font-weight: bold;
  color: #f56c6c;
}

.type-profit.positive {
  color: #67c23a;
}

.type-bar {
  height: 8px;
  background: #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}

.type-progress {
  height: 100%;
  background: linear-gradient(90deg, #67c23a 0%, #85ce61 100%);
  border-radius: 4px;
  transition: width 0.3s;
}

.type-stats {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #909399;
}

/* 库存成本 */
.inventory-card {
  margin-bottom: 16px;
}

.inventory-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.inventory-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.inventory-name {
  width: 80px;
  font-size: 14px;
  color: #606266;
  flex-shrink: 0;
}

.inventory-bar {
  flex: 1;
  height: 8px;
  background: #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}

.inventory-progress {
  height: 100%;
  background: linear-gradient(90deg, #e6a23c 0%, #ebb563 100%);
  border-radius: 4px;
  transition: width 0.3s;
}

.inventory-stats {
  width: 120px;
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #909399;
  flex-shrink: 0;
}

/* PC端适配 */
@media (min-width: 992px) {
  .profit-report {
    padding: 24px;
    max-width: none;
  }

  .metrics-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .metric-value {
    font-size: 24px;
  }

  .comparison-grid {
    gap: 24px;
  }

  .comparison-item .current {
    font-size: 22px;
  }

  .type-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }

  .inventory-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .trend-chart {
    height: 220px;
  }

  .bar-wrapper {
    height: 140px;
  }
}
</style>
