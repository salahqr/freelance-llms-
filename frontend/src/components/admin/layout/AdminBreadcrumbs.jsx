import { useLocation } from 'react-router-dom';
import { Breadcrumbs } from '../../common/Navigation';
import { ADMIN_PAGES, findAdminPage } from '../../../config/adminNavigation';

export default function AdminBreadcrumbs({ items = [] }) {
  const { pathname } = useLocation();
  const page = findAdminPage(pathname);
  const trail = [{ label: 'Admin', to: ADMIN_PAGES.dashboard.path }];
  if (page && page !== ADMIN_PAGES.dashboard) trail.push({ label: page.label, to: page.path });
  if (page === ADMIN_PAGES.dashboard) trail.push({ label: page.label });
  return <Breadcrumbs items={[...trail, ...items]} />;
}
