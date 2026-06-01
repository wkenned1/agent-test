import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { BookOpen, Brain, GraduationCap, ListChecks } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  answerDailyQuestion,
  createCurriculum,
  createCurriculumItem,
  createDailyQuestion,
  createEducationTopic,
  generatePracticeQuestions,
  getEducationData,
  type CreateCurriculumInput,
  type CreateCurriculumItemInput,
  type CreateDailyQuestionInput,
  type CreateEducationTopicInput,
  type GeneratePracticeQuestionsInput,
} from '@/data/education'
import type { DailyPracticeQuestion, EducationCurriculum, EducationCurriculumItem, EducationTopic } from '@/data/domain'

function EducationPage() {
  const { topics, curriculums, curriculumItems, dailyQuestions } = Route.useLoaderData()
  const router = useRouter()
  const createTopic = useServerFn(createEducationTopic)
  const createCurriculumFn = useServerFn(createCurriculum)
  const createItem = useServerFn(createCurriculumItem)
  const createQuestion = useServerFn(createDailyQuestion)
  const generateQuestions = useServerFn(generatePracticeQuestions)
  const answerQuestion = useServerFn(answerDailyQuestion)
  const [message, setMessage] = useState<string>()

  const activeQuestions = dailyQuestions.filter((question) => question.status === 'new')
  const totalCurriculumHours = curriculumItems.filter((item) => item.status !== 'done').reduce((sum, item) => sum + item.estimatedHours, 0)

  async function handleResult(result: { ok: boolean; reason?: string }, form: HTMLFormElement) {
    setMessage(result.ok ? 'Saved.' : result.reason)
    if (result.ok) {
      form.reset()
      await router.invalidate()
    }
  }

  async function onTopicSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const input: CreateEducationTopicInput = {
      name: String(formData.get('name')),
      description: String(formData.get('description') || ''),
      priority: String(formData.get('priority')) as EducationTopic['priority'],
    }
    await handleResult(await createTopic({ data: input }), form)
  }

  async function onCurriculumSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const input: CreateCurriculumInput = {
      title: String(formData.get('title')),
      description: String(formData.get('description') || ''),
      goal: String(formData.get('goal') || ''),
      status: String(formData.get('status')) as EducationCurriculum['status'],
    }
    await handleResult(await createCurriculumFn({ data: input }), form)
  }

  async function onItemSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const input: CreateCurriculumItemInput = {
      curriculumId: String(formData.get('curriculumId')),
      title: String(formData.get('title')),
      type: String(formData.get('type')) as EducationCurriculumItem['type'],
      url: String(formData.get('url') || ''),
      estimatedHours: Number(formData.get('estimatedHours') || 0),
    }
    await handleResult(await createItem({ data: input }), form)
  }

  async function onQuestionSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const input: CreateDailyQuestionInput = {
      topicId: String(formData.get('topicId') || '') || undefined,
      curriculumId: String(formData.get('curriculumId') || '') || undefined,
      question: String(formData.get('question')),
      answer: String(formData.get('answer') || ''),
      difficulty: String(formData.get('difficulty')) as DailyPracticeQuestion['difficulty'],
      dueDate: String(formData.get('dueDate')),
    }
    await handleResult(await createQuestion({ data: input }), form)
  }

  async function onGenerateQuestions(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const input: GeneratePracticeQuestionsInput = {
      topicId: String(formData.get('topicId') || '') || undefined,
      curriculumId: String(formData.get('curriculumId') || '') || undefined,
      difficulty: String(formData.get('difficulty')) as DailyPracticeQuestion['difficulty'],
      dueDate: String(formData.get('dueDate')),
      count: Number(formData.get('count') || 3),
      focus: String(formData.get('focus') || ''),
    }
    const result = await generateQuestions({ data: input })
    setMessage(result.ok ? `Generated ${result.generatedCount} practice questions.` : result.reason)
    if (result.ok) {
      form.reset()
      await router.invalidate()
    }
  }

  async function onAnswer(event: React.FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    await handleResult(await answerQuestion({ data: { id, answer: String(formData.get('answer')) } }), form)
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-sky-700">Education dashboard</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Learning system</h1>
        <p className="mt-2 text-slate-600">Track topics of interest, custom curriculums, and daily practice questions.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Topics" value={String(topics.length)} description="Areas of interest" icon={<Brain className="h-5 w-5" />} />
        <SummaryCard title="Curriculums" value={String(curriculums.length)} description="Learning plans" icon={<BookOpen className="h-5 w-5" />} />
        <SummaryCard title="Practice due" value={String(activeQuestions.length)} description="New questions" icon={<ListChecks className="h-5 w-5" />} />
        <SummaryCard title="Remaining study" value={`${totalCurriculumHours}h`} description="Open curriculum items" icon={<GraduationCap className="h-5 w-5" />} />
      </section>

      {message ? <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-600">{message}</div> : null}

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Add topic</CardTitle><CardDescription>Capture interests and learning priorities.</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={onTopicSubmit} className="grid gap-3 md:grid-cols-4">
              <Input name="name" placeholder="Topic name" required className="md:col-span-2" />
              <Select name="priority" defaultValue="medium"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Select>
              <Button type="submit">Save</Button>
              <Input name="description" placeholder="Description" className="md:col-span-4" />
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Add curriculum</CardTitle><CardDescription>Create a custom learning plan.</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={onCurriculumSubmit} className="grid gap-3 md:grid-cols-4">
              <Input name="title" placeholder="Curriculum title" required className="md:col-span-2" />
              <Select name="status" defaultValue="planned"><option value="planned">Planned</option><option value="active">Active</option><option value="completed">Completed</option></Select>
              <Button type="submit">Save</Button>
              <Input name="goal" placeholder="Goal" className="md:col-span-4" />
              <Input name="description" placeholder="Description" className="md:col-span-4" />
            </form>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Add curriculum item</CardTitle><CardDescription>Attach articles, books, projects, courses, or exercises.</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={onItemSubmit} className="grid gap-3 md:grid-cols-5">
              <Select name="curriculumId" required className="md:col-span-2">{curriculums.map((curriculum) => <option key={curriculum.id} value={curriculum.id}>{curriculum.title}</option>)}</Select>
              <Input name="title" placeholder="Item title" required className="md:col-span-2" />
              <Select name="type" defaultValue="other"><option value="article">Article</option><option value="book">Book</option><option value="video">Video</option><option value="course">Course</option><option value="project">Project</option><option value="exercise">Exercise</option><option value="other">Other</option></Select>
              <Input name="url" placeholder="URL optional" className="md:col-span-3" />
              <Input name="estimatedHours" type="number" min="0" step="0.25" placeholder="Hours" required />
              <Button type="submit">Save item</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Add daily question</CardTitle><CardDescription>Create practice questions for active recall.</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={onQuestionSubmit} className="grid gap-3 md:grid-cols-4">
              <Input name="question" placeholder="Question" required className="md:col-span-4" />
              <Select name="topicId" defaultValue=""><option value="">No topic</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</Select>
              <Select name="curriculumId" defaultValue=""><option value="">No curriculum</option>{curriculums.map((curriculum) => <option key={curriculum.id} value={curriculum.id}>{curriculum.title}</option>)}</Select>
              <Select name="difficulty" defaultValue="medium"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></Select>
              <Input name="dueDate" type="date" required />
              <Input name="answer" placeholder="Optional expected answer" className="md:col-span-4" />
              <Button type="submit" className="md:col-span-4">Save question</Button>
            </form>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader><CardTitle>Generate practice questions</CardTitle><CardDescription>Use GPT to create active-recall questions from a topic, curriculum, difficulty, and optional focus.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={onGenerateQuestions} className="grid gap-3 md:grid-cols-6">
            <Select name="topicId" defaultValue=""><option value="">No topic</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</Select>
            <Select name="curriculumId" defaultValue=""><option value="">No curriculum</option>{curriculums.map((curriculum) => <option key={curriculum.id} value={curriculum.id}>{curriculum.title}</option>)}</Select>
            <Select name="difficulty" defaultValue="medium"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></Select>
            <Input name="count" type="number" min="1" max="10" defaultValue="3" required />
            <Input name="dueDate" type="date" required />
            <Button type="submit">Generate</Button>
            <Input name="focus" placeholder="Optional focus, e.g. amortization, D1 migrations, evals" className="md:col-span-6" />
          </form>
          <p className="mt-3 text-xs text-slate-500">Requires OPENAI_API_KEY and D1. Generated questions are saved directly to daily practice.</p>
        </CardContent>
      </Card>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Topics</CardTitle><CardDescription>Prioritized interests.</CardDescription></CardHeader>
          <CardContent className="space-y-3">{topics.map((topic) => <div key={topic.id} className="rounded-lg border border-slate-200 p-3"><div className="flex justify-between gap-3"><p className="font-medium">{topic.name}</p><Badge>{topic.priority}</Badge></div>{topic.description ? <p className="mt-1 text-sm text-slate-600">{topic.description}</p> : null}</div>)}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Curriculums</CardTitle><CardDescription>Plans and their open items.</CardDescription></CardHeader>
          <CardContent className="space-y-3">{curriculums.map((curriculum) => <div key={curriculum.id} className="rounded-lg border border-slate-200 p-3"><div className="flex justify-between gap-3"><p className="font-medium">{curriculum.title}</p><Badge>{curriculum.status}</Badge></div>{curriculum.goal ? <p className="mt-1 text-sm text-slate-600">Goal: {curriculum.goal}</p> : null}<ul className="mt-3 space-y-1 text-sm text-slate-600">{curriculumItems.filter((item) => item.curriculumId === curriculum.id).map((item) => <li key={item.id}>• {item.title} <span className="text-slate-400">({item.estimatedHours}h)</span></li>)}</ul></div>)}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daily practice</CardTitle><CardDescription>Answer new questions.</CardDescription></CardHeader>
          <CardContent className="space-y-3">{dailyQuestions.map((question) => <div key={question.id} className="rounded-lg border border-slate-200 p-3"><div className="flex justify-between gap-3"><p className="font-medium">{question.question}</p><Badge>{question.difficulty}</Badge></div><p className="mt-1 text-sm text-slate-500">Due {question.dueDate} · {question.status}</p>{question.status === 'new' ? <form onSubmit={(event) => onAnswer(event, question.id)} className="mt-3 flex gap-2"><Input name="answer" placeholder="Your answer" required /><Button type="submit" size="sm">Answer</Button></form> : question.answer ? <p className="mt-2 text-sm text-slate-600">Answer: {question.answer}</p> : null}</div>)}</CardContent>
        </Card>
      </section>
    </div>
  )
}

function SummaryCard({ title, value, description, icon }: { title: string; value: string; description: string; icon: React.ReactNode }) {
  return <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle><div className="text-slate-500">{icon}</div></CardHeader><CardContent><div className="text-2xl font-bold">{value}</div><p className="text-xs text-slate-500">{description}</p></CardContent></Card>
}

export const Route = createFileRoute('/education')({
  loader: () => getEducationData(),
  component: EducationPage,
})
