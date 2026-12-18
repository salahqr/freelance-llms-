import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ensureCsrfCookie } from '../../services/api';
import { studentApi } from '../../services/student/studentClient';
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

const acceptedImages = ['image/png', 'image/jpeg', 'image/webp'];
const maxImageSize = 2 * 1024 * 1024;
const passwordHint =
  'At least 8 characters, including uppercase and lowercase letters and a number.';

function PersonalInformation({ user }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState(() => ({
    name: user.name ?? '',
    email: user.email ?? '',
    bio: user.bio ?? '',
    avatar: user.avatar ?? '',
  }));
  const [previewUrl, setPreviewUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [imageError, setImageError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setNotice('');
  }

  function choosePreset(preset) {
    setAvatarFile(null);
    setPreviewUrl('');
    setImageError('');
    updateField('avatar', preset);
  }

  function handleUpload(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    setNotice('');

    if (!acceptedImages.includes(file.type) || file.size > maxImageSize) {
      setImageError('Choose a PNG, JPG or WEBP image up to 2 MB.');
      return;
    }

    setImageError('');
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveError('');
    setNotice('');

    const payload = new FormData();
    payload.set('_method', 'PUT');
    for (const field of ['name', 'email', 'bio']) {
      payload.set(field, form[field]);
    }
    if (avatarFile) {
      payload.set('avatar_file', avatarFile);
    } else if (form.avatar !== user.avatar && AVATAR_PRESETS.includes(form.avatar)) {
      payload.set('avatar', form.avatar);
    }

    try {
      await ensureCsrfCookie();
      const updated = await studentApi.post('/profile', payload);
      dispatch(userUpdated(updated));
      setForm({
        name: updated.name ?? '',
        email: updated.email ?? '',
        bio: updated.bio ?? '',
        avatar: updated.avatar ?? '',
      });
      setAvatarFile(null);
      setPreviewUrl('');
      setNotice('Profile updated.');
    } catch (error) {
      setSaveError(error.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  }

  const avatarSrc = previewUrl || form.avatar;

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
                  aria-pressed={!previewUrl && form.avatar === preset}
                  onClick={() => choosePreset(preset)}
                >
                  <Avatar src={preset} name={form.name} size={36} />
                </button>
              ))}

              <label className="btn btn-secondary btn-sm profile-upload">
                <ImagePlus size={15} aria-hidden="true" />
                Upload
                <input
                  className="sr-only"
                  type="file"
                  accept={acceptedImages.join(',')}
                  onChange={handleUpload}
                />
              </label>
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
            minLength={2}
            maxLength={150}
            value={form.name}
            onChange={(event) => updateField('name', event.target.value)}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            maxLength={255}
            value={form.email}
            onChange={(event) => updateField('email', event.target.value)}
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
        {notice && <div role="status"><Alert>{notice}</Alert></div>}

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
    current: '',
    next: '',
    confirmation: '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setError('');
    setNotice('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$/.test(form.next)) {
      setError(passwordHint);
      return;
    }

    if (form.next === form.current) {
      setError('Choose a password different from your current one.');
      return;
    }

    if (form.next !== form.confirmation) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await ensureCsrfCookie();
      await studentApi.put('/profile/password', {
        current_password: form.current,
        password: form.next,
        password_confirmation: form.confirmation,
      });
      setForm({ current: '', next: '', confirmation: '' });
      setNotice('Password changed.');
    } catch (error) {
      setError(error.message || 'Could not change your password.');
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
            value={form.current}
            onChange={(event) => updateField('current', event.target.value)}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            hint={passwordHint}
            value={form.next}
            onChange={(event) => updateField('next', event.target.value)}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            value={form.confirmation}
            onChange={(event) => updateField('confirmation', event.target.value)}
          />
        </div>

        {error && <p role="alert">{error}</p>}
        {notice && <div role="status"><Alert>{notice}</Alert></div>}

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
  const joined = user.created_at ? new Date(user.created_at) : null;
  const memberSince = joined && Number.isFinite(joined.getTime())
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(joined)
    : '—';

  return (
    <Card className="stack">
      <h2 className="instructor-profile-heading">Account information</h2>

      <dl className="instructor-profile-details">
        <div><dt>Role</dt><dd>Student</dd></div>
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
    <section className="stack">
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
