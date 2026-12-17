import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Save, KeyRound, Lock, Mail, UserRound } from 'lucide-react';
import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import { ADMIN_PAGES } from '../../config/adminNavigation';
import Button from '../../components/common/Button';
import { Input } from '../../components/common/FormControls';
import { Avatar } from '../../components/common/Media';
import { Badge, StatusBadge } from '../../components/common/Feedback';
import { profileService } from '../../services/admin/profileService';
import { fieldErrors } from '../../services/api';
import { userUpdated } from '../../store/slices/authSlice';
import { useAuth, useToast } from '../../hooks';
import { formatDate, roleLabel } from '../../utils/format';
import '../../css/admin/profile.css';

const EMPTY_PASSWORD = { current_password: '', password: '', password_confirmation: '' };
const STRENGTH = [
  { label: '', tone: '' },
  { label: 'Weak', tone: 'weak' },
  { label: 'Fair', tone: 'fair' },
  { label: 'Good', tone: 'good' },
  { label: 'Strong', tone: 'strong' },
];

const passwordScore = (p) => [
  p.length >= 8,
  /[a-z]/.test(p) && /[A-Z]/.test(p),
  /\d/.test(p),
  p.length >= 12 || /[^A-Za-z0-9]/.test(p),
].filter(Boolean).length;

export default function Profile() {
  const page = ADMIN_PAGES.profile;
  const { user } = useAuth();
  const dispatch = useDispatch();
  const toast = useToast();

  const [form, setForm] = useState({ name: user.name || '', email: user.email || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = form.name !== user.name || form.email !== user.email;

  const saveProfile = async (e) => {
    e.preventDefault();
    const local = {};
    if (form.name.trim().length < 2) local.name = 'Enter your full name (at least 2 characters).';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) local.email = 'Enter a valid email address.';
    setErrors(local);
    if (Object.keys(local).length) return;

    setSaving(true);
    try {
      const res = await profileService.update({ name: form.name.trim(), email: form.email.trim() });
      dispatch(userUpdated(res.data));
      setForm({ name: res.data.name, email: res.data.email });
      toast.success(res.message || 'Profile updated.');
    } catch (err) {
      setErrors(fieldErrors(err));
      if (err.status !== 422) toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const discardProfile = () => {
    setForm({ name: user.name || '', email: user.email || '' });
    setErrors({});
  };

  const [pwd, setPwd] = useState(EMPTY_PASSWORD);
  const [pwdErrors, setPwdErrors] = useState({});
  const [pwdSaving, setPwdSaving] = useState(false);
  const score = passwordScore(pwd.password);
  const strength = STRENGTH[pwd.password ? score : 0];

  const changePassword = async (e) => {
    e.preventDefault();
    const local = {};
    if (!pwd.current_password) local.current_password = 'Enter your current password.';
    if (score < 3 || pwd.password.length < 8) local.password = 'Use at least 8 characters with upper and lower case letters and a number.';
    if (pwd.password !== pwd.password_confirmation) local.password_confirmation = 'Passwords do not match.';
    setPwdErrors(local);
    if (Object.keys(local).length) return;

    setPwdSaving(true);
    try {
      const res = await profileService.updatePassword(pwd);
      setPwd(EMPTY_PASSWORD);
      toast.success(res.message || 'Password changed.');
    } catch (err) {
      setPwdErrors(fieldErrors(err));
      if (err.status !== 422) toast.error(err.message);
    } finally {
      setPwdSaving(false);
    }
  };

  const setP = (key) => (e) => setPwd({ ...pwd, [key]: e.target.value });

  return (
    <>
      <AdminPageHeader title={page.label} description="Manage your personal information and account security." />

      <div className="grid grid-main-side">
        <div className="stack-lg">
          <form className="card stack" onSubmit={saveProfile} noValidate>
            <div className="profile-card-head">
              <Avatar src={user.avatar} name={form.name || user.name} size={64} />
              <div>
                <h3>Personal information</h3>
                <p className="muted mb-0">Your name and email as shown to other admins.</p>
              </div>
            </div>

            <div className="form-grid">
              <Input label="Full name" icon={UserRound} required autoComplete="name" maxLength={150}
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
              <Input label="Email address" type="email" icon={Mail} required autoComplete="email" maxLength={255}
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email}
                hint="You sign in with this email." />
              <div className="field span-2">
                <span className="field-label">Role</span>
                <div className="row wrap" style={{ gap: 10 }}>
                  <Badge tone="primary">{roleLabel(user.role)}</Badge>
                  <span className="field-hint">Roles cannot be changed from your profile.</span>
                </div>
              </div>
            </div>

            <div className="row end profile-actions">
              <Button variant="secondary" onClick={discardProfile} disabled={!dirty || saving}>Discard changes</Button>
              <Button type="submit" icon={Save} loading={saving} disabled={!dirty}>Save profile</Button>
            </div>
          </form>

          <form className="card stack" onSubmit={changePassword} noValidate>
            <div className="card-head mb-0">
              <div>
                <h3>Change password</h3>
                <p className="muted mb-0">Use a strong password you don&apos;t use anywhere else.</p>
              </div>
            </div>

            <div className="form-grid">
              <Input className="span-2" label="Current password" type="password" icon={Lock} autoComplete="current-password" required
                value={pwd.current_password} onChange={setP('current_password')} error={pwdErrors.current_password} />
              <div className="stack-sm">
                <Input label="New password" type="password" icon={Lock} autoComplete="new-password" required aria-describedby="pw-rules"
                  value={pwd.password} onChange={setP('password')} error={pwdErrors.password} />
                <div className={`password-meter ${strength.tone}`} aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => <i key={i} className={pwd.password && i <= score ? 'on' : ''} />)}
                </div>
                {pwd.password && <span className="password-meter-label" aria-live="polite">Strength: {strength.label}</span>}
              </div>
              <Input label="Confirm new password" type="password" icon={Lock} autoComplete="new-password" required
                value={pwd.password_confirmation} onChange={setP('password_confirmation')} error={pwdErrors.password_confirmation} />
            </div>
            <p className="field-hint mb-0" id="pw-rules">At least 8 characters, with upper and lower case letters and a number.</p>

            <div className="row end">
              <Button type="submit" variant="secondary" icon={KeyRound} loading={pwdSaving}>Update password</Button>
            </div>
          </form>
        </div>

        <aside className="card stack" style={{ alignSelf: 'start' }}>
          <h3 className="mb-0">Account information</h3>
          <dl className="info-list">
            <div><dt>Role</dt><dd>{roleLabel(user.role)}</dd></div>
            <div><dt>Status</dt><dd><StatusBadge status={user.is_active ? 'active' : 'inactive'} label={user.is_active ? 'Active' : 'Inactive'} /></dd></div>
            <div><dt>Member since</dt><dd>{formatDate(user.created_at)}</dd></div>
            <div><dt>Account ID</dt><dd>#{user.id}</dd></div>
          </dl>
        </aside>
      </div>
    </>
  );
}
