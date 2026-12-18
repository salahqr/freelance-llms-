import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Send, Timer, CheckCircle2, XCircle, Award } from 'lucide-react';
import { useAsync, useDocumentTitle, useToast } from '../../hooks';
import { Button, Card, Breadcrumbs, PageLoader, ErrorState, ProgressBar, ConfirmDialog, StatusBadge, Textarea, Alert, Badge } from '../../components/common';
import { capitalize, formatClock } from '../../utils/format';
import { assessmentsService } from '../../services/student/assessmentsService';

const LETTERS = 'ABCDEFGH';

function QuizReview({ quiz }) {
  const sub = quiz.submission;
  const percent = sub.grade !== null ? Math.round((sub.grade / quiz.max_grade) * 100) : null;
  return (
    <div className="stack-lg">
      <Card className="row wrap between">
        <div className="row"><div className="stat-icon green"><Award size={22} /></div><div><h2 className="mb-0" style={{ fontSize: '1.4rem' }}>{quiz.title}</h2><div className="small muted">{quiz.course?.title}</div></div></div>
        <div style={{ textAlign: 'right' }}>
          <StatusBadge status={sub.status} />
          {percent !== null ? <div className="stat-value mt-2">{sub.grade}/{quiz.max_grade} <span className="small muted">({percent}%)</span></div> : <div className="small muted mt-2">Awaiting instructor review</div>}
        </div>
      </Card>
      {sub.feedback && <Alert tone={percent >= quiz.passing_score ? 'success' : 'warning'}><strong>Feedback:</strong> {sub.feedback}</Alert>}
      {sub.status !== 'graded' && <Alert>Correct answers will be shown after your quiz is graded.</Alert>}
      {quiz.questions.map((q, i) => {
        const answer = sub.answers?.[q.id];
        const revealed = q.correct_answer !== undefined;
        return (
          <Card key={q.id}>
            <div className="row between mb-4"><Badge tone="primary">Question {i + 1}</Badge><span className="xs muted">{q.points} pts</span></div>
            <h3 style={{ fontSize: '1.05rem' }}>{q.question}</h3>
            {q.type === 'short_answer' ? (
              <div className="stack-sm"><div className="small"><strong>Your answer:</strong> {answer}</div>{revealed && <div className="small muted"><strong>Model answer:</strong> {q.correct_answer}</div>}</div>
            ) : (
              <div className="stack-sm">{q.options.map((o, j) => {
                const cls = revealed ? (o === q.correct_answer ? 'correct' : o === answer ? 'wrong' : '') : o === answer ? 'selected' : '';
                return <div key={o} className={`option ${cls}`}><span className="option-key">{LETTERS[j]}</span><span className="flex-1">{o}</span>{revealed && o === q.correct_answer && <CheckCircle2 size={18} color="var(--color-success)" />}{revealed && o === answer && o !== q.correct_answer && <XCircle size={18} color="var(--color-danger)" />}</div>;
              })}</div>
            )}
            {revealed && q.explanation && <p className="small muted mt-4 mb-0"><strong>Explanation:</strong> {q.explanation}</p>}
          </Card>
        );
      })}
      <div className="row"><Button to="/student/results" variant="secondary">All results</Button><Button to="/student/assessments">Back to assessments</Button></div>
    </div>
  );
}

