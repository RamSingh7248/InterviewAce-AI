import mongoose from 'mongoose';

const contentReportSchema = new mongoose.Schema(
  {
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    targetType: {
      type: String,
      enum: ['post', 'comment'],
      required: true
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    reason: {
      type: String,
      enum: ['spam', 'harassment', 'inappropriate', 'misinformation', 'other'],
      required: true
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    status: {
      type: String,
      enum: ['open', 'reviewed', 'dismissed', 'action_taken'],
      default: 'open'
    }
  },
  { timestamps: true }
);

contentReportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 }, { unique: true });

const ContentReport = mongoose.model('ContentReport', contentReportSchema);

export default ContentReport;
