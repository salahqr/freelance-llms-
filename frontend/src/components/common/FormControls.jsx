import { useId, useRef, useState } from 'react';
import { Search, Eye, EyeOff, UploadCloud, X, FileText } from 'lucide-react';
import { formatBytes } from '../../utils/format';

export function Field({ label, error, hint, required, children, className = '', id }) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field-label" htmlFor={id}>{label}{required && <span className="req">*</span>}</label>}
      {children}
      {error ? <span className="field-error" role="alert">{Array.isArray(error) ? error[0] : error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function Input({ label, error, hint, required, className, icon: Icon, type = 'text', ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const input = <input id={id} type={isPassword && show ? 'text' : type} className={`input ${error ? 'has-error' : ''}`} aria-invalid={Boolean(error)} required={required} {...props} />;
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} id={id}>
      {Icon || isPassword ? (
        <div className="input-wrap">
          {Icon && <Icon size={17} className="input-icon" />}
          {input}
          {isPassword && (
            <button type="button" className="btn btn-ghost btn-sm btn-icon input-action" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
        </div>
      ) : input}
    </Field>
  );
}

export function Textarea({ label, error, hint, required, className, ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} id={id}>
      <textarea id={id} className={`textarea ${error ? 'has-error' : ''}`} aria-invalid={Boolean(error)} {...props} />
    </Field>
  );
}

export function Select({ label, error, hint, required, className, options = [], placeholder, ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} id={id}>
      <select id={id} className={`select ${error ? 'has-error' : ''}`} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === 'object' ? o : { value: o, label: o };
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </Field>
  );
}

export function SearchBar({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`input-wrap search-bar ${className}`}>
      <Search size={17} className="input-icon" />
      <input className="input" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Checkbox({ label, ...props }) {
  return <label className="checkbox"><input type="checkbox" {...props} />{label}</label>;
}

export function FileUpload({ label, hint, accept, multiple, files = [], onChange, error, maxSizeMb = 10 }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [sizeError, setSizeError] = useState('');

  const addFiles = (list) => {
    const picked = Array.from(list || []);
    const tooBig = picked.find((f) => f.size > maxSizeMb * 1e6);
    if (tooBig) { setSizeError(`${tooBig.name} exceeds ${maxSizeMb} MB.`); return; }
    setSizeError('');
    const withPreview = picked.map((file) => ({ file, name: file.name, size: file.size, type: file.type, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null }));
    onChange(multiple ? [...files, ...withPreview] : withPreview.slice(0, 1));
  };

  return (
    <Field label={label} error={error || sizeError} hint={hint}>
      <div
        className={`file-drop ${drag ? 'drag' : ''}`} role="button" tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
      >
        <UploadCloud size={26} color="var(--color-primary-text)" style={{ margin: '0 auto 6px' }} />
        <div className="strong small">Click to choose or drag files here</div>
        <div className="xs muted">{accept ? accept.replaceAll(',', ', ') : 'Any file'} · max {maxSizeMb} MB</div>
        <input ref={inputRef} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      </div>
      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div className="file-item" key={`${f.name}-${i}`}>
              {f.preview ? <img src={f.preview} alt="" /> : <FileText size={20} color="var(--color-primary-text)" />}
              <div className="flex-1"><div className="truncate strong">{f.name}</div><div className="xs muted">{formatBytes(f.size)}</div></div>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))}><X size={15} /></button>
            </div>
          ))}
        </div>
      )}
    </Field>
  );
}
