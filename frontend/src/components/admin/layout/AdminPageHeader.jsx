import { useDocumentTitle } from '../../../hooks';

export default function AdminPageHeader({ title, description, actions, children }) {
  useDocumentTitle(title ? `${title} · Admin` : 'Admin');
  return (
    <div className="admin-page-header">
      <div className="flex-1">
        <h2 className="admin-page-title">{title}</h2>
        {description && <p className="muted mb-0">{description}</p>}
        {children}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </div>
  );
}
