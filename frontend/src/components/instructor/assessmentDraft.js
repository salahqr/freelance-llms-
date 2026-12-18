// Helpers for editable assessment drafts (see AssessmentForm): new question, empty draft, validation and API payload.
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
