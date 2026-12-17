import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button, Card } from '../../components/common';
import { getHomePathForUser, login, selectAuthLoading } from '../../store/slices/authSlice';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const loading = useSelector(selectAuthLoading);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);

  const notice = location.state?.message || null;
  const from = location.state?.from || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await dispatch(login({ email: email.trim(), password })).unwrap();
      const target = from && from !== '/login' ? from : getHomePathForUser(res.user);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err?.errors?.email?.[0] || err?.message || 'Invalid email or password.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--color-bg, #f8fafc)' }}>
      <Card style={{ width: 'min(440px, 100%)', padding: 28, display: 'grid', gap: 18 }}>
        <div>
          <div className="strong" style={{ color: 'var(--color-primary, #4f46e5)', fontSize: 18, marginBottom: 10 }}>
            LanceHub
          </div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Welcome back</h1>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            Sign in to continue to your workspace.
          </p>
        </div>

        {notice && (
          <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: '#ecfdf5', color: '#047857' }}>
            {notice}
          </div>
        )}

        {error && (
          <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: '#fef2f2', color: '#dc2626' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div>
            <label htmlFor="login-email" className="filter-label" style={{ display: 'block', marginBottom: 6 }}>
              Email address *
            </label>
            <div className="filter-select-wrap">
              <Mail size={15} className="filter-icon" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                className="filter-select has-icon"
                style={{ width: '100%' }}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div>
            <div className="row between" style={{ marginBottom: 6 }}>
              <label htmlFor="login-password" className="filter-label">Password *</label>
              <Link to="/forgot-password" className="xs" style={{ color: 'var(--color-primary, #4f46e5)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <div className="filter-select-wrap" style={{ position: 'relative' }}>
              <Lock size={15} className="filter-icon" aria-hidden="true" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="filter-select has-icon"
                style={{ width: '100%', paddingRight: 38 }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--color-muted, #64748b)',
                  padding: 4,
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <Button type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="small muted" style={{ textAlign: 'center' }}>
          Don&apos;t have an account?{' '}
          <Link to="/register" style={{ color: 'var(--color-primary, #4f46e5)', fontWeight: 600 }}>
            Create one
          </Link>
        </div>
      </Card>
    </div>
  );
}