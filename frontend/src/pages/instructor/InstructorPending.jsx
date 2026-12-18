import { Clock3 } from 'lucide-react';
import { Card, EmptyState, PageHeader } from '../../components/common';
import { useAuth, useDocumentTitle } from '../../hooks';

export default function InstructorPending() {
  const { user } = useAuth();
  const rejected = user?.approval_status === 'rejected';
  useDocumentTitle('Application status');
  return <>
    <PageHeader title="Instructor application" subtitle={rejected ? 'Your instructor application was not approved.' : 'Your instructor workspace will be available after your application is approved.'} />
    <Card>
      <EmptyState icon={Clock3} title={rejected ? 'Application decision complete' : 'Application under review'} message={rejected ? 'Your instructor access is unavailable. Contact the platform administrator if you need more information.' : 'Your account is signed in, but instructor access is limited until an administrator approves your application.'} />
    </Card>
  </>;
}
