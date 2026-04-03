import { createClient } from '@supabase/supabase-js'
import type { KamiRecord, DirectSaleRecord } from '@/types/kami'

const SUPABASE_URL = 'https://yfckxwclusmjjzjusvcc.supabase.co'
const SUPABASE_KEY = 'sb_publishable_iYLw1UmSLW5rAzyYJ4Sb9Q_u3CJE7ug'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

export async function fetchAllKami(): Promise<KamiRecord[]> {
  const { data, error } = await supabase
    .from('kami_db')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('获取数据失败:', error)
    throw error
  }

  return (data || []) as KamiRecord[]
}

export async function importKamiBatch(
  codes: string[],
  type: string,
  cost: number,
  price: number,
): Promise<number> {
  const records = codes.map((code) => ({
    code,
    type,
    cost,
    price,
    status: 0,
  }))

  const { error } = await supabase.from('kami_db').insert(records)

  if (error) {
    console.error('导入失败:', error)
    throw error
  }

  return codes.length
}

export async function sellKamiBatch(ids: string[], price: number): Promise<void> {
  const { error } = await supabase
    .from('kami_db')
    .update({
      status: 1,
      price,
      sold_at: new Date().toISOString(),
    })
    .in('id', ids)

  if (error) {
    console.error('核销失败:', error)
    throw error
  }
}

// 撤回入库 - 将已售卡密重新变为库存
export async function restoreKamiToStock(id: string): Promise<void> {
  const { error } = await supabase
    .from('kami_db')
    .update({
      status: 0,
      price: null,
      sold_at: null,
    })
    .eq('id', id)

  if (error) {
    console.error('撤回入库失败:', error)
    throw error
  }
}

export async function deleteKami(id: string): Promise<void> {
  const { error } = await supabase.from('kami_db').delete().eq('id', id)

  if (error) {
    console.error('删除失败:', error)
    throw error
  }
}

// 直接销售记录（不经过库存）
// 使用 code 字段前缀标记直接销售，避免需要 is_direct_sale 字段
export async function addDirectSale(record: DirectSaleRecord): Promise<void> {
  const { error } = await supabase.from('kami_db').insert({
    code: `[DIRECT]${record.code}`,
    type: record.type,
    cost: record.cost,
    price: record.price,
    status: 1, // 直接标记为已售
    sold_at: record.sold_at,
  })

  if (error) {
    console.error('添加直接销售记录失败:', error)
    throw error
  }
}

export async function fetchDirectSales(): Promise<KamiRecord[]> {
  const { data, error } = await supabase
    .from('kami_db')
    .select('*')
    .like('code', '[DIRECT]%')
    .order('sold_at', { ascending: false })

  if (error) {
    console.error('获取直接销售记录失败:', error)
    throw error
  }

  return (data || []) as KamiRecord[]
}
