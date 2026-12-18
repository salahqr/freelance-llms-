import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Wand2, RefreshCw, Save, Send, FileText, Sparkles, Trash2 } from 'lucide-react';
import { instructorAiService } from '../../services/instructor/aiService';
import { useAsync, useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Card, Button, Select, Input, Textarea, Pills, Alert, DemoTag, RichText, Tabs, ConfirmDialog } from '../../components/common';
import AssessmentForm from '../../components/instructor/AssessmentForm';
import { validateAssessment, toPayload } from '../../components/instructor/assessmentDraft';
import LessonPicker from '../../components/instructor/LessonPicker';
import { INSTRUCTOR_PAGES } from '../../config/instructorNavigation';

export default function AiGenerator() {
  useDocumentTitle('AI Assessment Generator');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [config, setConfig] = useState({ courseId: Number(params.get('course')) || '', lessonId: Number(params.get('lesson')) || '', type: 'both', difficulty: 'intermediate', question_count: 5, instructions: '' });
  const { data: lesson } = useAsync(() => (config.lessonId ? instructorAiService.lesson(config.lessonId) : Promise.resolve(null)), [config.lessonId]);
  const [generating, setGenerating] = useState(false);
  const [drafts, setDrafts] = useState(null);
  const [active, setActive] = useState('quiz');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState('');
  const [confirmRegen, setConfirmRegen] = useState(false);

  const generate = async () => {
    if (!config.lessonId) return toast.error('Select a course and lesson first.');
    setGenerating(true); setConfirmRegen(false); setErrors({});
    try {
      const res = await instructorAiService.generateAssessment({ lesson_id: config.lessonId, type: config.type, difficulty: config.difficulty, question_count: config.question_count, instructions: config.instructions });
      const next = {};
      if (res.quiz) next.quiz = { ...res.quiz, description: res.quiz.description || '' };
      if (res.assignment) next.assignment = { ...res.assignment };
      setDrafts(next);
      setActive(next.quiz ? 'quiz' : 'assignment');
      toast.success('Draft generated. Review and edit before saving.');
    } catch (e) { toast.error(e); } finally { setGenerating(false); }
  };

  const saveDraft = async (key, publish) => {
    const draft = drafts[key];
    const local = validateAssessment(draft);
    setErrors(local);
    if (Object.keys(local).length) return toast.error('Please fix the highlighted fields.');
    setSaving(`${key}-${publish}`);
    try {
      await instructorAiService.saveDraft(toPayload({ ...draft, is_published: publish, created_by_ai: true }));
      toast.success(`${key === 'quiz' ? 'Quiz' : 'Assignment'} ${publish ? 'published' : 'saved as draft'}.`);
      const rest = { ...drafts }; delete rest[key];
      if (Object.keys(rest).length) { setDrafts(rest); setActive(Object.keys(rest)[0]); } else navigate(INSTRUCTOR_PAGES.assessments.path);
    } catch (e) { setErrors(e.errors || {}); toast.error(e); } finally { setSaving(''); }
  };

  const discard = (key) => { const rest = { ...drafts }; delete rest[key]; setDrafts(Object.keys(rest).length ? rest : null); setActive(Object.keys(rest)[0]); };

  return (
    <>
      <PageHeader title="AI Content Analysis & Assessment Generator" subtitle="Analyse lesson content and generate editable quiz and assignment drafts." breadcrumbs={[{ label: 'Assessments', to: INSTRUCTOR_PAGES.assessments.path }, { label: 'AI generator' }]} actions={<DemoTag>Google Gemini</DemoTag>} />
      <div className="grid grid-main-side" style={{ alignItems: 'start' }}>
        <div className="stack-lg">
          <Card className="stack">
            <h3 className="mb-0">1. Choose the source lesson</h3>
            <LessonPicker courseId={config.courseId} lessonId={config.lessonId} onChange={({ courseId, lessonId }) => setConfig({ ...config, courseId, lessonId })} />
            <h3 className="mb-0 mt-4">2. Configure generation</h3>
            <div className="stack-sm"><span className="field-label">Assessment type</span><Pills label="Assessment type" value={config.type} onChange={(type) => setConfig({ ...config, type })} options={[{ value: 'quiz', label: 'Quiz' }, { value: 'assignment', label: 'Assignment' }, { value: 'both', label: 'Both' }]} /></div>
            <div className="form-grid">
              <Select label="Difficulty" value={config.difficulty} onChange={(e) => setConfig({ ...config, difficulty: e.target.value })} options={[{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }]} />
              <Input label="Number of questions" type="number" min={3} max={10} disabled={config.type === 'assignment'} value={config.question_count} onChange={(e) => setConfig({ ...config, question_count: Math.min(10, Math.max(3, Number(e.target.value) || 3)) })} hint="3–10 questions" />
              <Textarea className="span-2" label="Optional instructions" rows={2} maxLength={1000} placeholder="e.g. Focus on practical client scenarios; include one short-answer question." value={config.instructions} onChange={(e) => setConfig({ ...config, instructions: e.target.value })} />
            </div>
            <div className="row end"><Button icon={Wand2} loading={generating} onClick={() => (drafts ? setConfirmRegen(true) : generate())} disabled={!config.lessonId}>{drafts ? 'Regenerate' : 'Generate drafts'}</Button></div>
          </Card>

          {generating && (
            <Card className="ai-generating">
              <span className="ai-orb"><Sparkles size={30} /></span>
              <h3 className="mb-0">Analysing lesson content…</h3>
              <p className="small muted mb-0">Extracting key ideas, practical steps and common mistakes to draft {config.type === 'both' ? 'a quiz and an assignment' : `a ${config.type}`}.</p>
              <div className="ai-scan" />
            </Card>
          )}

          {drafts && !generating && (
            <div className="stack">
              <Alert tone="warning"><strong>Review required.</strong> These drafts were generated by AI and are not published. Edit, remove or add questions, then save as draft or publish.</Alert>
              <Tabs value={active} onChange={setActive} tabs={Object.keys(drafts).map((k) => ({ value: k, label: k === 'quiz' ? `Quiz draft (${drafts.quiz.questions.length} Q)` : 'Assignment draft' }))} />
              {drafts[active] && <>
                <AssessmentForm value={drafts[active]} onChange={(v) => setDrafts({ ...drafts, [active]: v })} errors={errors} lockType />
                <Card className="row wrap end">
                  <Button variant="ghost" icon={Trash2} onClick={() => discard(active)}>Discard</Button>
                  <Button variant="secondary" icon={RefreshCw} onClick={() => setConfirmRegen(true)}>Regenerate</Button>
                  <Button variant="secondary" icon={Save} loading={saving === `${active}-false`} disabled={Boolean(saving)} onClick={() => saveDraft(active, false)}>Save as Draft</Button>
                  <Button icon={Send} loading={saving === `${active}-true`} disabled={Boolean(saving)} onClick={() => saveDraft(active, true)}>Publish</Button>
                </Card>
              </>}
            </div>
          )}
        </div>

        <Card className="stack" style={{ position: 'sticky', top: 84 }}>
          <div className="row"><FileText size={18} color="var(--color-primary-text)" /><h3 className="mb-0">Lesson content</h3></div>
          {config.lessonId && lesson ? <>
            <div className="small strong">{lesson.title}</div>
            <div className="xs muted">{lesson.analysed_characters.toLocaleString()} characters available for analysis</div>
            <div className="source-box"><RichText text={lesson.content} /></div>
          </> : <p className="small muted mb-0">Select a lesson to preview the content that will be analysed.</p>}
        </Card>
      </div>
      <ConfirmDialog open={confirmRegen} onClose={() => setConfirmRegen(false)} onConfirm={generate} confirmLabel="Regenerate" title="Regenerate drafts?" message="Your current unsaved edits to the generated drafts will be replaced." />
    </>
  );
}
