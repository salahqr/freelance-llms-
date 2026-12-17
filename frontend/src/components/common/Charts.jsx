import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';
import { CHART_COLORS } from './constants';

const AXIS = { fontSize: 12, fill: '#64748B' };
const TOOLTIP = { contentStyle: { borderRadius: 12, border: '1px solid #E5E7EB', boxShadow: '0 10px 30px -12px rgba(30,27,75,.18)', fontSize: 13 } };

export function TrendChart({ data, xKey = 'label', series, height = 260, formatter, tooltip, yFormatter }) {
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>{series.map((s, i) => (
            <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color || CHART_COLORS[i]} stopOpacity={0.28} /><stop offset="100%" stopColor={s.color || CHART_COLORS[i]} stopOpacity={0} />
            </linearGradient>))}
          </defs>
          <CartesianGrid stroke="#EEF0F5" vertical={false} />
          <XAxis dataKey={xKey} tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={yFormatter} />
          <Tooltip {...TOOLTIP} formatter={formatter} content={tooltip} />
          {series.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color || CHART_COLORS[i]} strokeWidth={2.5} fill={`url(#fill-${s.key})`} />)}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, xKey = 'label', series, height = 260, layout = 'horizontal', formatter, tooltip }) {
  const vertical = layout === 'vertical';
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout={layout} margin={{ top: 8, right: 12, left: vertical ? 0 : -18, bottom: 0 }}>
          <CartesianGrid stroke="#EEF0F5" vertical={vertical} horizontal={!vertical} />
          {vertical ? <><XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} /><YAxis type="category" dataKey={xKey} tick={AXIS} width={150} axisLine={false} tickLine={false} tickFormatter={(v) => (v.length > 22 ? `${v.slice(0, 22)}…` : v)} /></>
            : <><XAxis dataKey={xKey} tick={AXIS} axisLine={false} tickLine={false} /><YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} /></>}
          <Tooltip {...TOOLTIP} cursor={{ fill: '#F4F5FA' }} formatter={formatter} content={tooltip} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color || CHART_COLORS[i]} radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={36} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 220, centerLabel, tooltip }) {
  return (
    <div className="chart-box" style={{ height, position: 'relative' }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">
            {data.map((d, i) => <Cell key={d.name ?? i} fill={d.color || CHART_COLORS[i % CHART_COLORS.length]} />)}
          </Pie>
          <Tooltip {...TOOLTIP} content={tooltip} />
        </PieChart>
      </ResponsiveContainer>
      {centerLabel && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}><div style={{ textAlign: 'center' }}>{centerLabel}</div></div>}
    </div>
  );
}
