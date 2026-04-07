import express from 'express'
import cors from 'cors'
import { v4 as uuidv4 } from 'uuid'
import { pool, KamiRecord, DirectSaleRecord } from './db.js'
import { authMiddleware, canEdit, AuthRequest } from './auth.js'
import { logOperation, getClientIp } from './logs.js'
import authRoutes from './routes/auth.js'
import reportRoutes from './routes/reports.js'
import accountRoutes from './routes/accounts.js'
import financeRoutes from './routes/finance.js'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.use('/api', authRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/accounts', accountRoutes)
app.use('/api/finance', financeRoutes)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.get('/api/kami', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    // 排序规则：已售出的按 sold_at 倒序，库存的按 created_at 倒序
    const result = await pool.query<KamiRecord>(`
      SELECT * FROM kami_db
      ORDER BY
        CASE WHEN status = 1 THEN 0 ELSE 1 END,
        CASE WHEN status = 1 THEN sold_at ELSE created_at END DESC
    `)
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching kami:', error)
    res.status(500).json({ error: 'Failed to fetch data' })
  }
})

app.post('/api/kami/import', authMiddleware(), async (req: AuthRequest, res) => {
  const { codes, type, cost, price } = req.body

  if (!codes || !Array.isArray(codes) || codes.length === 0) {
    return res.status(400).json({ error: 'Invalid codes' })
  }

  if (!canEdit(req)) {
    return res.status(403).json({ error: '权限不足' })
  }

  try {
    const values = codes.map((code: string) => ({
      id: uuidv4(),
      code,
      type: type || '默认',
      status: 0,
      cost: cost || 0,
      price: price || 0,
      created_at: new Date().toISOString(),
      sold_at: null,
      user_id: req.user!.id,
    }))

    for (const record of values) {
      await pool.query(
        `INSERT INTO kami_db (id, code, type, status, cost, price, created_at, sold_at, user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          record.id,
          record.code,
          record.type,
          record.status,
          record.cost,
          record.price,
          record.created_at,
          record.sold_at,
          record.user_id,
        ],
      )
    }

    await logOperation({
      user_id: req.user!.id,
      username: req.user!.username,
      action: 'import',
      target_type: 'kami',
      details: { count: codes.length, type, cost, price },
      ip_address: getClientIp(req),
    })

    res.json({ success: true, count: codes.length })
  } catch (error) {
    console.error('Error importing kami:', error)
    res.status(500).json({ error: 'Failed to import' })
  }
})

app.post('/api/kami/sell', authMiddleware(), async (req: AuthRequest, res) => {
  const { ids, price } = req.body

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Invalid ids' })
  }

  if (!canEdit(req)) {
    return res.status(403).json({ error: '权限不足' })
  }

  try {
    const soldAt = new Date().toISOString()
    for (const id of ids) {
      await pool.query(`UPDATE kami_db SET status = 1, price = $1, sold_at = $2 WHERE id = $3`, [
        price,
        soldAt,
        id,
      ])
    }

    await logOperation({
      user_id: req.user!.id,
      username: req.user!.username,
      action: 'sell',
      target_type: 'kami',
      details: { count: ids.length, price },
      ip_address: getClientIp(req),
    })

    res.json({ success: true })
  } catch (error) {
    console.error('Error selling kami:', error)
    res.status(500).json({ error: 'Failed to sell' })
  }
})

app.post('/api/kami/restore', authMiddleware(), async (req: AuthRequest, res) => {
  const { id } = req.body

  if (!canEdit(req)) {
    return res.status(403).json({ error: '权限不足' })
  }

  try {
    await pool.query(`UPDATE kami_db SET status = 0, price = NULL, sold_at = NULL WHERE id = $1`, [
      id,
    ])

    await logOperation({
      user_id: req.user!.id,
      username: req.user!.username,
      action: 'restore',
      target_type: 'kami',
      target_id: id,
      ip_address: getClientIp(req),
    })

    res.json({ success: true })
  } catch (error) {
    console.error('Error restoring kami:', error)
    res.status(500).json({ error: 'Failed to restore' })
  }
})

app.delete('/api/kami/:id', authMiddleware(), async (req: AuthRequest, res) => {
  const { id } = req.params

  if (!canEdit(req)) {
    return res.status(403).json({ error: '权限不足' })
  }

  try {
    await pool.query('DELETE FROM kami_db WHERE id = $1', [id])

    await logOperation({
      user_id: req.user!.id,
      username: req.user!.username,
      action: 'delete',
      target_type: 'kami',
      target_id: id,
      ip_address: getClientIp(req),
    })

    res.json({ success: true })
  } catch (error) {
    console.error('Error deleting kami:', error)
    res.status(500).json({ error: 'Failed to delete' })
  }
})

app.post('/api/kami/direct-sale', authMiddleware(), async (req: AuthRequest, res) => {
  const record: DirectSaleRecord = req.body

  if (!record.code || !record.type) {
    return res.status(400).json({ error: 'Invalid record' })
  }

  if (!canEdit(req)) {
    return res.status(403).json({ error: '权限不足' })
  }

  try {
    await pool.query(
      `INSERT INTO kami_db (id, code, type, status, cost, price, created_at, sold_at, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        uuidv4(),
        `[DIRECT]${record.code}`,
        record.type,
        1,
        record.cost,
        record.price,
        record.sold_at || new Date().toISOString(),
        record.sold_at || new Date().toISOString(),
        req.user!.id,
      ],
    )

    await logOperation({
      user_id: req.user!.id,
      username: req.user!.username,
      action: 'sell',
      target_type: 'kami',
      details: { type: 'direct', code: record.code },
      ip_address: getClientIp(req),
    })

    res.json({ success: true })
  } catch (error) {
    console.error('Error adding direct sale:', error)
    res.status(500).json({ error: 'Failed to add direct sale' })
  }
})

app.listen(PORT, () => {
  console.log(`Kami API server running on port ${PORT}`)
})
