import mongoose from 'mongoose';

const completedTopicSchema = new mongoose.Schema(
  {
    topicId: { type: String, required: true },
    categoryId: { type: String, required: true },
    completedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const prepHubProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    completedTopics: {
      type: [completedTopicSchema],
      default: []
    },
    lastVisited: {
      categoryId: { type: String, default: '' },
      topicId: { type: String, default: '' },
      updatedAt: { type: Date, default: null }
    }
  },
  { timestamps: true }
);

const PrepHubProgress = mongoose.model('PrepHubProgress', prepHubProgressSchema);

export default PrepHubProgress;
