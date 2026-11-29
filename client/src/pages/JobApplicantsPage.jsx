import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { apiFetch } from '../utils/api';

const STATUSES = ['applied', 'shortlisted', 'rejected', 'hired'];

export default function JobApplicantsPage() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [notesByApp, setNotesByApp] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadApplicants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await apiFetch(
        `/applications/job/${jobId}?${params.toString()}`
      );
      setJob(res.data.job);
      const apps = res.data.applications || [];
      setApplications(apps);
      const initialNotes = {};
      for (const a of apps) {
        initialNotes[a._id] = a.recruiterNotes || '';
      }
      setNotesByApp(initialNotes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [jobId, statusFilter]);

  useEffect(() => {
    loadApplicants();
  }, [loadApplicants]);

  const handleStatusChange = async (applicationId, newStatus) => {
    setUpdatingId(applicationId);
    setFeedback('');
    setError('');
    try {
      const res = await apiFetch(`/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          recruiterNotes: notesByApp[applicationId] || '',
        }),
      });
      setApplications((prev) =>
        prev.map((app) =>
          app._id === applicationId ? res.data.application : app
        )
      );
      setFeedback(
        `Updated status to "${newStatus}" and notified candidate in real time.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/recruiter/dashboard"
            className="text-sm font-medium text-slate-500 hover:text-brand-600"
          >
            ← Back to Recruiter Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Applicants{job ? `: ${job.title}` : ''}
          </h1>
          {job && (
            <p className="text-sm text-slate-500">
              {job.company} • {job.location}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['all', ...STATUSES].map((s) => (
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

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No applications match the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-900">
                      {app.candidate?.name}
                    </h2>
                    <StatusBadge status={app.status} />
                  </div>
                  <p className="text-sm text-slate-500">
                    {app.candidate?.email}
                    {app.candidate?.candidateProfile?.headline
                      ? ` • ${app.candidate.candidateProfile.headline}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {STATUSES.map((statusOption) => (
                    <button
                      key={statusOption}
                      type="button"
                      disabled={updatingId === app._id}
                      onClick={() => handleStatusChange(app._id, statusOption)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        app.status === statusOption
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {statusOption}
                    </button>
                  ))}
                </div>
              </div>

              {app.coverNote && (
                <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                  <span className="font-semibold">Cover Note:</span>{' '}
                  {app.coverNote}
                </div>
              )}

              {app.resumeText && (
                <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-xs leading-relaxed text-slate-700">
                  <span className="block font-semibold text-slate-900">
                    Resume Summary
                  </span>
                  <p className="mt-1 whitespace-pre-line">{app.resumeText}</p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={notesByApp[app._id] ?? ''}
                  onChange={(e) =>
                    setNotesByApp((prev) => ({
                      ...prev,
                      [app._id]: e.target.value,
                    }))
                  }
                  placeholder="Optional recruiter note (saved when updating status)..."
                  className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                />
                {app.resumeLink && (
                  <a
                    href={app.resumeLink}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    Open Resume Link ↗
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
