import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import AppRoutes from './routes/AppRoutes';
import { fetchMe, sessionExpired } from './store/slices/authSlice';

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => { dispatch(fetchMe()); }, [dispatch]);

  useEffect(() => {
    const onUnauthorized = () => dispatch(sessionExpired());
    window.addEventListener('lancehub:unauthorized', onUnauthorized);
    return () => window.removeEventListener('lancehub:unauthorized', onUnauthorized);
  }, [dispatch]);

  return <AppRoutes />;
}
