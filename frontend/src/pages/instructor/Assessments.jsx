import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { assessmentService } from '../../services/instructor/assessmentService';
import { courseService } from '../../services/instructor/assessmentService';
import { useAsync, useDebounce, useDocumentTitle, useToast } from '../../hooks';
import { PageHeader, Button, Tabs, SearchBar, Select, DataTable, StatusBadge, Pagination, ConfirmDialog, ErrorState, Badge } from '../../components/common';
import { formatDate, capitalize } from '../../utils/format';

export default function InstructorAssessmentsPage() {
  useDocumentTitle('Assessments');
  const navigate = useNavigate();
  const toast = useToast();
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [courseId, setCourseId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const debounced = useDebounce(search);
  const { data: courses } = useAsync(() => courseService.mine(), []);
  const { data, loading, error, reload } = useAsync(() => assessmentService.list({ type, status, course_id: courseId, search: debounced, page }), [type, status, courseId, debounced, page]);
  const filter = (setter) => (v) => { setter(v); setPage(1); };

  const toggle = async (a) => { try { await assessmentService.setPublished(a.id, !a.is_published); toast.success(a.is_published ? 'Unpublished.' : 'Published — eligible students can now see it.'); reload(); } catch (e) { toast.error(e); } };
  const remove = async () => { try { await assessmentService.remove(deleting.id); toast.success('Assessment deleted.'); reload(); } catch (e) { toast.error(e); } finally { setDeleting(null); } };

  const columns = [
    { key: 't', label: 'Assessment', render: (a) => <div><div className="strong small">{a.title}</div><div className="xs muted">{a.course?.title} · L{a.lesson?.position} {a.lesson?.title}</div></div> },
    { key: 'y', label: 'Type', render: (a) => <span className="row" style={{ gap: 6 }}><StatusBadge status={a.type} />{a.created_by_ai && <Badge tone="violet">AI</Badge>}</span> },
    { key: 'd', label: 'Difficulty', render: (a) => capitalize(a.difficulty || '') },
    { key: 'q', label: 'Items', render: (a) => (a.type === 'quiz' ? `${a.questions_count} questions` : `${a.max_grade} pts`) },
    { key: 'due', label: 'Deadline', render: (a) => formatDate(a.due_date) },
    { key: 's', label: 'Status', render: (a) => <StatusBadge status={a.is_published ? 'published' : 'draft'} /> },
    { key: 'n', label: 'Subs', render: (a) => a.submissions_count },
    { key: 'x', label: '', align: 'right', render: (a) => <span className="row end" style={{ gap: 2 }} onClick={(e) => e.stopPropagation()}>
      <Button size="sm" variant="ghost" icon={a.is_published ? EyeOff : Eye} aria-label={a.is_published ? 'Unpublish' : 'Publish'} onClick={() => toggle(a)} />
      <Button size="sm" variant="ghost" icon={Pencil} aria-label="Edit" to={`/instructor/assessments/${a.id}/edit`} />
      <Button size="sm" variant="ghost" icon={Trash2} aria-label="Delete" onClick={() => setDeleting(a)} />
    </span> },
  ];

  return (
    <>
      <PageHeader title="Assessments" subtitle="Manage quizzes and assignments across your courses."
        actions={<><Button icon={Plus} to="/instructor/assessments/new">Create manually</Button></>} />
      <Tabs value={type} onChange={filter(setType)} className="mb-4" tabs={[{ value: '', label: 'All' }, { value: 'quiz', label: 'Quizzes' }, { value: 'assignment', label: 'Assignments' }]} />
      <div className="toolbar">
        <SearchBar value={search} onChange={filter(setSearch)} placeholder="Search assessments…" />
        <Select aria-label="Course" placeholder="All courses" value={courseId} options={(courses || []).map((c) => ({ value: c.id, label: c.title }))} onChange={(e) => filter(setCourseId)(e.target.value)} />
        <Select aria-label="Status" placeholder="Any status" value={status} options={[{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }]} onChange={(e) => filter(setStatus)(e.target.value)} />
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : <>
        <DataTable columns={columns} rows={data?.data || []} loading={loading} onRowClick={(a) => navigate(`/instructor/assessments/${a.id}/edit`)} emptyTitle="No assessments found" emptyMessage="Create one manually." />
        <Pagination meta={data?.meta} onPageChange={setPage} />
      </>}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} danger confirmLabel="Delete" title="Delete assessment?" message={`"${deleting?.title}" will be deleted. Assessments with submissions cannot be deleted.`} />
    </>
  );
}
