import { pool } from './db.js'

async function migrate() {
  console.log('开始创建 finance_records 表...')

  await pool.query(`
    CREATE TABLE IF NOT EXISTS finance_records (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
      type VARCHAR(20) NOT NULL CHECK (type IN ('收入', '支出')),
      region VARCHAR(50) NOT NULL DEFAULT '',
      remark TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)

  console.log('finance_records 表创建成功!')

  await pool.end()
  console.log('数据库迁移完成')
}

migrate().catch(err => {
  console.error('迁移失败:', err)
  process.exit(1)
})
