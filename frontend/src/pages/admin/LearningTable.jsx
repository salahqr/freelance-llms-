import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ListFilter } from 'lucide-react';
import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import { ADMIN_PAGES } from '../../config/adminNavigation';
import {
  Button, DataTable, DetailsDrawer, ErrorState, Input, LoadingSpinner,
  Pagination, Select, StatCard,
} from '../../components/common';
import '../../css/admin/courses-enrollments.css';

const grid = { display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))' };
const defaults = { page: 1, direction: 'desc' };

function RecordDetails({ service, id, close, children, width }) {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    service.get(id, controller.signal).then(setRecord).catch((failure) => {
      if (!controller.signal.aborted) setError(failure);
    });
    return () => controller.abort();
  }, [service, id, attempt]);

  return (
    <DetailsDrawer open onClose={close} title={record?.title || record?.course?.title || 'Details'} width={width}>
      {error ? <ErrorState error={error} onRetry={() => { setError(null); setAttempt(attempt + 1); }} />
        : record ? children(record) : <LoadingSpinner center />}
    </DetailsDrawer>
  );
}

export default function LearningTable({ name, service, fields, sorts, columns, details, action, revision = 0, search, detailParam, detailsWidth = 560 }) {
  const page = ADMIN_PAGES[name];
  const [filters, setFilters] = useState(defaults);
  const [result, setResult] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const openDetails = (id) => {
    if (detailParam) {
      const next = new URLSearchParams(searchParams);
      next.set(detailParam, id);
      setSearchParams(next, { replace: true });
    } else setSelected(id);
  };
  const close = useCallback(() => {
    setSelected(null);
    if (detailParam && searchParams.has(detailParam)) {
      const next = new URLSearchParams(searchParams);
      next.delete(detailParam);
      setSearchParams(next, { replace: true });
    }
  }, [detailParam, searchParams, setSearchParams]);

  const requestedId = detailParam ? searchParams.get(detailParam) : null;
  const selectedId = detailParam
    ? (requestedId && /^\d+$/.test(requestedId) ? requestedId : null)
    : selected;

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await service.list(filters, controller.signal);
        if (controller.signal.aborted) return;
        if (filters.page > response.meta.last_page) {
          setFilters({ ...filters, page: response.meta.last_page });
        } else {
          setResult(response);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [filters, service, revision]);

  const update = (key, value) => setFilters((previous) => ({ ...previous, page: 1, [key]: value }));
  const inputs = [
    ['search', 'Search', 'search'],
    ['teacher_id', 'Instructor', (result.teachers || []).map((t) => ({ value: t.id, label: t.name }))],
    ...fields(result),
    ['sort', 'Sort by', sorts],
  ];
  const ascending = filters.direction === 'asc';
  const actions = {
    key: 'details', label: 'Actions',
    render: (row) => (
      <div className="row">
        <Button size="sm" variant="secondary" onClick={() => openDetails(row.id)}>Details</Button>
        {action?.(row)}
      </div>
    ),
  };

  return (
    <>
      <AdminPageHeader title={page.label} description={page.description} />
      <div className="stack-lg" style={{ minWidth: 0 }}>
        <div style={grid}>
          {Object.entries(result.stats || {}).map(([label, value]) =>
            <StatCard key={label} label={label} value={value} loading={loading} />)}
        </div>
        <section className="card stack" aria-label={page.label + ' filters'}>
          <div style={grid}>
            {inputs.map(([key, label, type]) => {
              const props = {
                label, value: filters[key] ?? '', error: error?.errors?.[key]?.[0],
                onChange: (event) => update(key, event.target.value),
              };
              if (Array.isArray(type)) {
                return <Select key={key} {...props} options={type} placeholder={key === 'sort' ? 'Default' : 'All'} />;
              }
              return <Input key={key} {...props} type={type} placeholder={key === 'search' ? search : undefined}
                min={type === 'number' ? 0 : undefined} step={type === 'number' ? '0.01' : undefined} />;
            })}
          </div>
          <div className="row wrap">
            <Button variant="secondary" icon={ascending ? ArrowUp : ArrowDown}
              onClick={() => update('direction', ascending ? 'desc' : 'asc')}>
              {ascending ? 'Ascending' : 'Descending'}
            </Button>
            <Button variant="ghost" icon={ListFilter} onClick={() => setFilters({ ...defaults })}>Clear filters</Button>
          </div>
        </section>
        {error ? <ErrorState error={error} onRetry={() => setFilters({ ...filters })} /> : (
          <section className="card stack" style={{ minWidth: 0 }} aria-label={page.label}>
            <div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label={page.label + ' table'}>
              <DataTable columns={[...columns, actions]} rows={result.data || []} loading={loading}
                emptyTitle={'No matching ' + name} emptyMessage="Try a different search or clear the filters." />
            </div>
            <Pagination meta={result.meta} onPageChange={(number) => update('page', number)} />
          </section>
        )}
      </div>
      {selectedId && <RecordDetails service={service} id={selectedId} close={close} width={detailsWidth}>{details}</RecordDetails>}
    </>
  );
}
