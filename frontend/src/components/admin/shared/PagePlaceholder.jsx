import { Construction } from 'lucide-react';

export default function PagePlaceholder({ children }) {
  return (
    <section className="admin-placeholder" aria-label="Page content">
      <div className="admin-placeholder-icon"><Construction size={24} /></div>
      <h2>Content area</h2>
      <p className="muted mb-0">{children || 'This page is ready for implementation.'}</p>
    </section>
  );
}
