import { courseService } from '../../services/instructor/assessmentService';
import { useAsync } from '../../hooks';
import { Select } from '../common';

export default function LessonPicker({ courseId, lessonId, onChange, error }) {
  const { data: courses } = useAsync(() => courseService.mine(), []);
  const lessons = courses?.find((course) => course.id === Number(courseId))?.lessons || [];
  return (
    <div className="form-grid">
      <Select label="Course" required placeholder="Select a course" value={courseId || ''} options={(courses || []).map((c) => ({ value: c.id, label: c.title }))} onChange={(e) => onChange({ courseId: Number(e.target.value) || '', lessonId: '' })} />
      <Select label="Lesson" required placeholder={courseId ? 'Select a lesson' : 'Choose a course first'} disabled={!courseId} value={lessonId || ''} error={error}
        options={lessons.map((l) => ({ value: l.id, label: `${l.position}. ${l.title}${l.is_published ? '' : ' (draft)'}` }))} onChange={(e) => onChange({ courseId, lessonId: Number(e.target.value) || '' })} />
    </div>
  );
}
