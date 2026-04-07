import type { KamiRecord } from '@/types/kami'

export function exportToCSV(records: KamiRecord[]) {
  if (records.length === 0) {
    throw new Error('暂无数据可导出')
  }

  const headers = ['卡密', '状态', '分类', '进货成本(元)', '成交单价(元)', '录入时间', '卖出时间']

  const rows = records.map((r) => [
    r.code,
    r.status === 1 ? '已售' : '库存',
    r.type,
    r.cost,
    r.price || 0,
    new Date(r.created_at).toLocaleString(),
    r.status === 1 && r.sold_at ? new Date(r.sold_at).toLocaleString() : '',
  ])

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(','))
    .join('\n')

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `对账单_${new Date().toLocaleDateString()}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch (e) {
      // Ignore clipboard error, try fallback
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  textarea.style.top = '-9999px'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()

  try {
    document.execCommand('copy')
  } finally {
    document.body.removeChild(textarea)
  }
}

export function extractCodes(text: string): string[] {
  const matches = text.match(/[A-Z0-9\-]{20,}/gi) || []
  return [...new Set(matches)] // 去重
}

// 计算多开卡的实际销量
// 规则：第3位数字 ÷ 2 = 实际张数
// YK2K... 双开卡 = 1张, YK4K... 四开卡 = 2张, YK6K... 六开卡 = 3张
export function calculateMultiCardCount(code: string): number {
  if (code.length < 3) return 1

  const thirdChar = code.charAt(2) // 第3位（索引2）
  const multiNum = parseInt(thirdChar, 10)

  // 如果是有效的偶数（2,4,6,8），计算实际张数
  if (!isNaN(multiNum) && multiNum >= 2 && multiNum % 2 === 0) {
    return multiNum / 2
  }

  return 1 // 默认1张
}

// 批量计算多开卡总销量
export function calculateTotalCount(codes: string[]): {
  total: number
  details: { code: string; count: number }[]
} {
  const details = codes.map((code) => ({
    code,
    count: calculateMultiCardCount(code),
  }))

  const total = details.reduce((sum, item) => sum + item.count, 0)

  return { total, details }
}
