export interface KamiRecord {
  id: string
  code: string
  type: string
  status: 0 | 1
  cost: number
  price: number
  created_at: string
  sold_at: string | null
  // 标记是否为直接销售（不经过库存）
  is_direct_sale?: boolean
}

export interface DirectSaleRecord {
  id?: string
  code: string
  type: string
  cost: number
  price: number
  sold_at: string
  note?: string
}

export interface SalesMetrics {
  count: number
  rev: number
  profit: number
}

export interface TrendResult {
  current: SalesMetrics
  previous: SalesMetrics
  diff: {
    count: number
    rev: number
    profit: number
  }
}

export interface ImportConfig {
  type: string
  cost: number
  price: number
}

export interface TakeConfig {
  count: number
  type: string
  price: number
}
