import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { PageHeader, Tabs, SearchBar, Select, DataTable, StatusBadge, Button, ErrorState } from '../../components/common';
import { formatDate, capitalize } from '../../utils/format';
import { assessmentsService } from '../../services/student/assessmentsService';

const STATUSES = ['not_started', 'in_progress', 'submitted', 'graded', 'returned', 'overdue'].map((s) => ({ value: s, label: capitalize(s) }));

export default function AssessmentsPage() {
  useDocumentTitle('Assessments');
  const navigate = useNavigate();
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, reload } = useAsync(() => assessmentsService.getAssessments({ type, status, search: debounced }), [type, status, debounced]);
  const actionLabel = (a) => (['graded', 'submitted'].includes(a.status) ? 'View' : a.status === 'in_progress' || a.status === 'returned' ? 'Continue' : 'Start');

  const columns = [
    { key: 'title', label: 'Assessment', render: (a) => <div><div className="strong">{a.title}</div><div className="xs muted">{a.course?.title} · Lesson {a.lesson?.position}: {a.lesson?.title}</div></div> },
    { key: 'type', label: 'Type', render: (a) => <StatusBadge status={a.type} /> },
    { key: 'difficulty', label: 'Difficulty', render: (a) => capitalize(a.difficulty) },
    { key: 'due', label: 'Deadline', render: (a) => formatDate(a.due_date) },
    { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'grade', label: 'Grade', render: (a) => (a.submission?.grade !== null && a.submission?.grade !== undefined ? `${a.submission.grade}/${a.max_grade}` : '—') },
    { key: 'action', label: '', align: 'right', render: (a) => <Button size="sm" variant={actionLabel(a) === 'View' ? 'secondary' : 'primary'} onClick={(e) => { e.stopPropagation(); navigate(`/student/assessments/${a.id}/${a.type}`); }}>{actionLabel(a)}</Button> },
  ];

  return (
    <>
      <PageHeader title="Assessments" subtitle="Quizzes and assignments from your enrolled courses." />
      <Tabs value={type} onChange={setType} className="mb-4" tabs={[{ value: '', label: 'All' }, { value: 'quiz', label: 'Quizzes' }, { value: 'assignment', label: 'Assignments' }]} />
      <div className="toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Search assessments or courses…" />
        <Select aria-label="Filter by status" placeholder="All statuses" options={STATUSES} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : <DataTable columns={columns} rows={data || []} loading={loading} onRowClick={(a) => navigate(`/student/assessments/${a.id}/${a.type}`)} emptyTitle="No assessments found" emptyMessage="Try another filter, or enroll in more courses." />}
    </>
  );
}
