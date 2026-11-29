import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import { connectDB, disconnectDB } from '../config/db.js';
import env from '../config/env.js';

export async function seedData({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      Notification.deleteMany({}),
      Application.deleteMany({}),
      Job.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const admin = await User.create({
    name: 'Aarav Mehta (Admin)',
    email: 'admin@hirehub.dev',
    password: 'Password123!',
    role: 'admin',
  });

  const recruiter1 = await User.create({
    name: 'Priya Sharma',
    email: 'recruiter@hirehub.dev',
    password: 'Password123!',
    role: 'recruiter',
    company: 'NovaStack Technologies',
  });

  const recruiter2 = await User.create({
    name: 'Liam Carter',
    email: 'liam@cloudpulse.io',
    password: 'Password123!',
    role: 'recruiter',
    company: 'CloudPulse Systems',
  });

  const candidate1 = await User.create({
    name: 'Rohan Verma',
    email: 'candidate@hirehub.dev',
    password: 'Password123!',
    role: 'candidate',
    candidateProfile: {
      headline: 'Full-Stack MERN Engineer | React & Node.js',
      bio: 'Built scalable SaaS dashboards, real-time Socket.IO apps, and REST APIs with MongoDB aggregation pipelines.',
      skills: ['React', 'Node.js', 'Express', 'MongoDB', 'Socket.IO', 'TypeScript'],
      experienceYears: 2,
      location: 'Bengaluru, India',
      phone: '+91-9876543210',
      resumeText:
        'Rohan Verma - MERN Stack Developer (2+ yrs). Built e-commerce & real-time job portal platforms using React, Express, MongoDB, JWT Auth, and Socket.IO.',
      resumeLink: 'https://example.com/resumes/rohan-verma.pdf',
      portfolioUrl: 'https://github.com/rohan-verma-dev',
    },
  });

  const candidate2 = await User.create({
    name: 'Maya Lin',
    email: 'maya@hirehub.dev',
    password: 'Password123!',
    role: 'candidate',
    candidateProfile: {
      headline: 'Backend & Distributed Systems Developer',
      bio: 'Passionate about API architecture, database indexing, and clean microservices.',
      skills: ['Node.js', 'MongoDB', 'Redis', 'Docker', 'GraphQL'],
      experienceYears: 4,
      location: 'Remote',
      resumeText:
        'Maya Lin - Senior Backend Engineer with 4 years building high-throughput Node.js & MongoDB services.',
      resumeLink: 'https://example.com/resumes/maya-lin.pdf',
    },
  });

  const jobs = await Job.create([
    {
      title: 'Full-Stack MERN Developer',
      company: 'NovaStack Technologies',
      location: 'Bengaluru, India',
      type: 'full-time',
      description:
        'Join our core product team to design and ship customer-facing React interfaces and robust Express/MongoDB APIs with real-time notifications.',
      requirements: [
        '2+ years with React, Node.js, Express, and MongoDB',
        'Experience with JWT authentication and REST API design',
        'Familiarity with Socket.IO or WebSockets',
      ],
      skills: ['React', 'Node.js', 'Express', 'MongoDB', 'Socket.IO'],
      salaryMin: 18000,
      salaryMax: 30000,
      currency: 'USD',
      experienceLevel: 'mid',
      status: 'open',
      recruiter: recruiter1._id,
    },
    {
      title: 'Frontend React Engineer',
      company: 'NovaStack Technologies',
      location: 'Remote',
      type: 'remote',
      description:
        'Build accessible, responsive UI components using React 18, Context API, and Tailwind CSS for our enterprise hiring suite.',
      requirements: [
        'Strong JavaScript (ES2022+) and React Hooks expertise',
        'Understanding of Fetch API, state management, and routing',
      ],
      skills: ['React', 'Tailwind CSS', 'JavaScript', 'React Router'],
      salaryMin: 15000,
      salaryMax: 24000,
      currency: 'USD',
      experienceLevel: 'entry',
      status: 'open',
      recruiter: recruiter1._id,
    },
    {
      title: 'Backend Node.js Architect',
      company: 'CloudPulse Systems',
      location: 'Hyderabad, India',
      type: 'full-time',
      description:
        'Lead backend architecture, optimize MongoDB aggregation pipelines and compound indexes, and mentor junior engineers.',
      requirements: [
        '4+ years designing Node.js and MongoDB systems',
        'Deep knowledge of database indexing and security best practices',
      ],
      skills: ['Node.js', 'MongoDB', 'Express', 'JWT', 'System Design'],
      salaryMin: 35000,
      salaryMax: 52000,
      currency: 'USD',
      experienceLevel: 'senior',
      status: 'open',
      recruiter: recruiter2._id,
    },
    {
      title: 'Software Engineering Intern (MERN)',
      company: 'NovaStack Technologies',
      location: 'Pune, India',
      type: 'internship',
      description:
        '6-month paid internship working directly with senior engineers on API integrations, Postman test suites, and React dashboards.',
      requirements: [
        'Solid fundamentals in HTML, CSS, JavaScript, and React',
        'Basic understanding of Express and MongoDB',
      ],
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
      salaryMin: 4000,
      salaryMax: 7000,
      currency: 'USD',
      experienceLevel: 'entry',
      status: 'open',
      recruiter: recruiter1._id,
    },
    {
      title: 'Contract API Performance Consultant',
      company: 'CloudPulse Systems',
      location: 'London, UK',
      type: 'contract',
      description:
        'Short-term 3-month engagement auditing REST endpoints, query plans, and real-time Socket.IO scaling.',
      requirements: [
        'Proven track record profiling MongoDB and Node.js production workloads',
      ],
      skills: ['MongoDB', 'Node.js', 'Socket.IO', 'Performance'],
      salaryMin: 45000,
      salaryMax: 60000,
      currency: 'GBP',
      experienceLevel: 'lead',
      status: 'open',
      recruiter: recruiter2._id,
    },
  ]);

  const app1 = await Application.create({
    job: jobs[0]._id,
    candidate: candidate1._id,
    recruiter: recruiter1._id,
    status: 'shortlisted',
    coverNote: 'Excited to bring my MERN & Socket.IO experience to NovaStack!',
    resumeText: candidate1.candidateProfile.resumeText,
    resumeLink: candidate1.candidateProfile.resumeLink,
    recruiterNotes: 'Strong MERN portfolio. Schedule technical round.',
    statusHistory: [
      { status: 'applied', changedBy: candidate1._id, note: 'Application submitted' },
      { status: 'shortlisted', changedBy: recruiter1._id, note: 'Shortlisted for interview' },
    ],
  });

  const app2 = await Application.create({
    job: jobs[2]._id,
    candidate: candidate1._id,
    recruiter: recruiter2._id,
    status: 'applied',
    coverNote: 'Interested in scaling MongoDB aggregation pipelines at CloudPulse.',
    resumeText: candidate1.candidateProfile.resumeText,
    resumeLink: candidate1.candidateProfile.resumeLink,
    statusHistory: [
      { status: 'applied', changedBy: candidate1._id, note: 'Application submitted' },
    ],
  });

  const app3 = await Application.create({
    job: jobs[0]._id,
    candidate: candidate2._id,
    recruiter: recruiter1._id,
    status: 'hired',
    coverNote: '4 years of Node.js and MongoDB engineering.',
    resumeText: candidate2.candidateProfile.resumeText,
    resumeLink: candidate2.candidateProfile.resumeLink,
    recruiterNotes: 'Offer accepted!',
    statusHistory: [
      { status: 'applied', changedBy: candidate2._id, note: 'Application submitted' },
      { status: 'shortlisted', changedBy: recruiter1._id, note: 'Passed screening' },
      { status: 'hired', changedBy: recruiter1._id, note: 'Offer extended and accepted' },
    ],
  });

  await Notification.create([
    {
      recipient: candidate1._id,
      actor: recruiter1._id,
      type: 'status_change',
      title: 'Application Shortlisted',
      message: `Your application for "${jobs[0].title}" at ${jobs[0].company} is now shortlisted.`,
      job: jobs[0]._id,
      application: app1._id,
      status: 'shortlisted',
      isRead: false,
    },
    {
      recipient: candidate2._id,
      actor: recruiter1._id,
      type: 'status_change',
      title: 'Application Hired',
      message: `Your application for "${jobs[0].title}" at ${jobs[0].company} is now hired.`,
      job: jobs[0]._id,
      application: app3._id,
      status: 'hired',
      isRead: false,
    },
    {
      recipient: recruiter2._id,
      actor: candidate1._id,
      type: 'new_application',
      title: 'New Job Application',
      message: `${candidate1.name} applied for ${jobs[2].title} at ${jobs[2].company}.`,
      job: jobs[2]._id,
      application: app2._id,
      status: 'applied',
      isRead: false,
    },
  ]);

  console.log('[Seed] Seeded users, jobs, applications, and notifications.');
  return { admin, recruiter1, recruiter2, candidate1, candidate2, jobs };
}

export async function seedDatabaseIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await seedData({ reset: false });
  }
}

// Run standalone via `npm run seed`
const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('seed.js');

if (isDirectRun && env.nodeEnv !== 'test') {
  (async () => {
    try {
      await connectDB();
      await seedData({ reset: true });
    } catch (err) {
      console.error('[Seed] Error:', err);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
    }
  })();
}
