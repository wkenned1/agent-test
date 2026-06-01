import { createServerFn } from '@tanstack/react-start'
import type { Account, Category, Institution, NetWorthSnapshot, PersonalAsset, Property, Transaction } from './domain'
import { accounts, categories, institutions, personalAssets, properties, transactions } from './mock'

export type FinanceData = {
  institutions: Institution[]
  accounts: Account[]
  categories: Category[]
  properties: Property[]
  personalAssets: PersonalAsset[]
  transactions: Transaction[]
  netWorthSnapshots: NetWorthSnapshot[]
}

export type FinancialInsight = {
  title: string
  summary: string
  recommendations: string[]
  risks: string[]
  nextSteps: string[]
}

export type CreateAccountInput = {
  institutionId: string
  name: string
  type: Account['type']
  taxTreatment?: Account['taxTreatment'] | ''
  balance: number
}

export type CreateTransactionInput = Omit<Transaction, 'id' | 'source' | 'reviewed'>

export type CreatePropertyInput = {
  name: string
  addressLine1: string
  city: string
  state: string
  postalCode: string
  grossMonthlyRent: number
  estimatedMarketValue: number
  mortgageBalance: number
  mortgageInterestRate?: number
  ownershipPercentage?: number
}

export type CreatePersonalAssetInput = {
  name: string
  type: PersonalAsset['type']
  estimatedValue: number
  notes?: string
  includeInNetWorth: boolean
}

type D1DatabaseLike = {
  prepare: (query: string) => {
    bind: (...values: unknown[]) => D1PreparedStatementLike
    all: <T = unknown>() => Promise<{ results?: T[] }>
    run: () => Promise<unknown>
  }
  batch: (statements: D1PreparedStatementLike[]) => Promise<unknown[]>
}

type D1PreparedStatementLike = {
  bind: (...values: unknown[]) => D1PreparedStatementLike
  all: <T = unknown>() => Promise<{ results?: T[] }>
  run: () => Promise<unknown>
}

type AccountRow = {
  id: string
  institution_id: string
  name: string
  type: Account['type']
  tax_treatment: Account['taxTreatment'] | null
  balance_cents: number
  currency: 'USD'
  is_active: number
}

type PropertyRow = {
  id: string
  name: string
  address_line1: string
  city: string
  state: string
  postal_code: string
  gross_monthly_rent_cents: number
  estimated_market_value_cents: number
  mortgage_balance_cents: number
  mortgage_interest_rate: number | null
  ownership_percentage: number
}

type PersonalAssetRow = {
  id: string
  name: string
  type: PersonalAsset['type']
  estimated_value_cents: number
  notes: string | null
  include_in_net_worth: number
}

type PropertyExpenseRow = {
  property_id: string
  label: string
  amount_cents: number
}

type TransactionRow = {
  id: string
  account_id: string
  date: string
  description: string
  amount_cents: number
  direction: Transaction['direction']
  type: Transaction['type']
  category_id: string
  property_id: string | null
  source: Transaction['source']
  reviewed: number
}

type NetWorthSnapshotRow = {
  id: string
  month: string
  assets_cents: number
  liabilities_cents: number
  net_worth_cents: number
}

function centsToDollars(cents: number) {
  return cents / 100
}

function dollarsToCents(dollars: number) {
  return Math.round(dollars * 100)
}

function buildFallbackNetWorthSnapshots(): NetWorthSnapshot[] {
  const accountAssets = accounts.filter((account) => account.balance > 0).reduce((sum, account) => sum + account.balance, 0)
  const accountLiabilities = Math.abs(accounts.filter((account) => account.balance < 0).reduce((sum, account) => sum + account.balance, 0))
  const propertyAssets = properties.reduce((sum, property) => sum + property.estimatedMarketValue, 0)
  const personalAssetValue = personalAssets.filter((asset) => asset.includeInNetWorth).reduce((sum, asset) => sum + asset.estimatedValue, 0)
  const propertyLiabilities = properties.reduce((sum, property) => sum + property.mortgageBalance, 0)
  const assets = accountAssets + propertyAssets + personalAssetValue
  const liabilities = accountLiabilities + propertyLiabilities
  const netWorth = assets - liabilities
  const months = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05']

  return months.map((month, index) => {
    const factor = 0.88 + index * 0.024
    return {
      id: `fallback-${month}`,
      month,
      assets: Math.round(assets * factor),
      liabilities: Math.round(liabilities * (1.04 - index * 0.008)),
      netWorth: Math.round(netWorth * factor),
    }
  })
}

