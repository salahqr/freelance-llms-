import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Button from '../../../../components/common/Button';
import { SearchBar } from '../../../../components/common/FormControls';
import { FilterDropdown, DateRangeFilter } from '../../../../components/common/Filters';
import { DEFAULT_REVIEW_FILTERS } from '../../../../store/slices/adminReviewsSlice';

const RATING_OPTIONS = [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} Star${n > 1 ? 's' : ''}` }));

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'highest', label: 'Highest Rating' },
  { value: 'lowest', label: 'Lowest Rating' },
];

export default function ReviewFilters({ filters, onChange, onClear, type }) {
  const [search, setSearch] = useState(filters.search);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const changeSearch = (value) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ search: value.trim() }), 400);
  };

  const hasFilters = search !== '' || Object.keys(DEFAULT_REVIEW_FILTERS).some((key) => key !== 'search' && filters[key] !== DEFAULT_REVIEW_FILTERS[key]);

  const clear = () => {
    clearTimeout(timer.current);
    setSearch('');
    onClear();
  };

  return (
    <div className="reviews-filters">
      <div className="filter-control reviews-search">
        <span className="filter-label">Search</span>
        <SearchBar
          value={search}
          onChange={changeSearch}
          placeholder={type === 'courses' ? 'Student, course or comment…' : 'Student, instructor or comment…'}
        />
      </div>
      <FilterDropdown label="Rating" value={filters.rating} onChange={(rating) => onChange({ rating })} options={RATING_OPTIONS} allLabel="All Ratings" />
      <DateRangeFilter
        label="Review date"
        from={filters.start_date}
        to={filters.end_date}
        presets={[]}
        onChange={({ from, to }) => onChange({ start_date: from, end_date: to })}
      />
      <FilterDropdown label="Sort by" value={filters.sort_by} onChange={(sort_by) => onChange({ sort_by })} options={SORT_OPTIONS} allLabel={null} />
      <Button variant="ghost" icon={X} onClick={clear} disabled={!hasFilters} className="reviews-clear">Clear Filters</Button>
    </div>
  );
}
