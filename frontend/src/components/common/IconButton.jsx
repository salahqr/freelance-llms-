export default function IconButton({ icon: Icon, label, variant = 'ghost', size, iconSize, className = '', ...props }) {
  const classes = ['btn', `btn-${variant}`, 'btn-icon', size && `btn-${size}`, className].filter(Boolean).join(' ');
  return (
    <button type="button" className={classes} aria-label={label} title={label} {...props}>
      <Icon size={iconSize || (size === 'sm' ? 16 : 18)} aria-hidden="true" />
    </button>
  );
}
