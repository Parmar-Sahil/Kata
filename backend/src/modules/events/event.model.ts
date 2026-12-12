import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type Category = (typeof CATEGORIES)[number];

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    startsAt: { type: Date, required: true },
    // Money is stored as whole paise to avoid floating-point rounding errors.
    ticketPricePaise: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

eventSchema.index({ startsAt: 1 });

export type Event = InferSchemaType<typeof eventSchema>;
export type EventDocument = HydratedDocument<Event>;

export const EventModel = model('Event', eventSchema);
