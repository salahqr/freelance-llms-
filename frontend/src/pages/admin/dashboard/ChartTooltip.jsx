import { formatDate } from '../../../utils/format';

export default function ChartTooltip({ active, payload, rows, title }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const range = point.start && point.end && point.start !== point.end
    ? `${formatDate(point.start, { day: 'numeric', month: 'short' })} – ${formatDate(point.end, { day: 'numeric', month: 'short', year: 'numeric' })}`
    : null;

  return (
    <div className="dash-tooltip" role="status">
      <div className="dash-tooltip-title">{title ? title(point) : point.label}</div>
      {range && <div className="xs muted">{range}</div>}
      <dl>
        {rows(point).map((row) => (
          <div key={row.label} className="dash-tooltip-row">
            <dt>{row.color && <i style={{ background: row.color }} aria-hidden="true" />}{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
