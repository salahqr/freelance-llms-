import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Pencil, Plus, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, Wand2, ExternalLink, Users, Wallet, CheckCircle2, BookOpen, GripVertical } from 'lucide-react';
import { courseService } from '../../services/instructor';
import { lessonService } from '../../services/instructor';
import { assessmentService } from '../../services/instructor';
import { useAsync, useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Card, Tabs, Button, StatusBadge, ConfirmDialog, PageLoader, ErrorState, EmptyState, DataTable, Avatar, ProgressBar, StatCard, Thumbnail, Badge } from '../../components/common';
import { formatDuration, formatPrice, formatDate, splitLines, capitalize } from '../../utils/format';

export default function CourseManagePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: course, setData, loading, error, reload } = useAsync(() => courseService.manage(id), [id]);
  const [tab, setTab] = useState('overview');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(course?.title || 'Manage course');

  if (loading && !course) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const togglePublish = async () => {
    try { await courseService.setPublished(course.id, !course.is_published); toast.success(course.is_published ? 'Course unpublished.' : 'Course published.'); reload(); } catch (e) { toast.error(e); }
  };
  const move = async (index, dir) => {
    const lessons = [...course.lessons];
    [lessons[index], lessons[index + dir]] = [lessons[index + dir], lessons[index]];
    setData({ ...course, lessons: lessons.map((l, i) => ({ ...l, position: i + 1 })) });
    try { await lessonService.reorder(course.id, lessons.map((l) => l.id)); } catch (e) { toast.error(e); reload(); }
  };
  const runConfirm = async () => {
    setBusy(true);
    try {
      if (confirm.kind === 'lesson') await lessonService.remove(confirm.item.id);
      if (confirm.kind === 'assessment') await assessmentService.remove(confirm.item.id);
      toast.success('Deleted.'); reload();
    } catch (e) { toast.error(e); } finally { setBusy(false); setConfirm(null); }
  };
  const toggleAssessment = async (a) => {
    try { await assessmentService.setPublished(a.id, !a.is_published); toast.success(a.is_published ? 'Assessment unpublished.' : 'Assessment published to students.'); reload(); } catch (e) { toast.error(e); }
  };

  return (
    <>
      <PageHeader title={course.title} breadcrumbs={[{ label: 'My Courses', to: '/instructor/courses' }, { label: course.title }]}
        subtitle={<span className="row wrap" style={{ gap: 8 }}><StatusBadge status={course.is_published ? 'published' : 'draft'} /><StatusBadge status={course.level} /><span>{formatPrice(course.price)}</span></span>}
        actions={<>
          {course.is_published && <Button variant="ghost" icon={ExternalLink} to={`/courses/${course.id}`}>Public page</Button>}
          <Button variant="secondary" icon={Pencil} to={`/instructor/courses/${course.id}/edit`}>Edit</Button>
          <Button variant={course.is_published ? 'secondary' : 'primary'} icon={course.is_published ? EyeOff : Eye} onClick={togglePublish}>{course.is_published ? 'Unpublish' : 'Publish'}</Button>
        </>} />
      <Tabs value={tab} onChange={setTab} className="mb-6" tabs={[
        { value: 'overview', label: 'Overview' }, { value: 'lessons', label: 'Lessons', count: course.lessons.length },
        { value: 'assessments', label: 'Assessments', count: course.assessments.length }, { value: 'students', label: 'Students', count: course.students.length }, { value: 'stats', label: 'Statistics' },
      ]} />

      {tab === 'overview' && (
        <div className="grid grid-main-side">
          <Card className="stack">
            <h3 className="mb-0">Description</h3><p className="muted mb-0">{course.description}</p>
            <h3 className="mb-0 mt-4">Learning outcomes</h3>
            <ul className="check-list">{splitLines(course.learning_outcomes).map((o) => <li key={o} className="small">{o}</li>)}</ul>
          </Card>
          <Card className="stack" style={{ alignSelf: 'start' }}>
            <div style={{ borderRadius: 12, overflow: 'hidden' }}><Thumbnail src={course.thumbnail} /></div>
            <dl className="info-list">
              <div><dt>Lessons</dt><dd>{course.lessons.length} ({course.lessons_count} published)</dd></div>
              <div><dt>Duration</dt><dd>{formatDuration(course.duration_seconds)}</dd></div>
              <div><dt>Students</dt><dd>{course.stats.students}</dd></div>
              <div><dt>Rating</dt><dd>{course.rating || '—'} ({course.reviews_count})</dd></div>
              <div><dt>Last updated</dt><dd>{formatDate(course.updated_at)}</dd></div>
            </dl>
          </Card>
        </div>
      )}

      {tab === 'lessons' && (
        <div className="stack">
          <div className="row between wrap"><p className="small muted mb-0">Use the arrows to reorder lessons. Students see published lessons in this order.</p><Button icon={Plus} to={`/instructor/courses/${course.id}/lessons/new`}>Add lesson</Button></div>
          {course.lessons.length ? course.lessons.map((l, i) => (
            <div key={l.id} className="lesson-row">
              <GripVertical size={16} color="var(--color-muted)" />
              <span className="curriculum-num">{l.position}</span>
              <div className="flex-1"><div className="strong small">{l.title}</div><div className="xs muted">{formatDuration(l.duration_seconds)} · {l.attachments?.length || 0} attachments · {l.assessments_count} assessments</div></div>
              <StatusBadge status={l.is_published ? 'published' : 'draft'} />
              <Button size="sm" variant="ghost" icon={ArrowUp} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} />
              <Button size="sm" variant="ghost" icon={ArrowDown} aria-label="Move down" disabled={i === course.lessons.length - 1} onClick={() => move(i, 1)} />
              <Button size="sm" variant="ghost" icon={Wand2} aria-label="Generate assessment with AI" title="Generate assessment with AI" onClick={() => navigate(`/instructor/assessments/generate?course=${course.id}&lesson=${l.id}`)} />
              <Button size="sm" variant="ghost" icon={Pencil} aria-label="Edit lesson" to={`/instructor/lessons/${l.id}/edit`} />
              <Button size="sm" variant="ghost" icon={Trash2} aria-label="Delete lesson" onClick={() => setConfirm({ kind: 'lesson', item: l })} />
            </div>
          )) : <EmptyState icon={BookOpen} title="No lessons yet" message="Add your first lesson to start building this course." action={<Button icon={Plus} to={`/instructor/courses/${course.id}/lessons/new`}>Add lesson</Button>} />}
        </div>
      )}

      {tab === 'assessments' && (
        <div className="stack">
          <div className="row end wrap"><Button variant="secondary" icon={Wand2} to={`/instructor/assessments/generate?course=${course.id}`}>Generate with AI</Button><Button icon={Plus} to={`/instructor/assessments/new?course=${course.id}`}>New assessment</Button></div>
          <DataTable rows={course.assessments} emptyTitle="No assessments yet" columns={[
            { key: 't', label: 'Title', render: (a) => <div><div className="strong small">{a.title}</div><div className="xs muted">Lesson {a.lesson?.position}: {a.lesson?.title}</div></div> },
            { key: 'y', label: 'Type', render: (a) => <span className="row" style={{ gap: 6 }}><StatusBadge status={a.type} />{a.created_by_ai && <Badge tone="violet">AI</Badge>}</span> },
            { key: 's', label: 'Status', render: (a) => <StatusBadge status={a.is_published ? 'published' : 'draft'} /> },
            { key: 'n', label: 'Submissions', render: (a) => a.submissions_count },
            { key: 'x', label: '', align: 'right', render: (a) => <span className="row end" style={{ gap: 4 }}>
              <Button size="sm" variant="ghost" icon={a.is_published ? EyeOff : Eye} aria-label={a.is_published ? 'Unpublish' : 'Publish'} onClick={() => toggleAssessment(a)} />
              <Button size="sm" variant="ghost" icon={Pencil} aria-label="Edit" to={`/instructor/assessments/${a.id}/edit`} />
              <Button size="sm" variant="ghost" icon={Trash2} aria-label="Delete" onClick={() => setConfirm({ kind: 'assessment', item: a })} />
            </span> },
          ]} />
        </div>
      )}

      {tab === 'students' && (
        <DataTable rowKey="enrollment_id" rows={course.students} emptyTitle="No students enrolled yet" onRowClick={(s) => navigate(`/instructor/students/${s.student.id}`)} columns={[
          { key: 'n', label: 'Student', render: (s) => <div className="row"><Avatar src={s.student.avatar} name={s.student.name} size={32} /><span className="strong small">{s.student.name}</span></div> },
          { key: 'e', label: 'Enrolled', render: (s) => formatDate(s.enrolled_at) },
          { key: 'p', label: 'Progress', render: (s) => <div style={{ minWidth: 140 }}><ProgressBar value={s.progress.percent} size="sm" label={`${s.progress.completed_lessons}/${s.progress.total_lessons}`} showValue /></div> },
          { key: 's', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
        ]} />
      )}

      {tab === 'stats' && (
        <div className="grid grid-4">
          <StatCard icon={Users} label="Enrolled students" value={course.stats.students} />
          <StatCard icon={CheckCircle2} label="Completion rate" value={`${course.stats.completion_rate}%`} tone="green" />
          <StatCard icon={BookOpen} label="Average progress" value={`${course.stats.average_progress}%`} tone="violet" />
          <StatCard icon={Wallet} label="Gross sales" value={formatPrice(course.stats.revenue)} tone="amber" />
          <Card style={{ gridColumn: '1 / -1' }}><Link to="/instructor/analytics" className="strong small">Open full analytics →</Link><p className="small muted mb-0 mt-2">Level: {capitalize(course.level)} · Reviews: {course.reviews_count} · Average rating {course.rating || '—'}</p></Card>
        </div>
      )}

      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} onConfirm={runConfirm} loading={busy} danger confirmLabel="Delete"
        title={`Delete ${confirm?.kind}?`} message={`"${confirm?.item.title}" will be deleted. Items with student submissions cannot be deleted — unpublish them instead.`} />
    </>
  );
}
