import mongoose from 'mongoose';

const attemptAnswerSchema = new mongoose.Schema(
  {
    questionSlug: { type: String, required: true, trim: true },
    selectedIndex: { type: Number, default: null, min: 0, max: 3 },
    isCorrect: { type: Boolean, default: false },
    timeSpentSeconds: { type: Number, default: 0, min: 0 }
  },
  { _id: false }
);

const aptitudeAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    section: {
      type: String,
      enum: ['quantitative', 'logical', 'verbal'],
      required: true,
      index: true
    },
    topicFilter: {
      type: String,
      default: 'All',
      trim: true
    },
    difficultyFilter: {
      type: String,
      default: 'All',
      trim: true
    },
    questionSlugs: {
      type: [String],
      required: true
    },
    answers: {
      type: [attemptAnswerSchema],
      default: []
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
      index: true
    },
    durationSeconds: {
      type: Number,
      required: true,
      min: 60
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    submittedAt: {
      type: Date,
      default: null
    },
    elapsedSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1
    },
    answeredCount: {
      type: Number,
      default: 0,
      min: 0
    },
    correctCount: {
      type: Number,
      default: 0,
      min: 0
    },
    incorrectCount: {
      type: Number,
      default: 0,
      min: 0
    },
    unansweredCount: {
      type: Number,
      default: 0,
      min: 0
    },
    score: {
      type: Number,
      default: 0,
      min: 0
    },
    accuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    autoSubmitted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

aptitudeAttemptSchema.index({ userId: 1, section: 1, createdAt: -1 });

const AptitudeAttempt = mongoose.model('AptitudeAttempt', aptitudeAttemptSchema);

export default AptitudeAttempt;
