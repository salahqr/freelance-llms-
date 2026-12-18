import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, Send, Wand2, Video, Trash2, FileText } from 'lucide-react';
import { lessonService } from '../../services/instructor';
import { courseService } from '../../services/instructor';
import { useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Card, Input, Textarea, Button, FileUpload, PageLoader, ErrorState, Checkbox } from '../../components/common';
import { readAsDataUrl } from '../../utils/files';
import { formatBytes } from '../../utils/format';

export default function LessonFormPage() {
  const { courseId: courseParam, lessonId } = useParams();
  const isEdit = Boolean(lessonId);
  useDocumentTitle(isEdit ? 'Edit lesson' : 'New lesson');
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [course, setCourse] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState('');
  const [newFiles, setNewFiles] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        if (isEdit) {
          const l = await lessonService.get(lessonId);
          setCourse(l.course);
          setForm({ title: l.title, content: l.content || '', video_url: l.video_url || '', attachments: l.attachments || [], minutes: Math.round(l.duration_seconds / 60), position: l.position, is_published: l.is_published });
        } else {
          const c = await courseService.manage(courseParam);
          setCourse({ id: c.id, title: c.title });
          setForm({ title: '', content: '## Lesson title\n\nIntroduce the key idea.\n\n### Practical steps\n- First step\n- Second step', video_url: '', attachments: [], minutes: 10, position: c.lessons.length + 1, is_published: false });
        }
      } catch (e) { setLoadError(e); }
    })();
  }, [isEdit, lessonId, courseParam]);

  if (loadError) return <ErrorState error={loadError} />;
  if (!form) return <PageLoader />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (publish) => {
    const local = {};
    if (!form.title.trim()) local.title = 'Title is required.';
    if (form.content.trim().length < 30) local.content = 'Reading content should be at least 30 characters.';
    if (!(Number(form.minutes) > 0)) local.minutes = 'Enter a duration in minutes.';
    if (form.video_url && !/^https?:\/\//.test(form.video_url)) local.video_url = 'Enter a full URL starting with http(s)://';
    setErrors(local);
    if (Object.keys(local).length) return toast.error('Please fix the highlighted fields.');
    setSaving(publish ? 'publish' : 'draft');
    // New files are sent as data URLs; Laravel checks the type and size and stores them.
    const uploads = await Promise.all(newFiles.map(async (file) => ({ name: file.name, size: file.size, type: file.type, data: await readAsDataUrl(file) })));
    const attachments = [...form.attachments, ...uploads];
    const payload = { title: form.title, content: form.content, video_url: form.video_url, attachments, duration_seconds: Number(form.minutes) * 60, is_published: publish === null ? form.is_published : publish };
    try {
      const lesson = isEdit ? await lessonService.update(lessonId, payload) : await lessonService.create(course.id, payload);
      toast.success(isEdit ? 'Lesson saved.' : 'Lesson created.');
      return lesson;
    } catch (e) { setErrors(e.errors || {}); toast.error(e); return null; } finally { setSaving(''); }
  };
  const saveAndBack = async (publish) => { if (await save(publish)) navigate(`/instructor/courses/${course.id}`); };
  const generate = async () => { const lesson = await save(null); if (lesson) navigate(`/instructor/assessments/generate?course=${course.id}&lesson=${lesson.id}`); };

  return (
    <>
      <PageHeader title={isEdit ? 'Edit lesson' : 'Add a lesson'} breadcrumbs={[{ label: 'My Courses', to: '/instructor/courses' }, { label: course.title, to: `/instructor/courses/${course.id}` }, { label: isEdit ? form.title : 'New lesson' }]} />
      <div className="grid grid-main-side">
        <div className="stack-lg">
          <Card className="stack">
            <Input label="Lesson title" required value={form.title} onChange={set('title')} error={errors.title} />
            <Textarea label="Reading content" required rows={14} value={form.content} onChange={set('content')} error={errors.content} hint="Supports ## headings, ### subheadings, - bullet lists and **bold**. This content is analysed by the AI assessment generator." />
          </Card>
          <Card className="stack">
            <h3 className="mb-0"><Video size={18} style={{ verticalAlign: -3 }} /> Lesson video</h3>
            <Input label="Video URL" placeholder="https://www.youtube.com/watch?v=…" value={form.video_url} onChange={set('video_url')} error={errors.video_url} hint="YouTube, Vimeo or direct MP4 link. Leave empty for a reading lesson." />
          </Card>
          <Card className="stack">
            <h3 className="mb-0">Educational attachments</h3>
            {form.attachments.map((a, i) => (
              <div key={a.path || a.name} className="attachment"><FileText color="var(--color-primary)" /><div className="flex-1 small"><strong>{a.name}</strong><div className="xs muted">{formatBytes(a.size)}</div></div><Button size="sm" variant="ghost" icon={Trash2} aria-label={`Remove ${a.name}`} onClick={() => setForm({ ...form, attachments: form.attachments.filter((_, j) => j !== i) })} /></div>
            ))}
            <FileUpload multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xlsx,.png,.jpg" files={newFiles} onChange={setNewFiles} hint="Worksheets, templates and checklists." />
          </Card>
        </div>
        <div className="stack">
          <Card className="stack">
            <Input label="Duration (minutes)" type="number" min={1} value={form.minutes} onChange={set('minutes')} error={errors.minutes} />
            <Input label="Position" value={form.position} disabled hint="Reorder lessons from the course management page." />
            <Checkbox checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} label="Published (visible to enrolled students)" />
          </Card>
          <Card className="stack">
            <Button block variant="secondary" icon={Save} loading={saving === 'draft'} disabled={Boolean(saving)} onClick={() => saveAndBack(false)}>Save as Draft</Button>
            <Button block icon={Send} loading={saving === 'publish'} disabled={Boolean(saving)} onClick={() => saveAndBack(true)}>Save & Publish</Button>
            <hr className="divider" style={{ margin: '4px 0' }} />
            <Button block variant="soft" icon={Wand2} disabled={Boolean(saving)} onClick={generate}>Generate Assessment with AI</Button>
            <span className="xs muted">Saves the lesson, then opens the AI generator with this lesson selected.</span>
          </Card>
        </div>
      </div>
    </>
  );
}
