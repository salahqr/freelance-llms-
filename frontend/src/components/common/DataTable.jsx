import { Skeleton, EmptyState } from './Feedback';

function getColumnLabel(label) {
  if (typeof label === 'string' || typeof label === 'number') return String(label);
  if (Array.isArray(label)) return label.map(getColumnLabel).filter(Boolean).join(' ');
  if (label && typeof label === 'object' && 'props' in label) return getColumnLabel(label.props.children);
  return '';
}

export default function DataTable({ columns, rows = [], loading, onRowClick, emptyTitle = 'No records found', emptyMessage, rowKey = 'id' }) {
  if (!loading && rows.length === 0) return <div className="table-wrap"><EmptyState title={emptyTitle} message={emptyMessage} /></div>;
  return (
    <div className="table-wrap" role="region" aria-label="Table results" tabIndex={0}>
      <table className="table" data-responsive-cards="true">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} style={{ width: c.width, textAlign: c.align }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 5 }, (_, i) => <tr key={i}>{columns.map((c) => <td key={c.key} data-label={getColumnLabel(c.label)}><Skeleton height={14} /></td>)}</tr>)
            : rows.map((row) => (
              <tr key={row[rowKey]} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(row) : undefined}>
                {columns.map((c) => <td key={c.key} data-label={getColumnLabel(c.label)} style={{ textAlign: c.align }}>{c.render ? c.render(row) : row[c.key]}</td>)}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
