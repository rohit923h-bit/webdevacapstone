import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

function formatSalary(job) {
  if (!job.salaryMin && !job.salaryMax) return 'Salary undisclosed';
  const fmt = (n) => Number(n).toLocaleString();
  if (job.salaryMin && job.salaryMax) {
    return `${job.currency} ${fmt(job.salaryMin)} – ${fmt(job.salaryMax)}`;
  }
  return `${job.currency} ${fmt(job.salaryMin || job.salaryMax)}`;
}

export default function JobCard({ job }) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              to={`/jobs/${job._id}`}
              className="text-lg font-semibold text-slate-900 hover:text-brand-600"
            >
              {job.title}
            </Link>
            <p className="mt-0.5 text-sm font-medium text-slate-600">
              {job.company} • {job.location}
            </p>
          </div>
          <StatusBadge status={job.status} />
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600">
          {job.description}
        </p>

        {job.skills?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {job.skills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="rounded bg-brand-50 px-2 py-0.5 font-semibold capitalize text-brand-700">
            {job.type}
          </span>
          <span className="capitalize">{job.experienceLevel} level</span>
          <span>• {formatSalary(job)}</span>
        </div>
        <Link
          to={`/jobs/${job._id}`}
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          View Details →
        </Link>
      </div>
    </div>
  );
}
