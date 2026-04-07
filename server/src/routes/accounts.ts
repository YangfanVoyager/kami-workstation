import { Router } from 'express'
import { pool, GameAccount } from '../db.js'
import { authMiddleware, AuthRequest } from '../auth.js'
import multer from 'multer'
import * as XLSX from 'xlsx'
import * as csv from 'csv-parse/sync'

const router = Router()

// 配置 multer 内存存储
const upload = multer({ storage: multer.memoryStorage() })

router.get('/', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { source, faction, status, search } = req.query

    let query = 'SELECT * FROM game_accounts WHERE 1=1'
    const params: any[] = []
    let paramIndex = 1

    if (source) {
      query += ` AND source = $${paramIndex++}`
      params.push(source)
    }

    if (faction) {
      query += ` AND faction = $${paramIndex++}`
      params.push(faction)
    }

    if (status) {
      query += ` AND status = $${paramIndex++}`
      params.push(status)
    }

    if (search) {
      query += ` AND (role_name ILIKE $${paramIndex++} OR account ILIKE $${paramIndex++} OR borrower ILIKE $${paramIndex++})`
      const searchPattern = `%${search}%`
      params.push(searchPattern, searchPattern, searchPattern)
    }

    query += ' ORDER BY created_at DESC'

    const result = await pool.query<GameAccount>(query, params)
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching accounts:', error)
    res.status(500).json({ error: 'Failed to fetch accounts' })
  }
})

router.get('/stats', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = '库存') as stock,
        COUNT(*) FILTER (WHERE status = '借用中') as borrowed,
        COUNT(*) FILTER (WHERE status = '已售') as sold,
        COUNT(*) FILTER (WHERE status = '已归还') as returned,
        COALESCE(SUM(cost) FILTER (WHERE status = '库存'), 0) as total_cost,
        COUNT(*) FILTER (WHERE faction = '冰') as ice_count,
        COUNT(*) FILTER (WHERE faction = '玄') as dark_count,
        COUNT(*) FILTER (WHERE faction = '火') as fire_count,
        COUNT(*) FILTER (WHERE faction = '毒') as poison_count
      FROM game_accounts
    `)

    const sourceStats = await pool.query(`
      SELECT source, COUNT(*) as count FROM game_accounts GROUP BY source
    `)

    res.json({
      ...stats.rows[0],
      bySource: sourceStats.rows
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    res.status(500).json({ error: 'Failed to fetch stats' })
  }
})

router.post('/', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const {
      role_name, account, password, source, phone,
      faction, attribute, power, group_no, cost, unlock_date, record_date,
      status, borrower, borrow_date, poison_resistance, hp,
      region, server, role_number, super_password
    } = req.body

    const result = await pool.query<GameAccount>(`
      INSERT INTO game_accounts (
        role_name, account, password, source, phone,
        faction, attribute, power, group_no, cost, unlock_date, record_date,
        status, borrower, borrow_date, poison_resistance, hp,
        region, server, role_number, super_password
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
      RETURNING *
    `, [
      role_name || '', account || '', password || '', source || '',
      phone || '', faction || '', attribute || '', power || 0, group_no || '',
      cost || 0, unlock_date || '', record_date || '',
      status || '库存', borrower || '', borrow_date || '', poison_resistance || 0, hp || 0,
      region || '', server || '', role_number || 1, super_password || ''
    ])

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error creating account:', error)
    res.status(500).json({ error: 'Failed to create account' })
  }
})

router.put('/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const {
      role_name, account, password, source, phone,
      faction, attribute, power, group_no, cost, unlock_date, record_date,
      status, borrower, borrow_date, poison_resistance, hp,
      region, server, role_number, super_password
    } = req.body

    const result = await pool.query<GameAccount>(`
      UPDATE game_accounts SET
        role_name = $1, account = $2, password = $3, source = $4, phone = $5,
        faction = $6, attribute = $7, power = $8, group_no = $9, cost = $10, unlock_date = $11, record_date = $12,
        status = $13, borrower = $14, borrow_date = $15, poison_resistance = $16, hp = $17,
        region = $18, server = $19, role_number = $20, super_password = $21, updated_at = CURRENT_TIMESTAMP
      WHERE id = $22
      RETURNING *
    `, [
      role_name, account, password, source, phone,
      faction, attribute, power, group_no, cost, unlock_date, record_date,
      status, borrower, borrow_date, poison_resistance, hp,
      region, server, role_number, super_password, id
    ])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating account:', error)
    res.status(500).json({ error: 'Failed to update account' })
  }
})

router.delete('/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const result = await pool.query('DELETE FROM game_accounts WHERE id = $1 RETURNING id', [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' })
    }

    res.json({ success: true })
  } catch (error) {
    console.error('Error deleting account:', error)
    res.status(500).json({ error: 'Failed to delete account' })
  }
})

router.post('/borrow/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { borrower } = req.body

    if (!borrower) {
      return res.status(400).json({ error: 'Borrower name is required' })
    }

    const result = await pool.query<GameAccount>(`
      UPDATE game_accounts SET
        status = '借用中', borrower = $1, borrow_date = CURRENT_DATE::text, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `, [borrower, id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error borrowing account:', error)
    res.status(500).json({ error: 'Failed to borrow account' })
  }
})

router.post('/return/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params

    const result = await pool.query<GameAccount>(`
      UPDATE game_accounts SET
        status = '已归还', updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error returning account:', error)
    res.status(500).json({ error: 'Failed to return account' })
  }
})

