import { useCallback, useEffect, useState } from 'react';
import JobCard from '../components/JobCard';
import { apiFetch } from '../utils/api';

const JOB_TYPES = ['all', 'full-time', 'part-time', 'contract', 'internship', 'remote'];

export default function HomeJobsPage() {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [appliedFilters, setAppliedFilters] = useState({
    title: '',
    location: '',
    type: 'all',
    sort: 'newest',
  });

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '6',
        sort: appliedFilters.sort,
      });
      if (appliedFilters.title.trim()) params.set('title', appliedFilters.title.trim());
      if (appliedFilters.location.trim())
        params.set('location', appliedFilters.location.trim());
      if (appliedFilters.type !== 'all') params.set('type', appliedFilters.type);

      const res = await apiFetch(`/jobs?${params.toString()}`);
      setJobs(res.data.jobs || []);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({ title, location, type, sort });
  };

  const handleReset = () => {
    setTitle('');
    setLocation('');
    setType('all');
    setSort('newest');
    setPage(1);
    setAppliedFilters({ title: '', location: '', type: 'all', sort: 'newest' });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-indigo-600 p-6 text-white shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Find your next opportunity on HireHub
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-indigo-100 sm:text-base">
          Browse verified roles from top teams, submit your resume in seconds, and
          receive live real-time notifications whenever recruiters update your status.
        </p>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl bg-white p-3 text-slate-900 shadow-lg sm:grid-cols-12"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job title (e.g., React, Backend)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:col-span-4"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g., Bengaluru, Remote)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:col-span-3"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm capitalize focus:border-brand-500 focus:outline-none sm:col-span-2"
          >
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All Types' : t}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:col-span-2"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="salary_desc">Highest Salary</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 sm:col-span-1"
          >
            Go
          </button>
        </form>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-900">{jobs.length}</span>{' '}
          of <span className="font-semibold text-slate-900">{pagination.total}</span>{' '}
          open positions
        </p>
        {(appliedFilters.title ||
          appliedFilters.location ||
          appliedFilters.type !== 'all') && (
          <button
            type="button"
            onClick={handleReset}
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-900">
            No matching jobs found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your title, location, or job type filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job._id} job={job} />
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={!pagination.hasPrevPage}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600">
            Page <span className="font-semibold">{pagination.page}</span> of{' '}
            <span className="font-semibold">{pagination.totalPages}</span>
          </span>
          <button
            type="button"
            disabled={!pagination.hasNextPage}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
