import { pool } from './db.js'

const createTableSQL = `
CREATE TABLE IF NOT EXISTS kami_db (
  id UUID PRIMARY KEY,
  code VARCHAR(500) NOT NULL,
  type VARCHAR(100) NOT NULL DEFAULT '默认',
  status INTEGER NOT NULL DEFAULT 0 CHECK (status IN (0, 1)),
  cost DECIMAL(10, 2) NOT NULL DEFAULT 0,
  price DECIMAL(10, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  sold_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_kami_type ON kami_db(type);
CREATE INDEX IF NOT EXISTS idx_kami_status ON kami_db(status);
CREATE INDEX IF NOT EXISTS idx_kami_created_at ON kami_db(created_at);
CREATE INDEX IF NOT EXISTS idx_kami_sold_at ON kami_db(sold_at);
`

async function migrate() {
  console.log('Starting database migration...')

  try {
    await pool.query(createTableSQL)
    console.log('Database table created successfully!')
  } catch (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

migrate()