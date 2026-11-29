import { useCallback, useEffect, useState } from 'react';
import StatusBadge from '../components/StatusBadge';
import { apiFetch } from '../utils/api';

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, usersRes, jobsRes] = await Promise.all([
        apiFetch('/admin/analytics'),
        apiFetch('/admin/users?limit=50'),
        apiFetch('/admin/jobs'),
      ]);
      setAnalytics(analyticsRes.data);
      setUsers(usersRes.data.users || []);
      setJobs(jobsRes.data.jobs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUser = async (userId) => {
    try {
      const res = await apiFetch(`/admin/users/${userId}/status`, {
        method: 'PATCH',
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? res.data.user : u))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Delete this job posting?')) return;
    try {
      await apiFetch(`/jobs/${jobId}`, { method: 'DELETE' });
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-white" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
        <p className="text-sm text-slate-500">
          Platform-wide RBAC analytics, user management, and job moderation.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Aggregated Platform Stats */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Users by Role</h2>
          <div className="mt-3 space-y-1.5 text-sm">
            {(analytics?.usersByRole || []).map((row) => (
              <div key={row._id} className="flex justify-between">
                <span className="capitalize text-slate-600">{row._id}</span>
                <span className="font-semibold text-slate-900">{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Jobs by Type</h2>
          <div className="mt-3 space-y-1.5 text-sm">
            {(analytics?.jobsByType || []).map((row) => (
              <div key={row._id} className="flex justify-between">
                <span className="capitalize text-slate-600">{row._id}</span>
                <span className="font-semibold text-slate-900">{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">
            Applications Funnel
          </h2>
          <div className="mt-3 space-y-1.5 text-sm">
            {(analytics?.applicationsByStatus || []).map((row) => (
              <div key={row._id} className="flex justify-between">
                <span className="capitalize text-slate-600">{row._id}</span>
                <span className="font-semibold text-slate-900">{row.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Registered Users ({users.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {u.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-slate-700">{u.role}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleToggleUser(u._id)}
                        className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Jobs Moderation */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            All Job Postings ({jobs.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Title</th>
                <th className="px-4 py-3">Recruiter</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center">Applications</th>
                <th className="px-6 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((j) => (
                <tr key={j._id}>
                  <td className="px-6 py-3">
                    <p className="font-semibold text-slate-900">{j.title}</p>
                    <p className="text-xs text-slate-500">
                      {j.company} • {j.location}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {j.recruiter?.name || 'Unknown'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={j.status} />
                  </td>
                  <td className="px-4 py-3 text-center font-semibold">
                    {j.applicationCount}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(j._id)}
                      className="rounded-md border border-rose-200 px-3 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
