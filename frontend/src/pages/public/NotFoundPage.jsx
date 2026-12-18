import { Home, Search } from 'lucide-react';
import { Button } from '../../components/common';
import { useDocumentTitle } from '../../hooks';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <section className="status-page" aria-labelledby="public-not-found-title">
      <div className="stack">
        <span className="status-code text-gradient" aria-hidden="true">404</span>
        <h1 id="public-not-found-title" className="mb-0">Page not found</h1>
        <p className="muted mb-0">The page you’re looking for may have moved. Check the address or choose where to go next.</p>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          <Button to="/" icon={Home}>Back to home</Button>
          <Button to="/courses" variant="secondary" icon={Search}>Browse courses</Button>
        </div>
      </div>
    </section>
  );
}
