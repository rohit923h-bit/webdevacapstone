import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';

const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'remote'];
const EXPERIENCE_LEVELS = ['entry', 'mid', 'senior', 'lead'];

export default function JobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [form, setForm] = useState({
    title: '',
    company: user?.company || '',
    location: '',
    type: 'full-time',
    experienceLevel: 'mid',
    status: 'open',
    salaryMin: '',
    salaryMax: '',
    currency: 'USD',
    skillsText: '',
    requirementsText: '',
    description: '',
  });
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    async function loadJob() {
      try {
        const res = await apiFetch(`/jobs/${id}`);
        if (!active) return;
        const job = res.data.job;
        setForm({
          title: job.title || '',
          company: job.company || '',
          location: job.location || '',
          type: job.type || 'full-time',
          experienceLevel: job.experienceLevel || 'mid',
          status: job.status || 'open',
          salaryMin: job.salaryMin || '',
          salaryMax: job.salaryMax || '',
          currency: job.currency || 'USD',
          skillsText: (job.skills || []).join(', '),
          requirementsText: (job.requirements || []).join('\n'),
          description: job.description || '',
        });
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadJob();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const payload = {
      title: form.title,
      company: form.company,
      location: form.location,
      type: form.type,
      experienceLevel: form.experienceLevel,
      status: form.status,
      salaryMin: Number(form.salaryMin) || 0,
      salaryMax: Number(form.salaryMax) || 0,
      currency: form.currency,
      skills: form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: form.requirementsText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
      description: form.description,
    };

    try {
      if (isEdit) {
        await apiFetch(`/jobs/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      navigate('/recruiter/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-white" />;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900">
        {isEdit ? 'Edit Job Posting' : 'Post a New Job'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Fill in the role details so qualified candidates can discover and apply.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Job Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={handleChange('title')}
              placeholder="Full-Stack MERN Developer"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Company
            </label>
            <input
              type="text"
              required
              value={form.company}
              onChange={handleChange('company')}
              placeholder="NovaStack Technologies"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Location
            </label>
            <input
              type="text"
              required
              value={form.location}
              onChange={handleChange('location')}
              placeholder="Bengaluru / Remote"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Job Type
            </label>
            <select
              value={form.type}
              onChange={handleChange('type')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize focus:border-brand-500 focus:outline-none"
            >
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Experience Level
            </label>
            <select
              value={form.experienceLevel}
              onChange={handleChange('experienceLevel')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize focus:border-brand-500 focus:outline-none"
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Currency
            </label>
            <select
              value={form.currency}
              onChange={handleChange('currency')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {['USD', 'INR', 'EUR', 'GBP'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Min Salary
            </label>
            <input
              type="number"
              min={0}
              value={form.salaryMin}
              onChange={handleChange('salaryMin')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Max Salary
            </label>
            <input
              type="number"
              min={0}
              value={form.salaryMax}
              onChange={handleChange('salaryMax')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              value={form.status}
              onChange={handleChange('status')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize focus:border-brand-500 focus:outline-none"
            >
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Skills (comma-separated)
          </label>
          <input
            type="text"
            value={form.skillsText}
            onChange={handleChange('skillsText')}
            placeholder="React, Node.js, MongoDB, Socket.IO"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Requirements (one per line)
          </label>
          <textarea
            rows={3}
            value={form.requirementsText}
            onChange={handleChange('requirementsText')}
            placeholder={'2+ years of React & Node.js experience\nStrong MongoDB schema design'}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Job Description
          </label>
          <textarea
            rows={5}
            required
            minLength={20}
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Describe the role, responsibilities, and team..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/recruiter/dashboard')}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEdit ? 'Update Job' : 'Publish Job'}
          </button>
        </div>
      </form>
    </div>
  );
}