router.post('/reset/:id', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params

    const result = await pool.query<GameAccount>(`
      UPDATE game_accounts SET
        status = '库存', borrower = '', borrow_date = '', updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error resetting account:', error)
    res.status(500).json({ error: 'Failed to reset account' })
  }
})

router.get('/group-stats', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(`
      SELECT
        group_no,
        COUNT(*) as count,
        ARRAY_AGG(
          json_build_object(
            'id', id,
            'role_name', role_name,
            'account', account,
            'password', password,
            'source', source,
            'phone', phone,
            'faction', faction,
            'attribute', attribute,
            'power', power,
            'group_no', group_no,
            'cost', cost,
            'unlock_date', unlock_date,
            'record_date', record_date,
            'status', status,
            'borrower', borrower,
            'borrow_date', borrow_date,
            'poison_resistance', poison_resistance,
            'hp', hp,
            'region', region,
            'server', server,
            'role_number', role_number,
            'super_password', super_password,
            'position', COALESCE(position, 0)
          ) ORDER BY COALESCE(position, 0)
        ) as accounts
      FROM game_accounts
      WHERE group_no IS NOT NULL AND group_no != ''
      GROUP BY group_no
      ORDER BY MIN(COALESCE(position, 0)) NULLS FIRST
    `)

    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching group stats:', error)
    res.status(500).json({ error: 'Failed to fetch group stats' })
  }
})

router.post('/update-positions', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const { positions, groupNo } = req.body as { positions: Array<{ id: string; position: number }>; groupNo?: string }

    if (!positions || !Array.isArray(positions)) {
      return res.status(400).json({ error: 'Invalid positions data' })
    }

    for (const item of positions) {
      if (groupNo) {
        await pool.query(
          'UPDATE game_accounts SET position = $1, group_no = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
          [item.position, groupNo, item.id]
        )
      } else {
        await pool.query(
          'UPDATE game_accounts SET position = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [item.position, item.id]
        )
      }
    }

    res.json({ success: true })
  } catch (error) {
    console.error('Error updating positions:', error)
    res.status(500).json({ error: 'Failed to update positions' })
  }
})

router.get('/unlock-queue', authMiddleware(), async (req: AuthRequest, res) => {
  try {
    const result = await pool.query<GameAccount>(`
      SELECT * FROM game_accounts
      WHERE unlock_date IS NOT NULL AND unlock_date != ''
        AND status = '库存'
      ORDER BY unlock_date
      LIMIT 10
    `)

    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching unlock queue:', error)
    res.status(500).json({ error: 'Failed to fetch unlock queue' })
  }
})

// 导入 Excel/CSV 文件
router.post('/import-excel', authMiddleware(), upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '未找到上传的文件' })
    }

    const file = req.file
    let data: any[] = []

    // 根据文件类型解析
    if (file.originalname.endsWith('.csv')) {
      // 解析 CSV
      const content = file.buffer.toString('utf-8')
      data = csv.parse(content, {
        columns: true,
        skip_empty_lines: true,
        bom: true
      })
    } else {
      // 解析 Excel
      const workbook = XLSX.read(file.buffer, { type: 'buffer' })
      const sheetName = workbook.SheetNames[0]
      const sheet = workbook.Sheets[sheetName]
      data = XLSX.utils.sheet_to_json(sheet)
    }

    if (!data || data.length === 0) {
      return res.status(400).json({ success: false, message: '文件为空或格式不正确' })
    }

    let inserted = 0
    let updated = 0
    const errors: string[] = []

    // 处理每一行数据
    for (let i = 0; i < data.length; i++) {
      const row = data[i]
      const rowNum = i + 2 // 从第2行开始（第1行是表头）

      try {
        // 映射字段（支持中英文表头）
        const id = row.ID || row.id || ''
        const role_name = row['角色名'] || row.role_name || ''
        const faction = row['门派'] || row.faction || ''
        const attribute = row['属性'] || row.attribute || ''
        const account = row['账号'] || row.account || ''
        const password = row['密码'] || row.password || ''
        const phone = row['手机'] || row.phone || ''
        const poison_resistance = parseInt(row['毒抗'] || row.poison_resistance || '0')
        const hp = parseInt(row['血量值'] || row.hp || '0')
        const region = row['大区'] || row.region || ''
        const server = row['服务器'] || row.server || ''
        const role_number = parseInt(row['角色编号'] || row.role_number || '1')
        const super_password = row['超级密码'] || row.super_password || ''
        const group_no = row['分组'] || row.group_no || ''
        const status = row['状态'] || row.status || '库存'
        const unlock_date = row['解封日期'] || row.unlock_date || ''
        const source = row['来源'] || row.source || ''
        const power = parseInt(row['战力'] || row.power || '0')
        const cost = parseFloat(row['成本'] || row.cost || '0')
        const borrower = row['借用人'] || row.borrower || ''
        const borrow_date = row['借用日期'] || row.borrow_date || ''

        if (!role_name) {
          errors.push(`第${rowNum}行: 角色名不能为空`)
          continue
        }

        if (id) {
          // 更新现有记录
          const existing = await pool.query('SELECT id FROM game_accounts WHERE id = $1', [id])
          if (existing.rows.length > 0) {
            await pool.query(`
              UPDATE game_accounts SET
                role_name = $1, faction = $2, attribute = $3, account = $4, password = $5,
                phone = $6, poison_resistance = $7, hp = $8, region = $9, server = $10,
                role_number = $11, super_password = $12, group_no = $13, status = $14,
                unlock_date = $15, source = $16, power = $17, cost = $18, borrower = $19,
                borrow_date = $20, updated_at = CURRENT_TIMESTAMP
              WHERE id = $21
            `, [
              role_name, faction, attribute, account, password, phone,
              poison_resistance, hp, region, server, role_number, super_password,
              group_no, status, unlock_date, source, power, cost, borrower, borrow_date, id
            ])
            updated++
          } else {
            // ID 不存在，创建新记录
            await pool.query(`
              INSERT INTO game_accounts (
                id, role_name, faction, attribute, account, password, phone,
                poison_resistance, hp, region, server, role_number, super_password,
                group_no, status, unlock_date, source, power, cost, borrower, borrow_date
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
            `, [
              id, role_name, faction, attribute, account, password, phone,
              poison_resistance, hp, region, server, role_number, super_password,
              group_no, status, unlock_date, source, power, cost, borrower, borrow_date
            ])
            inserted++
          }
        } else {
          // 无 ID，创建新记录
          await pool.query(`
            INSERT INTO game_accounts (
              role_name, faction, attribute, account, password, phone,
              poison_resistance, hp, region, server, role_number, super_password,
              group_no, status, unlock_date, source, power, cost, borrower, borrow_date
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
          `, [
            role_name, faction, attribute, account, password, phone,
            poison_resistance, hp, region, server, role_number, super_password,
            group_no, status, unlock_date, source, power, cost, borrower, borrow_date
          ])
          inserted++
        }
      } catch (err: any) {
        errors.push(`第${rowNum}行: ${err.message}`)
      }
    }

    res.json({
      success: true,
      inserted,
      updated,
      total: data.length,
      errors: errors.length > 0 ? errors : undefined
    })

  } catch (error: any) {
    console.error('Error importing file:', error)
    res.status(500).json({ success: false, message: '导入失败: ' + error.message })
  }
})

export default router
