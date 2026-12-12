import { Schema, Types, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;

const bookingSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: { type: Number, required: true, min: 1 },
    // Price snapshot at booking time, so later price edits never change what was paid.
    unitPricePaise: { type: Number, required: true, min: 0 },
    totalPricePaise: { type: Number, required: true, min: 0 },
    status: { type: String, enum: BOOKING_STATUSES, default: 'CONFIRMED', required: true },
    bookedAt: { type: Date, required: true, default: () => new Date() },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type Booking = InferSchemaType<typeof bookingSchema>;
export type BookingDocument = HydratedDocument<Booking>;

export const BookingModel = model('Booking', bookingSchema);
