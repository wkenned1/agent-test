import { createServerFn } from '@tanstack/react-start'
import type { DailyPracticeQuestion, EducationCurriculum, EducationCurriculumItem, EducationTopic } from './domain'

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

export type EducationData = {
  topics: EducationTopic[]
  curriculums: EducationCurriculum[]
  curriculumItems: EducationCurriculumItem[]
  dailyQuestions: DailyPracticeQuestion[]
}

export type CreateEducationTopicInput = Pick<EducationTopic, 'name' | 'description' | 'priority'>
export type CreateCurriculumInput = Pick<EducationCurriculum, 'title' | 'description' | 'goal' | 'status'>
export type CreateCurriculumItemInput = Omit<EducationCurriculumItem, 'id' | 'status' | 'position'>
export type CreateDailyQuestionInput = Omit<DailyPracticeQuestion, 'id' | 'status'>

export type GeneratePracticeQuestionsInput = {
  topicId?: string
  curriculumId?: string
  difficulty: DailyPracticeQuestion['difficulty']
  dueDate: string
  count: number
  focus?: string
}

type TopicRow = {
  id: string
  name: string
  description: string | null
  priority: EducationTopic['priority']
  created_at: string
}

type CurriculumRow = {
  id: string
  title: string
  description: string | null
  goal: string | null
  status: EducationCurriculum['status']
  created_at: string
}

type CurriculumItemRow = {
  id: string
  curriculum_id: string
  title: string
  type: EducationCurriculumItem['type']
  url: string | null
  estimated_hours: number
  status: EducationCurriculumItem['status']
  position: number
}

type QuestionRow = {
  id: string
  topic_id: string | null
  curriculum_id: string | null
  question: string
  answer: string | null
  difficulty: DailyPracticeQuestion['difficulty']
  due_date: string
  status: DailyPracticeQuestion['status']
}

const today = new Date().toISOString().slice(0, 10)

const fallbackData: EducationData = {
  topics: [
    { id: 'topic-ai', name: 'AI systems', description: 'LLMs, agents, evals, and product integration.', priority: 'high', createdAt: today },
    { id: 'topic-finance', name: 'Real estate finance', description: 'Rental analysis, debt, and tax concepts.', priority: 'medium', createdAt: today },
  ],
  curriculums: [
    { id: 'curr-cloudflare', title: 'Cloudflare full-stack apps', description: 'Workers, D1, R2, Queues, and TanStack Start.', goal: 'Ship a durable personal operating system app.', status: 'active', createdAt: today },
  ],
  curriculumItems: [
    { id: 'item-d1', curriculumId: 'curr-cloudflare', title: 'Study D1 migrations and backups', type: 'article', estimatedHours: 2, status: 'todo', position: 0 },
  ],
  dailyQuestions: [
    { id: 'q-1', topicId: 'topic-ai', question: 'What is one way to evaluate whether an AI-generated finance recommendation is safe?', difficulty: 'medium', dueDate: today, status: 'new' },
  ],
}

async function getCloudflareEnv(): Promise<Record<string, unknown>> {
  try {
    const { env } = await import('cloudflare:workers')
    return env as unknown as Record<string, unknown>
  } catch {
    return {}
  }
}

async function getEnvValue(name: string): Promise<string | undefined> {
  const cloudflareEnv = await getCloudflareEnv()
  const value = cloudflareEnv[name]
  if (typeof value === 'string') return value

  const globalProcess = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
  return globalProcess.process?.env?.[name]
}

async function getDb(): Promise<D1DatabaseLike | undefined> {
  const cloudflareEnv = await getCloudflareEnv()
  return cloudflareEnv.DB as D1DatabaseLike | undefined
}

export const getEducationData = createServerFn({ method: 'GET' }).handler(async (): Promise<EducationData> => {
  const db = await getDb()
  if (!db) return fallbackData

  const [topicRows, curriculumRows, itemRows, questionRows] = await Promise.all([
    db.prepare('SELECT id, name, description, priority, created_at FROM education_topics ORDER BY CASE priority WHEN \'high\' THEN 0 WHEN \'medium\' THEN 1 ELSE 2 END, name').all<TopicRow>(),
    db.prepare('SELECT id, title, description, goal, status, created_at FROM education_curriculums WHERE status != \'archived\' ORDER BY created_at DESC').all<CurriculumRow>(),
    db.prepare('SELECT id, curriculum_id, title, type, url, estimated_hours, status, position FROM education_curriculum_items ORDER BY curriculum_id, position, created_at').all<CurriculumItemRow>(),
    db.prepare('SELECT id, topic_id, curriculum_id, question, answer, difficulty, due_date, status FROM daily_practice_questions ORDER BY due_date, created_at DESC').all<QuestionRow>(),
  ])

  return {
    topics: (topicRows.results ?? []).map((row) => ({ id: row.id, name: row.name, description: row.description ?? undefined, priority: row.priority, createdAt: row.created_at })),
    curriculums: (curriculumRows.results ?? []).map((row) => ({ id: row.id, title: row.title, description: row.description ?? undefined, goal: row.goal ?? undefined, status: row.status, createdAt: row.created_at })),
    curriculumItems: (itemRows.results ?? []).map((row) => ({ id: row.id, curriculumId: row.curriculum_id, title: row.title, type: row.type, url: row.url ?? undefined, estimatedHours: row.estimated_hours, status: row.status, position: row.position })),
    dailyQuestions: (questionRows.results ?? []).map((row) => ({ id: row.id, topicId: row.topic_id ?? undefined, curriculumId: row.curriculum_id ?? undefined, question: row.question, answer: row.answer ?? undefined, difficulty: row.difficulty, dueDate: row.due_date, status: row.status })),
  }
})

