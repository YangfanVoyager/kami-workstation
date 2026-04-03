import { computed } from 'vue'
import type { SalesMetrics } from '@/types/kami'
import { useKamiStore } from '@/stores/kami'

export function useReport() {
  const store = useKamiStore()

  // 时间边界计算
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000)
  const endOfYesterday = new Date(startOfToday.getTime() - 1)

  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay()
  const startOfThisWeek = new Date(startOfToday.getTime() - (dayOfWeek - 1) * 86400000)
  const startOfLastWeek = new Date(startOfThisWeek.getTime() - 7 * 86400000)
  const endOfLastWeek = new Date(startOfThisWeek.getTime() - 1)

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const endOfLastMonth = new Date(startOfThisMonth.getTime() - 1)

  // ========== 销售统计（按 sold_at 出库时间）==========
  // 日报数据
  const dailyReport = computed(() => {
    const today = store.getSalesByDateRange(startOfToday, now)
    const yesterday = store.getSalesByDateRange(startOfYesterday, endOfYesterday)
    return {
      current: store.calculateMetrics(today),
      previous: store.calculateMetrics(yesterday),
    }
  })

  // 周报数据
  const weeklyReport = computed(() => {
    const thisWeek = store.getSalesByDateRange(startOfThisWeek, now)
    const lastWeek = store.getSalesByDateRange(startOfLastWeek, endOfLastWeek)
    return {
      current: store.calculateMetrics(thisWeek),
      previous: store.calculateMetrics(lastWeek),
    }
  })

  // 月报数据（销售）
  const monthlyReport = computed(() => {
    const thisMonth = store.getSalesByDateRange(startOfThisMonth, now)
    const lastMonth = store.getSalesByDateRange(startOfLastMonth, endOfLastMonth)
    return {
      current: store.calculateMetrics(thisMonth),
      previous: store.calculateMetrics(lastMonth),
    }
  })

  // ========== 入库统计（按 created_at 入库时间）==========
  // 本月入库
  const monthlyImport = computed(() => {
    const thisMonth = store.getImportsByDateRange(startOfThisMonth, now)
    const lastMonth = store.getImportsByDateRange(startOfLastMonth, endOfLastMonth)
    return {
      current: store.calculateImportMetrics(thisMonth),
      previous: store.calculateImportMetrics(lastMonth),
    }
  })

  // 计算趋势
  function getTrend(current: number, previous: number): { value: number; direction: 'up' | 'down' | 'flat' } {
    if (previous === 0) {
      return current > 0 ? { value: 100, direction: 'up' } : { value: 0, direction: 'flat' }
    }
    const diff = ((current - previous) / previous) * 100
    if (diff > 0) return { value: diff, direction: 'up' }
    if (diff < 0) return { value: Math.abs(diff), direction: 'down' }
    return { value: 0, direction: 'flat' }
  }

  function formatTrend(metrics: { current: SalesMetrics; previous: SalesMetrics }) {
    return {
      count: getTrend(metrics.current.count, metrics.previous.count),
      rev: getTrend(metrics.current.rev, metrics.previous.rev),
      profit: getTrend(metrics.current.profit, metrics.previous.profit),
    }
  }

  function formatImportTrend(metrics: { current: { count: number; totalCost: number }; previous: { count: number; totalCost: number } }) {
    return {
      count: getTrend(metrics.current.count, metrics.previous.count),
      cost: getTrend(metrics.current.totalCost, metrics.previous.totalCost),
    }
  }

  return {
    dailyReport,
    weeklyReport,
    monthlyReport,
    monthlyImport,
    formatTrend,
    formatImportTrend,
    getTrend,
  }
}
