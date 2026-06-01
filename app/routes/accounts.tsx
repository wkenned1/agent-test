import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { createAccount, getFinanceData, type CreateAccountInput } from '@/data/finance'
import type { Account } from '@/data/domain'
import { formatCurrency } from '@/lib/utils'

function AccountsPage() {
  const { accounts, institutions } = Route.useLoaderData()
  const router = useRouter()
  const createAccountFn = useServerFn(createAccount)
  const [message, setMessage] = useState<string>()
  const getInstitutionName = (id: string) => institutions.find((institution) => institution.id === id)?.name ?? 'Unknown'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: CreateAccountInput = {
      institutionId: String(formData.get('institutionId')),
      name: String(formData.get('name')),
      type: String(formData.get('type')) as Account['type'],
      taxTreatment: String(formData.get('taxTreatment') || '') as CreateAccountInput['taxTreatment'],
      balance: Number(formData.get('balance') || 0),
    }
    const result = await createAccountFn({ data: input })
    setMessage(result.ok ? 'Account created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Accounts</h1>
          <p className="mt-2 text-slate-600">List bank, credit card, brokerage, and retirement accounts.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add account</CardTitle>
          <CardDescription>Create bank, credit card, brokerage, or retirement accounts.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-6">
            <Input name="name" placeholder="Account name" required className="md:col-span-2" />
            <Select name="institutionId" required>
              {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
            </Select>
            <Select name="type" required>
              {['checking', 'savings', 'credit_card', 'brokerage', 'retirement', 'loan', 'mortgage', 'cash', 'other'].map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}
            </Select>
            <Select name="taxTreatment" defaultValue="">
              <option value="">No tax treatment</option>
              <option value="taxable">Taxable</option>
              <option value="traditional_retirement">Traditional retirement</option>
              <option value="roth_retirement">Roth retirement</option>
              <option value="hsa">HSA</option>
            </Select>
            <Input name="balance" type="number" step="0.01" placeholder="Balance" required />
            <Button type="submit" className="md:col-span-6">Save account</Button>
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tracked accounts</CardTitle>
          <CardDescription>MVP data is currently mocked; next step is persisted CRUD.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Institution</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Tax treatment</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">{account.name}</TableCell>
                  <TableCell>{getInstitutionName(account.institutionId)}</TableCell>
                  <TableCell><Badge>{account.type.replace('_', ' ')}</Badge></TableCell>
                  <TableCell>{account.taxTreatment ? <Badge className="bg-sky-100 text-sky-800">{account.taxTreatment.replace('_', ' ')}</Badge> : '—'}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(account.balance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/accounts')({
  loader: () => getFinanceData(),
  component: AccountsPage,
})
