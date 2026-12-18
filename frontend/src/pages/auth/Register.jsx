import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { BookOpen, GraduationCap } from 'lucide-react';
import { Button, Card } from '../../components/common';
import { getHomePathForUser, register, selectAuthLoading } from '../../store/slices/authSlice';

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const loading = useSelector(selectAuthLoading);

  const [role, setRole] = useState(() => (
    searchParams.get('role') === 'teacher' ? 'teacher' : 'student'
  ));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (password.length < 8) {
      setFieldErrors({ password: ['Password must be at least 8 characters.'] });
      return;
    }

    if (password !== passwordConfirmation) {
      setFieldErrors({ password_confirmation: ['Passwords do not match.'] });
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        role,
        ...(role === 'teacher' ? { specialization: specialization.trim(), bio: bio.trim() } : {}),
      };
      const res = await dispatch(register(payload)).unwrap();
      const requestedPath = location.state?.from;
      const returnPath = typeof requestedPath === 'string' && requestedPath.startsWith('/') && !requestedPath.startsWith('//')
        ? requestedPath
        : getHomePathForUser(res.user);
      navigate(returnPath, { replace: true });
    } catch (err) {
      setFieldErrors(err?.errors || {});
      setError(err?.message || 'Registration failed. Please check your details.');
    }
  };

  const roleCardStyle = (active) => ({
    flex: 1,
    padding: '12px 14px',
    borderRadius: 12,
    border: `2px solid ${active ? 'var(--color-primary, #4f46e5)' : 'var(--color-border, #e5e7eb)'}`,
    background: active ? 'rgba(79, 70, 229, 0.06)' : 'transparent',
    cursor: 'pointer',
    textAlign: 'left',
    display: 'grid',
    gap: 4,
  });

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--color-bg, #f8fafc)' }}>
      <Card style={{ width: 'min(500px, 100%)', padding: 28, display: 'grid', gap: 18 }}>
        <div>
          <div className="strong" style={{ color: 'var(--color-primary, #4f46e5)', fontSize: 18, marginBottom: 10 }}>
            LanceHub
          </div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Create your account</h1>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            Choose how you want to join LanceHub.
          </p>
        </div>

        <div className="row" style={{ gap: 12 }}>
          <button type="button" style={roleCardStyle(role === 'student')} onClick={() => setRole('student')}>
            <GraduationCap size={20} color={role === 'student' ? 'var(--color-primary, #4f46e5)' : 'var(--color-muted, #64748b)'} />
            <span className="strong small">Student</span>
            <span className="xs muted">Enroll in courses & track progress</span>
          </button>

          <button type="button" style={roleCardStyle(role === 'teacher')} onClick={() => setRole('teacher')}>
            <BookOpen size={20} color={role === 'teacher' ? 'var(--color-primary, #4f46e5)' : 'var(--color-muted, #64748b)'} />
            <span className="strong small">Instructor</span>
            <span className="xs muted">Publish courses & earn revenue</span>
          </button>
        </div>

        {error && (
          <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: '#fef2f2', color: '#dc2626' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <div>
            <label htmlFor="reg-name" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>Full name *</label>
            <input
              id="reg-name"
              type="text"
              className="filter-select"
              style={{ width: '100%' }}
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            {fieldErrors.name && <div className="xs" style={{ color: '#dc2626', marginTop: 4 }}>{fieldErrors.name[0]}</div>}
          </div>

          <div>
            <label htmlFor="reg-email" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>Email address *</label>
            <input
              id="reg-email"
              type="email"
              className="filter-select"
              style={{ width: '100%' }}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            {fieldErrors.email && <div className="xs" style={{ color: '#dc2626', marginTop: 4 }}>{fieldErrors.email[0]}</div>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor="reg-password" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>Password *</label>
              <input
                id="reg-password"
                type="password"
                className="filter-select"
                style={{ width: '100%' }}
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              {fieldErrors.password && <div className="xs" style={{ color: '#dc2626', marginTop: 4 }}>{fieldErrors.password[0]}</div>}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>Confirm password *</label>
              <input
                id="reg-confirm"
                type="password"
                className="filter-select"
                style={{ width: '100%' }}
                placeholder="Repeat password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                autoComplete="new-password"
                required
              />
              {fieldErrors.password_confirmation && (
                <div className="xs" style={{ color: '#dc2626', marginTop: 4 }}>{fieldErrors.password_confirmation[0]}</div>
              )}
            </div>
          </div>

          {role === 'teacher' && (
            <>
              <div>
                <label htmlFor="reg-spec" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>
                  Specialization *
                </label>
                <input
                  id="reg-spec"
                  type="text"
                  className="filter-select"
                  style={{ width: '100%' }}
                  placeholder="e.g. Full-Stack Web Development, Data Science"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  required
                />
                {fieldErrors.specialization && (
                  <div className="xs" style={{ color: '#dc2626', marginTop: 4 }}>{fieldErrors.specialization[0]}</div>
                )}
              </div>

              <div>
                <label htmlFor="reg-bio" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>
                  Short bio (optional)
                </label>
                <textarea
                  id="reg-bio"
                  rows={3}
                  className="filter-select"
                  style={{ width: '100%', padding: 10, resize: 'vertical' }}
                  placeholder="Briefly describe your teaching experience..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <div className="xs muted" style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--color-surface-subtle, #f8fafc)' }}>
                Instructor accounts require admin approval before accessing the instructor workspace.
              </div>
            </>
          )}

          <Button type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
            {loading ? 'Creating account...' : role === 'teacher' ? 'Submit Instructor Application' : 'Create Student Account'}
          </Button>
        </form>

        <div className="small muted" style={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link to="/login" state={location.state} style={{ color: 'var(--color-primary, #4f46e5)', fontWeight: 600 }}>
            Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
}
