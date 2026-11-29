import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ApplyModal from '../components/ApplyModal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [job, setJob] = useState(null);
  const [existingApp, setExistingApp] = useState(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await apiFetch(`/jobs/${id}`);
        if (!active) return;
        setJob(res.data.job);

        if (isAuthenticated && user?.role === 'candidate') {
          const appsRes = await apiFetch('/applications/me?limit=50');
          if (!active) return;
          const match = (appsRes.data.applications || []).find(
            (a) => (a.job?._id || a.job) === id
          );
          setExistingApp(match || null);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated, user?.role]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl bg-white p-6" />;
  }

  if (error || !job) {
    return (
      <div className="rounded-xl border border-rose-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-rose-700">
          {error || 'Job not found'}
        </p>
        <Link
          to="/"
          className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline"
        >
          ← Back to job board
        </Link>
      </div>
    );
  }

  const isOwner =
    user &&
    (user.role === 'admin' ||
      job.recruiter?._id === user._id ||
      job.recruiter === user._id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-brand-600"
      >
        ← Back to Jobs
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
              <StatusBadge status={job.status} />
            </div>
            <p className="mt-1 text-base font-medium text-slate-600">
              {job.company} • {job.location}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-md bg-brand-50 px-2.5 py-1 font-semibold capitalize text-brand-700">
                {job.type}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium capitalize text-slate-700">
                {job.experienceLevel} level
              </span>
              {(job.salaryMin > 0 || job.salaryMax > 0) && (
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                  {job.currency} {Number(job.salaryMin).toLocaleString()} –{' '}
                  {Number(job.salaryMax).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner && (
              <>
                <Link
                  to={`/recruiter/jobs/${job._id}/applicants`}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Applicants
                </Link>
                <Link
                  to={`/recruiter/jobs/${job._id}/edit`}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Edit Job
                </Link>
              </>
            )}

            {(!isAuthenticated || user?.role === 'candidate') && (
              <>
                {existingApp ? (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm">
                    <span className="text-slate-600">Already Applied:</span>
                    <StatusBadge status={existingApp.status} />
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={job.status !== 'open'}
                    onClick={() => {
                      if (!isAuthenticated) {
                        navigate('/login');
                      } else {
                        setShowApplyModal(true);
                      }
                    }}
                    className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {job.status === 'open' ? 'Apply Now' : 'Applications Closed'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <hr className="my-6 border-slate-100" />

        <div className="space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Job Description
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {job.description}
            </p>
          </div>

          {job.requirements?.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Requirements
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {job.requirements.map((reqItem, idx) => (
                  <li key={idx}>{reqItem}</li>
                ))}
              </ul>
            </div>
          )}

          {job.skills?.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Key Skills
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.recruiter && (
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Posted by <span className="font-semibold text-slate-900">{job.recruiter.name}</span>
              {job.recruiter.company ? ` (${job.recruiter.company})` : ''}
            </div>
          )}
        </div>
      </div>

      {showApplyModal && (
        <ApplyModal
          job={job}
          onClose={() => setShowApplyModal(false)}
          onSuccess={(createdApp) => {
            setExistingApp(createdApp);
            setShowApplyModal(false);
          }}
        />
      )}
    </div>
  );
}
