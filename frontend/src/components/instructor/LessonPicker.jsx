// Two-step course → lesson selector backed by the instructor course API.
import { useEffect, useState } from 'react';
import { courseService } from '../../services/instructor';
import { useAsync } from '../../hooks';
import { Select } from '../common';

export default function LessonPicker({ courseId, lessonId, onChange, error, onLessonLoaded }) {
  const { data: courses } = useAsync(() => courseService.mine(), []);
  const [lessons, setLessons] = useState([]);
  useEffect(() => {
    let cancelled = false;
    if (!courseId) {
      Promise.resolve().then(() => { if (!cancelled) setLessons([]); });
      return () => { cancelled = true; };
    }
    courseService.manage(courseId).then((c) => {
      if (!cancelled) { setLessons(c.lessons); onLessonLoaded?.(c.lessons); }
    }).catch(() => { if (!cancelled) setLessons([]); });
    return () => { cancelled = true; };
  }, [courseId]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="form-grid">
      <Select label="Course" required placeholder="Select a course" value={courseId || ''} options={(courses || []).map((c) => ({ value: c.id, label: c.title }))} onChange={(e) => onChange({ courseId: Number(e.target.value) || '', lessonId: '' })} />
      <Select label="Lesson" required placeholder={courseId ? 'Select a lesson' : 'Choose a course first'} disabled={!courseId} value={lessonId || ''} error={error}
        options={lessons.map((l) => ({ value: l.id, label: `${l.position}. ${l.title}${l.is_published ? '' : ' (draft)'}` }))} onChange={(e) => onChange({ courseId, lessonId: Number(e.target.value) || '' })} />
    </div>
  );
}
