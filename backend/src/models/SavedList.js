import mongoose from 'mongoose';

const savedListItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['dsa', 'sql', 'aptitude', 'prep_hub', 'custom'],
      default: 'custom'
    },
    refId: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140
    },
    url: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ''
    },
    note: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ''
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const savedListSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ''
    },
    items: {
      type: [savedListItemSchema],
      default: []
    }
  },
  { timestamps: true }
);

savedListSchema.index({ userId: 1, updatedAt: -1 });

const SavedList = mongoose.model('SavedList', savedListSchema);

export default SavedList;
