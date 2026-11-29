import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { io as createSocketClient } from '../../client/node_modules/socket.io-client/build/esm/index.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { createServer } from '../server.js';
import { seedData } from '../utils/seed.js';

let httpServer;
let ioServer;
let baseUrl;
let socketUrl;

async function jsonFetch(path, options = {}) {
  const { headers = {}, ...rest } = options;
  const res = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

describe('HireHub – End-to-End REST API & Socket.IO Tests', () => {
  let candidateToken;
  let candidateRefreshToken;
  let recruiterToken;
  let adminToken;
  let createdJobId;
  let createdAppId;

  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await seedData({ reset: true });

    const created = createServer();
    httpServer = created.httpServer;
    ioServer = created.io;
    await new Promise((resolve) => {
      httpServer.listen(0, '127.0.0.1', resolve);
    });
    const addr = httpServer.address();
    socketUrl = `http://127.0.0.1:${addr.port}`;
    baseUrl = `${socketUrl}/api`;
  });

  after(async () => {
    if (ioServer) {
      await new Promise((resolve) => ioServer.close(resolve));
    } else if (httpServer) {
      httpServer.closeAllConnections?.();
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  });

  it('returns 200 on health check and 404 on unknown routes', async () => {
    const health = await jsonFetch('/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const missing = await jsonFetch('/nonexistent-endpoint');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);
  });

  it('registers, logs in, rotates JWT refresh tokens, and blocks public admin registration', async () => {
    const adminAttempt = await jsonFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Sneaky Admin',
        email: 'sneaky@hirehub.dev',
        password: 'Password123!',
        role: 'admin',
      }),
    });
    assert.equal(adminAttempt.status, 403);

    const reg = await jsonFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test Candidate',
        email: 'test.candidate@hirehub.dev',
        password: 'Password123!',
        role: 'candidate',
      }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.data.accessToken);
    assert.ok(reg.body.data.refreshToken);

    candidateToken = reg.body.data.accessToken;
    candidateRefreshToken = reg.body.data.refreshToken;

    // Refresh token rotation
    const refreshed = await jsonFetch('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: candidateRefreshToken }),
    });
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.body.data.accessToken);
    assert.notEqual(refreshed.body.data.refreshToken, candidateRefreshToken);

    // Old refresh token should now be rejected
    const reused = await jsonFetch('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: candidateRefreshToken }),
    });
    assert.equal(reused.status, 401);

    candidateToken = refreshed.body.data.accessToken;
    candidateRefreshToken = refreshed.body.data.refreshToken;

    const recruiterLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'recruiter@hirehub.dev',
        password: 'Password123!',
      }),
    });
    assert.equal(recruiterLogin.status, 200);
    recruiterToken = recruiterLogin.body.data.accessToken;

    const adminLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@hirehub.dev',
        password: 'Password123!',
      }),
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.accessToken;
  });

  it('enforces RBAC on job creation and candidate profile updates', async () => {
    // Candidate cannot create a job
    const forbidden = await jsonFetch('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${candidateToken}` },
      body: JSON.stringify({
        title: 'Unauthorized Job',
        company: 'FakeCo',
        location: 'Remote',
        type: 'remote',
        description: 'Should be rejected by RBAC middleware.',
      }),
    });
    assert.equal(forbidden.status, 403);

    // Recruiter can create a job
    const created = await jsonFetch('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiterToken}` },
      body: JSON.stringify({
        title: 'Socket.IO Systems Engineer',
        company: 'NovaStack Technologies',
        location: 'Remote',
        type: 'remote',
        experienceLevel: 'mid',
        salaryMin: 22000,
        salaryMax: 35000,
        skills: ['Node.js', 'Socket.IO', 'MongoDB'],
        description:
          'Design and maintain real-time notification services and REST APIs.',
      }),
    });
    assert.equal(created.status, 201);
    createdJobId = created.body.data.job._id;

    // Candidate updates profile & resume details
    const profileRes = await jsonFetch('/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${candidateToken}` },
      body: JSON.stringify({
        candidateProfile: {
          headline: 'MERN Engineer',
          skills: ['React', 'Node.js', 'MongoDB'],
          resumeText: 'Experienced MERN engineer with Socket.IO projects.',
          resumeLink: 'https://example.com/test-candidate-resume.pdf',
        },
      }),
    });
    assert.equal(profileRes.status, 200);
    assert.equal(
      profileRes.body.data.user.candidateProfile.resumeLink,
      'https://example.com/test-candidate-resume.pdf'
    );
  });

  it('supports search by title, location, type, and pagination', async () => {
    const searchRes = await jsonFetch(
      '/jobs?title=Socket.IO&location=Remote&type=remote&page=1&limit=5'
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.jobs.length, 1);
    assert.equal(searchRes.body.data.jobs[0]._id, createdJobId);
    assert.equal(searchRes.body.data.pagination.total, 1);
  });

  it('allows applying once and prevents duplicate application via unique index (409)', async () => {
    const firstApply = await jsonFetch('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${candidateToken}` },
      body: JSON.stringify({
        jobId: createdJobId,
        coverNote: 'Looking forward to joining NovaStack!',
      }),
    });
    assert.equal(firstApply.status, 201);
    createdAppId = firstApply.body.data.application._id;

    const duplicateApply = await jsonFetch('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${candidateToken}` },
      body: JSON.stringify({
        jobId: createdJobId,
        coverNote: 'Trying again',
      }),
    });
    assert.equal(duplicateApply.status, 409);
    assert.match(duplicateApply.body.message, /already applied/i);
  });

  it('delivers live Socket.IO notification to candidate when recruiter updates status', async () => {
    const socket = createSocketClient(socketUrl, {
      auth: { token: candidateToken },
      transports: ['websocket'],
    });

    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });

    const eventPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Timed out waiting for application:statusUpdated')),
        5000
      );
      socket.once('application:statusUpdated', (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });

    const statusUpdate = await jsonFetch(
      `/applications/${createdAppId}/status`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${recruiterToken}` },
        body: JSON.stringify({
          status: 'shortlisted',
          recruiterNotes: 'Great Socket.IO background!',
        }),
      }
    );
    assert.equal(statusUpdate.status, 200);
    assert.equal(statusUpdate.body.data.application.status, 'shortlisted');

    const socketPayload = await eventPromise;
    assert.equal(socketPayload.applicationId, createdAppId);
    assert.equal(socketPayload.status, 'shortlisted');

    socket.disconnect();

    // Verify notification persisted in MongoDB
    const notifRes = await jsonFetch('/notifications', {
      headers: { Authorization: `Bearer ${candidateToken}` },
    });
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.data.unreadCount >= 1);
  });

  it('returns recruiter dashboard aggregation and admin analytics', async () => {
    const recruiterDash = await jsonFetch('/applications/recruiter/dashboard', {
      headers: { Authorization: `Bearer ${recruiterToken}` },
    });
    assert.equal(recruiterDash.status, 200);
    assert.ok(recruiterDash.body.data.statusCounts.total >= 1);
    assert.ok(Array.isArray(recruiterDash.body.data.applicationsPerJob));

    const matchedJob = recruiterDash.body.data.applicationsPerJob.find(
      (j) => j.jobId === createdJobId
    );
    assert.ok(matchedJob);
    assert.equal(matchedJob.shortlistedCount, 1);

    // Non-admin blocked from admin analytics
    const nonAdmin = await jsonFetch('/admin/analytics', {
      headers: { Authorization: `Bearer ${recruiterToken}` },
    });
    assert.equal(nonAdmin.status, 403);

    const adminAnalytics = await jsonFetch('/admin/analytics', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminAnalytics.status, 200);
    assert.ok(adminAnalytics.body.data.usersByRole.length >= 3);
  });
});