async function getCloudflareEnv(): Promise<Record<string, unknown>> {
  try {
    const { env } = await import('cloudflare:workers')
    return env as unknown as Record<string, unknown>
  } catch {
    return {}
  }
}

async function getEnvValue(name: string): Promise<string | undefined> {
  const cloudflareEnv = await getCloudflareEnv()
  const value = cloudflareEnv[name]
  if (typeof value === 'string') return value

  const globalProcess = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
  return globalProcess.process?.env?.[name]
}

async function getDb(): Promise<D1DatabaseLike | undefined> {
  const cloudflareEnv = await getCloudflareEnv()
  return cloudflareEnv.DB as D1DatabaseLike | undefined
}

async function readFinanceData(): Promise<FinanceData> {
  const db = await getDb()
  if (!db) {
    return { institutions, accounts, categories, properties, personalAssets, transactions, netWorthSnapshots: buildFallbackNetWorthSnapshots() }
  }

  const [institutionRows, accountRows, categoryRows, propertyRows, propertyExpenseRows, personalAssetRows, transactionRows, netWorthSnapshotRows] = await Promise.all([
    db.prepare('SELECT id, name, type FROM institutions ORDER BY name').all<Institution>(),
    db.prepare('SELECT id, institution_id, name, type, tax_treatment, balance_cents, currency, is_active FROM accounts ORDER BY name').all<AccountRow>(),
    db.prepare('SELECT id, name, type, parent_category_id as parentCategoryId FROM categories ORDER BY name').all<Category>(),
    db.prepare('SELECT id, name, address_line1, city, state, postal_code, gross_monthly_rent_cents, estimated_market_value_cents, mortgage_balance_cents, mortgage_interest_rate, ownership_percentage FROM rental_properties ORDER BY name').all<PropertyRow>(), 
    db.prepare('SELECT property_id, label, amount_cents FROM property_expenses ORDER BY label').all<PropertyExpenseRow>(),
    db.prepare('SELECT id, name, type, estimated_value_cents, notes, include_in_net_worth FROM personal_assets ORDER BY name').all<PersonalAssetRow>(),
    db.prepare('SELECT id, account_id, date, description, amount_cents, direction, type, category_id, property_id, source, reviewed FROM transactions ORDER BY date DESC, created_at DESC').all<TransactionRow>(),
    db.prepare('SELECT id, month, assets_cents, liabilities_cents, net_worth_cents FROM net_worth_snapshots ORDER BY month').all<NetWorthSnapshotRow>(),
  ])

  const mappedAccounts: Account[] = (accountRows.results ?? []).map((row) => ({
    id: row.id,
    institutionId: row.institution_id,
    name: row.name,
    type: row.type,
    taxTreatment: row.tax_treatment ?? undefined,
    balance: centsToDollars(row.balance_cents),
    currency: row.currency,
    isActive: Boolean(row.is_active),
  }))

  const expensesByProperty = new Map<string, Property['monthlyExpenses']>()
  for (const row of propertyExpenseRows.results ?? []) {
    const expenses = expensesByProperty.get(row.property_id) ?? []
    expenses.push({ label: row.label, amount: centsToDollars(row.amount_cents) })
    expensesByProperty.set(row.property_id, expenses)
  }

  const mappedProperties: Property[] = (propertyRows.results ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    addressLine1: row.address_line1,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    grossMonthlyRent: centsToDollars(row.gross_monthly_rent_cents),
    estimatedMarketValue: centsToDollars(row.estimated_market_value_cents),
    mortgageBalance: centsToDollars(row.mortgage_balance_cents),
    mortgageInterestRate: row.mortgage_interest_rate ?? undefined,
    ownershipPercentage: row.ownership_percentage,
    monthlyExpenses: expensesByProperty.get(row.id) ?? [],
  }))

  const mappedPersonalAssets: PersonalAsset[] = (personalAssetRows.results ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    estimatedValue: centsToDollars(row.estimated_value_cents),
    notes: row.notes ?? undefined,
    includeInNetWorth: Boolean(row.include_in_net_worth),
  }))

  const mappedTransactions: Transaction[] = (transactionRows.results ?? []).map((row) => ({ 
    id: row.id,
    accountId: row.account_id,
    date: row.date,
    description: row.description,
    amount: centsToDollars(row.amount_cents),
    direction: row.direction,
    type: row.type,
    categoryId: row.category_id,
    propertyId: row.property_id ?? undefined,
    source: row.source,
    reviewed: Boolean(row.reviewed),
  }))

  const mappedNetWorthSnapshots: NetWorthSnapshot[] = (netWorthSnapshotRows.results ?? []).map((row) => ({
    id: row.id,
    month: row.month,
    assets: centsToDollars(row.assets_cents),
    liabilities: centsToDollars(row.liabilities_cents),
    netWorth: centsToDollars(row.net_worth_cents),
  }))

  return {
    institutions: institutionRows.results ?? [],
    accounts: mappedAccounts,
    categories: categoryRows.results ?? [],
    properties: mappedProperties,
    personalAssets: mappedPersonalAssets,
    transactions: mappedTransactions,
    netWorthSnapshots: mappedNetWorthSnapshots,
  }
}

