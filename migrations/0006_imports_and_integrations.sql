CREATE TABLE integration_connections (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('plaid', 'teller', 'snaptrade', 'schwab', 'ibkr', 'manual')),
  institution_id TEXT REFERENCES institutions(id),
  display_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'connected', 'error', 'disconnected')) DEFAULT 'pending',
  external_item_id TEXT,
  access_token_secret_name TEXT,
  last_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE import_batches (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  source TEXT NOT NULL CHECK (source IN ('chase_csv', 'keybank_csv', 'schwab_csv', 'ibkr_csv', 'robinhood_csv', 'venmo_csv', 'generic_csv')),
  file_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending_review', 'imported', 'failed')) DEFAULT 'pending_review',
  raw_csv TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE imported_transactions (
  id TEXT PRIMARY KEY,
  import_batch_id TEXT NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inflow', 'outflow')),
  raw_json TEXT NOT NULL,
  suggested_category_id TEXT REFERENCES categories(id),
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'ignored', 'duplicate')) DEFAULT 'pending'
);

CREATE INDEX idx_import_batches_account ON import_batches(account_id, created_at);
CREATE INDEX idx_imported_transactions_batch ON imported_transactions(import_batch_id, status);
CREATE INDEX idx_integration_connections_provider ON integration_connections(provider, status);
