import { Compass } from 'lucide-react';
import Button from '../../components/common/Button';
import { useDocumentTitle } from '../../hooks';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <main className="section">
      <div className="container state">
        <div className="state-icon"><Compass size={26} /></div>
        <h1 style={{ fontSize: '1.6rem' }}>Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <Button to="/">Back to home</Button>
      </div>
    </main>
  );
}
