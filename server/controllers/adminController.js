import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getPlatformAnalytics = asyncHandler(async (_req, res) => {
  const [usersByRole, jobsByType, jobsByStatus, applicationsByStatus, topJobs] =
    await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Job.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
      Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        { $group: { _id: '$job', applicationCount: { $sum: 1 } } },
        { $sort: { applicationCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'jobs',
            localField: '_id',
            foreignField: '_id',
            as: 'job',
          },
        },
        { $unwind: '$job' },
        {
          $project: {
            _id: 0,
            jobId: '$job._id',
            title: '$job.title',
            company: '$job.company',
            type: '$job.type',
            status: '$job.status',
            applicationCount: 1,
          },
        },
      ]),
    ]);

  res.status(200).json({
    success: true,
    data: {
      usersByRole,
      jobsByType,
      jobsByStatus,
      applicationsByStatus,
      topJobs,
    },
  });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const { role, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (role && role !== 'all') {
    filter.role = role;
  }

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    },
  });
});

export const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (user._id.equals(req.user._id)) {
    throw new AppError('You cannot deactivate your own admin account.', 400);
  }

  user.isActive =
    typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { user },
  });
});

export const getAllJobsAdmin = asyncHandler(async (req, res) => {
  const jobs = await Job.aggregate([
    {
      $lookup: {
        from: 'users',
        localField: 'recruiter',
        foreignField: '_id',
        as: 'recruiterDoc',
      },
    },
    { $unwind: { path: '$recruiterDoc', preserveNullAndEmptyArrays: true } },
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
        title: 1,
        company: 1,
        location: 1,
        type: 1,
        status: 1,
        createdAt: 1,
        applicationCount: { $size: '$apps' },
        recruiter: {
          _id: '$recruiterDoc._id',
          name: '$recruiterDoc.name',
          email: '$recruiterDoc.email',
        },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);

  res.status(200).json({
    success: true,
    data: { jobs },
  });
});
