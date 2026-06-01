import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { CheckCircle2, Clock, GraduationCap, BriefcaseBusiness, Laptop, User } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { createWorkTask, getWorkTasks, updateWorkTaskStatus, type CreateWorkTaskInput } from '@/data/tasks'
import type { WorkTask } from '@/data/domain'

const areaLabels: Record<WorkTask['area'], string> = {
  job: 'Job',
  contract: 'Contract work',
  personal_project: 'Personal projects',
  education: 'Education',
}

const areaIcons: Record<WorkTask['area'], React.ReactNode> = {
  job: <BriefcaseBusiness className="h-5 w-5" />,
  contract: <Laptop className="h-5 w-5" />,
  personal_project: <User className="h-5 w-5" />,
  education: <GraduationCap className="h-5 w-5" />,
}

function TasksPage() {
  const tasks = Route.useLoaderData()
  const router = useRouter()
  const createTask = useServerFn(createWorkTask)
  const updateStatus = useServerFn(updateWorkTaskStatus)
  const [message, setMessage] = useState<string>()

  const activeTasks = tasks.filter((task) => task.status !== 'done')
  const totalEstimatedHours = activeTasks.reduce((sum, task) => sum + task.estimatedHours, 0)
  const tasksByArea = (['job', 'contract', 'personal_project', 'education'] as const).map((area) => ({
    area,
    tasks: tasks.filter((task) => task.area === area),
    hours: tasks.filter((task) => task.area === area && task.status !== 'done').reduce((sum, task) => sum + task.estimatedHours, 0),
  }))

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: CreateWorkTaskInput = {
      area: String(formData.get('area')) as WorkTask['area'],
      title: String(formData.get('title')),
      details: String(formData.get('details') || ''),
      estimatedHours: Number(formData.get('estimatedHours') || 0),
      dueDate: String(formData.get('dueDate') || ''),
    }
    const result = await createTask({ data: input })
    setMessage(result.ok ? 'Task created.' : result.reason)
    if (result.ok) {
      event.currentTarget.reset()
      await router.invalidate()
    }
  }

  async function setStatus(id: string, status: WorkTask['status']) {
    const result = await updateStatus({ data: { id, status } })
    setMessage(result.ok ? 'Task updated.' : result.reason)
    if (result.ok) await router.invalidate()
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-sky-700">Work dashboard</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-2 text-slate-600">Track todos for your job, contract work, personal projects, and education.</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <SummaryCard title="Active tasks" value={String(activeTasks.length)} description="Todo or in progress" icon={<CheckCircle2 className="h-5 w-5" />} />
        <SummaryCard title="Estimated time" value={`${totalEstimatedHours}h`} description="Remaining active work" icon={<Clock className="h-5 w-5" />} />
        {tasksByArea.slice(0, 3).map((group) => (
          <SummaryCard key={group.area} title={areaLabels[group.area]} value={`${group.hours}h`} description="Active estimate" icon={areaIcons[group.area]} />
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Add task</CardTitle>
          <CardDescription>Capture task details, category, time estimate, and optional due date.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-6">
            <Input name="title" placeholder="Task title" required className="md:col-span-2" />
            <Select name="area" required>
              <option value="job">Job</option>
              <option value="contract">Contract work</option>
              <option value="personal_project">Personal project</option>
              <option value="education">Education</option>
            </Select>
            <Input name="estimatedHours" type="number" min="0" step="0.25" placeholder="Hours" required />
            <Input name="dueDate" type="date" />
            <Button type="submit">Save task</Button>
            <Input name="details" placeholder="Details / context / links" className="md:col-span-6" />
          </form>
          {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
        </CardContent>
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        {tasksByArea.map((group) => (
          <Card key={group.area}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">{areaIcons[group.area]} {areaLabels[group.area]}</CardTitle>
              <CardDescription>{group.hours} active estimated hours.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {group.tasks.length ? group.tasks.map((task) => (
                <div key={task.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{task.title}</p>
                      {task.details ? <p className="mt-1 text-sm text-slate-600">{task.details}</p> : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge>{task.status.replace('_', ' ')}</Badge>
                        <Badge>{task.estimatedHours}h</Badge>
                        {task.dueDate ? <Badge>Due {task.dueDate}</Badge> : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {task.status !== 'in_progress' ? <Button size="sm" variant="outline" onClick={() => setStatus(task.id, 'in_progress')}>Start</Button> : null}
                      {task.status !== 'done' ? <Button size="sm" onClick={() => setStatus(task.id, 'done')}>Done</Button> : null}
                    </div>
                  </div>
                </div>
              )) : <p className="text-sm text-slate-500">No tasks yet.</p>}
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}

function SummaryCard({ title, value, description, icon }: { title: string; value: string; description: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle>
        <div className="text-slate-500">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-slate-500">{description}</p>
      </CardContent>
    </Card>
  )
}

export const Route = createFileRoute('/tasks')({
  loader: () => getWorkTasks(),
  component: TasksPage,
})
