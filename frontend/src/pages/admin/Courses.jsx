import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import { PagePlaceholder } from '../../components/admin/shared';
import { ADMIN_PAGES } from '../../config/adminNavigation';

export default function Courses() {
  const page = ADMIN_PAGES.courses;
  return (
    <>
      <AdminPageHeader title={page.label} description={page.description} />
      <PagePlaceholder />
    </>
  );
}
