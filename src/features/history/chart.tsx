import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axes } from '../assessment/model'
import type { TestResult } from '../assessment/model'

const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']

export default function HistoryChart({ results }: { results: TestResult[] }) {
  const data = [...results].reverse().map((report) => ({
    date: new Date(report.createdAt).toLocaleDateString('zh-CN'),
    ...Object.fromEntries(axes.map((axis) => [axis, report.dimensions[axis].positive])),
  }))
  return <div className="history-chart" aria-label="四维度历史得分折线图">
    <ResponsiveContainer width="100%" height={285}>
      <LineChart data={data} margin={{ top: 14, right: 24, bottom: 8, left: -8 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 11 }} />
        <YAxis domain={[0, 100]} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
        <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12 }} />
        {axes.map((axis, index) => <Line key={axis} dataKey={axis} name={`${axis[0]} 端得分`} type="linear" stroke={colors[index]} strokeWidth={2.5} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer>
    <div className="chart-legend">{axes.map((axis, index) => <span key={axis}><i style={{ background: colors[index] }} />{axis[0]} 端得分</span>)}</div>
  </div>
}
