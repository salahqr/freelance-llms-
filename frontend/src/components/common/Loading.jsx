import { Skeleton } from './Feedback';

export function LoadingSpinner({ size = 24, label = 'Loading', center = false }) {
  const spinner = <span className="spinner" style={{ width: size, height: size, color: 'var(--color-primary)' }} role="status" aria-label={label} />;
  return center ? <div className="loading-center">{spinner}</div> : spinner;
}

export function TableSkeleton({ rows = 5, columns = 4 }) {
  const count = Array.isArray(columns) ? columns.length : columns;
  return (
    <div className="table-wrap" aria-busy="true" aria-label="Loading table">
      <table className="table">
        <thead>
          <tr>{Array.from({ length: count }, (_, i) => <th key={i}><Skeleton height={12} width="60%" /></th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>{Array.from({ length: count }, (_, c) => <td key={c}><Skeleton height={14} width={c === 0 ? '80%' : '60%'} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
