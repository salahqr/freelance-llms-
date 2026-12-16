import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

export { useAsync } from './useAsync';
export { useToast } from '../components/common/toastContext';

export function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function useDocumentTitle(title) {
  useEffect(() => { document.title = title ? `${title} · LanceHub` : 'LanceHub — Learn. Build. Freelance.'; }, [title]);
}

export const useAuth = () => useSelector((state) => state.auth);

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq?.addEventListener('change', onChange);
    return () => mq?.removeEventListener('change', onChange);
  }, []);
  return reduced;
}
