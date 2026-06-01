import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getFinanceData } from '@/data/finance'
import { createCsvImport, getImportBatches } from '@/data/imports'
import type { ImportBatch } from '@/data/domain'
import { formatCurrency } from '@/lib/utils'

function ImportsPage() {
  const { accounts } = Route.useLoaderData().finance
  const { batches, importedTransactions } = Route.useLoaderData().imports
  const router = useRouter()
  const createCsvImportFn = useServerFn(createCsvImport)
  const [message, setMessage] = useState<string>()

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const file = formData.get('file')
    if (!(file instanceof File)) return

    const result = await createCsvImportFn({
      data: {
        accountId: String(formData.get('accountId')),
        source: String(formData.get('source')) as ImportBatch['source'],
        fileName: file.name,
        csvText: await file.text(),
      },
    })
    setMessage(result.ok ? `Created import batch with ${result.importedCount} parsed transactions.` : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Statement imports</h1>
        <p className="mt-2 text-slate-600">Upload CSV exports from banks, brokerages, credit cards, or Venmo for review before committing.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload CSV</CardTitle>
          <CardDescription>Supports generic Date / Description / Amount columns and common Debit/Credit variants.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-5">
            <Select name="accountId" required className="md:col-span-2">
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
            </Select>
            <Select name="source" required>
              <option value="generic_csv">Generic CSV</option>
              <option value="chase_csv">Chase CSV</option>
              <option value="keybank_csv">KeyBank CSV</option>
              <option value="schwab_csv">Schwab CSV</option>
              <option value="ibkr_csv">IBKR CSV</option>
              <option value="robinhood_csv">Robinhood CSV</option>
              <option value="venmo_csv">Venmo CSV</option>
            </Select>
            <Input name="file" type="file" accept=".csv,text/csv" required />
            <Button type="submit">Upload</Button>
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import batches</CardTitle>
          <CardDescription>Parsed transactions are staged for review.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>File</TableHead><TableHead>Source</TableHead><TableHead>Status</TableHead><TableHead>Created</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {batches.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium">{batch.fileName}</TableCell>
                  <TableCell>{batch.source}</TableCell>
                  <TableCell>{batch.status}</TableCell>
                  <TableCell>{batch.createdAt}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Staged transactions</CardTitle>
          <CardDescription>Next step will be accept/ignore/deduplicate actions.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {importedTransactions.slice(0, 50).map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{transaction.date}</TableCell>
                  <TableCell className="font-medium">{transaction.description}</TableCell>
                  <TableCell>{transaction.status}</TableCell>
                  <TableCell className="text-right">{transaction.direction === 'inflow' ? '+' : '-'}{formatCurrency(transaction.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/imports')({
  loader: async () => ({ finance: await getFinanceData(), imports: await getImportBatches() }),
  component: ImportsPage,
})
