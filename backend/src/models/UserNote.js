import mongoose from 'mongoose';

const userNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 15000
    },
    category: {
      type: String,
      enum: ['General', 'DSA', 'SQL', 'System Design', 'Core CS', 'Aptitude', 'Interview'],
      default: 'General'
    },
    tags: {
      type: [String],
      default: []
    },
    pinned: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

userNoteSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });

const UserNote = mongoose.model('UserNote', userNoteSchema);

export default UserNote;