export default function TakeQuizPage() {
  const { id } = useParams();
  const toast = useToast();
  const { data: quiz, setData, loading, error, reload } = useAsync(() => assessmentsService.getAssessment(id), [id]);
  const [startError, setStartError] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const autoSubmitted = useRef(false);
  useDocumentTitle(quiz?.title || 'Quiz');

  const isOpen = quiz?.type === 'quiz' && !['submitted', 'graded', 'overdue'].includes(quiz.status);
  useEffect(() => {
    if (!isOpen || startedAt) return;
    let cancelled = false;
    assessmentsService.start(id).then((attempt) => {
      if (cancelled) return;
      setStartedAt(attempt.started_at);
      setAnswers(attempt.answers || {});
    }).catch((failure) => {
      if (!cancelled) setStartError(failure);
    });
    return () => { cancelled = true; };
  }, [isOpen, id, startedAt, toast]);

  const submit = useCallback(async (auto = false) => {
    if (!auto && quiz.questions.some((item) => !answers[item.id]?.trim())) {
      setConfirm(false);
      toast.error('Answer all questions before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const filled = auto ? Object.fromEntries(quiz.questions.map((q) => [q.id, answers[q.id] || '(no answer)'])) : answers;
      await assessmentsService.submit(id, { answers: filled });
      toast.success(auto ? 'Time is up — your quiz was submitted.' : 'Quiz submitted!');
      setConfirm(false);
      setData(await assessmentsService.getAssessment(id));
    } catch (e) { toast.error(e); } finally { setSubmitting(false); }
  }, [answers, id, quiz, setData, toast]);

  // Countdown timer when a time limit is configured.
  useEffect(() => {
    if (!isOpen || !quiz?.time_limit_minutes || !startedAt) return undefined;
    const end = new Date(startedAt).getTime() + quiz.time_limit_minutes * 60000;
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !autoSubmitted.current) { autoSubmitted.current = true; submit(true); }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [isOpen, quiz?.time_limit_minutes, startedAt, submit]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (quiz.type !== 'quiz') return <Navigate to={`/student/assessments/${id}/assignment`} replace />;
  const crumbs = <Breadcrumbs items={[{ label: 'Assessments', to: '/student/assessments' }, { label: quiz.title }]} />;
  if (quiz.status === 'overdue') return <>{crumbs}<Alert tone="warning">The deadline has passed.</Alert></>;
  if (!quiz.questions?.length) return <>{crumbs}<Alert>No questions available.</Alert></>;
  if (!isOpen) return <>{crumbs}<QuizReview quiz={quiz} /></>;

  if (startError) return <ErrorState error={startError} onRetry={() => window.location.reload()} />;
  if (!startedAt) return <>{crumbs}<Alert>Starting your quiz…</Alert></>;
  const q = quiz.questions[current];
  const answeredCount = quiz.questions.filter((x) => String(answers[x.id] || '').trim()).length;
  const setAnswer = (value) => setAnswers({ ...answers, [q.id]: value });

  return (
    <>
      {crumbs}
      <div className="quiz-layout">
        <div className="stack-lg">
          <Card>
            <div className="row between wrap mb-4"><div><div className="xs muted">{quiz.course?.title}</div><h1 className="page-title">{quiz.title}</h1></div><Badge tone="primary">{capitalize(quiz.difficulty)}</Badge></div>
            <ProgressBar value={(answeredCount / quiz.questions.length) * 100} label={`${answeredCount} of ${quiz.questions.length} answered`} showValue />
          </Card>
          <Card key={q.id}>
            <div className="row between mb-4"><Badge tone="violet">Question {current + 1} of {quiz.questions.length}</Badge><span className="xs muted">{q.points} pts · {q.type === 'mcq' ? 'Multiple choice' : q.type === 'true_false' ? 'True / False' : 'Short answer'}</span></div>
            <h2 style={{ fontSize: '1.2rem' }}>{q.question}</h2>
            {q.type === 'short_answer' ? (
              <Textarea aria-label="Your answer" rows={5} placeholder="Write your answer…" value={answers[q.id] || ''} onChange={(e) => setAnswer(e.target.value)} />
            ) : (
              <div className="stack-sm" role="radiogroup" aria-label="Answer options">
                {q.options.map((o, j) => (
                  <button key={o} type="button" role="radio" aria-checked={answers[q.id] === o} className={`option ${answers[q.id] === o ? 'selected' : ''}`} onClick={() => setAnswer(o)}>
                    <span className="option-key">{LETTERS[j]}</span>{o}
                  </button>
                ))}
              </div>
            )}
            <div className="row between mt-6">
              <Button variant="secondary" icon={ChevronLeft} disabled={current === 0} onClick={() => setCurrent(current - 1)}>Previous</Button>
              {current < quiz.questions.length - 1 ? <Button iconRight={ChevronRight} onClick={() => setCurrent(current + 1)}>Next</Button> : <Button icon={Send} onClick={() => setConfirm(true)}>Submit quiz</Button>}
            </div>
          </Card>
        </div>
        <aside className="stack">
          {quiz.time_limit_minutes && (
            <Card className="stack-sm" style={{ textAlign: 'center' }}>
              <div className="row small muted" style={{ justifyContent: 'center' }}><Timer size={16} />Time remaining</div>
              <div className={`timer ${remaining !== null && remaining < 60 ? 'low' : ''}`} aria-live="polite">{remaining === null ? '--:--' : formatClock(remaining)}</div>
            </Card>
          )}
          <Card className="stack">
            <strong className="small">Questions</strong>
            <div className="q-nav">{quiz.questions.map((x, i) => (
              <button key={x.id} type="button" className={`${String(answers[x.id] || '').trim() ? 'answered' : ''} ${i === current ? 'current' : ''}`} onClick={() => setCurrent(i)} aria-label={`Go to question ${i + 1}`}>{i + 1}</button>
            ))}</div>
            <Button block icon={Send} onClick={() => setConfirm(true)}>Submit quiz</Button>
            <div className="xs muted">Passing score: {quiz.passing_score}% · Max {quiz.max_grade} pts</div>
          </Card>
        </aside>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => submit(false)} loading={submitting} confirmLabel="Submit"
        title="Submit your quiz?" message={answeredCount < quiz.questions.length ? `You have answered ${answeredCount} of ${quiz.questions.length} questions. All questions must be answered before submitting.` : 'You cannot change your answers after submitting.'} />
    </>
  );
}
