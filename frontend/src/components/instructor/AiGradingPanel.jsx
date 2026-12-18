// AI-assisted grading card for the submission review page.
// Gemini SUGGESTS a grade and feedback (POST /api/instructor/submissions/{id}/ai-grade). Nothing is released here:
// the page's own manual grading form approves the final grade.
//
// Usage on the submission page:
//   <AiGradingPanel submission={s} maxGrade={max} aiFeedback={aiFeedback} onAiFeedbackChange={setAiFeedback}
//     onSuggestion={({ grade, feedback }) => { setGrade(grade); setAiFeedback(feedback); }} />
// Send the (edited) aiFeedback as `ai_feedback` with the final grade.
import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { instructorAiService } from '../../services/instructor/aiService';
import { useToast } from '../../hooks';
import { Card, Button, Textarea, DemoTag } from '../common';

export default function AiGradingPanel({ submission, maxGrade, aiFeedback, onAiFeedbackChange, onSuggestion }) {
  const toast = useToast();
  const [suggesting, setSuggesting] = useState(false);
  const [suggested, setSuggested] = useState(submission.ai_suggested_grade ?? null);

  const suggest = async () => {
    setSuggesting(true);
    try {
      const r = await instructorAiService.suggestGrade(submission.id);
      setSuggested(r.ai_suggested_grade);
      onSuggestion?.({ grade: r.ai_suggested_grade, feedback: r.ai_feedback });
      toast.info('AI suggestion ready — review and edit before approving.');
    } catch (e) { toast.error(e); } finally { setSuggesting(false); }
  };

  return (
    <Card className="stack">
      <div className="row between"><h3 className="mb-0">AI-assisted grading</h3><DemoTag>Suggestion only</DemoTag></div>
      <Button variant="soft" icon={Sparkles} loading={suggesting} onClick={suggest}>{suggested !== null ? 'Refresh AI suggestion' : 'Get AI suggestion'}</Button>
      {suggested !== null && <div className="small muted">Suggested grade: <strong>{suggested}/{maxGrade}</strong></div>}
      <Textarea label="AI feedback (editable, shared with student once approved)" rows={5} value={aiFeedback} onChange={(e) => onAiFeedbackChange?.(e.target.value)} />
    </Card>
  );
}
