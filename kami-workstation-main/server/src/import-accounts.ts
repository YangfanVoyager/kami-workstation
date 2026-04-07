import { pool } from './db.js'
import fs from 'fs'

interface RawAccount {
  序号: string
  '属性 1': string
  属性: string
  来源: string
  解封日期: string
  绑定手机: string
  角色名: string
  日期: string
  密码: string
  '属性 值': string
  组: string
  'No.': string
  冰玄火毒: string
  账号: string
  畅游加: string
  刷: string
  成本: string
}

function parseCSV(content: string): RawAccount[] {
  const lines = content.trim().split('\n')
  const headers = lines[0].split(',').map(h => h.trim())

  const accounts: RawAccount[] = []
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',')
    const account: any = {}
    headers.forEach((header, index) => {
      account[header] = values[index]?.trim() || ''
    })
    accounts.push(account as RawAccount)
  }
  return accounts
}

async function importAccounts() {
  const csvPath = process.argv[2]

  if (!csvPath) {
    console.error('请提供CSV文件路径: npx tsx src/import-accounts.ts <csv文件路径>')
    process.exit(1)
  }

  if (!fs.existsSync(csvPath)) {
    console.error(`文件不存在: ${csvPath}`)
    process.exit(1)
  }

  const content = fs.readFileSync(csvPath, 'utf-8')
  const rawAccounts = parseCSV(content)

  console.log(`开始导入 ${rawAccounts.length} 条账号记录...`)

  console.log('清空现有数据...')
  await pool.query('DELETE FROM game_accounts')

  let imported = 0
  let skipped = 0

  for (const raw of rawAccounts) {
    const roleName = raw.角色名 || raw['属性 1'] || ''
    if (!roleName) {
      skipped++
      continue
    }

    const faction = getFaction(raw.冰玄火毒 || '')
    const source = getSource(raw.来源 || '')
    const power = parsePower(raw['属性 值'] || '')
    const cost = parseCost(raw.成本 || '0')

    await pool.query(`
      INSERT INTO game_accounts (
        role_name, account, password, source, phone,
        faction, power, group_no, cost, unlock_date, record_date,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    `, [
      roleName,
      raw.账号 || '',
      raw.密码 || '',
      source,
      raw.绑定手机 || '',
      faction,
      power,
      raw.组 || '',
      cost,
      raw.解封日期 || '',
      raw.日期 || '',
      '库存'
    ])

    imported++
    if (imported % 10 === 0) {
      console.log(`已导入 ${imported} 条...`)
    }
  }

  console.log(`\n导入完成!`)
  console.log(`成功: ${imported} 条`)
  console.log(`跳过: ${skipped} 条`)

  await pool.end()
}

function getFaction(value: string): string {
  if (value.includes('冰')) return '冰'
  if (value.includes('玄')) return '玄'
  if (value.includes('火')) return '火'
  if (value.includes('毒')) return '毒'
  return ''
}

function getSource(value: string): string {
  if (value.includes('自购')) return '自购'
  if (value.includes('借用')) return '借用'
  if (value.includes('赠送')) return '赠送'
  if (value.includes('托管')) return '托管自卖'
  return ''
}

function parsePower(value: string): number {
  const match = value.match(/(\d+)/)
  return match ? parseInt(match[1]) : 0
}

function parseCost(value: string): number {
  const match = value.match(/(\d+)/)
  return match ? parseInt(match[1]) : 0
}

importAccounts().catch(err => {
  console.error('导入失败:', err)
  process.exit(1)
})
