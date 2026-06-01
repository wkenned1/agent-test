import type { Account, Category, Institution, PersonalAsset, Property, Transaction } from './domain'

export const institutions: Institution[] = [
  { id: 'chase', name: 'Chase', type: 'bank' },
  { id: 'keybank', name: 'KeyBank', type: 'bank' },
  { id: 'schwab', name: 'Schwab', type: 'brokerage' },
  { id: 'ibkr', name: 'Interactive Brokers', type: 'brokerage' },
  { id: 'robinhood', name: 'Robinhood', type: 'brokerage' },
  { id: 'venmo', name: 'Venmo', type: 'payment_app' },
]

export const accounts: Account[] = [
  { id: 'chase-checking', institutionId: 'chase', name: 'Chase Checking', type: 'checking', balance: 18500, currency: 'USD', isActive: true },
  { id: 'key-savings', institutionId: 'keybank', name: 'KeyBank Savings', type: 'savings', balance: 42000, currency: 'USD', isActive: true },
  { id: 'chase-card', institutionId: 'chase', name: 'Chase Credit Card', type: 'credit_card', balance: -2150, currency: 'USD', isActive: true },
  { id: 'schwab-taxable', institutionId: 'schwab', name: 'Schwab Taxable', type: 'brokerage', taxTreatment: 'taxable', balance: 185000, currency: 'USD', isActive: true },
  { id: 'ibkr-taxable', institutionId: 'ibkr', name: 'IBKR Taxable', type: 'brokerage', taxTreatment: 'taxable', balance: 96000, currency: 'USD', isActive: true },
  { id: 'robinhood-roth', institutionId: 'robinhood', name: 'Robinhood Roth IRA', type: 'retirement', taxTreatment: 'roth_retirement', balance: 37500, currency: 'USD', isActive: true },
]

export const categories: Category[] = [
  { id: 'salary', name: 'Salary', type: 'income' },
  { id: 'rent-income', name: 'Rental Income', type: 'property' },
  { id: 'dividends', name: 'Dividends', type: 'income' },
  { id: 'groceries', name: 'Groceries', type: 'expense' },
  { id: 'restaurants', name: 'Restaurants', type: 'expense' },
  { id: 'utilities', name: 'Utilities', type: 'expense' },
  { id: 'property-repairs', name: 'Property Repairs', type: 'property' },
  { id: 'mortgage', name: 'Mortgage', type: 'property' },
  { id: 'transfer', name: 'Transfer', type: 'transfer' },
]

export const properties: Property[] = [
  {
    id: 'duplex-main',
    name: 'Main Street Duplex',
    addressLine1: '123 Main St',
    city: 'Cleveland',
    state: 'OH',
    postalCode: '44113',
    grossMonthlyRent: 3200,
    estimatedMarketValue: 385000,
    mortgageBalance: 245000,
    mortgageInterestRate: 6.75,
    ownershipPercentage: 100,
    monthlyExpenses: [
      { label: 'Mortgage principal + interest', amount: 1850 },
      { label: 'Taxes and insurance escrow', amount: 620 },
      { label: 'Repairs reserve', amount: 250 },
    ],
  },
]

export const personalAssets: PersonalAsset[] = [
  { id: 'car-primary', name: 'Primary vehicle', type: 'vehicle', estimatedValue: 28000, notes: 'Personal-use vehicle, not investment property.', includeInNetWorth: true },
  { id: 'home-furnishings', name: 'Furniture and household property', type: 'home_contents', estimatedValue: 12000, notes: 'Estimated resale value of personal property.', includeInNetWorth: true },
]

export const transactions: Transaction[] = [
  { id: 't1', accountId: 'chase-checking', date: '2026-05-01', description: 'Employer payroll', amount: 12000, direction: 'inflow', type: 'income', categoryId: 'salary', source: 'manual', reviewed: true },
  { id: 't2', accountId: 'chase-checking', date: '2026-05-03', description: 'Tenant rent payment', amount: 3200, direction: 'inflow', type: 'rent', categoryId: 'rent-income', propertyId: 'duplex-main', source: 'manual', reviewed: true },
  { id: 't3', accountId: 'chase-card', date: '2026-05-04', description: 'Whole Foods', amount: 220, direction: 'outflow', type: 'expense', categoryId: 'groceries', source: 'manual', reviewed: true },
  { id: 't4', accountId: 'chase-card', date: '2026-05-06', description: 'Restaurant', amount: 140, direction: 'outflow', type: 'expense', categoryId: 'restaurants', source: 'manual', reviewed: true },
  { id: 't5', accountId: 'chase-checking', date: '2026-05-07', description: 'Duplex mortgage payment', amount: 2470, direction: 'outflow', type: 'mortgage', categoryId: 'mortgage', propertyId: 'duplex-main', source: 'manual', reviewed: true },
  { id: 't6', accountId: 'schwab-taxable', date: '2026-05-15', description: 'ETF dividend', amount: 640, direction: 'inflow', type: 'dividend', categoryId: 'dividends', source: 'manual', reviewed: true },
  { id: 't7', accountId: 'chase-checking', date: '2026-05-20', description: 'Transfer to Schwab', amount: 3000, direction: 'outflow', type: 'transfer', categoryId: 'transfer', source: 'manual', reviewed: true },
]

export function getInstitutionName(id: string) {
  return institutions.find((institution) => institution.id === id)?.name ?? 'Unknown'
}

export function getAccountName(id: string) {
  return accounts.find((account) => account.id === id)?.name ?? 'Unknown account'
}

export function getCategoryName(id: string) {
  return categories.find((category) => category.id === id)?.name ?? 'Uncategorized'
}
