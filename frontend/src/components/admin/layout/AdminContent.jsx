import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '../../common/Feedback';

export default function AdminContent({ children }) {
  return (
    <main className="admin-content" id="admin-main" tabIndex={-1}>
      <div className="admin-container">
        <Suspense fallback={<PageLoader />}>{children ?? <Outlet />}</Suspense>
      </div>
    </main>
  );
}
