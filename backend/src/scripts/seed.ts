/**
 * Seeds demo data: one admin, one regular user and a set of sample events.
 * Safe to re-run: users and events are matched by email / code and only created once,
 * so existing bookings and seat counts are never reset.
 *
 * Usage: npm run seed
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { connectToDatabase, disconnectFromDatabase } from '../lib/db';
import { EventModel, type Category } from '../modules/events/event.model';
import { UserModel, type Role } from '../modules/users/user.model';

const DAY_MS = 24 * 60 * 60 * 1000;

const demoUsers: Array<{ name: string; email: string; password: string; role: Role }> = [
  {
    name: 'Demo Admin',
    email: 'admin@demo.com',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345',
    role: 'ADMIN',
  },
  {
    name: 'Demo User',
    email: 'user@demo.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    role: 'USER',
  },
];

interface SampleEvent {
  code: string;
  name: string;
  venue: string;
  category: Category;
  daysFromNow: number;
  hour: number;
  ticketPrice: number;
  seatsAvailable: number;
}

const sampleEvents: SampleEvent[] = [
  { code: 'ARIJIT-MUM', name: 'Arijit Singh Live in Concert', venue: 'NSCI Dome, Mumbai', category: 'CONCERT', daysFromNow: 6, hour: 19, ticketPrice: 2499, seatsAvailable: 120 },
  { code: 'REACTCONF-GOA', name: 'React India Conference', venue: 'Goa Convention Centre', category: 'CONFERENCE', daysFromNow: 14, hour: 9, ticketPrice: 3999, seatsAvailable: 300 },
  { code: 'IPL-FINAL-AMD', name: 'IPL Final Watch Party', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'SPORTS', daysFromNow: 21, hour: 19, ticketPrice: 1499, seatsAvailable: 500 },
  { code: 'HAMLET-DEL', name: 'Hamlet: A Modern Retelling', venue: 'Kamani Auditorium, New Delhi', category: 'THEATRE', daysFromNow: 9, hour: 18, ticketPrice: 899, seatsAvailable: 80 },
  { code: 'SUNBURN-PUNE', name: 'Sunburn Arena', venue: 'Mahalaxmi Lawns, Pune', category: 'CONCERT', daysFromNow: 30, hour: 16, ticketPrice: 2999.5, seatsAvailable: 1000 },
  { code: 'AI-SUMMIT-BLR', name: 'AI Builders Summit', venue: 'KTPO, Bengaluru', category: 'CONFERENCE', daysFromNow: 4, hour: 10, ticketPrice: 0, seatsAvailable: 200 },
  { code: 'ISL-KOL', name: 'ISL: Mohun Bagan vs East Bengal', venue: 'Salt Lake Stadium, Kolkata', category: 'SPORTS', daysFromNow: 11, hour: 19, ticketPrice: 650, seatsAvailable: 0 },
  { code: 'COMEDY-AMD', name: 'Stand-up Comedy Night', venue: 'Gujarat University Convention Hall, Ahmedabad', category: 'THEATRE', daysFromNow: 3, hour: 20, ticketPrice: 499, seatsAvailable: 5 },
  { code: 'JAZZ-PAST', name: 'Jazz by the Bay (past)', venue: 'Blue Frog, Mumbai', category: 'CONCERT', daysFromNow: -2, hour: 20, ticketPrice: 1200, seatsAvailable: 40 },
];

function startDate(daysFromNow: number, hour: number): Date {
  const date = new Date(Date.now() + daysFromNow * DAY_MS);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function seedUsers(): Promise<void> {
  for (const user of demoUsers) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    const result = await UserModel.updateOne(
      { email: user.email },
      { $setOnInsert: { name: user.name, email: user.email, passwordHash, role: user.role } },
      { upsert: true },
    );
    console.log(`${result.upsertedCount ? 'created' : 'exists '} ${user.role.padEnd(5)} ${user.email}`);
  }
}

async function seedEvents(): Promise<void> {
  for (const event of sampleEvents) {
    const result = await EventModel.updateOne(
      { code: event.code },
      {
        $setOnInsert: {
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          startsAt: startDate(event.daysFromNow, event.hour),
          ticketPricePaise: Math.round(event.ticketPrice * 100),
          seatsAvailable: event.seatsAvailable,
        },
      },
      { upsert: true },
    );
    console.log(`${result.upsertedCount ? 'created' : 'exists '} event ${event.code}`);
  }
}

async function main(): Promise<void> {
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is required to seed');
  await connectToDatabase(env.MONGODB_URI);
  console.log(`Seeding database "${mongoose.connection.name}"...`);
  await seedUsers();
  await seedEvents();
  await disconnectFromDatabase();
  console.log('Done.');
}

main().catch(async (error: unknown) => {
  console.error('Seeding failed', error);
  await disconnectFromDatabase();
  process.exit(1);
});
