import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Lock } from 'lucide-react';
import { Button, Card } from '../../components/common';
import { authService } from '../../services/authService';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const isMissingParams = !token || !email;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.resetPassword({
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      navigate('/login', {
        replace: true,
        state: { message: res?.message || 'Your password has been reset. You can now sign in.' },
      });
    } catch (err) {
      const msg =
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.errors?.password?.[0] ||
        err?.response?.data?.message ||
        err?.message ||
        'Reset link is invalid or has expired.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--color-bg, #f8fafc)' }}>
      <Card style={{ width: 'min(440px, 100%)', padding: 28, display: 'grid', gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Reset your password</h1>
          {!isMissingParams && (
            <p className="small muted" style={{ margin: '4px 0 0' }}>
              Choose a new password for <strong>{email}</strong>.
            </p>
          )}
        </div>

        {isMissingParams ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="row small" style={{ gap: 8, padding: 12, borderRadius: 10, background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
              <AlertTriangle size={18} />
              <span>This password reset link is incomplete or invalid.</span>
            </div>
            <Link to="/forgot-password" style={{ color: 'var(--color-primary-text)', fontWeight: 600 }} className="small">
              Request a new reset link →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
            {error && (
              <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
                {error}
              </div>
            )}

            <div>
              <label htmlFor="reset-password" className="filter-label" style={{ display: 'block', marginBottom: 6 }}>
                New password *
              </label>
              <div className="filter-select-wrap">
                <Lock size={15} className="filter-icon" aria-hidden="true" />
                <input
                  id="reset-password"
                  type="password"
                  className="filter-select has-icon"
                  style={{ width: '100%' }}
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm" className="filter-label" style={{ display: 'block', marginBottom: 6 }}>
                Confirm new password *
              </label>
              <div className="filter-select-wrap">
                <Lock size={15} className="filter-icon" aria-hidden="true" />
                <input
                  id="reset-confirm"
                  type="password"
                  className="filter-select has-icon"
                  style={{ width: '100%' }}
                  placeholder="Repeat new password"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting} style={{ width: '100%', justifyContent: 'center' }}>
              {submitting ? 'Saving password...' : 'Save new password'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}