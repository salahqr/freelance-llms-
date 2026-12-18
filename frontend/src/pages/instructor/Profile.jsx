import { useEffect, useId, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api, { ensureCsrfCookie } from '../../services/api';
import { userUpdated } from '../../store/slices/authSlice';
import { ImagePlus, KeyRound, Save } from 'lucide-react';
import {
  Alert,
  Avatar,
  AVATAR_PRESETS,
  Button,
  Card,
  Input,
  PageHeader,
  StatusBadge,
  Textarea,
} from '../../components/common';

const imageTypes = ['image/png', 'image/jpeg', 'image/webp'];
const maxImageSize = 2 * 1024 * 1024;

const passwordHint =
  'At least 8 characters, with uppercase and lowercase letters and a number.';

function PersonalInformation({ user }) {
  const dispatch = useDispatch();
  const uploadId = useId();
  const [form, setForm] = useState(() => ({
    name: user.name ?? '',
    email: user.email ?? '',
    specialization: user.specialization ?? '',
    bio: user.bio ?? '',
    avatar: user.avatar ?? '',
  }));
  const [avatarFile, setAvatarFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [imageError, setImageError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setNotice('');
  }

  function selectAvatar(preset) {
    setAvatarFile(null);
    setPreview('');
    setImageError('');
    updateField('avatar', preset);
  }

  function handleUpload(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;

    if (!imageTypes.includes(file.type) || file.size > maxImageSize) {
      setImageError('Choose a PNG, JPG, or WEBP image up to 2 MB.');
      return;
    }

    setImageError('');
    setNotice('');
    setPreview(URL.createObjectURL(file));
    setAvatarFile(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveError('');
    setNotice('');

    const payload = new FormData();
    payload.set('_method', 'PUT');
    for (const field of ['name', 'email', 'specialization', 'bio']) {
      payload.set(field, form[field]);
    }
    if (avatarFile) {
      payload.set('avatar_file', avatarFile);
    } else if (form.avatar !== user.avatar && AVATAR_PRESETS.includes(form.avatar)) {
      payload.set('avatar', form.avatar);
    }

    try {
      await ensureCsrfCookie();
      const { data } = await api.post('/instructor/profile', payload);
      dispatch(userUpdated(data.data));
      setForm({
        name: data.data.name ?? '',
        email: data.data.email ?? '',
        specialization: data.data.specialization ?? '',
        bio: data.data.bio ?? '',
        avatar: data.data.avatar ?? '',
      });
      setAvatarFile(null);
      setPreview('');
      setNotice('Profile updated.');
    } catch (error) {
      setSaveError(error.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  }

  const avatarSrc = preview || form.avatar;

  return (
    <Card className="stack">
      <h2 className="instructor-profile-heading">Personal information</h2>

      <form className="stack" onSubmit={handleSubmit}>
        <div className="row wrap">
          <Avatar key={avatarSrc} src={avatarSrc} name={form.name} size={72} />

          <div className="stack-sm">
            <strong>Avatar</strong>

            <div className="row wrap">
              {AVATAR_PRESETS.map((preset, index) => (
                <button
                  key={preset}
                  type="button"
                  className="instructor-profile-avatar"
                  aria-label={`Choose avatar ${index + 1}`}
                  aria-pressed={!avatarFile && form.avatar === preset}
                  onClick={() => selectAvatar(preset)}
                >
                  <Avatar src={preset} name={form.name} size={36} />
                </button>
              ))}

              <label htmlFor={uploadId} className="btn btn-secondary btn-sm profile-upload">
                <ImagePlus size={16} aria-hidden="true" />
                Upload
              </label>
              <input
                id={uploadId}
                className="sr-only"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUpload}
              />
            </div>

            <small className="muted">PNG, JPG or WEBP, up to 2 MB.</small>
            {imageError && <p role="alert">{imageError}</p>}
          </div>
        </div>

        <div className="instructor-profile-grid">
          <Input
            label="Full name"
            autoComplete="name"
            required
            value={form.name}
            onChange={(event) => updateField('name', event.target.value)}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => updateField('email', event.target.value)}
          />
          <Input
            className="instructor-profile-full"
            label="Specialization"
            required
            value={form.specialization}
            onChange={(event) => updateField('specialization', event.target.value)}
          />
          <Textarea
            className="instructor-profile-full"
            label="Biography"
            rows={4}
            maxLength={2000}
            hint={`${form.bio.length}/2000`}
            value={form.bio}
            onChange={(event) => updateField('bio', event.target.value)}
          />
        </div>

        {saveError && <p role="alert">{saveError}</p>}
        {notice && <Alert>{notice}</Alert>}

        <div className="row end">
          <Button type="submit" icon={Save} loading={saving}>Save changes</Button>
        </div>
      </form>
    </Card>
  );
}

function ChangePassword() {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
    setNotice('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');

    const password = form.password;
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(passwordHint);
      return;
    }

    if (password !== form.password_confirmation) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await ensureCsrfCookie();
      await api.put('/instructor/profile/password', form);
      setForm({ current_password: '', password: '', password_confirmation: '' });
      setNotice('Password changed.');
    } catch (error) {
      setError(error.message || 'Could not update your password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="stack">
      <h2 className="instructor-profile-heading">Change password</h2>

      <form className="stack" onSubmit={handleSubmit}>
        <div className="instructor-profile-grid">
          <Input
            className="instructor-profile-full"
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            value={form.current_password}
            onChange={(event) => updateField('current_password', event.target.value)}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            hint={passwordHint}
            value={form.password}
            onChange={(event) => updateField('password', event.target.value)}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            value={form.password_confirmation}
            onChange={(event) => updateField('password_confirmation', event.target.value)}
          />
        </div>

        {error && <p role="alert">{error}</p>}
        {notice && <Alert>{notice}</Alert>}

        <div className="row end">
          <Button type="submit" variant="secondary" icon={KeyRound} loading={saving}>
            Update password
          </Button>
        </div>
      </form>
    </Card>
  );
}

function AccountInformation({ user }) {
  const approvalLabels = {
    approved: 'Approved',
    pending: 'Pending',
    rejected: 'Rejected',
  };

  const memberSince = user.created_at
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })
        .format(new Date(user.created_at))
    : '—';

  return (
    <Card className="stack">
      <h2 className="instructor-profile-heading">Account information</h2>

      <dl className="instructor-profile-details">
        <div><dt>Role</dt><dd>Instructor</dd></div>
        <div>
          <dt>Approval</dt>
          <dd>
            {user.approval_status ? (
              <StatusBadge
                status={user.approval_status}
                label={approvalLabels[user.approval_status] ?? user.approval_status}
              />
            ) : '—'}
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <StatusBadge
              status={user.is_active ? 'active' : 'cancelled'}
              label={user.is_active ? 'Active' : 'Inactive'}
            />
          </dd>
        </div>
        <div><dt>Member since</dt><dd>{memberSince}</dd></div>
      </dl>
    </Card>
  );
}

export default function Profile() {
  const user = useSelector((state) => state.auth.user);

  return (
    <section>
      <PageHeader
        title="Profile & Settings"
        subtitle="Manage your personal information and account security."
      />

      {user ? (
        <div className="stack-lg" key={user.id}>
          <PersonalInformation user={user} />
          <ChangePassword />
          <AccountInformation user={user} />
        </div>
      ) : (
        <Alert>Your account information is unavailable.</Alert>
      )}
    </section>
  );
}
