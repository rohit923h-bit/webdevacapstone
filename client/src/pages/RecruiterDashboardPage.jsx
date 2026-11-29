import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { apiFetch } from '../utils/api';

export default function RecruiterDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/applications/recruiter/dashboard');
      setDashboard(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDeleteJob = async (jobId, title) => {
    if (!window.confirm(`Delete "${title}" and all its applications?`)) return;
    try {
      await apiFetch(`/jobs/${jobId}`, { method: 'DELETE' });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-white p-6" />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const { summary, statusCounts, applicationsPerJob, recentApplications } =
    dashboard || {};

  const statusCards = [
    { label: 'Applied', value: statusCounts?.applied || 0, color: 'text-blue-600' },
    {
      label: 'Shortlisted',
      value: statusCounts?.shortlisted || 0,
      color: 'text-amber-600',
    },
    { label: 'Hired', value: statusCounts?.hired || 0, color: 'text-emerald-600' },
    { label: 'Rejected', value: statusCounts?.rejected || 0, color: 'text-rose-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Recruiter Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Live pipeline analytics aggregated across your job postings.
          </p>
        </div>
        <Link
          to="/recruiter/jobs/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          + Post New Job
        </Link>
      </div>

      {/* Summary & Status Counts Aggregation */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Jobs</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {summary?.totalJobs || 0}
          </p>
          <p className="text-xs text-slate-400">
            {summary?.openJobs || 0} open
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Applicants</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">
            {summary?.totalApplications || 0}
          </p>
        </div>
        {statusCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className={`mt-1 text-2xl font-bold ${card.color}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Applications Per Job Aggregation Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Applications Per Job (Aggregated)
          </h2>
        </div>

        {!applicationsPerJob?.length ? (
          <div className="p-8 text-center text-sm text-slate-500">
            You haven&apos;t posted any jobs yet.{' '}
            <Link
              to="/recruiter/jobs/new"
              className="font-semibold text-brand-600 hover:underline"
            >
              Create your first job posting
            </Link>
            .
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Job Title</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">Total</th>
                  <th className="px-4 py-3 text-center">Applied</th>
                  <th className="px-4 py-3 text-center">Shortlisted</th>
                  <th className="px-4 py-3 text-center">Hired</th>
                  <th className="px-4 py-3 text-center">Rejected</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {applicationsPerJob.map((job) => (
                  <tr key={job.jobId} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5">
                      <Link
                        to={`/jobs/${job.jobId}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {job.company} • {job.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-slate-600">
                      {job.type}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                      {job.totalApplications}
                    </td>
                    <td className="px-4 py-3.5 text-center text-blue-600">
                      {job.appliedCount}
                    </td>
                    <td className="px-4 py-3.5 text-center text-amber-600">
                      {job.shortlistedCount}
                    </td>
                    <td className="px-4 py-3.5 text-center text-emerald-600">
                      {job.hiredCount}
                    </td>
                    <td className="px-4 py-3.5 text-center text-rose-600">
                      {job.rejectedCount}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/recruiter/jobs/${job.jobId}/applicants`}
                          className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                        >
                          Applicants
                        </Link>
                        <Link
                          to={`/recruiter/jobs/${job.jobId}/edit`}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(job.jobId, job.title)}
                          className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Applications */}
      {recentApplications?.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Recent Applications
          </h2>
          <div className="mt-4 divide-y divide-slate-100">
            {recentApplications.map((app) => (
              <div
                key={app._id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {app.candidate?.name}
                  </span>{' '}
                  <span className="text-slate-500">applied to</span>{' '}
                  <Link
                    to={`/recruiter/jobs/${app.job?._id}/applicants`}
                    className="font-medium text-brand-600 hover:underline"
                  >
                    {app.job?.title}
                  </Link>
                </div>
                <StatusBadge status={app.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
