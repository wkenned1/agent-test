import { createServerFn } from '@tanstack/react-start'
import type { IntegrationConnection } from './domain'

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

type CreateConnectionInput = {
  provider: IntegrationConnection['provider']
  institutionId?: string
  displayName: string
}

type ConnectionRow = {
  id: string
  provider: IntegrationConnection['provider']
  institution_id: string | null
  display_name: string
  status: IntegrationConnection['status']
  external_item_id: string | null
  last_synced_at: string | null
}

async function getDb(): Promise<D1DatabaseLike | undefined> {
  try {
    const { env } = await import('cloudflare:workers')
    return (env as unknown as { DB?: D1DatabaseLike }).DB
  } catch {
    return undefined
  }
}

export const createIntegrationConnection = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateConnectionInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; integrations require Cloudflare D1.' }
    }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO integration_connections (id, provider, institution_id, display_name, status)
       VALUES (?, ?, ?, ?, 'pending')`,
    ).bind(id, data.provider, data.institutionId ?? null, data.displayName).run()

    return { ok: true, id }
  })

export const getIntegrationConnections = createServerFn({ method: 'GET' }).handler(async (): Promise<IntegrationConnection[]> => {
  const db = await getDb()
  if (!db) return []

  const rows = await db.prepare(
    'SELECT id, provider, institution_id, display_name, status, external_item_id, last_synced_at FROM integration_connections ORDER BY created_at DESC',
  ).all<ConnectionRow>()

  return (rows.results ?? []).map((row) => ({
    id: row.id,
    provider: row.provider,
    institutionId: row.institution_id ?? undefined,
    displayName: row.display_name,
    status: row.status,
    externalItemId: row.external_item_id ?? undefined,
    lastSyncedAt: row.last_synced_at ?? undefined,
  }))
})

export const getIntegrationProviderNotes = createServerFn({ method: 'GET' }).handler(async () => ({
  plaid: {
    purpose: 'Bank, credit card, balance, and transaction aggregation. Good first choice for Chase/KeyBank-style data.',
    requiredSecrets: ['PLAID_CLIENT_ID', 'PLAID_SECRET'],
    nextImplementation: 'Create Link token endpoint, add Plaid Link frontend, exchange public_token for access token, then sync accounts/transactions.',
  },
  snaptrade: {
    purpose: 'Brokerage account connections, holdings, balances, and activity for providers like Schwab, Robinhood, and IBKR where supported.',
    requiredSecrets: ['SNAPTRADE_CLIENT_ID', 'SNAPTRADE_CONSUMER_KEY'],
    nextImplementation: 'Register a SnapTrade user, request login URL, handle redirect, then sync brokerage accounts/holdings.',
  },
  venmo: {
    purpose: 'Venmo has no reliable public personal finance API. CSV import is the recommended supported path.',
    requiredSecrets: [],
    nextImplementation: 'Use Venmo CSV exports or parse bank/card transactions involving Venmo.',
  },
}))
