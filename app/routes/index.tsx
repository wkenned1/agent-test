import { createFileRoute } from '@tanstack/react-router'
import { ArrowDownRight, ArrowUpRight, Building2, PiggyBank } from 'lucide-react'
import { BarChart, LineChart } from '@/components/dashboard/charts'
import { FinancialInsightsCard } from '@/components/dashboard/financial-insights'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getFinanceData } from '@/data/finance'
import { formatCurrency, formatPercent } from '@/lib/utils'

function DashboardPage() {
  const { accounts, categories, properties, personalAssets, transactions, netWorthSnapshots } = Route.useLoaderData()
  const reportable = transactions.filter((transaction) => transaction.type !== 'transfer')
  const totalIncome = reportable.filter((transaction) => transaction.direction === 'inflow').reduce((sum, transaction) => sum + transaction.amount, 0)
  const totalExpenses = reportable.filter((transaction) => transaction.direction === 'outflow').reduce((sum, transaction) => sum + transaction.amount, 0)
  const savingsRate = totalIncome > 0 ? (totalIncome - totalExpenses) / totalIncome : 0
  const accountNetWorth = accounts.reduce((sum, account) => sum + account.balance, 0)
  const propertyEquity = properties.reduce((sum, property) => sum + ((property.estimatedMarketValue - property.mortgageBalance) * (property.ownershipPercentage / 100)), 0)
  const personalAssetValue = personalAssets.filter((asset) => asset.includeInNetWorth).reduce((sum, asset) => sum + asset.estimatedValue, 0)
  const netWorth = accountNetWorth + propertyEquity + personalAssetValue

  const monthlySummaries = Array.from(
    transactions.reduce((months, transaction) => {
      if (transaction.type === 'transfer') return months
      const month = transaction.date.slice(0, 7)
      const summary = months.get(month) ?? { month, income: 0, expenses: 0, savingsRate: 0 }
      if (transaction.direction === 'inflow') summary.income += transaction.amount
      if (transaction.direction === 'outflow') summary.expenses += transaction.amount
      summary.savingsRate = summary.income > 0 ? (summary.income - summary.expenses) / summary.income : 0
      months.set(month, summary)
      return months
    }, new Map<string, { month: string; income: number; expenses: number; savingsRate: number }>()).values(),
  ).sort((a, b) => b.month.localeCompare(a.month))

  const incomeByMonth = [...monthlySummaries]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((summary) => ({ label: summary.month.slice(5), value: summary.income }))

  const expenseByCategory = categories
    .map((category) => ({ 
      category,
      total: reportable
        .filter((transaction) => transaction.direction === 'outflow' && transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)

  const sortedMonthlySummaries = [...monthlySummaries].sort((a, b) => a.month.localeCompare(b.month))
  const latestMonth = sortedMonthlySummaries.at(-1)
  const previousMonth = sortedMonthlySummaries.at(-2)
  const averageMonthlyExpenses = sortedMonthlySummaries.length > 0
    ? sortedMonthlySummaries.reduce((sum, summary) => sum + summary.expenses, 0) / sortedMonthlySummaries.length
    : totalExpenses
  const cash = accounts
    .filter((account) => ['checking', 'savings', 'cash'].includes(account.type) && account.balance > 0)
    .reduce((sum, account) => sum + account.balance, 0)
  const taxableInvestments = accounts
    .filter((account) => account.taxTreatment === 'taxable')
    .reduce((sum, account) => sum + Math.max(account.balance, 0), 0)
  const retirementInvestments = accounts
    .filter((account) => account.type === 'retirement' || account.taxTreatment?.includes('retirement'))
    .reduce((sum, account) => sum + Math.max(account.balance, 0), 0)
  const ownedRealEstateValue = properties.reduce((sum, property) => sum + property.estimatedMarketValue * (property.ownershipPercentage / 100), 0)
  const ownedMortgageDebt = properties.reduce((sum, property) => sum + property.mortgageBalance * (property.ownershipPercentage / 100), 0)
  const otherDebt = Math.abs(accounts.filter((account) => account.balance < 0).reduce((sum, account) => sum + account.balance, 0))
  const totalAssets = accounts.filter((account) => account.balance > 0).reduce((sum, account) => sum + account.balance, 0) + ownedRealEstateValue + personalAssetValue
  const totalDebt = ownedMortgageDebt + otherDebt
  const monthsCovered = averageMonthlyExpenses > 0 ? cash / averageMonthlyExpenses : 0
  const debtToAssets = totalAssets > 0 ? totalDebt / totalAssets : 0
  const weightedMortgageRate = ownedMortgageDebt > 0
    ? properties.reduce((sum, property) => sum + (property.mortgageBalance * (property.ownershipPercentage / 100) * (property.mortgageInterestRate ?? 0)), 0) / ownedMortgageDebt
    : 0
  const annualExpenses = averageMonthlyExpenses * 12
  const fiNumber = annualExpenses * 25
  const fiProgress = fiNumber > 0 ? netWorth / fiNumber : 0
  const spendingChange = latestMonth && previousMonth && previousMonth.expenses > 0
    ? (latestMonth.expenses - previousMonth.expenses) / previousMonth.expenses
    : 0
  const incomeBySource = categories
    .map((category) => ({
      category,
      total: reportable
        .filter((transaction) => transaction.direction === 'inflow' && transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)
  const allocation = [
    { label: 'Cash', value: cash },
    { label: 'Taxable investments', value: taxableInvestments },
    { label: 'Retirement investments', value: retirementInvestments },
    { label: 'Real estate equity', value: propertyEquity },
    { label: 'Personal property', value: personalAssetValue },
  ].filter((item) => item.value > 0)
  const rentalAnalytics = properties.map((property) => {
    const ownership = property.ownershipPercentage / 100
    const ownedValue = property.estimatedMarketValue * ownership
    const ownedRent = property.grossMonthlyRent * ownership
    const ownedExpenses = property.monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0) * ownership
    const noi = ownedRent - ownedExpenses
    return {
      property,
      ownedRent,
      ownedExpenses,
      noi,
      capRate: ownedValue > 0 ? (noi * 12) / ownedValue : 0,
      expenseRatio: ownedRent > 0 ? ownedExpenses / ownedRent : 0,
    }
  })

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-sky-700">May 2026</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Financial dashboard</h1>
        <p className="mt-2 text-slate-600">Track monthly income, expenses, savings rate, and net worth.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Net worth" value={formatCurrency(netWorth)} description="Includes property equity and personal property" icon={<PiggyBank className="h-5 w-5" />} />
        <MetricCard title="Income" value={formatCurrency(totalIncome)} description="Reportable inflows" icon={<ArrowUpRight className="h-5 w-5" />} />
        <MetricCard title="Expenses" value={formatCurrency(totalExpenses)} description="Excludes transfers" icon={<ArrowDownRight className="h-5 w-5" />} />
        <MetricCard title="Savings rate" value={formatPercent(savingsRate)} description="Income less expenses" icon={<Building2 className="h-5 w-5" />} />
      </section>

      <FinancialInsightsCard />

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Historical net worth</CardTitle>
            <CardDescription>Monthly net worth snapshots across assets and liabilities.</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart data={netWorthSnapshots.map((snapshot) => ({ label: snapshot.month, value: snapshot.netWorth }))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Income trend</CardTitle>
            <CardDescription>Reportable inflows by month.</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart data={incomeByMonth} />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Emergency runway" value={`${monthsCovered.toFixed(1)} mo`} description={`${formatCurrency(cash)} cash / avg expenses`} icon={<PiggyBank className="h-5 w-5" />} />
        <MetricCard title="Debt to assets" value={formatPercent(debtToAssets)} description={`${formatCurrency(totalDebt)} total debt`} icon={<ArrowDownRight className="h-5 w-5" />} />
        <MetricCard title="Avg mortgage rate" value={`${weightedMortgageRate.toFixed(2)}%`} description="Ownership-weighted rental debt" icon={<Building2 className="h-5 w-5" />} />
        <MetricCard title="FI progress" value={formatPercent(fiProgress)} description={`${formatCurrency(fiNumber)} estimated FI number`} icon={<ArrowUpRight className="h-5 w-5" />} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Asset allocation</CardTitle>
            <CardDescription>High-level allocation across cash, investments, real estate, and personal assets.</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart data={allocation} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Income sources</CardTitle>
            <CardDescription>Reportable inflows grouped by source.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Source</TableHead><TableHead className="text-right">Amount</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {incomeBySource.map(({ category, total }) => (
                  <TableRow key={category.id}>
                    <TableCell>{category.name}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spending trend</CardTitle>
            <CardDescription>Latest month compared with the prior month.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Latest monthly expenses</p>
              <p className="mt-1 text-2xl font-bold">{formatCurrency(latestMonth?.expenses ?? 0)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Month-over-month change</p>
              <p className="mt-1 text-2xl font-bold">{previousMonth ? formatPercent(spendingChange) : '—'}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Annualized expenses</p>
              <p className="mt-1 text-2xl font-bold">{formatCurrency(annualExpenses)}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Rental return analytics</CardTitle>
            <CardDescription>Ownership-adjusted NOI, cap rate, and expense ratio.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead className="text-right">NOI/mo</TableHead>
                  <TableHead className="text-right">Cap rate</TableHead>
                  <TableHead className="text-right">Expense ratio</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rentalAnalytics.map((row) => (
                  <TableRow key={row.property.id}>
                    <TableCell className="font-medium">{row.property.name}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.noi)}</TableCell>
                    <TableCell className="text-right">{formatPercent(row.capRate)}</TableCell>
                    <TableCell className="text-right">{formatPercent(row.expenseRatio)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly expense summary</CardTitle>
            <CardDescription>Income, spending, cash flow, and savings rate by month.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Expenses</TableHead>
                  <TableHead className="text-right">Savings rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthlySummaries.map((summary) => (
                  <TableRow key={summary.month}>
                    <TableCell className="font-medium">{summary.month}</TableCell>
                    <TableCell className="text-right">{formatCurrency(summary.income)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(summary.expenses)}</TableCell>
                    <TableCell className="text-right font-medium">{formatPercent(summary.savingsRate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expenses by category</CardTitle>
            <CardDescription>Monthly spending grouped by category.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow><TableHead>Category</TableHead><TableHead className="text-right">Amount</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {expenseByCategory.map(({ category, total }) => (
                  <TableRow key={category.id}>
                    <TableCell>{category.name}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Rental properties</CardTitle>
            <CardDescription>Gross rent, itemized monthly expenses, and equity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {properties.map((property) => {
              const expenses = property.monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0)
              return (
                <div key={property.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium">{property.name}</p>
                      <p className="text-sm text-slate-500">{property.addressLine1}, {property.city}, {property.state}</p>
                    </div>
                    <p className="text-right font-semibold">{formatCurrency((property.estimatedMarketValue - property.mortgageBalance) * (property.ownershipPercentage / 100))}</p>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                    <div className="rounded-md bg-slate-50 p-3"><span className="text-slate-500">Gross rent</span><br />{formatCurrency(property.grossMonthlyRent)}</div>
                    <div className="rounded-md bg-slate-50 p-3"><span className="text-slate-500">Monthly expenses</span><br />{formatCurrency(expenses)}</div>
                    <div className="rounded-md bg-slate-50 p-3"><span className="text-slate-500">Mortgage rate</span><br />{property.mortgageInterestRate ? `${property.mortgageInterestRate}%` : '—'}</div>
                    <div className="rounded-md bg-slate-50 p-3"><span className="text-slate-500">Ownership</span><br />{property.ownershipPercentage}%</div>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function MetricCard({ title, value, description, icon }: { title: string; value: string; description: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle>
        <div className="text-slate-500">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-slate-500">{description}</p>
      </CardContent>
    </Card>
  )
}

export const Route = createFileRoute('/')({
  loader: () => getFinanceData(),
  component: DashboardPage,
})
