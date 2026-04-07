import { Pool } from 'pg'

export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'kamiworkstation',
  user: process.env.DB_USER || 'kamiuser',
  password: process.env.DB_PASSWORD || 'your_password',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err)
})

export interface KamiRecord {
  id: string
  code: string
  type: string
  status: 0 | 1
  cost: number
  price: number | null
  created_at: string
  sold_at: string | null
}

export interface DirectSaleRecord {
  code: string
  type: string
  cost: number
  price: number
  sold_at: string
  note?: string
}

export interface GameAccount {
  id: string
  role_name: string
  account: string
  password: string
  source: '自购' | '借用' | '赠送' | '托管自卖' | ''
  phone: string
  faction: string
  attribute: string
  power: number
  group_no: string
  position: number
  cost: number
  unlock_date: string
  record_date: string
  status: '库存' | '借用中' | '已售' | '已归还'
  borrower: string
  borrow_date: string
  poison_resistance: number
  hp: number
  region: string
  server: string
  role_number: number
  super_password: string
  created_at: string
  updated_at: string
}
