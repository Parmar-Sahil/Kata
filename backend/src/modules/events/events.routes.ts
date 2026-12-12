import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validateBody, validateQuery } from '../../middleware/validate';
import * as bookingsController from '../bookings/bookings.controller';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import * as eventsController from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.schemas';

export const eventsRouter = Router();

// Every events endpoint requires a logged-in user.
eventsRouter.use(authenticate);

eventsRouter.get('/', eventsController.listUpcoming);
// Registered before any '/:id' route so "search" is never mistaken for an id.
eventsRouter.get('/search', validateQuery(searchEventsSchema), eventsController.search);
eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), eventsController.create);
eventsRouter.put('/:id', requireAdmin, validateBody(updateEventSchema), eventsController.update);
eventsRouter.delete('/:id', requireAdmin, eventsController.remove);
eventsRouter.post(
  '/:id/add-seats',
  requireAdmin,
  validateBody(addSeatsSchema),
  eventsController.addSeats,
);

eventsRouter.post('/:id/book', validateBody(bookTicketsSchema), bookingsController.book);
