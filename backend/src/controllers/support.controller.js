import mongoose from 'mongoose';
import SupportTicket from '../models/SupportTicket.js';

const VALID_CATEGORIES = new Set([
  'Technical Bug',
  'Account & Auth',
  'DSA / SQL Runner',
  'AI Mock Interview',
  'Feature Request',
  'General'
]);
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);

const serializeTicket = (t) => ({
  id: String(t._id),
  subject: t.subject,
  category: t.category,
  priority: t.priority,
  message: t.message,
  status: t.status,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt
});

/**
 * GET /api/support/tickets
 */
export const listMyTickets = async (req, res, next) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return res.status(200).json({
      status: 'success',
      data: { tickets: tickets.map(serializeTicket) }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/support/tickets
 */
export const createTicket = async (req, res, next) => {
  try {
    const { subject = '', category = 'General', priority = 'Medium', message = '' } = req.body || {};
    const cleanSubject = String(subject || '').trim();
    const cleanMessage = String(message || '').trim();

    if (cleanSubject.length < 4 || cleanSubject.length > 120) {
      return res.status(400).json({
        status: 'error',
        message: 'Subject must be between 4 and 120 characters.'
      });
    }
    if (cleanMessage.length < 15 || cleanMessage.length > 3000) {
      return res.status(400).json({
        status: 'error',
        message: 'Message must be between 15 and 3,000 characters.'
      });
    }

    const ticket = await SupportTicket.create({
      userId: req.user._id,
      subject: cleanSubject,
      category: VALID_CATEGORIES.has(category) ? category : 'General',
      priority: VALID_PRIORITIES.has(priority) ? priority : 'Medium',
      message: cleanMessage,
      status: 'open'
    });

    return res.status(201).json({
      status: 'success',
      data: { ticket: serializeTicket(ticket) }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/support/tickets/:id
 */
export const deleteTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid ticket ID.' });
    }
    const deleted = await SupportTicket.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ status: 'error', message: 'Support ticket not found.' });
    }
    return res.status(200).json({
      status: 'success',
      message: 'Support ticket withdrawn.'
    });
  } catch (error) {
    next(error);
  }
};
