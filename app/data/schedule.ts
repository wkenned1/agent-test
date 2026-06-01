import { createServerFn } from '@tanstack/react-start'
import type { AvailabilityWindow, CalendarConnection, ScheduleSuggestion, WorkArea, WorkTask } from './domain'
import { getWorkTasks } from './tasks'

type D1DatabaseLike = {
  prepare: (query: string) => {
    bind: (...values: unknown[]) => D1PreparedStatementLike
    all: <T = unknown>() => Promise<{ results?: T[] }>
    run: () => Promise<unknown>
  }
}

type D1PreparedStatementLike = {
  bind: (...values: unknown[]) => D1PreparedStatementLike
  all: <T = unknown>() => Promise<{ results?: T[] }>
  run: () => Promise<unknown>
}

export type CreateAvailabilityWindowInput = Omit<AvailabilityWindow, 'id'>
export type CreateCalendarConnectionInput = {
  provider: CalendarConnection['provider']
  displayName: string
  externalCalendarId?: string
}

type AvailabilityWindowRow = {
  id: string
  area: WorkArea
  day_of_week: number
  start_time: string
  end_time: string
}

type CalendarConnectionRow = {
  id: string
  provider: CalendarConnection['provider']
  display_name: string
  status: CalendarConnection['status']
  external_calendar_id: string | null
  last_synced_at: string | null
}

const fallbackAvailabilityWindows: AvailabilityWindow[] = [
  { id: 'fallback-job-mon', area: 'job', dayOfWeek: 1, startTime: '09:00', endTime: '12:00' },
  { id: 'fallback-contract-thu', area: 'contract', dayOfWeek: 4, startTime: '18:00', endTime: '20:00' },
  { id: 'fallback-project-sat', area: 'personal_project', dayOfWeek: 6, startTime: '10:00', endTime: '12:00' },
  { id: 'fallback-education-sun', area: 'education', dayOfWeek: 0, startTime: '09:00', endTime: '11:00' },
]

async function getDb(): Promise<D1DatabaseLike | undefined> {
  try {
    const { env } = await import('cloudflare:workers')
    return (env as unknown as { DB?: D1DatabaseLike }).DB
  } catch {
    return undefined
  }
}

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function toDateString(date: Date) {
  return date.toISOString().slice(0, 10)
}

function buildSuggestions(tasks: WorkTask[], windows: AvailabilityWindow[]): ScheduleSuggestion[] {
  const activeTasks = tasks
    .filter((task) => task.status !== 'done' && task.status !== 'archived')
    .sort((a, b) => (a.dueDate ?? '9999-99-99').localeCompare(b.dueDate ?? '9999-99-99'))
  const remaining = new Map(activeTasks.map((task) => [task.id, task.estimatedHours]))
  const suggestions: ScheduleSuggestion[] = []
  const today = new Date()

  for (let offset = 0; offset < 21; offset += 1) {
    const date = addDays(today, offset)
    const dayWindows = windows.filter((window) => window.dayOfWeek === date.getDay())

    for (const window of dayWindows) {
      let cursor = timeToMinutes(window.startTime)
      const end = timeToMinutes(window.endTime)
      const matchingTasks = activeTasks.filter((task) => task.area === window.area && (remaining.get(task.id) ?? 0) > 0)

      for (const task of matchingTasks) {
        const availableHours = (end - cursor) / 60
        const remainingHours = remaining.get(task.id) ?? 0
        if (availableHours <= 0 || remainingHours <= 0) break

        const hours = Math.min(availableHours, remainingHours, 2)
        const startTime = minutesToTime(cursor)
        const endTime = minutesToTime(cursor + Math.round(hours * 60))
        suggestions.push({
          taskId: task.id,
          taskTitle: task.title,
          area: task.area,
          date: toDateString(date),
          startTime,
          endTime,
          hours,
        })
        remaining.set(task.id, remainingHours - hours)
        cursor += Math.round(hours * 60)
      }
    }
  }

  return suggestions.slice(0, 30)
}

export const getAvailabilityWindows = createServerFn({ method: 'GET' }).handler(async (): Promise<AvailabilityWindow[]> => {
  const db = await getDb()
  if (!db) return fallbackAvailabilityWindows

  const rows = await db.prepare(
    'SELECT id, area, day_of_week, start_time, end_time FROM availability_windows ORDER BY day_of_week, start_time',
  ).all<AvailabilityWindowRow>()

  return (rows.results ?? []).map((row) => ({
    id: row.id,
    area: row.area,
    dayOfWeek: row.day_of_week,
    startTime: row.start_time,
    endTime: row.end_time,
  }))
})

export const createAvailabilityWindow = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateAvailabilityWindowInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only schedule data.' }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO availability_windows (id, area, day_of_week, start_time, end_time)
       VALUES (?, ?, ?, ?, ?)`,
    ).bind(id, data.area, data.dayOfWeek, data.startTime, data.endTime).run()

    return { ok: true, id }
  })

export const getCalendarConnections = createServerFn({ method: 'GET' }).handler(async (): Promise<CalendarConnection[]> => {
  const db = await getDb()
  if (!db) return []

  const rows = await db.prepare(
    'SELECT id, provider, display_name, status, external_calendar_id, last_synced_at FROM calendar_connections ORDER BY created_at DESC',
  ).all<CalendarConnectionRow>()

  return (rows.results ?? []).map((row) => ({
    id: row.id,
    provider: row.provider,
    displayName: row.display_name,
    status: row.status,
    externalCalendarId: row.external_calendar_id ?? undefined,
    lastSyncedAt: row.last_synced_at ?? undefined,
  }))
})

export const createCalendarConnection = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateCalendarConnectionInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; calendar connections require D1.' }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO calendar_connections (id, provider, display_name, status, external_calendar_id)
       VALUES (?, ?, ?, 'pending', ?)`,
    ).bind(id, data.provider, data.displayName, data.externalCalendarId || null).run()

    return { ok: true, id }
  })

export const getScheduleSuggestions = createServerFn({ method: 'GET' }).handler(async (): Promise<ScheduleSuggestion[]> => {
  const [tasks, windows] = await Promise.all([getWorkTasks(), getAvailabilityWindows()])
  return buildSuggestions(tasks, windows)
})

export const getCalendarIntegrationNotes = createServerFn({ method: 'GET' }).handler(async () => ({
  google: {
    requiredSecrets: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    scopes: ['https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/calendar.readonly'],
    nextImplementation: 'Add OAuth callback routes, store refresh token as a secret reference, read busy blocks, then create suggested task events.',
  },
  outlook: {
    requiredSecrets: ['MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET', 'MICROSOFT_TENANT_ID'],
    scopes: ['Calendars.ReadWrite', 'offline_access'],
    nextImplementation: 'Add Microsoft identity OAuth flow, read calendarView busy blocks, then create Outlook events from accepted suggestions.',
  },
}))
