// Editable assessment draft (quiz or assignment). Used by the manual editor and the AI generator review.
/* eslint react-refresh/only-export-components: off */
import { Plus, Trash2, ArrowUp, ArrowDown, CheckCircle2 } from 'lucide-react';
import { Input, Textarea, Select, Button, Badge, Alert } from '../common';
import { newQuestion } from './assessmentDraft';

const LEVELS = [{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }];
const Q_TYPES = [{ value: 'mcq', label: 'Multiple choice' }, { value: 'true_false', label: 'True / False' }, { value: 'short_answer', label: 'Short answer' }];

export const newQuestion = (type = 'mcq') => ({
  id: `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, type, question: '',
  options: type === 'mcq' ? ['', '', '', ''] : type === 'true_false' ? ['True', 'False'] : [],
  correct_answer: type === 'true_false' ? 'True' : '', explanation: '', points: type === 'short_answer' ? 4 : 2,
});

export const emptyAssessment = (type = 'quiz', lessonId = '') => ({
  lesson_id: lessonId, type, title: '', description: '', difficulty: 'beginner', passing_score: 60, time_limit_minutes: '', due_date: '',
  questions: type === 'quiz' ? [newQuestion()] : null, requirements: '', deliverables: '', evaluation_criteria: '', model_answer: '', max_grade: 100, is_published: false, created_by_ai: false,
});

// Client-side validation mirroring the API rules.
export function validateAssessment(a) {
  const errors = {};
  if (!a.lesson_id) errors.lesson_id = 'Choose a lesson.';
  if (!a.title?.trim()) errors.title = 'Title is required.';
  if (a.type === 'quiz') {
    if (!a.questions?.length) errors.questions = 'Add at least one question.';
    a.questions?.forEach((q, i) => {
      if (!q.question.trim()) errors[`questions.${i}`] = 'Question text is required.';
      else if (q.type === 'mcq' && q.options.filter((o) => o.trim()).length < 2) errors[`questions.${i}`] = 'Add at least two options.';
      else if (q.type !== 'short_answer' && !q.options.includes(q.correct_answer)) errors[`questions.${i}`] = 'Select the correct answer.';
      else if (!(Number(q.points) > 0)) errors[`questions.${i}`] = 'Marks must be greater than zero.';
    });
  } else {
    if (!a.requirements?.trim()) errors.requirements = 'Requirements are required.';
    if (!(Number(a.max_grade) > 0)) errors.max_grade = 'Maximum grade must be greater than zero.';
  }
  return errors;
}

export const toPayload = (a) => ({
  ...a,
  questions: a.type === 'quiz' ? a.questions.map((q) => ({ ...q, options: q.type === 'mcq' ? q.options.filter((o) => o.trim()) : q.options })) : null,
  due_date: a.due_date ? new Date(a.due_date).toISOString() : null,
});

function QuestionCard({ q, index, total, onChange, onRemove, onMove, error }) {
  const set = (patch) => onChange({ ...q, ...patch });
  const changeType = (type) => { const fresh = newQuestion(type); set({ type, options: fresh.options, correct_answer: fresh.correct_answer, points: q.points }); };
  return (
    <div className="question-card">
      <div className="q-head">
        <Badge tone="primary">Q{index + 1}</Badge>
        <Select aria-label="Question type" options={Q_TYPES} value={q.type} onChange={(e) => changeType(e.target.value)} className="flex-1" />
        <Input aria-label="Marks" type="number" min={1} value={q.points} onChange={(e) => set({ points: e.target.value })} style={{ width: 90 }} />
        <span className="xs muted">marks</span>
        <Button size="sm" variant="ghost" icon={ArrowUp} aria-label="Move up" disabled={index === 0} onClick={() => onMove(-1)} />
        <Button size="sm" variant="ghost" icon={ArrowDown} aria-label="Move down" disabled={index === total - 1} onClick={() => onMove(1)} />
        <Button size="sm" variant="ghost" icon={Trash2} aria-label="Remove question" onClick={onRemove} />
      </div>
      <div className="stack">
        <Textarea aria-label="Question text" rows={2} placeholder="Question text" value={q.question} onChange={(e) => set({ question: e.target.value })} error={error} />
        {q.type === 'short_answer' ? (
          <Textarea label="Model answer / marking guide" rows={2} value={q.correct_answer} onChange={(e) => set({ correct_answer: e.target.value })} />
        ) : (
          <div className="stack-sm">
            <span className="field-label">Answer options <span className="xs muted" style={{ fontWeight: 400 }}>— select the correct one</span></span>
            {q.options.map((opt, j) => (
              <div key={j} className="opt-row">
                <input type="radio" name={`correct-${q.id}`} checked={opt !== '' && q.correct_answer === opt} onChange={() => set({ correct_answer: opt })} aria-label={`Mark option ${j + 1} correct`} disabled={!opt.trim()} />
                <input className="input" value={opt} disabled={q.type === 'true_false'} placeholder={`Option ${j + 1}`} aria-label={`Option ${j + 1}`}
                  onChange={(e) => { const options = [...q.options]; const wasCorrect = q.correct_answer === opt; options[j] = e.target.value; set({ options, correct_answer: wasCorrect ? e.target.value : q.correct_answer }); }} />
                {q.correct_answer === opt && opt && <CheckCircle2 size={18} color="var(--color-success)" />}
                {q.type === 'mcq' && q.options.length > 2 && <Button size="sm" variant="ghost" icon={Trash2} aria-label="Remove option" onClick={() => set({ options: q.options.filter((_, k) => k !== j), correct_answer: q.correct_answer === opt ? '' : q.correct_answer })} />}
              </div>
            ))}
            {q.type === 'mcq' && q.options.length < 6 && <Button size="sm" variant="ghost" icon={Plus} onClick={() => set({ options: [...q.options, ''] })} style={{ alignSelf: 'flex-start' }}>Add option</Button>}
          </div>
        )}
        <Input label="Explanation (shown after grading)" value={q.explanation || ''} onChange={(e) => set({ explanation: e.target.value })} />
      </div>
    </div>
  );
}

export default function AssessmentForm({ value, onChange, errors = {}, lessonOptions, lockType }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const isQuiz = value.type === 'quiz';
  const updateQuestion = (i, q) => onChange({ ...value, questions: value.questions.map((x, j) => (j === i ? q : x)) });
  const moveQuestion = (i, dir) => { const qs = [...value.questions]; [qs[i], qs[i + dir]] = [qs[i + dir], qs[i]]; onChange({ ...value, questions: qs }); };
  const totalMarks = isQuiz ? value.questions.reduce((s, q) => s + (Number(q.points) || 0), 0) : value.max_grade;

  return (
    <div className="stack-lg">
      <div className="card stack">
        <div className="form-grid">
          {lessonOptions && <Select className="span-2" label="Lesson" required placeholder="Select a lesson" options={lessonOptions} value={value.lesson_id} onChange={set('lesson_id')} error={errors.lesson_id} />}
          {!lockType && <Select label="Assessment type" options={[{ value: 'quiz', label: 'Quiz' }, { value: 'assignment', label: 'Assignment' }]} value={value.type}
            onChange={(e) => onChange({ ...value, type: e.target.value, questions: e.target.value === 'quiz' ? (value.questions || [newQuestion()]) : value.questions })} />}
          <Select label="Difficulty" options={LEVELS} value={value.difficulty || 'beginner'} onChange={set('difficulty')} />
          <Input className="span-2" label="Title" required value={value.title} onChange={set('title')} error={errors.title} />
          <Textarea className="span-2" label="Description" rows={2} value={value.description || ''} onChange={set('description')} />
          <Input label="Deadline" type="datetime-local" value={value.due_date ? value.due_date.slice(0, 16) : ''} onChange={set('due_date')} />
          <Input label="Passing score (%)" type="number" min={0} max={100} value={value.passing_score} onChange={set('passing_score')} />
          {isQuiz && <Input label="Time limit (minutes)" type="number" min={0} value={value.time_limit_minutes || ''} onChange={set('time_limit_minutes')} hint="Leave empty for no limit" />}
          {isQuiz ? <Input label="Maximum grade" value={`${totalMarks} (sum of marks)`} disabled /> : <Input label="Maximum grade" type="number" min={1} value={value.max_grade} onChange={set('max_grade')} error={errors.max_grade} required />}
        </div>
      </div>

      {isQuiz ? (
        <div className="stack">
          <div className="row between"><h3 className="mb-0">Questions ({value.questions.length})</h3><span className="small muted">{totalMarks} marks total</span></div>
          {errors.questions && <Alert tone="danger">{errors.questions}</Alert>}
          {value.questions.map((q, i) => (
            <QuestionCard key={q.id} q={q} index={i} total={value.questions.length} error={errors[`questions.${i}`]}
              onChange={(nq) => updateQuestion(i, nq)} onRemove={() => onChange({ ...value, questions: value.questions.filter((_, j) => j !== i) })} onMove={(d) => moveQuestion(i, d)} />
          ))}
          <div className="row wrap">
            {Q_TYPES.map((t) => <Button key={t.value} variant="secondary" size="sm" icon={Plus} onClick={() => onChange({ ...value, questions: [...value.questions, newQuestion(t.value)] })}>{t.label}</Button>)}
          </div>
        </div>
      ) : (
        <div className="card stack">
          <Textarea label="Requirements" required rows={4} value={value.requirements || ''} onChange={set('requirements')} error={errors.requirements} hint="One requirement per line" />
          <Textarea label="Deliverables" rows={3} value={value.deliverables || ''} onChange={set('deliverables')} hint="One deliverable per line" />
          <Textarea label="Evaluation criteria" rows={4} value={value.evaluation_criteria || ''} onChange={set('evaluation_criteria')} hint="One criterion per line, e.g. Clarity (30%)" />
          <Textarea label="Model answer (instructors only)" rows={4} value={value.model_answer || ''} onChange={set('model_answer')} />
        </div>
      )}
    </div>
  );
}
