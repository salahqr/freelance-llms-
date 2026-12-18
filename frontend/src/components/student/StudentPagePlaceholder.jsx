import { Construction } from 'lucide-react';
import { PageHeader, Card, EmptyState } from '../common';
import { useDocumentTitle } from '../../hooks';

// Temporary content for a student page that has not been built yet.
// Replace it with the real page (keep the same file name so the route keeps working).
export default function StudentPagePlaceholder({ page }) {
  useDocumentTitle(page.label);
  return (
    <>
      <PageHeader title={page.label} subtitle={page.description} />
      <Card>
        <EmptyState icon={Construction} title="Ready for implementation" message="This page is part of the student dashboard and is waiting to be built." />
      </Card>
    </>
  );
}
