import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { CalendarDays } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  createAvailabilityWindow,
  createCalendarConnection,
  getAvailabilityWindows,
  getCalendarConnections,
  getCalendarIntegrationNotes,
  getScheduleSuggestions,
  type CreateAvailabilityWindowInput,
  type CreateCalendarConnectionInput,
} from '@/data/schedule'
import type { CalendarConnection, WorkArea } from '@/data/domain'

const areaLabels: Record<WorkArea, string> = {
  job: 'Job',
  contract: 'Contract work',
  personal_project: 'Personal projects',
  education: 'Education',
}

const dayLabels = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function SchedulePage() {
  const { windows, connections, suggestions, notes } = Route.useLoaderData()
  const router = useRouter()
  const createWindow = useServerFn(createAvailabilityWindow)
  const createConnection = useServerFn(createCalendarConnection)
  const [message, setMessage] = useState<string>()

  async function onWindowSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: CreateAvailabilityWindowInput = {
      area: String(formData.get('area')) as WorkArea,
      dayOfWeek: Number(formData.get('dayOfWeek')),
      startTime: String(formData.get('startTime')),
      endTime: String(formData.get('endTime')),
    }
    const result = await createWindow({ data: input })
    setMessage(result.ok ? 'Availability window added.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  async function onConnectionSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: CreateCalendarConnectionInput = {
      provider: String(formData.get('provider')) as CalendarConnection['provider'],
      displayName: String(formData.get('displayName')),
      externalCalendarId: String(formData.get('externalCalendarId') || ''),
    }
    const result = await createConnection({ data: input })
    setMessage(result.ok ? 'Calendar connection placeholder created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-sky-700">Work scheduler</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Schedule suggestions</h1>
        <p className="mt-2 text-slate-600">Set open time windows by area and generate suggested task blocks from your estimates.</p>
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Add availability</CardTitle>
            <CardDescription>Define recurring open time for each task area.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onWindowSubmit} className="grid gap-3 md:grid-cols-5">
              <Select name="area" required>
                <option value="job">Job</option>
                <option value="contract">Contract work</option>
                <option value="personal_project">Personal project</option>
                <option value="education">Education</option>
              </Select>
              <Select name="dayOfWeek" required>
                {dayLabels.map((day, index) => <option key={day} value={index}>{day}</option>)}
              </Select>
              <Input name="startTime" type="time" required />
              <Input name="endTime" type="time" required />
              <Button type="submit">Add</Button>
            </form>
            {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Calendar connection</CardTitle>
            <CardDescription>Placeholder records for Google Calendar and Outlook OAuth integrations.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onConnectionSubmit} className="grid gap-3 md:grid-cols-4">
              <Input name="displayName" placeholder="Calendar name" required />
              <Select name="provider" required>
                <option value="google">Google Calendar</option>
                <option value="outlook">Outlook</option>
              </Select>
              <Input name="externalCalendarId" placeholder="Calendar ID optional" />
              <Button type="submit">Create</Button>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Open time windows</CardTitle>
            <CardDescription>Recurring weekly availability by area.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {windows.map((window) => (
              <div key={window.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm">
                <div>
                  <p className="font-medium">{areaLabels[window.area]}</p>
                  <p className="text-slate-500">{dayLabels[window.dayOfWeek]} · {window.startTime}–{window.endTime}</p>
                </div>
                <Badge>{window.area.replace('_', ' ')}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CalendarDays className="h-5 w-5" /> Suggested schedule</CardTitle>
            <CardDescription>Generated from active tasks, estimates, due dates, and open windows over the next 21 days.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {suggestions.length ? suggestions.map((suggestion) => (
              <div key={`${suggestion.taskId}-${suggestion.date}-${suggestion.startTime}`} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{suggestion.taskTitle}</p>
                    <p className="mt-1 text-sm text-slate-500">{suggestion.date} · {suggestion.startTime}–{suggestion.endTime}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge>{areaLabels[suggestion.area]}</Badge>
                    <Badge>{suggestion.hours}h</Badge>
                  </div>
                </div>
              </div>
            )) : <p className="text-sm text-slate-500">No suggestions yet. Add active tasks and availability windows.</p>}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ProviderCard title="Google Calendar" note={notes.google} />
        <ProviderCard title="Outlook" note={notes.outlook} />
        <Card>
          <CardHeader>
            <CardTitle>Connections</CardTitle>
            <CardDescription>Stored calendar connection placeholders.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {connections.length ? connections.map((connection) => (
              <div key={connection.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="font-medium">{connection.displayName}</p>
                <p className="text-slate-500">{connection.provider} · {connection.status}</p>
              </div>
            )) : <p className="text-sm text-slate-500">No calendar connections yet.</p>}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function ProviderCard({ title, note }: { title: string; note: { requiredSecrets: string[]; scopes: string[]; nextImplementation: string } }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Calendar sync integration plan.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-600">
        <div><p className="font-medium text-slate-900">Required secrets</p><p>{note.requiredSecrets.join(', ')}</p></div>
        <div><p className="font-medium text-slate-900">Scopes</p><p>{note.scopes.join(', ')}</p></div>
        <div><p className="font-medium text-slate-900">Next</p><p>{note.nextImplementation}</p></div>
      </CardContent>
    </Card>
  )
}

export const Route = createFileRoute('/schedule')({
  loader: async () => ({
    windows: await getAvailabilityWindows(),
    connections: await getCalendarConnections(),
    suggestions: await getScheduleSuggestions(),
    notes: await getCalendarIntegrationNotes(),
  }),
  component: SchedulePage,
})
