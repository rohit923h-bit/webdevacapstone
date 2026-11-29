import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const urlValidator = {
  validator(value) {
    if (!value) return true;
    return /^https?:\/\/.+/i.test(value);
  },
  message: 'URL must start with http:// or https://',
};

const candidateProfileSchema = new mongoose.Schema(
  {
    headline: {
      type: String,
      trim: true,
      maxlength: [140, 'Headline cannot exceed 140 characters'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1500, 'Bio cannot exceed 1500 characters'],
      default: '',
    },
    skills: {
      type: [String],
      default: [],
      set: (skills) =>
        Array.isArray(skills)
          ? [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))]
          : [],
    },
    experienceYears: {
      type: Number,
      min: [0, 'Experience cannot be negative'],
      max: [60, 'Experience cannot exceed 60 years'],
      default: 0,
    },
    location: {
      type: String,
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone cannot exceed 30 characters'],
      default: '',
    },
    resumeText: {
      type: String,
      trim: true,
      maxlength: [10000, 'Resume text cannot exceed 10000 characters'],
      default: '',
    },
    resumeLink: {
      type: String,
      trim: true,
      validate: urlValidator,
      default: '',
    },
    portfolioUrl: {
      type: String,
      trim: true,
      validate: urlValidator,
      default: '',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['candidate', 'recruiter', 'admin'],
        message: 'Role must be candidate, recruiter, or admin',
      },
      default: 'candidate',
    },
    company: {
      type: String,
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    candidateProfile: {
      type: candidateProfileSchema,
      default: () => ({}),
    },
    refreshTokens: {
      type: [String],
      select: false,
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, createdAt: -1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
