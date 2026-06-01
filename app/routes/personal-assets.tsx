import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { createPersonalAsset, getFinanceData, type CreatePersonalAssetInput } from '@/data/finance'
import type { PersonalAsset } from '@/data/domain'
import { formatCurrency } from '@/lib/utils'

function PersonalAssetsPage() {
  const { personalAssets } = Route.useLoaderData()
  const router = useRouter()
  const createPersonalAssetFn = useServerFn(createPersonalAsset)
  const [message, setMessage] = useState<string>()
  const totalIncluded = personalAssets.filter((asset) => asset.includeInNetWorth).reduce((sum, asset) => sum + asset.estimatedValue, 0)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: CreatePersonalAssetInput = {
      name: String(formData.get('name')),
      type: String(formData.get('type')) as PersonalAsset['type'],
      estimatedValue: Number(formData.get('estimatedValue') || 0),
      notes: String(formData.get('notes') || ''),
      includeInNetWorth: formData.get('includeInNetWorth') === 'yes',
    }
    const result = await createPersonalAssetFn({ data: input })
    setMessage(result.ok ? 'Personal asset created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Personal property</h1>
        <p className="mt-2 text-slate-600">Track non-investment personal assets like vehicles, furnishings, jewelry, collectibles, and equipment.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add personal property</CardTitle>
          <CardDescription>Choose whether each item should be included in net worth.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-6">
            <Input name="name" placeholder="Asset name" required className="md:col-span-2" />
            <Select name="type" required>
              <option value="vehicle">Vehicle</option>
              <option value="home_contents">Home contents</option>
              <option value="jewelry">Jewelry</option>
              <option value="collectible">Collectible</option>
              <option value="equipment">Equipment</option>
              <option value="other">Other</option>
            </Select>
            <Input name="estimatedValue" type="number" step="0.01" placeholder="Estimated value" required />
            <Select name="includeInNetWorth" defaultValue="yes">
              <option value="yes">Include in net worth</option>
              <option value="no">Track only</option>
            </Select>
            <Input name="notes" placeholder="Notes" className="md:col-span-6" />
            <Button type="submit" className="md:col-span-6">Save personal property</Button>
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tracked personal property</CardTitle>
          <CardDescription>{formatCurrency(totalIncluded)} currently included in net worth.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Included?</TableHead>
                <TableHead className="text-right">Estimated value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {personalAssets.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell className="font-medium">{asset.name}</TableCell>
                  <TableCell><Badge>{asset.type.replace('_', ' ')}</Badge></TableCell>
                  <TableCell>{asset.notes || '—'}</TableCell>
                  <TableCell>{asset.includeInNetWorth ? 'Yes' : 'No'}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(asset.estimatedValue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/personal-assets')({
  loader: () => getFinanceData(),
  component: PersonalAssetsPage,
})
