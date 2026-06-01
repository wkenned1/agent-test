import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { generateFinancialInsights, type FinancialInsight } from '@/data/finance'

export function FinancialInsightsCard() {
  const generateInsights = useServerFn(generateFinancialInsights)
  const [insight, setInsight] = useState<FinancialInsight>()
  const [error, setError] = useState<string>()
  const [isLoading, setIsLoading] = useState(false)

  async function onGenerate() {
    setIsLoading(true)
    setError(undefined)
    const result = await generateInsights()
    if (result.ok) {
      setInsight(result.insight)
    } else {
      setError(result.reason)
    }
    setIsLoading(false)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-sky-700" />
              GPT financial insights
            </CardTitle>
            <CardDescription>Generate a custom summary from budget, cash-flow, rental, and net worth trends.</CardDescription>
          </div>
          <Button onClick={onGenerate} disabled={isLoading}>{isLoading ? 'Generating…' : 'Generate'}</Button>
        </div>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</div>
        ) : null}

        {insight ? (
          <div className="space-y-5">
            <div>
              <h3 className="font-semibold">{insight.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{insight.summary}</p>
            </div>
            <InsightList title="Recommendations" items={insight.recommendations} />
            <InsightList title="Risks to watch" items={insight.risks} />
            <InsightList title="Next steps" items={insight.nextSteps} />
            <p className="text-xs text-slate-500">AI summaries can be wrong. Review before making financial, tax, legal, or investment decisions.</p>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 p-6 text-sm text-slate-500">
            Configure <code>OPENAI_API_KEY</code>, then generate a personalized analysis. Only aggregated totals and trends are sent, not raw transaction descriptions.
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function InsightList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null

  return (
    <div>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}
