import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { Button, Card } from '../../components/common';
import { authService } from '../../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [sentMessage, setSentMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSentMessage(res?.message || 'If an account matches that email, a password reset link has been sent.');
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not send reset link. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--color-bg, #f8fafc)' }}>
      <Card style={{ width: 'min(440px, 100%)', padding: 28, display: 'grid', gap: 16 }}>
        <div>
          <Link to="/login" className="xs muted row" style={{ gap: 6, marginBottom: 12, textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to Sign in
          </Link>
          <h1 style={{ margin: 0, fontSize: 22 }}>Forgot your password?</h1>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            Enter your account email and we&apos;ll send you a link to reset your password.
          </p>
        </div>

        {sentMessage ? (
          <div style={{ display: 'grid', gap: 12, padding: 14, borderRadius: 12, background: 'var(--color-success-soft)', color: 'var(--color-success)' }}>
            <div className="row strong small" style={{ gap: 8 }}>
              <CheckCircle2 size={18} /> Reset link requested
            </div>
            <p className="small" style={{ margin: 0 }}>{sentMessage}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
            {error && (
              <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
                {error}
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="filter-label" style={{ display: 'block', marginBottom: 6 }}>
                Email address *
              </label>
              <div className="filter-select-wrap">
                <Mail size={15} className="filter-icon" aria-hidden="true" />
                <input
                  id="forgot-email"
                  type="email"
                  className="filter-select has-icon"
                  style={{ width: '100%' }}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting} style={{ width: '100%', justifyContent: 'center' }}>
              {submitting ? 'Sending link...' : 'Send reset link'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}