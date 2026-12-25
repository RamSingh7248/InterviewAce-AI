import mongoose from 'mongoose';

const communityCommentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommunityPost',
      required: true,
      index: true
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    parentCommentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommunityComment',
      default: null,
      index: true
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000
    },
    upvotes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: []
    },
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0
    },
    moderationStatus: {
      type: String,
      enum: ['visible', 'flagged', 'removed'],
      default: 'visible',
      index: true
    },
    reportCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

communityCommentSchema.index({ postId: 1, moderationStatus: 1, createdAt: 1 });

const CommunityComment = mongoose.model('CommunityComment', communityCommentSchema);

export default CommunityComment;
