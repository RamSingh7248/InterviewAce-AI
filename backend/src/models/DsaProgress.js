import mongoose from 'mongoose';

const dsaProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CodingProblem'
    },
    problemSlug: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    status: {
      type: String,
      enum: ['unsolved', 'attempted', 'solved'],
      default: 'unsolved',
      index: true
    },
    solvedAt: {
      type: Date,
      default: null
    },
    bookmarked: {
      type: Boolean,
      default: false,
      index: true
    },
    notes: {
      type: String,
      default: '',
      maxlength: 10000
    },
    lastLanguage: {
      type: String,
      enum: ['javascript', 'python', 'java', 'cpp'],
      default: 'javascript'
    },
    draftCode: {
      javascript: { type: String, default: '' },
      python: { type: String, default: '' },
      java: { type: String, default: '' },
      cpp: { type: String, default: '' }
    },
    lastSubmittedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

dsaProgressSchema.index({ userId: 1, problemSlug: 1 }, { unique: true });

const DsaProgress = mongoose.model('DsaProgress', dsaProgressSchema);

export default DsaProgress;
