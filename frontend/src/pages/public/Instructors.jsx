import { useState } from 'react';
import { UserX } from 'lucide-react';
import { useAsync, useDebounce, useDocumentTitle } from '../../hooks';
import { InstructorCard, Select, SearchBar, Pagination, SkeletonCards, EmptyState, ErrorState, Breadcrumbs } from '../../components/common';
import { directory } from '../../services/public/instructorDirectory';

export default function InstructorsPage() {
  useDocumentTitle('Instructors');
  const [specialization, setSpecialization] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const { data, loading, error, reload } = useAsync(() => directory.instructors({ search: debounced, specialization, page }), [debounced, specialization, page]);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Instructors' }]} />
          <h1 style={{ fontSize: 'clamp(1.8rem,3.5vw,2.6rem)' }}>Meet our expert instructors</h1>
          <p className="lead">Experienced freelancers and coaches who teach what they practise every day.</p>
          <div className="row wrap">
            <Select aria-label="Specialization" placeholder="All specializations" options={data?.specializations || []}
              value={specialization} onChange={(e) => { setSpecialization(e.target.value); setPage(1); }} />
            <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name or specialization…" />
        </div>
      </section>
      <section className="section-sm">
        <div className="container">
          {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <SkeletonCards count={4} height={280} /> : data.data.length === 0 ? (
            <EmptyState icon={UserX} title="No instructors found" message="Try another name or specialization." />
          </div>
          </div>
          ) : (
            <>
              <div className="grid grid-4">{data.data.map((i) => <InstructorCard key={i.id} instructor={i} />)}</div>
              <Pagination meta={data.meta} onPageChange={setPage} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
