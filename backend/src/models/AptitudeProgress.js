import mongoose from 'mongoose';

const aptitudeProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    questionSlug: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    section: {
      type: String,
      enum: ['quantitative', 'logical', 'verbal'],
      required: true,
      index: true
    },
    topic: {
      type: String,
      required: true,
      trim: true
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0
    },
    correctAttempts: {
      type: Number,
      default: 0,
      min: 0
    },
    isSolved: {
      type: Boolean,
      default: false,
      index: true
    },
    lastSelectedIndex: {
      type: Number,
      default: null,
      min: 0,
      max: 3
    },
    lastIsCorrect: {
      type: Boolean,
      default: null
    },
    lastTimeSpentSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    totalTimeSpentSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    bookmarked: {
      type: Boolean,
      default: false
    },
    lastAttemptedAt: {
      type: Date,
      default: null
    },
    solvedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

aptitudeProgressSchema.index({ userId: 1, questionSlug: 1 }, { unique: true });

const AptitudeProgress = mongoose.model('AptitudeProgress', aptitudeProgressSchema);

export default AptitudeProgress;
