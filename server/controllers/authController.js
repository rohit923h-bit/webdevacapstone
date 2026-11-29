import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokenUtils.js';

const MAX_ACTIVE_REFRESH_TOKENS = 5;

async function issueTokenPair(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  const tokens = Array.isArray(user.refreshTokens) ? user.refreshTokens : [];
  tokens.push(tokenHash);
  user.refreshTokens = tokens.slice(-MAX_ACTIVE_REFRESH_TOKENS);
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'candidate', company = '' } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }

  if (role === 'admin') {
    throw new AppError(
      'Admin accounts cannot be created through public registration.',
      403
    );
  }

  if (!['candidate', 'recruiter'].includes(role)) {
    throw new AppError('Role must be either candidate or recruiter.', 400);
  }

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    company: role === 'recruiter' ? company : '',
  });

  const { accessToken, refreshToken } = await issueTokenPair(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+password +refreshTokens'
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an admin.', 403);
  }

  const { accessToken, refreshToken } = await issueTokenPair(user);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError('Refresh token is required.', 400);
  }

  const decoded = verifyRefreshToken(refreshToken);
  if (decoded.type !== 'refresh') {
    throw new AppError('Invalid refresh token.', 401);
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || !user.isActive) {
    throw new AppError('User not found or inactive.', 401);
  }

  const incomingHash = hashToken(refreshToken);
  if (!user.refreshTokens.includes(incomingHash)) {
    throw new AppError('Refresh token has been revoked or rotated.', 401);
  }

  // Rotate refresh token: remove used token before issuing the new pair
  user.refreshTokens = user.refreshTokens.filter((t) => t !== incomingHash);
  const tokens = await issueTokenPair(user);

  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully.',
    data: {
      user: user.toJSON(),
      ...tokens,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};

  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      const user = await User.findById(decoded.sub).select('+refreshTokens');
      if (user) {
        const incomingHash = hashToken(refreshToken);
        user.refreshTokens = user.refreshTokens.filter((t) => t !== incomingHash);
        await user.save({ validateBeforeSave: false });
      }
    } catch {
      // Ignore expired/invalid refresh token on logout so client logout always succeeds
    }
  } else if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { $set: { refreshTokens: [] } });
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
