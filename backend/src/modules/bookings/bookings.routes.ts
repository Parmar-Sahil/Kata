import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as bookingsController from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', bookingsController.listMine);
bookingsRouter.post('/:id/cancel', bookingsController.cancel);
