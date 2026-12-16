import { Skeleton, EmptyState } from './Feedback';

export default function DataTable({ columns, rows = [], loading, onRowClick, emptyTitle = 'No records found', emptyMessage, rowKey = 'id' }) {
  if (!loading && rows.length === 0) return <div className="table-wrap"><EmptyState title={emptyTitle} message={emptyMessage} /></div>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} style={{ width: c.width, textAlign: c.align }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 5 }, (_, i) => <tr key={i}>{columns.map((c) => <td key={c.key}><Skeleton height={14} /></td>)}</tr>)
            : rows.map((row) => (
              <tr key={row[rowKey]} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(row) : undefined}>
                {columns.map((c) => <td key={c.key} style={{ textAlign: c.align }}>{c.render ? c.render(row) : row[c.key]}</td>)}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
