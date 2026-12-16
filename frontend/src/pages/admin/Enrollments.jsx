import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import { PagePlaceholder } from '../../components/admin/shared';
import { ADMIN_PAGES } from '../../config/adminNavigation';

export default function Enrollments() {
  const page = ADMIN_PAGES.enrollments;
  return (
    <>
      <AdminPageHeader title={page.label} description={page.description} />
      <PagePlaceholder />
    </>
  );
}
