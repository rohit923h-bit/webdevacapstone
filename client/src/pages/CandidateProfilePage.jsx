import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function CandidateProfilePage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: '',
    headline: '',
    bio: '',
    skillsText: '',
    experienceYears: 0,
    location: '',
    phone: '',
    resumeText: '',
    resumeLink: '',
    portfolioUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const p = user.candidateProfile || {};
    setForm({
      name: user.name || '',
      headline: p.headline || '',
      bio: p.bio || '',
      skillsText: (p.skills || []).join(', '),
      experienceYears: p.experienceYears || 0,
      location: p.location || '',
      phone: p.phone || '',
      resumeText: p.resumeText || '',
      resumeLink: p.resumeLink || '',
      portfolioUrl: p.portfolioUrl || '',
    });
  }, [user]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      const skills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await updateProfile({
        name: form.name,
        candidateProfile: {
          headline: form.headline,
          bio: form.bio,
          skills,
          experienceYears: Number(form.experienceYears) || 0,
          location: form.location,
          phone: form.phone,
          resumeText: form.resumeText,
          resumeLink: form.resumeLink,
          portfolioUrl: form.portfolioUrl,
        },
      });
      setMessage('Profile and resume details saved!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900">
        Candidate Profile & Resume
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Your saved resume text and link are automatically pre-filled whenever you
        apply for a job.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Headline
            </label>
            <input
              type="text"
              value={form.headline}
              onChange={handleChange('headline')}
              placeholder="Full-Stack MERN Developer"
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
              value={form.location}
              onChange={handleChange('location')}
              placeholder="Bengaluru, India"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Experience (Years)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={form.experienceYears}
              onChange={handleChange('experienceYears')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Phone
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="+91-9876543210"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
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
            placeholder="React, Node.js, Express, MongoDB, Socket.IO"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={handleChange('bio')}
            placeholder="Tell recruiters about your background and achievements..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Resume Link (URL)
            </label>
            <input
              type="url"
              value={form.resumeLink}
              onChange={handleChange('resumeLink')}
              placeholder="https://example.com/resume.pdf"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Portfolio / GitHub URL
            </label>
            <input
              type="url"
              value={form.portfolioUrl}
              onChange={handleChange('portfolioUrl')}
              placeholder="https://github.com/username"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Resume Text
          </label>
          <textarea
            rows={6}
            value={form.resumeText}
            onChange={handleChange('resumeText')}
            placeholder="Paste your plain-text resume, experience, education, and projects..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
