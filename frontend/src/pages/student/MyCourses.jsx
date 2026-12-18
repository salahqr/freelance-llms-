import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BookOpen, PlayCircle } from 'lucide-react';
import { useDebounce, useDocumentTitle } from '../../hooks';
import { PageHeader, Tabs, SearchBar, Thumbnail, ProgressBar, StatusBadge, Button, SkeletonCards, EmptyState, ErrorState } from '../../components/common';
import { formatDate } from '../../utils/format';
import { fetchMyCourses, selectEnrollments } from '../../store/slices/enrollmentsSlice';

export default function MyCoursesPage() {
  useDocumentTitle('My Courses');
  const [tab, setTab] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  // The enrollments live in Redux (enrollmentsSlice): loaded once, then filtered here.
  const dispatch = useDispatch();
  const { items: enrollments, status, error } = useSelector(selectEnrollments);
  const reload = () => dispatch(fetchMyCourses());
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const loading = status === 'idle' || status === 'loading';

  const term = debounced.trim().toLowerCase();
  const all = enrollments.filter((e) => !term || e.course?.title?.toLowerCase().includes(term));
  const items = all.filter((e) => !tab || e.status === tab);
  const count = (s) => all.filter((e) => !s || e.status === s).length;

  return (
    <>
      <PageHeader title="My Courses" subtitle="Pick up where you left off." />
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <Tabs value={tab} onChange={setTab} tabs={[{ value: '', label: 'All Courses', count: count('') }, { value: 'active', label: 'In Progress', count: count('active') }, { value: 'completed', label: 'Completed', count: count('completed') }]} />
        <SearchBar value={search} onChange={setSearch} placeholder="Search my courses…" />
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <SkeletonCards count={3} /> : items.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses here yet" message={search ? 'No courses match your search.' : 'Enroll in a course to see it here.'} />
      ) : (
        <div className="grid grid-auto">
          {items.map((e) => (
            <div key={e.id} className="card course-card">
              <Thumbnail src={e.course?.thumbnail} />
              <div className="course-card-body">
                <div className="row between"><StatusBadge status={e.status} label={e.status === 'active' ? 'In progress' : undefined} /><span className="xs muted">Enrolled {formatDate(e.enrolled_at)}</span></div>
                <h3 className="clamp-2">{e.course?.title || 'Course unavailable'}</h3>
                <div className="small muted">{e.course?.teacher?.name}</div>
                <ProgressBar value={e.progress.percent} label={`${e.progress.completed_lessons}/${e.progress.total_lessons} lessons`} showValue size="sm" />
                <div className="row mt-2" style={{ marginTop: 'auto' }}>
                  {e.course && <Button size="sm" to={`/student/courses/${e.course_id}/learn${e.next_lesson ? `?lesson=${e.next_lesson.id}` : ''}`} icon={PlayCircle} className="flex-1">{e.status === 'completed' ? 'Review course' : 'Continue Learning'}</Button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
