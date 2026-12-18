import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { courseService } from '../../services/instructor/assessmentService';
import { submissionService } from '../../services/instructor/assessmentService';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { PageHeader, Tabs, SearchBar, Select, DataTable, StatusBadge, Pagination, Avatar, Button, ErrorState } from '../../components/common';
import { formatDateTime } from '../../utils/format';

export default function SubmissionsPage() {
  useDocumentTitle('Submissions');
  const navigate = useNavigate();
  const [f, setF] = useState({ status: 'submitted', type: '', course_id: '', lesson_id: '', search: '', page: 1 });
  const debounced = useDebounce(f.search);
  const set = (k) => (v) => setF({ ...f, [k]: v, page: 1, ...(k === 'course_id' ? { lesson_id: '' } : {}) });
  const { data: courses } = useAsync(() => courseService.mine(), []);
  const { data: course } = useAsync(() => (f.course_id ? courseService.manage(f.course_id) : Promise.resolve(null)), [f.course_id]);
  const { data, loading, error, reload } = useAsync(() => submissionService.list({ ...f, search: debounced }), [f.status, f.type, f.course_id, f.lesson_id, debounced, f.page]);

  const columns = [
    { key: 'st', label: 'Student', render: (s) => <div className="row"><Avatar src={s.student?.avatar} name={s.student?.name} size={32} /><span className="strong small">{s.student?.name}</span></div> },
    { key: 'a', label: 'Assessment', render: (s) => <div><div className="small strong">{s.assessment.title}</div><div className="xs muted">{s.assessment.course?.title}</div></div> },
    { key: 't', label: 'Type', render: (s) => <StatusBadge status={s.assessment.type} /> },
    { key: 'd', label: 'Submitted', render: (s) => formatDateTime(s.submitted_at) },
    { key: 's', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    { key: 'g', label: 'Grade', render: (s) => (s.grade !== null ? `${s.grade}/${s.assessment.max_grade}` : s.ai_suggested_grade !== null ? <span className="muted small">AI: {s.ai_suggested_grade}</span> : '—') },
    { key: 'x', label: '', align: 'right', render: (s) => <Button size="sm" variant={s.status === 'submitted' ? 'primary' : 'secondary'} onClick={(e) => { e.stopPropagation(); navigate(`/instructor/submissions/${s.id}`); }}>{s.status === 'submitted' ? 'Grade' : 'View'}</Button> },
  ];

  return (
    <>
      <PageHeader title="Submissions & Grading" subtitle="Review student work, use AI-assisted suggestions and approve final grades." />
      <Tabs value={f.status} onChange={set('status')} className="mb-4" tabs={[{ value: 'submitted', label: 'Needs grading' }, { value: 'graded', label: 'Graded' }, { value: 'returned', label: 'Returned' }, { value: '', label: 'All' }]} />
      <div className="toolbar">
        <SearchBar value={f.search} onChange={set('search')} placeholder="Search student or assessment…" />
        <Select aria-label="Course" placeholder="All courses" value={f.course_id} options={(courses || []).map((c) => ({ value: c.id, label: c.title }))} onChange={(e) => set('course_id')(e.target.value)} />
        <Select aria-label="Lesson" placeholder="All lessons" disabled={!course} value={f.lesson_id} options={(course?.lessons || []).map((l) => ({ value: l.id, label: `${l.position}. ${l.title}` }))} onChange={(e) => set('lesson_id')(e.target.value)} />
        <Select aria-label="Type" placeholder="All types" value={f.type} options={[{ value: 'quiz', label: 'Quiz' }, { value: 'assignment', label: 'Assignment' }]} onChange={(e) => set('type')(e.target.value)} />
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : <>
        <DataTable columns={columns} rows={data?.data || []} loading={loading} onRowClick={(s) => navigate(`/instructor/submissions/${s.id}`)} emptyTitle="No submissions found" emptyMessage={f.status === 'submitted' ? 'You are all caught up!' : 'Try other filters.'} />
        <Pagination meta={data?.meta} onPageChange={(p) => setF({ ...f, page: p })} />
      </>}
    </>
  );
}
