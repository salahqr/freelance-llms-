import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle } from 'lucide-react';
import Button from './Button';

export function Modal({ open, onClose, title, children, footer, size }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size === 'lg' ? 'modal-lg' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Confirm', danger, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<>
      <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
      <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
    </>}>
      <div className="row top">
        {danger && <AlertTriangle color="var(--color-danger)" style={{ flexShrink: 0 }} />}
        <p className="mb-0 muted">{message}</p>
      </div>
    </Modal>
  );
}

export function Dropdown({ trigger, items, align = 'right', label = 'Open menu' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="dropdown" ref={ref}>
      <span onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={label}>{trigger}</span>
      {open && (
        <div className="dropdown-menu" role="menu" style={align === 'left' ? { left: 0, right: 'auto' } : undefined}>
          {items.filter(Boolean).map((item, i) => item.separator ? <div key={i} className="dropdown-sep" /> : (
            <button key={i} type="button" role="menuitem" className={`dropdown-item ${item.danger ? 'danger' : ''}`} onClick={() => { setOpen(false); item.onClick?.(); }}>
              {item.icon && <item.icon size={16} />}{item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
