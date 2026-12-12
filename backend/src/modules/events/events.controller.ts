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

export async function update(req: Request<{ id: string }>, res: Response): Promise<void> {
  const event = await eventsService.updateEvent(req.params.id, req.body);
  res.status(200).json({ event });
}

export async function remove(req: Request<{ id: string }>, res: Response): Promise<void> {
  await eventsService.deleteEvent(req.params.id);
  res.status(204).end();
}

export async function addSeats(req: Request<{ id: string }>, res: Response): Promise<void> {
  const event = await eventsService.addSeats(req.params.id, req.body.seats);
  res.status(200).json({ event });
}