export const getFinanceData = createServerFn({ method: 'GET' }).handler(async (): Promise<FinanceData> => readFinanceData())

export const generateFinancialInsights = createServerFn({ method: 'POST' }).handler(async (): Promise<{ ok: true; insight: FinancialInsight } | { ok: false; reason: string }> => {
  const apiKey = await getEnvValue('OPENAI_API_KEY')
  if (!apiKey) {
    return { ok: false, reason: 'OPENAI_API_KEY is not configured. Add it as a Cloudflare secret or local environment variable.' }
  }

  const model = (await getEnvValue('OPENAI_MODEL')) ?? 'gpt-4o-mini'
  const financeData = await readFinanceData()
  const monthlySummaries = buildMonthlySummaries(financeData)
  const categoryExpenses = buildExpenseByCategory(financeData)
  const accountBreakdown = buildAccountBreakdown(financeData)
  const propertySummaries = financeData.properties.map((property) => ({
    name: property.name,
    grossMonthlyRent: property.grossMonthlyRent,
    estimatedMarketValue: property.estimatedMarketValue,
    mortgageBalance: property.mortgageBalance,
    mortgageInterestRate: property.mortgageInterestRate,
    monthlyExpenses: property.monthlyExpenses,
    ownershipPercentage: property.ownershipPercentage,
    ownedEquity: (property.estimatedMarketValue - property.mortgageBalance) * (property.ownershipPercentage / 100),
  }))

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a careful personal finance analyst. Give concise, practical budgeting and net worth trend insights. Do not provide legal, tax, or investment advice; mention when a licensed professional should be consulted. Return only valid JSON with keys title, summary, recommendations, risks, nextSteps. recommendations, risks, and nextSteps must be arrays of strings.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            netWorthSnapshots: financeData.netWorthSnapshots,
            monthlySummaries,
            categoryExpenses,
            accountBreakdown,
            propertySummaries,
          }),
        },
      ],
    }),
  })

  if (!response.ok) {
    return { ok: false, reason: `OpenAI request failed: ${response.status} ${response.statusText}` }
  }

  const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> }
  const content = payload.choices?.[0]?.message?.content
  if (!content) {
    return { ok: false, reason: 'OpenAI returned an empty response.' }
  }

  try {
    const parsed = JSON.parse(content) as Partial<FinancialInsight>
    return {
      ok: true,
      insight: {
        title: parsed.title ?? 'Financial summary',
        summary: parsed.summary ?? 'No summary provided.',
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        risks: Array.isArray(parsed.risks) ? parsed.risks : [],
        nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps : [],
      },
    }
  } catch {
    return { ok: false, reason: 'OpenAI returned invalid JSON.' }
  }
})

