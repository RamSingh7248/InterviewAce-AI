import mongoose from 'mongoose';

const blogProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    isRead: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    },
    bookmarked: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

blogProgressSchema.index({ userId: 1, slug: 1 }, { unique: true });

const BlogProgress = mongoose.model('BlogProgress', blogProgressSchema);

export default BlogProgress;
