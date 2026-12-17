import { Construction } from 'lucide-react';
import { PageHeader, Card, EmptyState } from '../common';
import { useDocumentTitle } from '../../hooks';

// Temporary content for a public page that has not been built yet.
// Replace it with the real page (keep the same file name so the route keeps working).
export default function PublicPagePlaceholder({ page }) {
  useDocumentTitle(page.label);
  return (
    <div className="container section">
      <PageHeader title={page.label} subtitle={page.description} />
      <Card>
        <EmptyState icon={Construction} title="Ready for implementation" message="This page is part of the public website and is waiting to be built." />
      </Card>
    </div>
  );
}
