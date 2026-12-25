import mongoose from 'mongoose';

const communityPostSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['discussion', 'interview_experience', 'success_story'],
      default: 'discussion',
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 140
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 8000
    },
    company: { type: String, trim: true, maxlength: 80, default: '' },
    role: { type: String, trim: true, maxlength: 80, default: '' },
    difficulty: {
      type: String,
      enum: ['', 'Easy', 'Medium', 'Hard'],
      default: ''
    },
    outcome: {
      type: String,
      enum: ['', 'Offer', 'Rejected', 'Pending', 'Withdrew'],
      default: ''
    },
    roundsCount: {
      type: Number,
      min: 1,
      max: 12,
      default: null
    },
    tags: {
      type: [String],
      default: []
    },
    upvotes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: []
    },
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    commentCount: {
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

communityPostSchema.index({ moderationStatus: 1, type: 1, createdAt: -1 });
communityPostSchema.index({ moderationStatus: 1, upvoteCount: -1, createdAt: -1 });

const CommunityPost = mongoose.model('CommunityPost', communityPostSchema);

export default CommunityPost;
