PRAGMA foreign_keys = ON;

CREATE TABLE institutions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('bank', 'brokerage', 'credit_card', 'payment_app', 'other'))
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('checking', 'savings', 'credit_card', 'brokerage', 'retirement', 'loan', 'mortgage', 'property', 'cash', 'other')),
  tax_treatment TEXT CHECK (tax_treatment IN ('taxable', 'traditional_retirement', 'roth_retirement', 'hsa', 'other')),
  balance_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer', 'investment', 'property')),
  parent_category_id TEXT REFERENCES categories(id)
);

CREATE TABLE rental_properties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  gross_monthly_rent_cents INTEGER NOT NULL DEFAULT 0,
  estimated_market_value_cents INTEGER NOT NULL DEFAULT 0,
  mortgage_balance_cents INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE property_expenses (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES rental_properties(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  amount_cents INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inflow', 'outflow')),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer', 'investment', 'fee', 'interest', 'dividend', 'rent', 'mortgage', 'tax', 'other')),
  category_id TEXT NOT NULL REFERENCES categories(id),
  property_id TEXT REFERENCES rental_properties(id),
  source TEXT NOT NULL CHECK (source IN ('manual', 'statement_upload', 'api')),
  reviewed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_accounts_institution ON accounts(institution_id);
CREATE INDEX idx_transactions_account_date ON transactions(account_id, date);
CREATE INDEX idx_transactions_category_date ON transactions(category_id, date);
CREATE INDEX idx_transactions_property_date ON transactions(property_id, date);
