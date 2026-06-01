import { formatCurrency } from '@/lib/utils'

type Point = {
  label: string
  value: number
}

export function LineChart({ data }: { data: Point[] }) {
  if (!data.length) return <EmptyChart />

  const width = 720
  const height = 240
  const padding = 28
  const min = Math.min(...data.map((point) => point.value))
  const max = Math.max(...data.map((point) => point.value))
  const range = Math.max(max - min, 1)
  const xStep = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0
  const points = data.map((point, index) => {
    const x = padding + index * xStep
    const y = height - padding - ((point.value - min) / range) * (height - padding * 2)
    return { ...point, x, y }
  })
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const areaPath = `${path} L ${points.at(-1)?.x ?? padding} ${height - padding} L ${padding} ${height - padding} Z`

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-72 w-full">
        <defs>
          <linearGradient id="net-worth-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} stroke="#e2e8f0" />
        <path d={areaPath} fill="url(#net-worth-area)" />
        <path d={path} fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="4" fill="#0284c7" />
            <text x={point.x} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[11px]">{point.label.slice(5)}</text>
          </g>
        ))}
        <text x={padding} y={20} className="fill-slate-500 text-[12px]">{formatCurrency(max)}</text>
        <text x={padding} y={height - 34} className="fill-slate-500 text-[12px]">{formatCurrency(min)}</text>
      </svg>
    </div>
  )
}

export function BarChart({ data }: { data: Point[] }) {
  if (!data.length) return <EmptyChart />

  const max = Math.max(...data.map((point) => point.value), 1)

  return (
    <div className="space-y-3">
      {data.map((point) => (
        <div key={point.label} className="grid grid-cols-[5rem_1fr_6rem] items-center gap-3 text-sm">
          <span className="text-slate-500">{point.label}</span>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-slate-900" style={{ width: `${Math.max((point.value / max) * 100, 2)}%` }} />
          </div>
          <span className="text-right font-medium">{formatCurrency(point.value)}</span>
        </div>
      ))}
    </div>
  )
}

function EmptyChart() {
  return <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No chart data yet.</div>
}
