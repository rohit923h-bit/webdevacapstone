import mongoose from 'mongoose';

export const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'remote'];
export const JOB_STATUSES = ['open', 'closed'];
export const EXPERIENCE_LEVELS = ['entry', 'mid', 'senior', 'lead'];

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Job title must be at least 3 characters'],
      maxlength: [120, 'Job title cannot exceed 120 characters'],
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    type: {
      type: String,
      required: [true, 'Job type is required'],
      enum: {
        values: JOB_TYPES,
        message: `Job type must be one of: ${JOB_TYPES.join(', ')}`,
      },
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [20, 'Job description must be at least 20 characters'],
      maxlength: [5000, 'Job description cannot exceed 5000 characters'],
    },
    requirements: {
      type: [String],
      default: [],
      set: (items) =>
        Array.isArray(items)
          ? items.map((item) => String(item).trim()).filter(Boolean)
          : [],
    },
    skills: {
      type: [String],
      default: [],
      set: (items) =>
        Array.isArray(items)
          ? [...new Set(items.map((item) => String(item).trim()).filter(Boolean))]
          : [],
    },
    salaryMin: {
      type: Number,
      min: [0, 'Minimum salary cannot be negative'],
      default: 0,
    },
    salaryMax: {
      type: Number,
      min: [0, 'Maximum salary cannot be negative'],
      default: 0,
      validate: {
        validator(value) {
          if (!value || !this.salaryMin) return true;
          return value >= this.salaryMin;
        },
        message: 'Maximum salary must be greater than or equal to minimum salary',
      },
    },
    currency: {
      type: String,
      enum: ['USD', 'INR', 'EUR', 'GBP'],
      default: 'USD',
    },
    experienceLevel: {
      type: String,
      enum: EXPERIENCE_LEVELS,
      default: 'mid',
    },
    status: {
      type: String,
      enum: {
        values: JOB_STATUSES,
        message: `Job status must be one of: ${JOB_STATUSES.join(', ')}`,
      },
      default: 'open',
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recruiter reference is required'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

jobSchema.index({ recruiter: 1, createdAt: -1 });
jobSchema.index({ status: 1, type: 1, location: 1, createdAt: -1 });
jobSchema.index({ title: 'text', company: 'text', location: 'text', description: 'text' });

const Job = mongoose.model('Job', jobSchema);
export default Job;
