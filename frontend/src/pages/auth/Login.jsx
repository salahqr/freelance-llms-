import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight, BookOpen, CheckCircle2, Lock, Mail, Rocket } from 'lucide-react';
import { Alert, Button, Input, Logo } from '../../components/common';
import { useDocumentTitle } from '../../hooks';
import { fieldErrors } from '../../services/api';
import { authService } from '../../services/authService';
import { getHomePathForUser, userUpdated } from '../../store/slices/authSlice';
import '../../css/admin/login.css';

export default function Login() {
  useDocumentTitle('Sign in');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setMessage('');
    setLoading(true);
    try {
      const session = await authService.login({ email: form.email.trim(), password: form.password });
      if (session.user.role === 'admin') {
        await authService.logout().catch(() => null);
        setMessage('Administrator accounts can only sign in from the admin login page.');
        return;
      }

      dispatch(userUpdated(session.user));
      const requestedPath = location.state?.from;
      const returnPath = typeof requestedPath === 'string' && requestedPath.startsWith('/') && !requestedPath.startsWith('//')
        ? requestedPath
        : getHomePathForUser(session.user);
      navigate(returnPath, { replace: true });
    } catch (error) {
      setErrors(fieldErrors(error));
      setMessage(error.status === 422 ? '' : error.message || 'Unable to sign in.');
    } finally { setLoading(false); }
  };
  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <Logo to="/" />
        <form className="auth-form-wrap" onSubmit={submit}>
          <h1 className="mb-6">Sign in</h1>
          {message && <Alert tone="danger" className="mb-4">{message}</Alert>}
          <div className="stack">
            <Input label="Email address" type="email" icon={Mail} autoComplete="username" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
            <Input label="Password" type="password" icon={Lock} autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
            <Button type="submit" block size="lg" loading={loading}>Sign in</Button>
          </div>
        </form>
      </div>
      <aside className="auth-aside">
        <div className="auth-aside-content">
          <div className="auth-aside-kicker"><Rocket size={15} /> Learn · Build · Freelance</div>
          <h2>Turn your skills into your next opportunity.</h2>
          <p>Learn practical skills, follow a clear path, and keep your progress in one place.</p>
          <div className="auth-preview" aria-label="How LanceHub helps you learn">
            <div className="auth-preview-head"><span>Your learning path</span><BookOpen size={18} /></div>
            <div className="auth-preview-step"><span className="auth-preview-icon"><BookOpen size={17} /></span><span><strong>Choose a course</strong><small>Find a skill to work on</small></span><ArrowRight size={16} /></div>
            <div className="auth-preview-step"><span className="auth-preview-icon"><CheckCircle2 size={17} /></span><span><strong>Learn step by step</strong><small>Lessons and practice together</small></span><ArrowRight size={16} /></div>
            <div className="auth-preview-step"><span className="auth-preview-icon"><Rocket size={17} /></span><span><strong>Put it into practice</strong><small>Build confidence as you learn</small></span><CheckCircle2 size={17} /></div>
          </div>
        </div>
      </aside>
    </div>
  );
}
