import mongoose from 'mongoose';

const sampleResultSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    expected: { type: String, default: '' },
    actual: { type: String, default: '' },
    passed: { type: Boolean, default: false },
    stderr: { type: String, default: '' }
  },
  { _id: false }
);

const dsaSubmissionSchema = new mongoose.Schema(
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
    problemTitle: {
      type: String,
      default: ''
    },
    difficulty: {
      type: String,
      default: 'Medium'
    },
    language: {
      type: String,
      required: true,
      trim: true
    },
    code: {
      type: String,
      required: true
    },
    verdict: {
      type: String,
      enum: [
        'Accepted',
        'Wrong Answer',
        'Time Limit Exceeded',
        'Compilation Error',
        'Runtime Error'
      ],
      required: true
    },
    testsPassed: {
      type: Number,
      default: 0
    },
    totalTests: {
      type: Number,
      default: 0
    },
    runtimeMs: {
      type: Number,
      default: 0
    },
    provider: {
      type: String,
      required: true
    },
    sampleResults: [sampleResultSchema]
  },
  {
    timestamps: true
  }
);

dsaSubmissionSchema.index({ userId: 1, problemSlug: 1, createdAt: -1 });

const DsaSubmission = mongoose.model('DsaSubmission', dsaSubmissionSchema);

export default DsaSubmission;
