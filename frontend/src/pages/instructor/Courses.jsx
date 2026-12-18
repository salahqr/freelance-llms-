import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, EyeOff, Settings2, MoreVertical, ExternalLink, BookOpen } from 'lucide-react';
import { useDebounce, useDocumentTitle, useToast } from '../../hooks';
import { deleteCourse, fetchInstructorCourses, publishCourse, selectInstructorCourses, unpublishCourse } from '../../store/slices/instructorCoursesSlice';
import { PageHeader, Button, SearchBar, Pills, Thumbnail, StatusBadge, Dropdown, ConfirmDialog, SkeletonCards, EmptyState, ErrorState } from '../../components/common';
import { formatPrice } from '../../utils/format';

export default function InstructorCoursesPage() {
  useDocumentTitle('My Courses');
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const debounced = useDebounce(search);
  const [deleting, setDeleting] = useState(null);

  // The instructor's courses live in Redux (coursesSlice.mine). Search and status filter the loaded list.
  const dispatch = useDispatch();
  const { mine, mineStatus, mineError, saving: busy } = useSelector(selectInstructorCourses);
  const reload = () => dispatch(fetchInstructorCourses());
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const loading = mineStatus === 'idle' || mineStatus === 'loading';
  const error = mineError;
  const term = debounced.trim().toLowerCase();
  const data = mine
    .filter((c) => !term || c.title.toLowerCase().includes(term))
    .filter((c) => !status || (status === 'published' ? c.is_published : !c.is_published));

  const togglePublish = async (c) => {
    const result = await dispatch(c.is_published ? unpublishCourse(c.id) : publishCourse(c.id));
    if (result.error) return toast.error(result.payload);
    toast.success(c.is_published ? 'Course unpublished.' : 'Course published — now visible in the catalog.');
  };
  const remove = async () => {
    const result = await dispatch(deleteCourse(deleting.id));
    setDeleting(null);
    if (result.error) return toast.error(result.payload);
    toast.success('Course deleted.');
  };

  return (
    <>
      <PageHeader title="My Courses" subtitle="Create, edit and publish your courses." actions={<Button icon={Plus} to="/instructor/courses/new">Create Course</Button>} />
      <div className="toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Search my courses…" />
        <Pills label="Publication status" value={status} onChange={setStatus} options={[{ value: '', label: 'All' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Drafts' }]} />
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <SkeletonCards count={3} /> : !data.length ? (
        <EmptyState icon={BookOpen} title="No courses found" message={search || status ? 'Try changing the filters.' : 'Create your first course to get started.'} action={<Button icon={Plus} to="/instructor/courses/new">Create Course</Button>} />
      ) : (
        <div className="grid grid-auto">
          {data.map((c) => (
            <div key={c.id} className="card course-card">
              <Thumbnail src={c.thumbnail} />
              <div className="course-card-body">
                <div className="row between">
                  <StatusBadge status={c.is_published ? 'published' : 'draft'} />
                  <Dropdown label="Course actions" trigger={<button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Course actions"><MoreVertical size={16} /></button>} items={[
                    { label: 'Manage course', icon: Settings2, onClick: () => navigate(`/instructor/courses/${c.id}`) },
                    { label: 'Edit details', icon: Pencil, onClick: () => navigate(`/instructor/courses/${c.id}/edit`) },
                    { label: c.is_published ? 'Unpublish' : 'Publish', icon: c.is_published ? EyeOff : Eye, onClick: () => togglePublish(c) },
                    c.is_published && { label: 'View public page', icon: ExternalLink, onClick: () => navigate(`/courses/${c.id}`) },
                    { separator: true },
                    { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(c) },
                  ]} />
                </div>
                <h3 className="clamp-2">{c.title}</h3>
                <div className="course-card-meta"><span>{c.all_lessons_count} lessons</span><span>{c.stats.students} students</span><span>{formatPrice(c.price)}</span></div>
                <div className="row mt-2" style={{ marginTop: 'auto' }}>
                  <Button size="sm" className="flex-1" icon={Settings2} to={`/instructor/courses/${c.id}`}>Manage</Button>
                  <Button size="sm" variant="secondary" icon={Pencil} to={`/instructor/courses/${c.id}/edit`} aria-label="Edit course" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} danger confirmLabel="Delete course"
        title="Delete course?" message={`"${deleting?.title}" and its lessons and assessments will be deleted. Courses with enrolled students cannot be deleted.`} />
    </>
  );
}
