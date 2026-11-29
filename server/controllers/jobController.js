import mongoose from 'mongoose';
import Job, { JOB_TYPES } from '../models/Job.js';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getJobs = asyncHandler(async (req, res) => {
  const {
    title,
    search,
    location,
    type,
    experienceLevel,
    status = 'open',
    sort = 'newest',
    page = 1,
    limit = 10,
  } = req.query;

  const filter = {};

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (title && title.trim()) {
    filter.title = { $regex: escapeRegex(title.trim()), $options: 'i' };
  }

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: rx }, { company: rx }, { skills: rx }];
  }

  if (location && location.trim()) {
    filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
  }

  if (type && type.trim() && type !== 'all') {
    const types = type
      .split(',')
      .map((t) => t.trim())
      .filter((t) => JOB_TYPES.includes(t));
    if (types.length > 0) {
      filter.type = { $in: types };
    }
  }

  if (experienceLevel && experienceLevel !== 'all') {
    filter.experienceLevel = experienceLevel;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    salary_desc: { salaryMax: -1, createdAt: -1 },
    salary_asc: { salaryMin: 1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (parsedPage - 1) * parsedLimit;

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('recruiter', 'name company email')
      .sort(sortOrder)
      .skip(skip)
      .limit(parsedLimit),
    Job.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / parsedLimit));

  res.status(200).json({
    success: true,
    data: {
      jobs,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages,
        hasNextPage: parsedPage < totalPages,
        hasPrevPage: parsedPage > 1,
      },
    },
  });
});

export const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate(
    'recruiter',
    'name company email'
  );

  if (!job) {
    throw new AppError('Job not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: { job },
  });
});

export const getMyJobs = asyncHandler(async (req, res) => {
  const recruiterObjectId = new mongoose.Types.ObjectId(req.user._id);

  const jobs = await Job.aggregate([
    { $match: { recruiter: recruiterObjectId } },
    {
      $lookup: {
        from: 'applications',
        localField: '_id',
        foreignField: 'job',
        as: 'applications',
      },
    },
    {
      $addFields: {
        applicationCount: { $size: '$applications' },
      },
    },
    { $project: { applications: 0, __v: 0 } },
    { $sort: { createdAt: -1 } },
  ]);

  res.status(200).json({
    success: true,
    data: { jobs },
  });
});

export const createJob = asyncHandler(async (req, res) => {
  const {
    title,
    company,
    location,
    type,
    description,
    requirements,
    skills,
    salaryMin,
    salaryMax,
    currency,
    experienceLevel,
    status,
  } = req.body;

  const job = await Job.create({
    title,
    company: company || req.user.company,
    location,
    type,
    description,
    requirements,
    skills,
    salaryMin,
    salaryMax,
    currency,
    experienceLevel,
    status: status || 'open',
    recruiter: req.user._id,
  });

  await job.populate('recruiter', 'name company email');

  res.status(201).json({
    success: true,
    message: 'Job posted successfully.',
    data: { job },
  });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);

  if (!job) {
    throw new AppError('Job not found.', 404);
  }

  const isOwner = job.recruiter.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to update this job.', 403);
  }

  const updatableFields = [
    'title',
    'company',
    'location',
    'type',
    'description',
    'requirements',
    'skills',
    'salaryMin',
    'salaryMax',
    'currency',
    'experienceLevel',
    'status',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  }

  await job.save();
  await job.populate('recruiter', 'name company email');

  res.status(200).json({
    success: true,
    message: 'Job updated successfully.',
    data: { job },
  });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);

  if (!job) {
    throw new AppError('Job not found.', 404);
  }

  const isOwner = job.recruiter.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to delete this job.', 403);
  }

  await Promise.all([
    Application.deleteMany({ job: job._id }),
    Notification.deleteMany({ job: job._id }),
    job.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Job and associated applications deleted successfully.',
  });
});
