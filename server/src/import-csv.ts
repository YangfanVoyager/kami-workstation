import { pool } from './db.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

interface CsvRecord {
  id: string
  code: string
  type: string
  status: string
  cost: string
  price: string
  created_at: string
  sold_at: string
}

function parseCSV(content: string): CsvRecord[] {
  const lines = content.trim().split('\n')
  if (lines.length < 2) return []

  const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, ''))
  const records: CsvRecord[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i])
    if (values.length !== headers.length) continue

    const record: any = {}
    headers.forEach((header, index) => {
      record[header] = values[index]
    })
    records.push(record as CsvRecord)
  }

  return records
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  result.push(current.trim())

  return result
}

async function importFromCSV(filePath: string) {
  console.log(`Reading CSV file: ${filePath}`)

  const content = fs.readFileSync(filePath, 'utf-8')
  const records = parseCSV(content)

  console.log(`Found ${records.length} records to import`)

  let successCount = 0
  let errorCount = 0

  for (const record of records) {
    try {
      await pool.query(
        `INSERT INTO kami_db (id, code, type, status, cost, price, created_at, sold_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           code = EXCLUDED.code,
           type = EXCLUDED.type,
           status = EXCLUDED.status,
           cost = EXCLUDED.cost,
           price = EXCLUDED.price,
           sold_at = EXCLUDED.sold_at`,
        [
          record.id || crypto.randomUUID(),
          record.code || '',
          record.type || '默认',
          parseInt(record.status) || 0,
          parseFloat(record.cost) || 0,
          record.price ? parseFloat(record.price) : null,
          record.created_at || new Date().toISOString(),
          record.sold_at || null,
        ],
      )
      successCount++
      if (successCount % 100 === 0) {
        console.log(`Imported ${successCount} records...`)
      }
    } catch (error) {
      errorCount++
      console.error(`Failed to import record:`, error instanceof Error ? error.message : error)
    }
  }

  console.log(`\nImport completed!`)
  console.log(`Success: ${successCount}`)
  console.log(`Errors: ${errorCount}`)
}

async function main() {
  const args = process.argv.slice(2)

  if (args.length === 0) {
    console.log('Usage: npm run import -- <csv-file-path>')
    console.log('Example: npm run import -- ./supabase-export.csv')
    process.exit(1)
  }

  const filePath = path.resolve(args[0])

  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`)
    process.exit(1)
  }

  await importFromCSV(filePath)
  await pool.end()
}

main()
