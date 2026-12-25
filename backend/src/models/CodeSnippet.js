import mongoose from 'mongoose';

const codeSnippetSchema = new mongoose.Schema(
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
      maxlength: 120
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'java', 'cpp'],
      default: 'javascript'
    },
    code: {
      type: String,
      default: '',
      maxlength: 30000
    },
    stdin: {
      type: String,
      default: '',
      maxlength: 4000
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ''
    },
    tags: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

codeSnippetSchema.index({ userId: 1, updatedAt: -1 });

const CodeSnippet = mongoose.model('CodeSnippet', codeSnippetSchema);

export default CodeSnippet;
