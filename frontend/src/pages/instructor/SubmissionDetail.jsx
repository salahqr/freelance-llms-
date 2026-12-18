import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Undo2, FileText, Download } from 'lucide-react';
import { submissionService } from '../../services/instructor/assessmentService';
import { useAsync, useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Card, Button, Input, Textarea, StatusBadge, PageLoader, ErrorState, Alert, Avatar, ConfirmDialog, Badge } from '../../components/common';
import { formatDateTime, splitLines } from '../../utils/format';

export default function SubmissionDetailPage() {
  const { id } = useParams();

  const { data: s, loading, error, reload } = useAsync(() => submissionService.get(id), [id]);
  useDocumentTitle('Grade submission');
  if (loading) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return <Review key={id} s={s} reload={reload} />;
}

function Review({ s, reload }) {
  const toast = useToast();
  const [grade, setGrade] = useState(s.grade ?? s.ai_suggested_grade ?? '');
  const [feedback, setFeedback] = useState(s.feedback || '');
  const aiFeedback = s.ai_feedback || '';
  const [gradeError, setGradeError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const a = s.assessment_detail;
  const max = Number(a.max_grade);


  const openConfirm = (status) => {
    if (status === 'graded') {
      const g = Number(grade);
      if (grade === '' || Number.isNaN(g) || g < 0 || g > max) return setGradeError(`Enter a grade between 0 and ${max}.`);
    }
    if (status === 'returned' && !feedback.trim()) return toast.error('Add feedback explaining what to revise.');
    setGradeError('');
    setConfirm(status);
  };
  const save = async () => {
    setSaving(true);
    try { await submissionService.grade(s.id, { status: confirm, grade: confirm === 'graded' ? Number(grade) : null, feedback }); toast.success(confirm === 'graded' ? 'Grade approved and released to the student.' : 'Submission returned for revision.'); setConfirm(null); reload(); } catch (e) { setGradeError(e.errors?.grade?.[0] || ''); toast.error(e); setConfirm(null); } finally { setSaving(false); }
  };
  const fileName = s.file_path?.split('/').pop();

  return (
    <>
      <PageHeader title={a.title} breadcrumbs={[{ label: 'Submissions', to: '/instructor/submissions' }, { label: s.student.name }]}
        subtitle={<span className="row wrap" style={{ gap: 8 }}><StatusBadge status={a.type} /><StatusBadge status={s.status} /><span>{a.course?.title} · Lesson {a.lesson?.position}</span></span>} />
      <div className="grid grid-main-side">
        <div className="stack-lg">
          <Card className="row"><Avatar src={s.student.avatar} name={s.student.name} size={44} /><div className="flex-1"><strong>{s.student.name}</strong><div className="xs muted">Submitted {formatDateTime(s.submitted_at)}</div></div></Card>
          {a.type === 'quiz' ? (
            <Card className="stack">
              <h3 className="mb-0">Student answers</h3>
              {a.questions.map((q, i) => {
                const ans = s.answers?.[q.id];
                const correct = q.type !== 'short_answer' && ans === q.correct_answer;
                return (
                  <div key={q.id} className="question-card">
                    <div className="row between mb-2"><Badge tone="primary">Q{i + 1} · {q.points} pts</Badge>{q.type !== 'short_answer' && <Badge tone={correct ? 'success' : 'danger'}>{correct ? 'Correct' : 'Incorrect'}</Badge>}{q.type === 'short_answer' && <Badge tone="violet">Manual review</Badge>}</div>
                    <div className="small strong">{q.question}</div>
                    <div className="small mt-2"><span className="muted">Answer:</span> {ans || '—'}</div>
                    <div className="small muted"><span>Expected:</span> {q.correct_answer}</div>
                  </div>
                );
              })}
            </Card>
          ) : (
            <Card className="stack">
              <h3 className="mb-0">Assignment content</h3>
              {s.content ? <p className="small pre-line mb-0" style={{ background: 'var(--color-surface)', padding: 16, borderRadius: 12 }}>{s.content}</p> : <p className="muted small">No written response.</p>}
              {fileName && <div className="attachment"><FileText color="var(--color-primary-text)" /><span className="small flex-1">{fileName}</span>{s.file_path && <a className="btn btn-secondary btn-sm" href={'/api/instructor/submissions/' + s.id + '/attachment'} download><Download size={15} />Download</a>}</div>}
              <div className="compare-grid">
                <div><h4>Evaluation criteria</h4><ul className="small">{splitLines(a.evaluation_criteria).map((c) => <li key={c}>{c}</li>)}</ul></div>
                <div><h4>Model answer</h4><p className="small muted mb-0">{a.model_answer}</p></div>
              </div>
            </Card>
          )}
        </div>
        <aside className="stack">
          <Card className="stack">
            <div className="row between"><h3 className="mb-0">AI-assisted grading</h3><Badge>Suggestion only</Badge></div>
            {s.ai_suggested_grade === null && <p className="muted">No suggestion available.</p>}
            {s.ai_suggested_grade !== null && <div className="small muted">Suggested grade: <strong>{s.ai_suggested_grade}/{max}</strong></div>}
            <Textarea label="Suggested feedback" rows={5} value={aiFeedback} readOnly />
            {aiFeedback && s.status === "submitted" && <Button variant="secondary" onClick={() => setFeedback(aiFeedback)}>Use suggested feedback</Button>}
          </Card>
          <Card className="stack">
            <h3 className="mb-0">Final grade</h3>
            <Input label={`Grade (max ${max})`} type="number" min={0} max={max} step="0.5" value={grade} onChange={(e) => setGrade(e.target.value)} error={gradeError} />
            <Textarea label="Instructor feedback" rows={5} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What went well, and what should the student improve?" />
            <Alert>You must approve the final grade. AI suggestions are never released automatically.</Alert>
            <Button disabled={s.status !== 'submitted'} icon={CheckCircle2} onClick={() => openConfirm('graded')}>Approve & release grade</Button>
            <Button disabled={s.status !== 'submitted'} variant="secondary" icon={Undo2} onClick={() => openConfirm('returned')}>Return for revision</Button>
          </Card>
        </aside>
      </div>
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} onConfirm={save} loading={saving} confirmLabel={confirm === 'graded' ? 'Approve grade' : 'Return submission'}
        title={confirm === 'graded' ? 'Approve final grade?' : 'Return for revision?'} message={confirm === 'graded' ? `${s.student.name} will receive ${grade}/${max} with your feedback.` : `${s.student.name} will be able to revise and resubmit.`} />
    </>
  );
}
