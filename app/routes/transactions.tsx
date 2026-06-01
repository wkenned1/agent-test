import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { createManualTransaction, getFinanceData, type CreateTransactionInput } from '@/data/finance'
import type { Transaction } from '@/data/domain'
import { cn, formatCurrency } from '@/lib/utils'

function TransactionsPage() {
  const { accounts, categories, properties, transactions } = Route.useLoaderData()
  const router = useRouter()
  const createTransactionFn = useServerFn(createManualTransaction)
  const [message, setMessage] = useState<string>()
  const getAccountName = (id: string) => accounts.find((account) => account.id === id)?.name ?? 'Unknown account'
  const getCategoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? 'Uncategorized'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const propertyId = String(formData.get('propertyId') || '')
    const input: CreateTransactionInput = {
      accountId: String(formData.get('accountId')),
      date: String(formData.get('date')),
      description: String(formData.get('description')),
      amount: Number(formData.get('amount') || 0),
      direction: String(formData.get('direction')) as Transaction['direction'],
      type: String(formData.get('type')) as Transaction['type'],
      categoryId: String(formData.get('categoryId')),
      propertyId: propertyId || undefined,
    }
    const result = await createTransactionFn({ data: input })
    setMessage(result.ok ? 'Transaction created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
          <p className="mt-2 text-slate-600">Review income, expenses, transfers, dividends, rent, and mortgage transactions.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">Upload statement</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add manual transaction</CardTitle>
          <CardDescription>Capture income, expenses, rent, dividends, transfers, and mortgage activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-6">
            <Input name="date" type="date" required />
            <Input name="description" placeholder="Description" required className="md:col-span-2" />
            <Input name="amount" type="number" step="0.01" min="0" placeholder="Amount" required />
            <Select name="direction" required>
              <option value="outflow">Outflow</option>
              <option value="inflow">Inflow</option>
            </Select>
            <Select name="type" required>
              {['expense', 'income', 'transfer', 'investment', 'fee', 'interest', 'dividend', 'rent', 'mortgage', 'tax', 'other'].map((type) => <option key={type} value={type}>{type}</option>)}
            </Select>
            <Select name="accountId" required className="md:col-span-2">
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
            </Select>
            <Select name="categoryId" required className="md:col-span-2">
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </Select>
            <Select name="propertyId" defaultValue="" className="md:col-span-2">
              <option value="">No property</option>
              {properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
            </Select>
            <Button type="submit" className="md:col-span-6">Save transaction</Button>
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>May activity</CardTitle>
          <CardDescription>Transfers are tracked but excluded from savings-rate reports.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{transaction.date}</TableCell>
                  <TableCell className="font-medium">{transaction.description}</TableCell>
                  <TableCell>{getAccountName(transaction.accountId)}</TableCell>
                  <TableCell>{getCategoryName(transaction.categoryId)}</TableCell>
                  <TableCell><Badge>{transaction.type}</Badge></TableCell>
                  <TableCell className={cn('text-right font-semibold', transaction.direction === 'inflow' ? 'text-emerald-700' : 'text-slate-950')}>
                    {transaction.direction === 'inflow' ? '+' : '-'}{formatCurrency(transaction.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/transactions')({
  loader: () => getFinanceData(),
  component: TransactionsPage,
})
