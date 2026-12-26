import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 120
    },
    category: {
      type: String,
      enum: [
        'Technical Bug',
        'Account & Auth',
        'DSA / SQL Runner',
        'AI Mock Interview',
        'Feature Request',
        'General'
      ],
      default: 'General'
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium'
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 15,
      maxlength: 3000
    },
    status: {
      type: String,
      enum: ['open', 'in_review', 'resolved'],
      default: 'open'
    }
  },
  { timestamps: true }
);

supportTicketSchema.index({ userId: 1, createdAt: -1 });

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);

export default SupportTicket;
