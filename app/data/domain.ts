export type InstitutionType = 'bank' | 'brokerage' | 'credit_card' | 'payment_app' | 'other'

export type AccountType =
  | 'checking'
  | 'savings'
  | 'credit_card'
  | 'brokerage'
  | 'retirement'
  | 'loan'
  | 'mortgage'
  | 'property'
  | 'cash'
  | 'other'

export type TaxTreatment = 'taxable' | 'traditional_retirement' | 'roth_retirement' | 'hsa' | 'other'

export type TransactionType =
  | 'income'
  | 'expense'
  | 'transfer'
  | 'investment'
  | 'fee'
  | 'interest'
  | 'dividend'
  | 'rent'
  | 'mortgage'
  | 'tax'
  | 'other'

export type Institution = {
  id: string
  name: string
  type: InstitutionType
}

export type Account = {
  id: string
  institutionId: string
  name: string
  type: AccountType
  taxTreatment?: TaxTreatment
  balance: number
  currency: 'USD'
  isActive: boolean
}

export type Category = {
  id: string
  name: string
  type: 'income' | 'expense' | 'transfer' | 'investment' | 'property'
  parentCategoryId?: string
}

export type Property = {
  id: string
  name: string
  addressLine1: string
  city: string
  state: string
  postalCode: string
  grossMonthlyRent: number
  estimatedMarketValue: number
  mortgageBalance: number
  mortgageInterestRate?: number
  ownershipPercentage: number
  monthlyExpenses: Array<{ label: string; amount: number }>
}

export type PersonalAsset = {
  id: string
  name: string
  type: 'vehicle' | 'home_contents' | 'jewelry' | 'collectible' | 'equipment' | 'other'
  estimatedValue: number
  notes?: string
  includeInNetWorth: boolean
}

export type Transaction = {
  id: string
  accountId: string
  date: string
  description: string
  amount: number
  direction: 'inflow' | 'outflow'
  type: TransactionType
  categoryId: string
  propertyId?: string
  source: 'manual' | 'statement_upload' | 'api'
  reviewed: boolean
}

export type NetWorthSnapshot = {
  id: string
  month: string // YYYY-MM
  netWorth: number
  assets: number
  liabilities: number
}

export type IntegrationConnection = {
  id: string
  provider: 'plaid' | 'teller' | 'snaptrade' | 'schwab' | 'ibkr' | 'manual'
  institutionId?: string
  displayName: string
  status: 'pending' | 'connected' | 'error' | 'disconnected'
  externalItemId?: string
  lastSyncedAt?: string
}

export type ImportBatch = {
  id: string
  accountId: string
  source: 'chase_csv' | 'keybank_csv' | 'schwab_csv' | 'ibkr_csv' | 'robinhood_csv' | 'venmo_csv' | 'generic_csv'
  fileName: string
  status: 'pending_review' | 'imported' | 'failed'
  createdAt: string
}

export type ImportedTransaction = {
  id: string
  importBatchId: string
  date: string
  description: string
  amount: number
  direction: 'inflow' | 'outflow'
  suggestedCategoryId?: string
  status: 'pending' | 'accepted' | 'ignored' | 'duplicate'
}

export type WorkArea = 'job' | 'contract' | 'personal_project' | 'education'

export type WorkTask = {
  id: string
  area: WorkArea
  title: string
  details?: string
  estimatedHours: number
  status: 'todo' | 'in_progress' | 'done' | 'archived'
  dueDate?: string
  createdAt: string
}

export type AvailabilityWindow = {
  id: string
  area: WorkArea
  dayOfWeek: number // 0 Sunday - 6 Saturday
  startTime: string // HH:mm
  endTime: string // HH:mm
}

export type CalendarConnection = {
  id: string
  provider: 'google' | 'outlook'
  displayName: string
  status: 'pending' | 'connected' | 'error' | 'disconnected'
  externalCalendarId?: string
  lastSyncedAt?: string
}

export type ScheduleSuggestion = {
  taskId: string
  taskTitle: string
  area: WorkArea
  date: string
  startTime: string
  endTime: string
  hours: number
}

export type EducationTopic = {
  id: string
  name: string
  description?: string
  priority: 'low' | 'medium' | 'high'
  createdAt: string
}

export type EducationCurriculum = {
  id: string
  title: string
  description?: string
  goal?: string
  status: 'planned' | 'active' | 'completed' | 'archived'
  createdAt: string
}

export type EducationCurriculumItem = {
  id: string
  curriculumId: string
  title: string
  type: 'article' | 'book' | 'video' | 'course' | 'project' | 'exercise' | 'other'
  url?: string
  estimatedHours: number
  status: 'todo' | 'in_progress' | 'done'
  position: number
}

export type DailyPracticeQuestion = {
  id: string
  topicId?: string
  curriculumId?: string
  question: string
  answer?: string
  difficulty: 'easy' | 'medium' | 'hard'
  dueDate: string
  status: 'new' | 'answered' | 'skipped'
}
