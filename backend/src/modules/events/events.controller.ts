import type { Request, Response } from 'express';
import * as eventsService from './events.service';

export async function create(req: Request, res: Response): Promise<void> {
  const event = await eventsService.createEvent(req.body);
  res.status(201).json({ event });
}

export async function listUpcoming(_req: Request, res: Response): Promise<void> {
  const events = await eventsService.searchUpcomingEvents();
  res.status(200).json({ events });
}

export async function search(_req: Request, res: Response): Promise<void> {
  const events = await eventsService.searchUpcomingEvents(res.locals.query);
  res.status(200).json({ events });
}
