import mongoose from 'mongoose';

export const APPLICATION_STATUSES = ['applied', 'shortlisted', 'rejected', 'hired'];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job reference is required'],
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Candidate reference is required'],
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recruiter reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
      },
      default: 'applied',
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: [2000, 'Cover note cannot exceed 2000 characters'],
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
      default: '',
      validate: {
        validator(value) {
          if (!value) return true;
          return /^https?:\/\/.+/i.test(value);
        },
        message: 'Resume link must start with http:// or https://',
      },
    },
    recruiterNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Recruiter notes cannot exceed 1000 characters'],
      default: '',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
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

applicationSchema.pre('validate', function ensureResumePresent(next) {
  if (!this.resumeText?.trim() && !this.resumeLink?.trim()) {
    this.invalidate(
      'resumeText',
      'Please provide either resume text or a resume link'
    );
  }
  next();
});

// Enforces one application per candidate per job at the database level
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });
applicationSchema.index({ candidate: 1, createdAt: -1 });
applicationSchema.index({ recruiter: 1, status: 1, createdAt: -1 });

const Application = mongoose.model('Application', applicationSchema);
export default Application;
