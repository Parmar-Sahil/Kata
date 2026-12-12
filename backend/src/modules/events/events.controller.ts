import type { Request, Response } from 'express';
import * as eventsService from './events.service';

export async function create(req: Request, res: Response): Promise<void> {
  const event = await eventsService.createEvent(req.body);
  res.status(201).json({ event });
}
