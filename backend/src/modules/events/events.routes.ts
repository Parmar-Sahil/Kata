import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { validateBody } from '../../middleware/validate';
import * as eventsController from './events.controller';
import { createEventSchema } from './events.schemas';

export const eventsRouter = Router();

// Every events endpoint requires a logged-in user.
eventsRouter.use(authenticate);

eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), eventsController.create);
