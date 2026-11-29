import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useSocket } from '../context/SocketContext';
import { apiFetch } from '../utils/api';

const STATUS_FILTERS = ['all', 'applied', 'shortlisted', 'rejected', 'hired'];

export default function MyApplicationsPage() {
  const { lastStatusUpdate } = useSocket();
  const [statusFilter, setStatusFilter] = useState('all');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await apiFetch(`/applications/me?${params.toString()}`);
      setApplications(res.data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  // Real-time update in place when Socket.IO pushes a status change
  useEffect(() => {
    if (!lastStatusUpdate?.applicationId) return;
    setApplications((prev) =>
      prev.map((app) =>
        app._id === lastStatusUpdate.applicationId
          ? {
              ...app,
              status: lastStatusUpdate.status,
              recruiterNotes:
                lastStatusUpdate.recruiterNotes ?? app.recruiterNotes,
              updatedAt: lastStatusUpdate.updatedAt || app.updatedAt,
            }
          : app
      )
    );
  }, [lastStatusUpdate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500">
            Status updates appear automatically in real time as recruiters review
            your profile.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === s
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-semibold text-slate-900">No applications yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Explore open roles and submit your first application.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Browse Jobs
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/jobs/${app.job?._id}`}
                    className="text-lg font-semibold text-slate-900 hover:text-brand-600"
                  >
                    {app.job?.title || 'Job Unavailable'}
                  </Link>
                  <p className="text-sm text-slate-600">
                    {app.job?.company} • {app.job?.location} •{' '}
                    <span className="capitalize">{app.job?.type}</span>
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </div>

              {app.recruiterNotes && (
                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <span className="font-semibold">Recruiter note:</span>{' '}
                  {app.recruiterNotes}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Applied on {new Date(app.createdAt).toLocaleDateString()}
                </span>
                {app.resumeLink && (
                  <a
                    href={app.resumeLink}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand-600 hover:underline"
                  >
                    View Submitted Resume ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
