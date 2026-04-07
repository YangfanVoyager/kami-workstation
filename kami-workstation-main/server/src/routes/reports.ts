import { Router } from 'express'
import { pool } from '../db.js'
import { authMiddleware, AuthRequest } from '../auth.js'

const router = Router()

// 利润分析报表
router.get('/profit', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { range } = req.query

    let startDate: Date
    let endDate = new Date()
    let lastYear: number
    let lastMonth: number

    if (range === 'current_month') {
      // 本月1日到今天
      startDate = new Date()
      startDate.setDate(1)
      startDate.setHours(0, 0, 0, 0)
      // 计算上月同年
      lastMonth = startDate.getMonth() // 上月 (0-11)
      lastYear = startDate.getFullYear()
      if (lastMonth === 0) {
        lastMonth = 12
        lastYear -= 1
      }
    } else {
      // 默认或自定义范围（天数）
      const days = parseInt(range as string) || 30
      startDate = new Date()
      startDate.setDate(startDate.getDate() - days)
      lastMonth = startDate.getMonth()
      lastYear = startDate.getFullYear()
      if (lastMonth === 0) {
        lastMonth = 12
        lastYear -= 1
      }
    }

    // 1. 总体利润统计
    const totalStats = await pool.query(`
      SELECT
        COUNT(*) as total_sold,
        COALESCE(SUM(cost), 0) as total_cost,
        COALESCE(SUM(price), 0) as total_revenue,
        COALESCE(SUM(price - cost), 0) as total_profit,
        CASE
          WHEN SUM(price) > 0 THEN ROUND((SUM(price - cost) / SUM(price) * 100), 2)
          ELSE 0
        END as profit_rate
      FROM kami_db
      WHERE status = 1 AND sold_at >= $1 AND sold_at <= $2
    `, [startDate.toISOString(), endDate.toISOString()])

    // 2. 本月按日期统计（用于趋势图）
    const dailyStats = await pool.query(`
      SELECT
        DATE(sold_at) as date,
        COUNT(*) as count,
        COALESCE(SUM(cost), 0) as cost,
        COALESCE(SUM(price), 0) as revenue,
        COALESCE(SUM(price - cost), 0) as profit
      FROM kami_db
      WHERE status = 1 AND sold_at >= $1 AND sold_at <= $2
      GROUP BY DATE(sold_at)
      ORDER BY date ASC
    `, [startDate.toISOString(), endDate.toISOString()])

    // 3. 上月同日数据对比
    const lastMonthStats = await pool.query(`
      SELECT
        DATE(sold_at) as date,
        COUNT(*) as count,
        COALESCE(SUM(cost), 0) as cost,
        COALESCE(SUM(price), 0) as revenue,
        COALESCE(SUM(price - cost), 0) as profit
      FROM kami_db
      WHERE status = 1
        AND EXTRACT(MONTH FROM sold_at) = $1
        AND EXTRACT(YEAR FROM sold_at) = $2
      GROUP BY DATE(sold_at)
      ORDER BY date ASC
    `, [lastMonth, lastYear])

    // 4. 按品类统计
    const typeStats = await pool.query(`
      SELECT
        type,
        COUNT(*) as count,
        COALESCE(SUM(cost), 0) as cost,
        COALESCE(SUM(price), 0) as revenue,
        COALESCE(SUM(price - cost), 0) as profit,
        CASE
          WHEN SUM(price) > 0 THEN ROUND((SUM(price - cost) / SUM(price) * 100), 2)
          ELSE 0
        END as profit_rate
      FROM kami_db
      WHERE status = 1 AND sold_at >= $1 AND sold_at <= $2
      GROUP BY type
      ORDER BY profit DESC
    `, [startDate.toISOString(), endDate.toISOString()])

    // 5. 库存成本分析
    const inventoryStats = await pool.query(`
      SELECT
        COUNT(*) as stock_count,
        COALESCE(SUM(cost), 0) as stock_cost,
        type,
        COUNT(*) as type_count
      FROM kami_db
      WHERE status = 0
      GROUP BY type
    `)

    res.json({
      summary: totalStats.rows[0],
      daily: dailyStats.rows,
      lastMonthDaily: lastMonthStats.rows,
      byType: typeStats.rows,
      inventory: {
        totalCount: inventoryStats.rows.reduce((sum, r) => sum + parseInt(r.type_count), 0),
        totalCost: inventoryStats.rows.reduce((sum, r) => sum + parseFloat(r.stock_cost), 0),
        byType: inventoryStats.rows
      }
    })
  } catch (error) {
    console.error('Error generating profit report:', error)
    res.status(500).json({ error: 'Failed to generate report' })
  }
})

// 月度对比报表
router.get('/monthly-comparison', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()
    
    // 本月数据
    const currentMonthData = await pool.query(`
      SELECT 
        COUNT(*) as count,
        COALESCE(SUM(price - cost), 0) as profit,
        COALESCE(SUM(price), 0) as revenue
      FROM kami_db 
      WHERE status = 1 
        AND EXTRACT(MONTH FROM sold_at) = $1 
        AND EXTRACT(YEAR FROM sold_at) = $2
    `, [currentMonth + 1, currentYear])

    // 上月数据
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear
    
    const lastMonthData = await pool.query(`
      SELECT 
        COUNT(*) as count,
        COALESCE(SUM(price - cost), 0) as profit,
        COALESCE(SUM(price), 0) as revenue
      FROM kami_db 
      WHERE status = 1 
        AND EXTRACT(MONTH FROM sold_at) = $1 
        AND EXTRACT(YEAR FROM sold_at) = $2
    `, [lastMonth + 1, lastMonthYear])

    res.json({
      current: currentMonthData.rows[0],
      last: lastMonthData.rows[0]
    })
  } catch (error) {
    console.error('Error generating monthly comparison:', error)
    res.status(500).json({ error: 'Failed to generate report' })
  }
})

export default router
