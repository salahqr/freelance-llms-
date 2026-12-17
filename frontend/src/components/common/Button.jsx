import { Link } from 'react-router-dom';

export default function Button({ variant = 'primary', size, block, loading, icon: Icon, iconRight: IconRight, to, className = '', children, ...props }) {
  const classes = ['btn', `btn-${variant}`, size && `btn-${size}`, block && 'btn-block', !children && 'btn-icon', className].filter(Boolean).join(' ');
  const content = (
    <>
      {loading ? <span className="spinner" aria-hidden="true" /> : Icon && <Icon size={size === 'sm' ? 15 : 17} aria-hidden="true" />}
      {children}
      {IconRight && !loading && <IconRight size={16} aria-hidden="true" />}
    </>
  );
  if (to) return <Link to={to} className={classes} {...props}>{content}</Link>;
  return <button type="button" className={classes} disabled={loading || props.disabled} aria-busy={loading || undefined} {...props}>{content}</button>;
}
