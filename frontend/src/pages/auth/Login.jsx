import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Lock, Mail } from 'lucide-react';
import { Alert, Button, Input, Logo } from '../../components/common';
import { useDocumentTitle } from '../../hooks';
import { fieldErrors } from '../../services/api';
import { login } from '../../store/slices/authSlice';
import '../../css/admin/login.css';

export default function Login() {
  useDocumentTitle('Sign in');
  const dispatch = useDispatch();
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
      await dispatch(login({ email: form.email.trim(), password: form.password })).unwrap();
    } catch (error) {
      setErrors(fieldErrors(error));
      setMessage(error.status === 422 ? '' : error.message || 'Unable to sign in.');
    } finally { setLoading(false); }
  };
  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <Logo to="/login" />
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
      <aside className="auth-aside"><h2>LanceHub</h2><p>Access your learning workspace.</p></aside>
    </div>
  );
}
