import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getMyProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const { name, company, candidateProfile } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (typeof name === 'string' && name.trim()) {
    user.name = name.trim();
  }

  if (user.role === 'recruiter' && typeof company === 'string') {
    user.company = company.trim();
  }

  if (candidateProfile && typeof candidateProfile === 'object') {
    const allowedProfileFields = [
      'headline',
      'bio',
      'skills',
      'experienceYears',
      'location',
      'phone',
      'resumeText',
      'resumeLink',
      'portfolioUrl',
    ];

    for (const field of allowedProfileFields) {
      if (candidateProfile[field] !== undefined) {
        user.candidateProfile[field] = candidateProfile[field];
      }
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

export const getCandidateProfileById = asyncHandler(async (req, res) => {
  const candidate = await User.findOne({
    _id: req.params.id,
    role: 'candidate',
  }).select('name email role candidateProfile createdAt');

  if (!candidate) {
    throw new AppError('Candidate profile not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: { candidate },
  });
});
