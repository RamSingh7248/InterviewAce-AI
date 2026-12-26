import express from 'express';
import authenticate from '../middleware/authenticate.js';
import { listMyTickets, createTicket, deleteTicket } from '../controllers/support.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/tickets', listMyTickets);
router.post('/tickets', createTicket);
router.delete('/tickets/:id', deleteTicket);

export default router;