function buildMonthlySummaries(financeData: FinanceData) {
  return Array.from(
    financeData.transactions.reduce((months, transaction) => {
      if (transaction.type === 'transfer') return months
      const month = transaction.date.slice(0, 7)
      const summary = months.get(month) ?? { month, income: 0, expenses: 0, savingsRate: 0 }
      if (transaction.direction === 'inflow') summary.income += transaction.amount
      if (transaction.direction === 'outflow') summary.expenses += transaction.amount
      summary.savingsRate = summary.income > 0 ? (summary.income - summary.expenses) / summary.income : 0
      months.set(month, summary)
      return months
    }, new Map<string, { month: string; income: number; expenses: number; savingsRate: number }>()).values(),
  ).sort((a, b) => a.month.localeCompare(b.month))
}

function buildExpenseByCategory(financeData: FinanceData) {
  return financeData.categories
    .map((category) => ({
      category: category.name,
      total: financeData.transactions
        .filter((transaction) => transaction.type !== 'transfer' && transaction.direction === 'outflow' && transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)
}

function buildAccountBreakdown(financeData: FinanceData) {
  return financeData.accounts.map((account) => ({
    name: account.name,
    type: account.type,
    taxTreatment: account.taxTreatment,
    balance: account.balance,
  }))
}

export const createAccount = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateAccountInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only data.' }
    }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO accounts (id, institution_id, name, type, tax_treatment, balance_cents, currency, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 'USD', 1)`,
    ).bind(
      id,
      data.institutionId,
      data.name,
      data.type,
      data.taxTreatment || null,
      dollarsToCents(data.balance),
    ).run()

    return { ok: true, id }
  })

export const createRentalProperty = createServerFn({ method: 'POST' })
  .inputValidator((input: CreatePropertyInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only data.' }
    }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO rental_properties (id, name, address_line1, city, state, postal_code, gross_monthly_rent_cents, estimated_market_value_cents, mortgage_balance_cents, mortgage_interest_rate, ownership_percentage)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
    ).bind(
      id,
      data.name,
      data.addressLine1,
      data.city,
      data.state,
      data.postalCode,
      dollarsToCents(data.grossMonthlyRent),
      dollarsToCents(data.estimatedMarketValue),
      dollarsToCents(data.mortgageBalance),
      data.mortgageInterestRate ?? null,
      data.ownershipPercentage ?? 100,
    ).run()

    return { ok: true, id }
  })

export const createPersonalAsset = createServerFn({ method: 'POST' })
  .inputValidator((input: CreatePersonalAssetInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only data.' }
    }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO personal_assets (id, name, type, estimated_value_cents, notes, include_in_net_worth)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(
      id,
      data.name,
      data.type,
      dollarsToCents(data.estimatedValue),
      data.notes || null,
      data.includeInNetWorth ? 1 : 0,
    ).run()

    return { ok: true, id }
  })

export const createManualTransaction = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateTransactionInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only data.' }
    }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO transactions (id, account_id, date, description, amount_cents, direction, type, category_id, property_id, source, reviewed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', 1)`,
    ).bind(
      id,
      data.accountId,
      data.date,
      data.description,
      dollarsToCents(data.amount),
      data.direction,
      data.type,
      data.categoryId,
      data.propertyId ?? null,
    ).run()

    return { ok: true, id }
  })
