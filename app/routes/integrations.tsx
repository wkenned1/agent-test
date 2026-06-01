import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getFinanceData } from '@/data/finance'
import { createIntegrationConnection, getIntegrationConnections, getIntegrationProviderNotes } from '@/data/integrations'
import type { IntegrationConnection } from '@/data/domain'

function IntegrationsPage() {
  const { institutions } = Route.useLoaderData().finance
  const connections = Route.useLoaderData().connections
  const notes = Route.useLoaderData().notes
  const router = useRouter()
  const createConnection = useServerFn(createIntegrationConnection)
  const [message, setMessage] = useState<string>()

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const institutionId = String(formData.get('institutionId') || '')
    const result = await createConnection({
      data: {
        provider: String(formData.get('provider')) as IntegrationConnection['provider'],
        institutionId: institutionId || undefined,
        displayName: String(formData.get('displayName')),
      },
    })
    setMessage(result.ok ? 'Connection placeholder created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">API integrations</h1>
        <p className="mt-2 text-slate-600">Track planned and active provider connections for banks, brokerages, and manual integrations.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ProviderCard title="Plaid" note={notes.plaid} />
        <ProviderCard title="SnapTrade" note={notes.snaptrade} />
        <ProviderCard title="Venmo" note={notes.venmo} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add connection placeholder</CardTitle>
          <CardDescription>This records planned integrations. OAuth/link flows come next.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-5">
            <Input name="displayName" placeholder="Connection name" required className="md:col-span-2" />
            <Select name="provider" required>
              <option value="plaid">Plaid</option>
              <option value="teller">Teller</option>
              <option value="snaptrade">SnapTrade</option>
              <option value="schwab">Schwab direct</option>
              <option value="ibkr">IBKR direct</option>
              <option value="manual">Manual</option>
            </Select>
            <Select name="institutionId" defaultValue="">
              <option value="">No institution</option>
              {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
            </Select>
            <Button type="submit">Create</Button>
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connections</CardTitle>
          <CardDescription>Current stored provider connection records.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Name</TableHead><TableHead>Provider</TableHead><TableHead>Institution</TableHead><TableHead>Status</TableHead><TableHead>Last sync</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {connections.map((connection) => (
                <TableRow key={connection.id}>
                  <TableCell className="font-medium">{connection.displayName}</TableCell>
                  <TableCell><Badge>{connection.provider}</Badge></TableCell>
                  <TableCell>{connection.institutionId ?? '—'}</TableCell>
                  <TableCell>{connection.status}</TableCell>
                  <TableCell>{connection.lastSyncedAt ?? 'Never'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function ProviderCard({ title, note }: { title: string; note: { purpose: string; requiredSecrets: string[]; nextImplementation: string } }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{note.purpose}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-600">
        <div>
          <p className="font-medium text-slate-900">Required secrets</p>
          <p>{note.requiredSecrets.length ? note.requiredSecrets.join(', ') : 'None'}</p>
        </div>
        <div>
          <p className="font-medium text-slate-900">Next implementation</p>
          <p>{note.nextImplementation}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export const Route = createFileRoute('/integrations')({
  loader: async () => ({
    finance: await getFinanceData(),
    connections: await getIntegrationConnections(),
    notes: await getIntegrationProviderNotes(),
  }),
  component: IntegrationsPage,
})
