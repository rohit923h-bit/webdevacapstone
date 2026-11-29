import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';
import Job from '../models/Job.js';
import Notification from '../models/Notification.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { emitUserNotification } from '../sockets/socketHandler.js';

export const applyToJob = asyncHandler(async (req, res) => {
  const { jobId, coverNote = '', resumeText, resumeLink } = req.body;

  if (!jobId || !mongoose.Types.ObjectId.isValid(jobId)) {
    throw new AppError('A valid jobId is required.', 400);
  }

  const job = await Job.findById(jobId);
  if (!job) {
    throw new AppError('Job not found.', 404);
  }
  if (job.status !== 'open') {
    throw new AppError('This job is closed and no longer accepting applications.', 400);
  }

  const finalResumeText =
    typeof resumeText === 'string' && resumeText.trim()
      ? resumeText.trim()
      : req.user.candidateProfile?.resumeText || '';
  const finalResumeLink =
    typeof resumeLink === 'string' && resumeLink.trim()
      ? resumeLink.trim()
      : req.user.candidateProfile?.resumeLink || '';

  const application = await Application.create({
    job: job._id,
    candidate: req.user._id,
    recruiter: job.recruiter,
    status: 'applied',
    coverNote,
    resumeText: finalResumeText,
    resumeLink: finalResumeLink,
    statusHistory: [
      {
        status: 'applied',
        changedBy: req.user._id,
        note: 'Application submitted',
      },
    ],
  });

  await application.populate([
    { path: 'job', select: 'title company location type status' },
    { path: 'candidate', select: 'name email candidateProfile' },
  ]);

  // Notify the recruiter of the new application
  const notification = await Notification.create({
    recipient: job.recruiter,
    actor: req.user._id,
    type: 'new_application',
    title: 'New Job Application',
    message: `${req.user.name} applied for ${job.title} at ${job.company}.`,
    job: job._id,
    application: application._id,
    status: 'applied',
  });

  const io = req.app.get('io');
  emitUserNotification(io, job.recruiter, 'notification:new', { notification });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    data: { application },
  });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const filter = { candidate: req.user._id };

  if (status && status !== 'all') {
    if (!APPLICATION_STATUSES.includes(status)) {
      throw new AppError('Invalid status filter.', 400);
    }
    filter.status = status;
  }

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (parsedPage - 1) * parsedLimit;

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('job', 'title company location type status salaryMin salaryMax currency')
      .populate('recruiter', 'name company email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit),
    Application.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      applications,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    },
  });
});

export const getJobApplications = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const { status, page = 1, limit = 20 } = req.query;

  const job = await Job.findById(jobId);
  if (!job) {
    throw new AppError('Job not found.', 404);
  }

  const isOwner = job.recruiter.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to view these applications.', 403);
  }

  const filter = { job: job._id };
  if (status && status !== 'all') {
    if (!APPLICATION_STATUSES.includes(status)) {
      throw new AppError('Invalid status filter.', 400);
    }
    filter.status = status;
  }

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('candidate', 'name email candidateProfile')
      .populate('job', 'title company location type status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit),
    Application.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      job,
      applications,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    },
  });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, recruiterNotes, note } = req.body;

  if (!status || !APPLICATION_STATUSES.includes(status)) {
    throw new AppError(
      `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
      400
    );
  }

  const application = await Application.findById(req.params.id).populate(
    'job',
    'title company location'
  );

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const isOwner = application.recruiter.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError(
      'You do not have permission to update this application.',
      403
    );
  }

  application.status = status;
  if (typeof recruiterNotes === 'string') {
    application.recruiterNotes = recruiterNotes.trim();
  }
  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: typeof note === 'string' && note.trim() ? note.trim() : `Status changed to ${status}`,
  });

  await application.save();
  await application.populate('candidate', 'name email candidateProfile');

  // Persist notification and emit real-time update to candidate via Socket.IO
  const jobTitle = application.job?.title || 'a job';
  const companyName = application.job?.company || 'the company';

  const notification = await Notification.create({
    recipient: application.candidate._id,
    actor: req.user._id,
    type: 'status_change',
    title: `Application ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message: `Your application for "${jobTitle}" at ${companyName} is now ${status}.`,
    job: application.job?._id,
    application: application._id,
    status,
  });

  const io = req.app.get('io');
  const candidateId = application.candidate._id;

  emitUserNotification(io, candidateId, 'application:statusUpdated', {
    applicationId: application._id,
    jobId: application.job?._id,
    jobTitle,
    company: companyName,
    status,
    recruiterNotes: application.recruiterNotes,
    updatedAt: application.updatedAt,
    notification,
  });
  emitUserNotification(io, candidateId, 'notification:new', { notification });

  res.status(200).json({
    success: true,
    message: `Application status updated to ${status}.`,
    data: { application, notification },
  });
});

export const getRecruiterDashboard = asyncHandler(async (req, res) => {
  const recruiterObjectId = new mongoose.Types.ObjectId(req.user._id);

  // Aggregation 1: overall status counts across recruiter's applications
  const statusAgg = await Application.aggregate([
    { $match: { recruiter: recruiterObjectId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  const statusCounts = {
    applied: 0,
    shortlisted: 0,
    rejected: 0,
    hired: 0,
    total: 0,
  };

  for (const row of statusAgg) {
    if (Object.hasOwn(statusCounts, row._id)) {
      statusCounts[row._id] = row.count;
      statusCounts.total += row.count;
    }
  }

  // Aggregation 2: applications per job with per-status breakdown
  const applicationsPerJob = await Job.aggregate([
    { $match: { recruiter: recruiterObjectId } },
    {
      $lookup: {
        from: 'applications',
        localField: '_id',
        foreignField: 'job',
        as: 'apps',
      },
    },
    {
      $project: {
        jobId: '$_id',
        title: 1,
        company: 1,
        location: 1,
        type: 1,
        status: 1,
        createdAt: 1,
        totalApplications: { $size: '$apps' },
        appliedCount: {
          $size: {
            $filter: {
              input: '$apps',
              as: 'a',
              cond: { $eq: ['$$a.status', 'applied'] },
            },
          },
        },
        shortlistedCount: {
          $size: {
            $filter: {
              input: '$apps',
              as: 'a',
              cond: { $eq: ['$$a.status', 'shortlisted'] },
            },
          },
        },
        rejectedCount: {
          $size: {
            $filter: {
              input: '$apps',
              as: 'a',
              cond: { $eq: ['$$a.status', 'rejected'] },
            },
          },
        },
        hiredCount: {
          $size: {
            $filter: {
              input: '$apps',
              as: 'a',
              cond: { $eq: ['$$a.status', 'hired'] },
            },
          },
        },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);

  const recentApplications = await Application.find({
    recruiter: recruiterObjectId,
  })
    .populate('job', 'title company')
    .populate('candidate', 'name email candidateProfile.headline')
    .sort({ createdAt: -1 })
    .limit(5);

  const totalJobs = applicationsPerJob.length;
  const openJobs = applicationsPerJob.filter((j) => j.status === 'open').length;

  res.status(200).json({
    success: true,
    data: {
      summary: {
        totalJobs,
        openJobs,
        closedJobs: totalJobs - openJobs,
        totalApplications: statusCounts.total,
      },
      statusCounts,
      applicationsPerJob,
      recentApplications,
    },
  });
});
