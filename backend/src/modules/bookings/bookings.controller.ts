import type { Request, Response } from 'express';
import * as bookingsService from './bookings.service';

export async function book(req: Request<{ id: string }>, res: Response): Promise<void> {
  const booking = await bookingsService.bookTickets(req.user!.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}
