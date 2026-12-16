import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Mail, Lock, ShieldCheck } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { Input } from '../../components/common/FormControls';
import { Alert } from '../../components/common/Feedback';
import { authService } from '../../services/authService';
import { fieldErrors } from '../../services/api';
import { userUpdated } from '../../store/slices/authSlice';
import { useDocumentTitle } from '../../hooks';
import '../../css/admin/login.css';

export default function AdminLogin() {
  useDocumentTitle('Admin sign in');
  const dispatch = useDispatch();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const missing = {};
    if (!form.email.trim()) missing.email = 'Enter your email address.';
    if (!form.password) missing.password = 'Enter your password.';
    setErrors(missing);
    setMessage('');
    if (Object.keys(missing).length) return;

    setLoading(true);
    try {
      const { user } = await authService.login({ email: form.email.trim(), password: form.password });
      if (user.role !== 'admin') {
        await authService.logout();
        setMessage('This account does not have administrator access.');
        setLoading(false);
        return;
      }
      dispatch(userUpdated(user));
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage(err.status === 422 ? '' : err.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <Logo to="/admin/login" />
        <form className="auth-form-wrap" onSubmit={submit} noValidate>
          <span className="admin-login-badge"><ShieldCheck size={14} aria-hidden="true" />Admin Workspace</span>
          <h1>Admin sign in</h1>
          <p className="muted mb-6">Sign in with your administrator account to manage LanceHub.</p>
          {message && <Alert tone="danger" className="mb-4">{message}</Alert>}
          <div className="stack">
            <Input label="Email address" type="email" icon={Mail} autoComplete="username" required autoFocus
              value={form.email} onChange={set('email')} error={errors.email} />
            <Input label="Password" type="password" icon={Lock} autoComplete="current-password" required
              value={form.password} onChange={set('password')} error={errors.password} />
            <Button type="submit" block size="lg" loading={loading}>Sign in</Button>
          </div>
        </form>
        <p className="admin-login-foot">Only administrators can access this area.</p>
      </div>
      <aside className="auth-aside">
        <p className="eyebrow admin-login-eyebrow">LanceHub administration</p>
        <h2>Manage students, instructors, courses and payments in one place.</h2>
        <p>Every admin action is checked by the server, so your platform stays safe.</p>
      </aside>
    </div>
  );
}
