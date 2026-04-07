import { Router } from 'express'
import { pool } from '../db.js'
import { authMiddleware, AuthRequest } from '../auth.js'

const router = Router()

export interface FinanceRecord {
  id: string
  amount: number
  type: '收入' | '支出'
  region: string
  remark: string
  created_at: string
  updated_at: string
}

// 获取所有收支记录
router.get('/', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { type, region, startDate, endDate } = req.query

    let query = 'SELECT * FROM finance_records WHERE 1=1'
    const params: any[] = []
    let paramIndex = 1

    if (type) {
      query += ` AND type = $${paramIndex++}`
      params.push(type)
    }

    if (region) {
      query += ` AND region = $${paramIndex++}`
      params.push(region)
    }

    if (startDate) {
      query += ` AND created_at >= $${paramIndex++}`
      params.push(startDate)
    }

    if (endDate) {
      query += ` AND created_at <= $${paramIndex++}`
      params.push(endDate)
    }

    query += ' ORDER BY created_at DESC'

    const result = await pool.query<FinanceRecord>(query, params)
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching finance records:', error)
    res.status(500).json({ error: 'Failed to fetch finance records' })
  }
})

// 获取统计信息
router.get('/stats', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { region, startDate, endDate } = req.query

    let query = `
      SELECT
        COALESCE(SUM(CASE WHEN type = '收入' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = '支出' THEN amount ELSE 0 END), 0) as total_expense,
        COALESCE(SUM(CASE WHEN type = '收入' THEN amount ELSE -amount END), 0) as balance
      FROM finance_records
      WHERE 1=1
    `
    const params: any[] = []
    let paramIndex = 1

    if (region) {
      query += ` AND region = $${paramIndex++}`
      params.push(region)
    }

    if (startDate) {
      query += ` AND created_at >= $${paramIndex++}`
      params.push(startDate)
    }

    if (endDate) {
      query += ` AND created_at <= $${paramIndex++}`
      params.push(endDate)
    }

    const result = await pool.query(query, params)
    res.json(result.rows[0])
  } catch (error) {
    console.error('Error fetching finance stats:', error)
    res.status(500).json({ error: 'Failed to fetch finance stats' })
  }
})

// 创建收支记录
router.post('/', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { amount, type, region, remark } = req.body

    if (!amount || !type || !region) {
      return res.status(400).json({ error: '金额、类型和大区不能为空' })
    }

    const result = await pool.query<FinanceRecord>(`
      INSERT INTO finance_records (amount, type, region, remark)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [amount, type, region, remark || ''])

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error creating finance record:', error)
    res.status(500).json({ error: 'Failed to create finance record' })
  }
})

// 更新收支记录
router.put('/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { amount, type, region, remark } = req.body

    const result = await pool.query<FinanceRecord>(`
      UPDATE finance_records
      SET amount = $1, type = $2, region = $3, remark = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *
    `, [amount, type, region, remark, id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating finance record:', error)
    res.status(500).json({ error: 'Failed to update finance record' })
  }
})

// 删除收支记录
router.delete('/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params

    const result = await pool.query(`
      DELETE FROM finance_records WHERE id = $1
    `, [id])

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Record not found' })
    }

    res.json({ success: true })
  } catch (error) {
    console.error('Error deleting finance record:', error)
    res.status(500).json({ error: 'Failed to delete finance record' })
  }
})

export default router
