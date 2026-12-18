import mongoose from 'mongoose';

const savedSqlQuerySchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 120, required: true },
    sql: { type: String, maxlength: 8000, required: true },
    savedAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const sqlProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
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
    draftSql: {
      type: String,
      default: '',
      maxlength: 8000
    },
    savedQueries: {
      type: [savedSqlQuerySchema],
      default: []
    },
    lastCheckedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

sqlProgressSchema.index({ userId: 1, problemSlug: 1 }, { unique: true });

const SqlProgress = mongoose.model('SqlProgress', sqlProgressSchema);

export default SqlProgress;
