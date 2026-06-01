import { createServerFn } from '@tanstack/react-start'
import type { WorkTask } from './domain'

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

export type CreateWorkTaskInput = {
  area: WorkTask['area']
  title: string
  details?: string
  estimatedHours: number
  dueDate?: string
}

type WorkTaskRow = {
  id: string
  area: WorkTask['area']
  title: string
  details: string | null
  estimated_hours: number
  status: WorkTask['status']
  due_date: string | null
  created_at: string
}

const fallbackTasks: WorkTask[] = [
  {
    id: 'fallback-job-1',
    area: 'job',
    title: 'Prepare weekly status update',
    details: 'Summarize shipped work, blockers, and priorities for next week.',
    estimatedHours: 1,
    status: 'todo',
    dueDate: '2026-06-05',
    createdAt: '2026-05-31',
  },
  {
    id: 'fallback-education-1',
    area: 'education',
    title: 'Read Cloudflare D1 docs',
    details: 'Focus on migrations, local dev, and backups.',
    estimatedHours: 2,
    status: 'in_progress',
    createdAt: '2026-05-31',
  },
]

async function getDb(): Promise<D1DatabaseLike | undefined> {
  try {
    const { env } = await import('cloudflare:workers')
    return (env as unknown as { DB?: D1DatabaseLike }).DB
  } catch {
    return undefined
  }
}

export const getWorkTasks = createServerFn({ method: 'GET' }).handler(async (): Promise<WorkTask[]> => {
  const db = await getDb()
  if (!db) return fallbackTasks

  const rows = await db.prepare(
    'SELECT id, area, title, details, estimated_hours, status, due_date, created_at FROM work_tasks WHERE status != \'archived\' ORDER BY CASE status WHEN \'in_progress\' THEN 0 WHEN \'todo\' THEN 1 WHEN \'done\' THEN 2 ELSE 3 END, due_date IS NULL, due_date, created_at DESC',
  ).all<WorkTaskRow>()

  return (rows.results ?? []).map((row) => ({
    id: row.id,
    area: row.area,
    title: row.title,
    details: row.details ?? undefined,
    estimatedHours: row.estimated_hours,
    status: row.status,
    dueDate: row.due_date ?? undefined,
    createdAt: row.created_at,
  }))
})

export const createWorkTask = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateWorkTaskInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only task data.' }
    }

    const id = crypto.randomUUID()
    await db.prepare(
      `INSERT INTO work_tasks (id, area, title, details, estimated_hours, status, due_date)
       VALUES (?, ?, ?, ?, ?, 'todo', ?)`,
    ).bind(
      id,
      data.area,
      data.title,
      data.details || null,
      data.estimatedHours,
      data.dueDate || null,
    ).run()

    return { ok: true, id }
  })

export const updateWorkTaskStatus = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string; status: WorkTask['status'] }) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) {
      return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only task data.' }
    }

    await db.prepare(
      'UPDATE work_tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    ).bind(data.status, data.id).run()

    return { ok: true }
  })
