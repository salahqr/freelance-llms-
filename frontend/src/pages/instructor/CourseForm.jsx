import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Save, Send, ImagePlus, Check } from 'lucide-react';
import { courseService } from '../../services/instructor';
import { useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Card, Input, Textarea, Select, Button, Thumbnail, PageLoader, ErrorState, THUMBNAIL_PRESETS, Alert } from '../../components/common';
import { readAsDataUrl } from '../../utils/files';
import { createCourse, publishCourse, updateCourse } from '../../store/slices/instructorCoursesSlice';

const EMPTY = { title: '', description: '', thumbnail: 'preset:1', learning_outcomes: '', level: 'beginner', price: 0 };

export default function CourseFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  useDocumentTitle(isEdit ? 'Edit course' : 'Create course');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();
  const [form, setForm] = useState(isEdit ? null : EMPTY);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    courseService.manage(id).then((c) => setForm({ title: c.title, description: c.description || '', thumbnail: c.thumbnail, learning_outcomes: c.learning_outcomes || '', level: c.level, price: c.price, is_published: c.is_published, has_lessons: c.lessons.some((l) => l.is_published) })).catch(setLoadError);
  }, [id, isEdit]);

  if (loadError) return <ErrorState error={loadError} />;
  if (!form) return <PageLoader />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onThumb = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 2e6) return toast.error('Choose an image under 2 MB.');
    setForm({ ...form, thumbnail: await readAsDataUrl(file) });
  };

  const save = async (publish) => {
    const local = {};
    if (!form.title.trim()) local.title = 'Title is required.';
    else if (form.title.length > 255) local.title = 'Title is too long.';
    if (form.description.trim().length < 20) local.description = 'Write at least 20 characters.';
    if (form.price === '' || Number(form.price) < 0 || Number.isNaN(Number(form.price))) local.price = 'Enter a valid price (0 for free).';
    if (!form.learning_outcomes.trim()) local.learning_outcomes = 'Add at least one learning outcome.';
    setErrors(local);
    if (Object.keys(local).length) return toast.error('Please fix the highlighted fields.');
    setSaving(publish ? 'publish' : 'draft');
    // createCourse / updateCourse / publishCourse are Redux thunks (coursesSlice) that call the Laravel API.
    const payload = { ...form, price: Number(form.price), is_published: isEdit ? form.is_published : false };
    const result = await dispatch(isEdit ? updateCourse({ id, payload }) : createCourse(payload));
    if (result.error) {
      setSaving('');
      setErrors(result.payload?.errors || {});
      return toast.error(result.payload);
    }
    const course = result.payload;
    if (publish) {
      const published = await dispatch(publishCourse(course.id));
      if (published.error) toast.error(`Saved as draft. ${published.payload?.message || ''}`);
      else toast.success('Course published.');
    } else toast.success(isEdit ? 'Course saved.' : 'Draft created. Now add lessons.');
    setSaving('');
    navigate(`/instructor/courses/${course.id}`);
  };

  return (
    <>
      <PageHeader title={isEdit ? 'Edit course' : 'Create a new course'} breadcrumbs={[{ label: 'My Courses', to: '/instructor/courses' }, { label: isEdit ? form.title || 'Edit' : 'New course' }]} />
      <div className="grid grid-main-side">
        <Card className="stack">
          <Input label="Course title" required value={form.title} onChange={set('title')} error={errors.title} maxLength={255} placeholder="e.g. Pricing Your Services with Confidence" />
          <Textarea label="Description" required rows={5} value={form.description} onChange={set('description')} error={errors.description} />
          <Textarea label="Learning outcomes" required rows={5} value={form.learning_outcomes} onChange={set('learning_outcomes')} error={errors.learning_outcomes} hint="One outcome per line" />
          <div className="form-grid">
            <Select label="Level" value={form.level} onChange={set('level')} options={[{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }]} />
            <Input label="Price (JOD)" type="number" min={0} step="0.5" value={form.price} onChange={set('price')} error={errors.price} hint="Use 0 for a free course" />
          </div>
        </Card>
        <div className="stack">
          <Card className="stack">
            <span className="field-label">Thumbnail</span>
            <div style={{ borderRadius: 12, overflow: 'hidden' }}><Thumbnail src={form.thumbnail} /></div>
            <div className="row wrap" style={{ gap: 6 }}>
              {THUMBNAIL_PRESETS.map((p) => (
                <button key={p} type="button" onClick={() => setForm({ ...form, thumbnail: p })} aria-label={`Use artwork ${p}`} aria-pressed={form.thumbnail === p}
                  style={{ width: 52, padding: 0, border: form.thumbnail === p ? '2px solid var(--color-primary)' : '2px solid transparent', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', position: 'relative', background: 'none' }}>
                  <Thumbnail src={p} />{form.thumbnail === p && <Check size={14} style={{ position: 'absolute', top: 2, right: 2, color: '#fff' }} />}
                </button>
              ))}
            </div>
            <label className="btn btn-secondary btn-sm"><ImagePlus size={15} />Upload image<input type="file" accept="image/*" hidden onChange={onThumb} /></label>
            <span className="xs muted">PNG, JPG or WEBP.</span>
          </Card>
          <Card className="stack">
            <Button block variant="secondary" icon={Save} loading={saving === 'draft'} disabled={Boolean(saving)} onClick={() => save(false)}>{isEdit ? 'Save changes' : 'Save as Draft'}</Button>
            {!form.is_published && <Button block icon={Send} loading={saving === 'publish'} disabled={Boolean(saving)} onClick={() => save(true)}>Publish</Button>}
            {!form.has_lessons && !form.is_published && <Alert tone="warning">A course needs at least one published lesson before it can be published.</Alert>}
          </Card>
        </div>
      </div>
    </>
  );
}
