import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createRentalProperty, getFinanceData, type CreatePropertyInput } from '@/data/finance'
import { formatCurrency } from '@/lib/utils'

function PropertiesPage() {
  const { properties } = Route.useLoaderData()
  const router = useRouter()
  const createPropertyFn = useServerFn(createRentalProperty)
  const [message, setMessage] = useState<string>()

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: CreatePropertyInput = {
      name: String(formData.get('name')),
      addressLine1: String(formData.get('addressLine1')),
      city: String(formData.get('city')),
      state: String(formData.get('state')),
      postalCode: String(formData.get('postalCode')),
      grossMonthlyRent: Number(formData.get('grossMonthlyRent') || 0),
      estimatedMarketValue: Number(formData.get('estimatedMarketValue') || 0),
      mortgageBalance: Number(formData.get('mortgageBalance') || 0),
      mortgageInterestRate: Number(formData.get('mortgageInterestRate') || 0),
      ownershipPercentage: Number(formData.get('ownershipPercentage') || 100),
    }
    const result = await createPropertyFn({ data: input })
    setMessage(result.ok ? 'Property created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Rental properties</h1>
          <p className="mt-2 text-slate-600">Track addresses, gross rent, itemized expenses, mortgage balance, and equity.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add rental property</CardTitle>
          <CardDescription>Start with property details and high-level monthly rent/debt values.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-6">
            <Input name="name" placeholder="Property name" required className="md:col-span-2" />
            <Input name="addressLine1" placeholder="Address" required className="md:col-span-2" />
            <Input name="city" placeholder="City" required />
            <Input name="state" placeholder="State" required />
            <Input name="postalCode" placeholder="ZIP" required />
            <Input name="grossMonthlyRent" type="number" step="0.01" placeholder="Gross monthly rent" required />
            <Input name="estimatedMarketValue" type="number" step="0.01" placeholder="Estimated value" required />
            <Input name="mortgageBalance" type="number" step="0.01" placeholder="Mortgage balance" required />
            <Input name="mortgageInterestRate" type="number" step="0.001" placeholder="Interest rate %" />
            <Input name="ownershipPercentage" type="number" step="0.01" min="0" max="100" placeholder="Ownership %" defaultValue="100" required />
            <Button type="submit" className="md:col-span-6">Save property</Button>
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {properties.map((property) => {
          const monthlyExpenses = property.monthlyExpenses.reduce((sum, item) => sum + item.amount, 0)
          const noi = property.grossMonthlyRent - monthlyExpenses
          const equity = property.estimatedMarketValue - property.mortgageBalance
          const ownedEquity = equity * (property.ownershipPercentage / 100)
          return (
            <Card key={property.id}>
              <CardHeader>
                <CardTitle>{property.name}</CardTitle>
                <CardDescription>{property.addressLine1}, {property.city}, {property.state} {property.postalCode}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Stat label="Gross monthly rent" value={formatCurrency(property.grossMonthlyRent)} />
                  <Stat label="Monthly NOI" value={formatCurrency(noi)} />
                  <Stat label="Estimated value" value={formatCurrency(property.estimatedMarketValue)} />
                  <Stat label="Total equity" value={formatCurrency(equity)} />
                  <Stat label="Your equity" value={formatCurrency(ownedEquity)} />
                  <Stat label="Ownership" value={`${property.ownershipPercentage}%`} />
                  <Stat label="Mortgage interest rate" value={property.mortgageInterestRate ? `${property.mortgageInterestRate}%` : '—'} />
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Itemized monthly expenses</h3>
                  <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                    {property.monthlyExpenses.map((expense) => (
                      <div key={expense.label} className="flex items-center justify-between px-4 py-3 text-sm">
                        <span className="text-slate-600">{expense.label}</span>
                        <span className="font-medium">{formatCurrency(expense.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  )
}

export const Route = createFileRoute('/properties')({
  loader: () => getFinanceData(),
  component: PropertiesPage,
})
