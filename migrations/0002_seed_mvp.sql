INSERT INTO institutions (id, name, type) VALUES
  ('chase', 'Chase', 'bank'),
  ('keybank', 'KeyBank', 'bank'),
  ('schwab', 'Schwab', 'brokerage'),
  ('ibkr', 'Interactive Brokers', 'brokerage'),
  ('robinhood', 'Robinhood', 'brokerage'),
  ('venmo', 'Venmo', 'payment_app');

INSERT INTO accounts (id, institution_id, name, type, tax_treatment, balance_cents, currency, is_active) VALUES
  ('chase-checking', 'chase', 'Chase Checking', 'checking', NULL, 1850000, 'USD', 1),
  ('key-savings', 'keybank', 'KeyBank Savings', 'savings', NULL, 4200000, 'USD', 1),
  ('chase-card', 'chase', 'Chase Credit Card', 'credit_card', NULL, -215000, 'USD', 1),
  ('schwab-taxable', 'schwab', 'Schwab Taxable', 'brokerage', 'taxable', 18500000, 'USD', 1),
  ('ibkr-taxable', 'ibkr', 'IBKR Taxable', 'brokerage', 'taxable', 9600000, 'USD', 1),
  ('robinhood-roth', 'robinhood', 'Robinhood Roth IRA', 'retirement', 'roth_retirement', 3750000, 'USD', 1);

INSERT INTO categories (id, name, type, parent_category_id) VALUES
  ('salary', 'Salary', 'income', NULL),
  ('rent-income', 'Rental Income', 'property', NULL),
  ('dividends', 'Dividends', 'income', NULL),
  ('groceries', 'Groceries', 'expense', NULL),
  ('restaurants', 'Restaurants', 'expense', NULL),
  ('utilities', 'Utilities', 'expense', NULL),
  ('property-repairs', 'Property Repairs', 'property', NULL),
  ('mortgage', 'Mortgage', 'property', NULL),
  ('transfer', 'Transfer', 'transfer', NULL);

INSERT INTO rental_properties (id, name, address_line1, city, state, postal_code, gross_monthly_rent_cents, estimated_market_value_cents, mortgage_balance_cents) VALUES
  ('duplex-main', 'Main Street Duplex', '123 Main St', 'Cleveland', 'OH', '44113', 320000, 38500000, 24500000);

INSERT INTO property_expenses (id, property_id, label, amount_cents) VALUES
  ('duplex-main-mortgage', 'duplex-main', 'Mortgage principal + interest', 185000),
  ('duplex-main-escrow', 'duplex-main', 'Taxes and insurance escrow', 62000),
  ('duplex-main-repairs', 'duplex-main', 'Repairs reserve', 25000);

INSERT INTO transactions (id, account_id, date, description, amount_cents, direction, type, category_id, property_id, source, reviewed) VALUES
  ('t1', 'chase-checking', '2026-05-01', 'Employer payroll', 1200000, 'inflow', 'income', 'salary', NULL, 'manual', 1),
  ('t2', 'chase-checking', '2026-05-03', 'Tenant rent payment', 320000, 'inflow', 'rent', 'rent-income', 'duplex-main', 'manual', 1),
  ('t3', 'chase-card', '2026-05-04', 'Whole Foods', 22000, 'outflow', 'expense', 'groceries', NULL, 'manual', 1),
  ('t4', 'chase-card', '2026-05-06', 'Restaurant', 14000, 'outflow', 'expense', 'restaurants', NULL, 'manual', 1),
  ('t5', 'chase-checking', '2026-05-07', 'Duplex mortgage payment', 247000, 'outflow', 'mortgage', 'mortgage', 'duplex-main', 'manual', 1),
  ('t6', 'schwab-taxable', '2026-05-15', 'ETF dividend', 64000, 'inflow', 'dividend', 'dividends', NULL, 'manual', 1),
  ('t7', 'chase-checking', '2026-05-20', 'Transfer to Schwab', 300000, 'outflow', 'transfer', 'transfer', NULL, 'manual', 1);
