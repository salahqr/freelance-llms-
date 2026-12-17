import { AlertTriangle, Inbox, Info, CheckCircle2, XCircle, FlaskConical } from 'lucide-react';
import Button from './Button';
import { capitalize } from '../../utils/format';

export const Badge = ({ tone, dot, children, className = '' }) => (
  <span className={`badge ${tone ? `badge-${tone}` : ''} ${dot ? 'badge-dot' : ''} ${className}`}>{children}</span>
);

const STATUS_TONES = {
  active: 'primary', completed: 'success', cancelled: 'danger', published: 'success', draft: 'warning',
  succeeded: 'success', pending: 'warning', failed: 'danger', refunded: 'info',
  not_started: 'primary', in_progress: 'info', submitted: 'violet', graded: 'success', returned: 'warning', overdue: 'danger',
  approved: 'success', rejected: 'danger', beginner: 'success', intermediate: 'primary', advanced: 'violet', quiz: 'info', assignment: 'violet',
  inactive: 'danger', unpublished: 'warning', admin: 'violet', teacher: 'primary', student: 'info',
};

export const StatusBadge = ({ status, label, tone, dot = true }) => (
  <Badge tone={tone || STATUS_TONES[status]} dot={dot}>{label || capitalize(String(status ?? '').replace(/_/g, ' '))}</Badge>
);

export function ProgressBar({ value = 0, label, showValue, size }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      {(label || showValue) && <div className="progress-label"><span>{label}</span>{showValue && <span>{v}%</span>}</div>}
      <div className={`progress ${size === 'sm' ? 'progress-sm' : ''}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'Progress'}>
        <div className="progress-bar" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

export const Skeleton = ({ height = 16, width = '100%', radius, style }) => <div className="skeleton" style={{ height, width, borderRadius: radius, ...style }} aria-hidden="true" />;

export function SkeletonCards({ count = 3, height = 280 }) {
  return (
    <div className="grid grid-auto" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height={height} radius={18} />)}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="state">
      <div className="state-icon"><Icon size={26} /></div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  return (
    <div className="state" role="alert">
      <div className="state-icon error"><AlertTriangle size={26} /></div>
      <h3>{error?.status === 404 ? 'Not found' : error?.status === 403 ? 'Access denied' : title}</h3>
      <p>{error?.message || 'We could not load this content.'}</p>
      {onRetry && error?.status !== 404 && error?.status !== 403 && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export const PageLoader = () => <div className="page-loader" aria-label="Loading"><span className="spinner" style={{ width: 28, height: 28 }} /></div>;

const ALERT_ICONS = { info: Info, success: CheckCircle2, danger: XCircle, warning: AlertTriangle };
export function Alert({ tone = 'info', children, className = '' }) {
  const Icon = ALERT_ICONS[tone];
  return <div className={`alert alert-${tone} ${className}`} role={tone === 'danger' ? 'alert' : 'status'}><Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} /><div>{children}</div></div>;
}

export const DemoTag = ({ children = 'Demo mode' }) => <span className="demo-tag"><FlaskConical size={12} />{children}</span>;
