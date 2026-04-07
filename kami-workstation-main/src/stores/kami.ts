import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { KamiRecord, SalesMetrics, DirectSaleRecord } from '@/types/kami'
import {
  fetchAllKami,
  importKamiBatch,
  sellKamiBatch,
  deleteKami,
  addDirectSale,
  restoreKamiToStock,
} from '@/config/api'

export const useKamiStore = defineStore('kami', () => {
  // State
  const records = ref<KamiRecord[]>([])
  const loading = ref(false)
  const currentType = ref('骁龙副本')

  // Getters
  const availableKami = computed(() => {
    return records.value.filter((r) => r.type === currentType.value && r.status === 0)
  })

  const soldKami = computed(() => {
    return records.value.filter((r) => r.status === 1)
  })

  const stockKami = computed(() => {
    return records.value.filter((r) => r.status === 0)
  })

  const stockValue = computed(() => {
    return stockKami.value.reduce((sum, r) => sum + Number(r.cost || 0), 0)
  })

  const futureProfit = computed(() => {
    return stockKami.value.reduce((sum, r) => sum + (Number(r.price || 0) - Number(r.cost || 0)), 0)
  })

  const totalProfit = computed(() => {
    return soldKami.value.reduce((sum, r) => sum + (Number(r.price || 0) - Number(r.cost || 0)), 0)
  })

  const skuRevenue = computed(() => {
    const data: Record<string, number> = {}
    soldKami.value.forEach((r) => {
      if (!r.type) return
      if (!data[r.type]) data[r.type] = 0
      data[r.type] = (data[r.type] ?? 0) + Number(r.price || 0)
    })
    return data
  })

  // Actions
  async function loadData() {
    loading.value = true
    try {
      records.value = await fetchAllKami()
    } catch (error) {
      console.error('加载数据失败:', error)
      // 使用空数组，让页面可以正常显示
      records.value = []
    } finally {
      loading.value = false
    }
  }

  async function importBatch(codes: string[], type: string, cost: number, price: number) {
    const count = await importKamiBatch(codes, type, cost, price)
    await loadData()
    return count
  }

  async function sellBatch(ids: string[], price: number) {
    await sellKamiBatch(ids, price)
    await loadData()
  }

  async function remove(id: string) {
    await deleteKami(id)
    await loadData()
  }

  // 撤回入库 - 将已售卡密重新变为库存
  async function restoreToStock(id: string) {
    await restoreKamiToStock(id)
    await loadData()
  }

  // 直接销售（不经过库存）
  async function addDirectSaleRecord(record: DirectSaleRecord) {
    await addDirectSale(record)
    await loadData()
  }

  function setCurrentType(type: string) {
    currentType.value = type
  }

  // ========== 销售统计（按 sold_at 出库时间）==========
  function getSalesByDateRange(start: Date, end: Date): KamiRecord[] {
    return soldKami.value.filter((r) => {
      if (!r.sold_at) return false
      const soldDate = new Date(r.sold_at)
      return soldDate >= start && soldDate <= end
    })
  }

  // ========== 入库统计（按 created_at 入库时间）==========
  function getImportsByDateRange(start: Date, end: Date): KamiRecord[] {
    return records.value.filter((r) => {
      if (!r.created_at) return false
      const createdDate = new Date(r.created_at)
      return createdDate >= start && createdDate <= end
    })
  }

  function calculateMetrics(records: KamiRecord[]): SalesMetrics {
    return {
      count: records.length,
      rev: records.reduce((sum, r) => sum + Number(r.price || 0), 0),
      profit: records.reduce((sum, r) => sum + (Number(r.price || 0) - Number(r.cost || 0)), 0),
    }
  }

  // 计算入库成本
  function calculateImportMetrics(records: KamiRecord[]) {
    return {
      count: records.length,
      totalCost: records.reduce((sum, r) => sum + Number(r.cost || 0), 0),
    }
  }

  // ========== 每日销售数据（按出库时间）==========
  function getDailySalesData() {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    const daysInLastMonth = new Date(lastMonthYear, lastMonth + 1, 0).getDate()

    // 本月销售数据（按 sold_at）
    const currentMonthSales = soldKami.value.filter((r) => {
      if (!r.sold_at) return false
      const d = new Date(r.sold_at)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })

    // 上月销售数据（按 sold_at）
    const lastMonthSales = soldKami.value.filter((r) => {
      if (!r.sold_at) return false
      const d = new Date(r.sold_at)
      return d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear
    })

    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

    // 本月每日销量
    const currentData = days.map((d) => {
      return currentMonthSales.filter((s) => {
        if (!s.sold_at) return false
        return new Date(s.sold_at).getDate() === d
      }).length
    })

    // 上月每日销量（取相同天数）
    const lastData = days.map((d) => {
      if (d > daysInLastMonth) return 0
      return lastMonthSales.filter((s) => {
        if (!s.sold_at) return false
        return new Date(s.sold_at).getDate() === d
      }).length
    })

    return { days, currentData, lastData }
  }

  // ========== 每日入库数据（按入库时间）==========
  function getDailyImportData() {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    const daysInLastMonth = new Date(lastMonthYear, lastMonth + 1, 0).getDate()

    // 本月入库数据（按 created_at）
    const currentMonthImports = records.value.filter((r) => {
      if (!r.created_at) return false
      const d = new Date(r.created_at)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })

    // 上月入库数据（按 created_at）
    const lastMonthImports = records.value.filter((r) => {
      if (!r.created_at) return false
      const d = new Date(r.created_at)
      return d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear
    })

    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

    // 本月每日入库量
    const currentData = days.map((d) => {
      return currentMonthImports.filter((s) => {
        if (!s.created_at) return false
        return new Date(s.created_at).getDate() === d
      }).length
    })

    // 上月每日入库量（取相同天数）
    const lastData = days.map((d) => {
      if (d > daysInLastMonth) return 0
      return lastMonthImports.filter((s) => {
        if (!s.created_at) return false
        return new Date(s.created_at).getDate() === d
      }).length
    })

    return { days, currentData, lastData }
  }

  return {
    records,
    loading,
    currentType,
    availableKami,
    soldKami,
    stockKami,
    stockValue,
    futureProfit,
    totalProfit,
    skuRevenue,
    loadData,
    importBatch,
    sellBatch,
    remove,
    restoreToStock,
    addDirectSaleRecord,
    setCurrentType,
    getSalesByDateRange,
    getImportsByDateRange,
    calculateMetrics,
    calculateImportMetrics,
    getDailySalesData,
    getDailyImportData,
  }
})
