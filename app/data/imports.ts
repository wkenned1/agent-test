import { createServerFn } from '@tanstack/react-start'
import type { ImportBatch, ImportedTransaction } from './domain'

type D1DatabaseLike = {
  prepare: (query: string) => {
    bind: (...values: unknown[]) => D1PreparedStatementLike
    all: <T = unknown>() => Promise<{ results?: T[] }>
    run: () => Promise<unknown>
  }
}

type D1PreparedStatementLike = {
  bind: (...values: unknown[]) => D1PreparedStatementLike
  all: <T = unknown>() => Promise<{ results?: T[] }>
  run: () => Promise<unknown>
}

type CreateCsvImportInput = {
  accountId: string
  source: ImportBatch['source']
  fileName: string
  csvText: string
}

type ImportBatchRow = {
  id: string
  account_id: string
  source: ImportBatch['source']
  file_name: string
  status: ImportBatch['status']
  created_at: string
}

type ImportedTransactionRow = {
  id: string
  import_batch_id: string
  date: string
  description: string
  amount_cents: number
  direction: ImportedTransaction['direction']
  suggested_category_id: string | null
  status: ImportedTransaction['status']
}

async function getDb(): Promise<D1DatabaseLike | undefined> {
  try {
    const { env } = await import('cloudflare:workers')
    return (env as unknown as { DB?: D1DatabaseLike }).DB
  } catch {
    return undefined
  }
}

function dollarsToCents(dollars: number) {
  return Math.round(dollars * 100)
}

function centsToDollars(cents: number) {
  return cents / 100
}

function parseCsvLine(line: string) {
  const values: string[] = []
  let current = ''
  let quoted = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    const next = line[index + 1]
    if (character === '"' && quoted && next === '"') {
      current += '"'
      index += 1
    } else if (character === '"') {
      quoted = !quoted
    } else if (character === ',' && !quoted) {
      values.push(current.trim())
      current = ''
    } else {
      current += character
    }
  }
  values.push(current.trim())
  return values
}

function normalizeHeader(header: string) {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function parseCsvTransactions(csvText: string) {
  const lines = csvText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  if (lines.length < 2) return []

  const headers = parseCsvLine(lines[0]).map(normalizeHeader)
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line)
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']))
    const date = row.date || row.transactiondate || row.posteddate || row.activitydate || row.datetime
    const description = row.description || row.memo || row.name || row.payee || row.details || 'Imported transaction'
    const amountText = row.amount || row.netamount || row.value || row.debit || row.credit || '0'
    const debit = Number((row.debit || '').replace(/[$,]/g, ''))
    const credit = Number((row.credit || '').replace(/[$,]/g, ''))
    const parsedAmount = Number(String(amountText).replace(/[$,]/g, ''))
    const signedAmount = debit > 0 ? -debit : credit > 0 ? credit : parsedAmount
    const direction = signedAmount < 0 ? 'outflow' : 'inflow'
    const amount = Math.abs(signedAmount)

    return {
      date,
      description,
      amount,
      direction,
      raw: row,
    }
  }).filter((row) => row.date && row.amount > 0)
}

export const createCsvImport = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateCsvImportInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; CSV imports require Cloudflare D1.' }
    }

    const parsed = parseCsvTransactions(data.csvText)
    if (!parsed.length) {
      return { ok: false, reason: 'No transactions could be parsed from that CSV. Expected columns like Date, Description, Amount.' }
    }

    const batchId = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO import_batches (id, account_id, source, file_name, status, raw_csv)
       VALUES (?, ?, ?, ?, 'pending_review', ?)`,
    ).bind(batchId, data.accountId, data.source, data.fileName, data.csvText).run()

    for (const row of parsed) {
      await db.prepare(
        `INSERT INTO imported_transactions (id, import_batch_id, date, description, amount_cents, direction, raw_json, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      ).bind(
        crypto.randomUUID(),
        batchId,
        row.date,
        row.description,
        dollarsToCents(row.amount),
        row.direction,
        JSON.stringify(row.raw),
      ).run()
    }

    return { ok: true, batchId, importedCount: parsed.length }
  })

export const getImportBatches = createServerFn({ method: 'GET' }).handler(async (): Promise<{ batches: ImportBatch[]; importedTransactions: ImportedTransaction[] }> => {
  const db = await getDb()
  if (!db) return { batches: [], importedTransactions: [] }

  const [batchRows, importedRows] = await Promise.all([
    db.prepare('SELECT id, account_id, source, file_name, status, created_at FROM import_batches ORDER BY created_at DESC').all<ImportBatchRow>(),
    db.prepare('SELECT id, import_batch_id, date, description, amount_cents, direction, suggested_category_id, status FROM imported_transactions ORDER BY date DESC').all<ImportedTransactionRow>(),
  ])

  return {
    batches: (batchRows.results ?? []).map((row) => ({
      id: row.id,
      accountId: row.account_id,
      source: row.source,
      fileName: row.file_name,
      status: row.status,
      createdAt: row.created_at,
    })),
    importedTransactions: (importedRows.results ?? []).map((row) => ({
      id: row.id,
      importBatchId: row.import_batch_id,
      date: row.date,
      description: row.description,
      amount: centsToDollars(row.amount_cents),
      direction: row.direction,
      suggestedCategoryId: row.suggested_category_id ?? undefined,
      status: row.status,
    })),
  }
})
