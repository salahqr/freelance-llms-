import { useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Send, CalendarClock, Award, FileText, ListChecks, Target, Package } from 'lucide-react';
import { useAsync, useDocumentTitle, useToast } from '../../hooks';
import { Button, Card, Breadcrumbs, PageLoader, ErrorState, Textarea, FileUpload, ConfirmDialog, StatusBadge, Alert, Badge } from '../../components/common';
import { formatDateTime, splitLines, capitalize } from '../../utils/format';
import { assessmentsService } from '../../services/student/assessmentsService';

const Section = ({ icon: Icon, title, text }) => (
  <div><div className="row mb-2"><Icon size={18} color="var(--color-primary)" /><h4 className="mb-0">{title}</h4></div><ul className="small" style={{ color: 'var(--color-text-soft)' }}>{splitLines(text).map((l) => <li key={l}>{l}</li>)}</ul></div>
);

export default function AssignmentPage() {
  const { id } = useParams();
  const toast = useToast();
  const { data: a, setData, loading, error, reload } = useAsync(() => assessmentsService.getAssessment(id), [id]);
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [formError, setFormError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  useDocumentTitle(a?.title || 'Assignment');

  if (loading) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (a.type !== 'assignment') return <Navigate to={`/student/assessments/${id}/quiz`} replace />;
  const sub = a.submission;
  const canSubmit = a.status !== "overdue" && (!sub || ['in_progress', 'returned'].includes(sub.status));
  const overdue = a.due_date && new Date(a.due_date) < new Date();

  const openConfirm = () => {
    if (!content.trim() && !files.length) return setFormError('Add a written response or attach a file.');
    setFormError('');
    setConfirm(true);
  };
  const submit = async () => {
    setSaving(true);
    try {
      const payload = new FormData();
      if (content.trim()) payload.append('content', content);
      if (files[0]) payload.append('file', files[0]);
      await assessmentsService.submit(id, payload);
      toast.success('Assignment submitted! Your instructor will review it.');
      setConfirm(false); setContent(''); setFiles([]);
      setData(await assessmentsService.getAssessment(id));
    } catch (e) { toast.error(e); setFormError(e.errors?.content?.[0] || ''); } finally { setSaving(false); }
  };

  return (
    <>
      <Breadcrumbs items={[{ label: 'Assessments', to: '/student/assessments' }, { label: a.title }]} />
      <div className="grid grid-main-side">
        <div className="stack-lg">
          <Card className="stack">
            <div className="row wrap"><Badge tone="violet">Assignment</Badge><Badge>{capitalize(a.difficulty)}</Badge><StatusBadge status={a.status} /></div>
            <h1 className="page-title mb-0">{a.title}</h1>
            <div className="small muted">{a.course?.title} · Lesson {a.lesson?.position}: {a.lesson?.title}</div>
            <p className="mb-0">{a.description}</p>
          </Card>
          <Card className="stack-lg">
            <Section icon={ListChecks} title="Requirements" text={a.requirements} />
            <Section icon={Package} title="Deliverables" text={a.deliverables} />
            <Section icon={Target} title="Evaluation criteria" text={a.evaluation_criteria} />
          </Card>
          {sub && sub.status !== 'in_progress' && (
            <Card className="stack">
              <div className="card-head mb-0"><h3>Your submission</h3><StatusBadge status={sub.status} /></div>
              <div className="xs muted">Submitted {formatDateTime(sub.submitted_at)}</div>
              {sub.content && <p className="small pre-line mb-0" style={{ background: 'var(--color-surface)', padding: 14, borderRadius: 12 }}>{sub.content}</p>}
              {sub.file_path && <div className="attachment"><FileText color="var(--color-primary)" /><span className="small">{sub.file_path.split('/').pop()}</span></div>}
              {sub.status === 'graded' && <Alert tone="success"><strong>Grade: {sub.grade}/{a.max_grade}</strong>{sub.feedback && <> — {sub.feedback}</>}</Alert>}
              {sub.status === 'returned' && <Alert tone="warning"><strong>Returned for revision.</strong> {sub.feedback}</Alert>}
              {sub.status === 'submitted' && <Alert>Waiting for your instructor to grade this submission.</Alert>}
            </Card>
          )}
          {canSubmit && (
            <Card className="stack">
              <h3 className="mb-0">{sub?.status === 'returned' ? 'Resubmit your work' : 'Submit your work'}</h3>
              {overdue && <Alert tone="warning">The deadline has passed. Late submissions may be accepted at the instructor&apos;s discretion.</Alert>}
              <Textarea label="Written response" rows={10} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Describe the client scenario, apply the lesson framework and add your reflection…" hint={`${content.trim().split(/\s+/).filter(Boolean).length} words`} error={formError} />
              <FileUpload label="Attachment (optional)" accept=".pdf,.doc,.docx,.png,.jpg" files={files} onChange={setFiles} hint="PDF, Word or image up to 10 MB." />
              <div className="row end"><Button icon={Send} onClick={openConfirm}>Submit assignment</Button></div>
            </Card>
          )}
        </div>
        <aside className="stack">
          <Card className="stack">
            <dl className="info-list">
              <div><dt><CalendarClock size={14} style={{ verticalAlign: -2 }} /> Deadline</dt><dd>{formatDateTime(a.due_date)}</dd></div>
              <div><dt><Award size={14} style={{ verticalAlign: -2 }} /> Maximum grade</dt><dd>{a.max_grade}</dd></div>
              <div><dt>Passing score</dt><dd>{a.passing_score}%</dd></div>
              <div><dt>Status</dt><dd><StatusBadge status={a.status} /></dd></div>
            </dl>
          </Card>
          <Button variant="secondary" to="/student/assessments">Back to assessments</Button>
        </aside>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={submit} loading={saving} confirmLabel="Submit" title="Submit assignment?" message="Your instructor will be notified. You can only resubmit if it is returned for revision." />
    </>
  );
}
