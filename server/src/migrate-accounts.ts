import { pool } from './db.js'

async function migrate() {
  console.log('开始创建 game_accounts 表...')

  await pool.query(`
    CREATE TABLE IF NOT EXISTS game_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      role_name VARCHAR(100) NOT NULL DEFAULT '',
      account VARCHAR(200) DEFAULT '',
      password VARCHAR(200) DEFAULT '',
      source VARCHAR(50) DEFAULT '',
      phone VARCHAR(50) DEFAULT '',
      faction VARCHAR(20) DEFAULT '',
      attribute VARCHAR(10) DEFAULT '',
      power INT DEFAULT 0,
      group_no VARCHAR(20) DEFAULT '',
      position INT DEFAULT 0,
      cost DECIMAL(10, 2) DEFAULT 0,
      unlock_date VARCHAR(20) DEFAULT '',
      record_date VARCHAR(20) DEFAULT '',
      status VARCHAR(20) DEFAULT '库存',
      borrower VARCHAR(100) DEFAULT '',
      borrow_date VARCHAR(20) DEFAULT '',
      poison_resistance INT DEFAULT 0,
      hp INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)

  console.log('检查并添加 position 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS position INT DEFAULT 0
    `)
    console.log('position 字段添加成功!')
  } catch (err) {
    console.log('position 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 attribute 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS attribute VARCHAR(10) DEFAULT ''
    `)
    console.log('attribute 字段添加成功!')
  } catch (err) {
    console.log('attribute 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 poison_resistance 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS poison_resistance INT DEFAULT 0
    `)
    console.log('poison_resistance 字段添加成功!')
  } catch (err) {
    console.log('poison_resistance 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 hp 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS hp INT DEFAULT 0
    `)
    console.log('hp 字段添加成功!')
  } catch (err) {
    console.log('hp 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 region 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS region VARCHAR(50) DEFAULT ''
    `)
    console.log('region 字段添加成功!')
  } catch (err) {
    console.log('region 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 server 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS server VARCHAR(50) DEFAULT ''
    `)
    console.log('server 字段添加成功!')
  } catch (err) {
    console.log('server 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 role_number 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS role_number INT DEFAULT 1
    `)
    console.log('role_number 字段添加成功!')
  } catch (err) {
    console.log('role_number 字段已存在或添加失败:', err)
  }

  console.log('检查并添加 super_password 字段...')
  try {
    await pool.query(`
      ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS super_password VARCHAR(200) DEFAULT ''
    `)
    console.log('super_password 字段添加成功!')
  } catch (err) {
    console.log('super_password 字段已存在或添加失败:', err)
  }

  console.log('game_accounts 表创建成功!')

  await pool.end()
  console.log('数据库迁移完成')
}

migrate().catch(err => {
  console.error('迁移失败:', err)
  process.exit(1)
})
