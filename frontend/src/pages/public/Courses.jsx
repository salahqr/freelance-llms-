import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX, RotateCcw } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useDebounce, useDocumentTitle } from '../../hooks';
import { CourseCard, SearchBar, Select, Pagination, SkeletonCards, EmptyState, ErrorState, Button, Breadcrumbs } from '../../components/common';
import { fetchCourses, selectCourses } from '../../store/slices/coursesSlice';

const LEVELS = [['', 'All levels'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
const PRICES = [['', 'Any price'], ['free', 'Free'], ['paid', 'Paid']];
const RATINGS = [['', 'Any rating'], ['4.5', '4.5 & up'], ['4', '4.0 & up'], ['3', '3.0 & up']];
const SORTS = [{ value: 'newest', label: 'Newest' }, { value: 'popular', label: 'Most popular' }, { value: 'rating', label: 'Highest rated' }, { value: 'price_asc', label: 'Price: low to high' }, { value: 'price_desc', label: 'Price: high to low' }];

function RadioGroup({ title, name, options, value, onChange }) {
  return (
    <div className="filter-group">
      <h4>{title}</h4>
      <div className="radio-list">
        {options.map(([v, l]) => <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />{l}</label>)}
      </div>
    </div>
  );
}

export default function CoursesPage() {
  useDocumentTitle('Courses');
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounce(search);
  const filters = { level: params.get('level') || '', price: params.get('price') || '', min_rating: params.get('min_rating') || '', sort: params.get('sort') || 'newest', page: Number(params.get('page')) || 1 };

  const update = (patch) => {
    const next = { ...filters, search: debounced, page: 1, ...patch };
    setParams(Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== '' && v !== null && !(k === 'page' && v === 1))));
  };
  useEffect(() => { if (debounced !== (params.get('search') || '')) update({ search: debounced }); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = { ...filters, search: params.get('search') || '' };
  // The course list lives in Redux (coursesSlice). The page only dispatches and reads it.
  const dispatch = useDispatch();
  const { list, listMeta, listStatus, listError } = useSelector(selectCourses);
  const reload = () => dispatch(fetchCourses(query));
  useEffect(() => {
    const request = dispatch(fetchCourses(query));
    return () => request.abort();
  }, [params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const loading = listStatus === 'idle' || listStatus === 'loading';
  const error = listError;
  const data = { data: list, meta: listMeta };
  const hasFilters = filters.level || filters.price || filters.min_rating || query.search;
  const reset = () => { setSearch(''); setParams({}); };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Courses' }]} />
          <h1 style={{ fontSize: 'clamp(1.8rem,3.5vw,2.6rem)' }}>Explore freelancing courses</h1>
          <p className="lead mb-0">Practical, expert-led courses on clients, pricing, proposals, branding and more.</p>
        </div>
      </section>
      <section className="section-sm">
        <div className="container catalog">
          <aside className="card filter-panel" aria-label="Filters">
            <RadioGroup title="Level" name="level" options={LEVELS} value={filters.level} onChange={(v) => update({ level: v })} />
            <RadioGroup title="Price" name="price" options={PRICES} value={filters.price} onChange={(v) => update({ price: v })} />
            <RadioGroup title="Rating" name="rating" options={RATINGS} value={filters.min_rating} onChange={(v) => update({ min_rating: v })} />
            {hasFilters && <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset} className="mt-4">Clear filters</Button>}
          </aside>
          <div>
            <div className="toolbar">
              <SearchBar value={search} onChange={setSearch} placeholder="Search courses or instructors…" />
              <span className="small muted flex-1">{data?.meta ? `${data.meta.total} course${data.meta.total === 1 ? '' : 's'}` : ''}</span>
              <Select aria-label="Sort courses" options={SORTS} value={filters.sort} onChange={(e) => update({ sort: e.target.value })} />
            </div>
            {error ? <ErrorState error={error} onRetry={reload} /> : loading ? <SkeletonCards count={6} /> : data.data.length === 0 ? (
              <EmptyState icon={SearchX} title="No courses match your filters" message="Try a different search term or clear the filters." action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />
            ) : (
              <>
                <div className="grid grid-auto">{data.data.map((c) => <CourseCard key={c.id} course={c} />)}</div>
                <Pagination meta={data.meta} onPageChange={(p) => update({ page: p, search: query.search })} />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
