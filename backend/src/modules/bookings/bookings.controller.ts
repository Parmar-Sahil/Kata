import type { Request, Response } from 'express';
import * as bookingsService from './bookings.service';

export async function book(req: Request<{ id: string }>, res: Response): Promise<void> {
  const booking = await bookingsService.bookTickets(req.user!.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}

export async function listMine(req: Request, res: Response): Promise<void> {
  const bookings = await bookingsService.listBookingsForUser(req.user!.id);
  res.status(200).json({ bookings });
}

export async function cancel(req: Request<{ id: string }>, res: Response): Promise<void> {
  const booking = await bookingsService.cancelBooking(req.user!.id, req.params.id);
  res.status(200).json({ booking });
}
