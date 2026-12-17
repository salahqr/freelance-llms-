export const formatPrice = (price, currency = 'JOD') => (Number(price) > 0 ? `${currency} ${Number(price).toFixed(2)}` : 'Free');

export function formatDuration(seconds = 0) {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m} min`;
}

export const formatClock = (s = 0) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const formatDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (iso ? new Date(iso).toLocaleDateString('en-GB', opts) : '—');
export const formatDateTime = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

export function timeAgo(iso) {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 0) {
    const days = Math.ceil(-diff / 86400);
    return days <= 1 ? 'within a day' : `in ${days} days`;
  }
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(iso);
}

export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
export const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
export const roleLabel = (role) => ({ teacher: 'Instructor', student: 'Student', admin: 'Administrator' }[role] || role);
export const formatBytes = (b = 0) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1000)} KB`);
export const splitLines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
export const homePathFor = (user) => (!user ? '/' : user.role === 'admin' ? '/admin/dashboard' : user.role === 'teacher' ? (user.approval_status === 'approved' ? '/instructor' : '/instructor/pending') : '/student');

export const formatNumber = (n = 0) => Number(n || 0).toLocaleString('en-US');
export const formatMoney = (amount = 0, currency = 'JOD') =>
  `${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
export const formatCompact = (n = 0) => Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n || 0));
export const formatGrowth = (growth) => {
  if (!growth) return null;
  if (growth.value === null) return growth.label === 'new' ? 'New' : 'N/A';
  return `${growth.value > 0 ? '+' : ''}${growth.value}%`;
};
export const localIsoDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
