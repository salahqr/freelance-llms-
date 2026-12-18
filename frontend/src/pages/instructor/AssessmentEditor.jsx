import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save, Send, Sparkles } from 'lucide-react';
import { assessmentService } from '../../services/instructor';
import { useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Card, Button, PageLoader, ErrorState, Alert, StatusBadge } from '../../components/common';
import AssessmentForm from '../../components/instructor/AssessmentForm';
import { emptyAssessment, validateAssessment, toPayload } from '../../components/instructor/assessmentDraft';
import LessonPicker from '../../components/instructor/LessonPicker';

export default function AssessmentEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isEdit = Boolean(id);
  useDocumentTitle(isEdit ? 'Edit assessment' : 'New assessment');
  const navigate = useNavigate();
  const toast = useToast();
  const [draft, setDraft] = useState(isEdit ? null : emptyAssessment('quiz', Number(params.get('lesson')) || ''));
  const [courseId, setCourseId] = useState(Number(params.get('course')) || '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState('');
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (!isEdit) return;
    assessmentService.get(id).then((a) => { setDraft({ ...a, time_limit_minutes: a.time_limit_minutes || '', due_date: a.due_date ? new Date(new Date(a.due_date).getTime() - new Date().getTimezoneOffset() * 60000).toISOString() : '' }); setCourseId(a.course?.id); }).catch(setLoadError);
  }, [id, isEdit]);

  if (loadError) return <ErrorState error={loadError} />;
  if (!draft) return <PageLoader />;

  const save = async (publish) => {
    const local = validateAssessment(draft);
    setErrors(local);
    if (Object.keys(local).length) return toast.error('Please fix the highlighted fields.');
    setSaving(publish ? 'publish' : 'draft');
    try {
      const payload = toPayload({ ...draft, is_published: publish });
      if (isEdit) await assessmentService.update(id, payload); else await assessmentService.create(payload);
      toast.success(publish ? 'Assessment published.' : 'Draft saved.');
      navigate('/instructor/assessments');
    } catch (e) { setErrors(e.errors || {}); toast.error(e); } finally { setSaving(''); }
  };

  return (
    <>
      <PageHeader title={isEdit ? 'Edit assessment' : 'Create assessment'} breadcrumbs={[{ label: 'Assessments', to: '/instructor/assessments' }, { label: isEdit ? draft.title : 'New' }]}
        subtitle={isEdit && <span className="row" style={{ gap: 8 }}><StatusBadge status={draft.is_published ? 'published' : 'draft'} />{draft.created_by_ai && <span className="row xs" style={{ gap: 4 }}><Sparkles size={13} />AI-generated draft</span>}</span>}
        actions={<><Button variant="secondary" icon={Save} loading={saving === 'draft'} disabled={Boolean(saving)} onClick={() => save(false)}>Save Draft</Button><Button icon={Send} loading={saving === 'publish'} disabled={Boolean(saving)} onClick={() => save(true)}>Publish</Button></>} />
      <div className="stack-lg">
        <Card><LessonPicker courseId={courseId} lessonId={draft.lesson_id} error={errors.lesson_id} onChange={({ courseId: c, lessonId }) => { setCourseId(c); setDraft({ ...draft, lesson_id: lessonId }); }} /></Card>
        {isEdit && draft.is_published && <Alert tone="warning">This assessment is published. Changes are visible to students immediately after saving.</Alert>}
        <AssessmentForm value={draft} onChange={setDraft} errors={errors} lockType={isEdit} />
      </div>
    </>
  );
}