export const createEducationTopic = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateEducationTopicInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only education data.' }
    const id = crypto.randomUUID()
    await db.prepare('INSERT INTO education_topics (id, name, description, priority) VALUES (?, ?, ?, ?)')
      .bind(id, data.name, data.description || null, data.priority).run()
    return { ok: true, id }
  })

export const createCurriculum = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateCurriculumInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only education data.' }
    const id = crypto.randomUUID()
    await db.prepare('INSERT INTO education_curriculums (id, title, description, goal, status) VALUES (?, ?, ?, ?, ?)')
      .bind(id, data.title, data.description || null, data.goal || null, data.status).run()
    return { ok: true, id }
  })

export const createCurriculumItem = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateCurriculumItemInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only education data.' }
    const positionRows = await db.prepare('SELECT COUNT(*) as count FROM education_curriculum_items WHERE curriculum_id = ?').bind(data.curriculumId).all<{ count: number }>()
    const position = positionRows.results?.[0]?.count ?? 0
    const id = crypto.randomUUID()
    await db.prepare('INSERT INTO education_curriculum_items (id, curriculum_id, title, type, url, estimated_hours, position) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, data.curriculumId, data.title, data.type, data.url || null, data.estimatedHours, position).run()
    return { ok: true, id }
  })

export const createDailyQuestion = createServerFn({ method: 'POST' })
  .inputValidator((input: CreateDailyQuestionInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only education data.' }
    const id = crypto.randomUUID()
    await db.prepare('INSERT INTO daily_practice_questions (id, topic_id, curriculum_id, question, answer, difficulty, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, data.topicId || null, data.curriculumId || null, data.question, data.answer || null, data.difficulty, data.dueDate).run()
    return { ok: true, id }
  })

export const generatePracticeQuestions = createServerFn({ method: 'POST' })
  .inputValidator((input: GeneratePracticeQuestionsInput) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; generated questions need D1 to be saved.' }

    const apiKey = await getEnvValue('OPENAI_API_KEY')
    if (!apiKey) return { ok: false, reason: 'OPENAI_API_KEY is not configured. Add it as a Cloudflare secret or local .dev.vars value.' }

    const educationData = await getEducationData()
    const topic = educationData.topics.find((item) => item.id === data.topicId)
    const curriculum = educationData.curriculums.find((item) => item.id === data.curriculumId)
    const curriculumItems = educationData.curriculumItems.filter((item) => item.curriculumId === data.curriculumId)
    const model = (await getEnvValue('OPENAI_MODEL')) ?? 'gpt-4o-mini'
    const count = Math.max(1, Math.min(data.count, 10))

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You generate concise active-recall practice questions for a personal learning system. Return only valid JSON with a questions array. Each item must have question and optional expectedAnswer strings. Questions should test understanding, not trivia.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              count,
              difficulty: data.difficulty,
              dueDate: data.dueDate,
              focus: data.focus,
              topic,
              curriculum,
              curriculumItems,
            }),
          },
        ],
      }),
    })

    if (!response.ok) return { ok: false, reason: `OpenAI request failed: ${response.status} ${response.statusText}` }

    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> }
    const content = payload.choices?.[0]?.message?.content
    if (!content) return { ok: false, reason: 'OpenAI returned an empty response.' }

    let questions: Array<{ question: string; expectedAnswer?: string }>
    try {
      const parsed = JSON.parse(content) as { questions?: Array<{ question?: string; expectedAnswer?: string }> }
      questions = (parsed.questions ?? [])
        .filter((item) => typeof item.question === 'string' && item.question.trim().length > 0)
        .slice(0, count)
        .map((item) => ({ question: item.question!.trim(), expectedAnswer: item.expectedAnswer?.trim() }))
    } catch {
      return { ok: false, reason: 'OpenAI returned invalid JSON.' }
    }

    if (!questions.length) return { ok: false, reason: 'OpenAI did not generate any usable questions.' }

    for (const item of questions) {
      await db.prepare('INSERT INTO daily_practice_questions (id, topic_id, curriculum_id, question, answer, difficulty, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), data.topicId || null, data.curriculumId || null, item.question, item.expectedAnswer || null, data.difficulty, data.dueDate).run()
    }

    return { ok: true, generatedCount: questions.length }
  })

export const answerDailyQuestion = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string; answer: string }) => input)
  .handler(async ({ data }) => {
    const db = await getDb()
    if (!db) return { ok: false, reason: 'D1 DB binding is not configured; using mock read-only education data.' }
    await db.prepare('UPDATE daily_practice_questions SET answer = ?, status = \'answered\' WHERE id = ?').bind(data.answer, data.id).run()
    return { ok: true }
  })
