
// Demo data banane ke liye: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const { allSeatIds } = require('../utils/seats');

const ACCOUNTS = [
  { name: 'Admin', email: 'admin@bookmyshow.dev', password: 'Admin@123', role: 'admin' },
  { name: 'Riya Kapoor', email: 'organizer@bookmyshow.dev', password: 'Organizer@123', role: 'organizer' },
  { name: 'Karan Mehta', email: 'organizer2@bookmyshow.dev', password: 'Organizer@123', role: 'organizer' },
  { name: 'Madhav Taneja', email: 'user@bookmyshow.dev', password: 'User@123', role: 'user' },
  { name: 'Neha Verma', email: 'neha@bookmyshow.dev', password: 'User@123', role: 'user' },
  { name: 'Ishaan Gupta', email: 'ishaan@bookmyshow.dev', password: 'User@123', role: 'user' },
  { name: 'Sana Khan', email: 'sana@bookmyshow.dev', password: 'User@123', role: 'user' },
];

const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d;
};

// owner: 0 = organizer, 1 = organizer2
const EVENTS = [
  {
    owner: 0,
    title: 'Jawan',
    category: 'Movie',
    language: 'Hindi',
    duration: 169,
    city: 'Gurugram',
    venue: 'Aurora Cinema, Sector 29',
    days: 2,
    time: '19:30',
    price: 320,
    seats: 80,
    posterUrl: 'https://cdn.arageek.com/magazine/jawan-poster.jpg',
    description: 'A high-octane action thriller starring Shah Rukh Khan.'
  },
  {
    owner: 0,
    title: 'Monsoon Sessions Live',
    category: 'Concert',
    language: 'Hindi',
    duration: 150,
    city: 'Delhi',
    venue: 'Open Air Arena, Dwarka',
    days: 6,
    time: '18:00',
    price: 1499,
    seats: 120,
    posterUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800',
    description: 'Seven indie artists, one stage and a set list built around rain songs. Food stalls open from 4 pm.'
  },
  {
    owner: 0,
    title: 'Standup Night: Metro Stories',
    category: 'Comedy',
    language: 'Hinglish',
    duration: 90,
    city: 'Delhi',
    venue: 'The Laugh Loft, Hauz Khas',
    days: 4,
    time: '20:00',
    price: 599,
    seats: 60,
    posterUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800',
    description: 'Four comedians, one hour and a half of stories about commutes, flatmates and family WhatsApp groups.'
  },
  {
    owner: 0,
    title: 'City League Football Final',
    category: 'Sports',
    language: '',
    duration: 120,
    city: 'Gurugram',
    venue: 'Tau Devi Lal Stadium',
    days: 9,
    time: '17:30',
    price: 450,
    seats: 100,
    posterUrl: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=800',
    description: 'The two top sides of the season meet for the title. Family stand available.'
  },
  {
    owner: 1,
    title: 'Ghalib: The Last Evening',
    category: 'Theater',
    language: 'Urdu',
    duration: 105,
    city: 'Delhi',
    venue: 'Kamani Auditorium, Mandi House',
    days: 11,
    time: '19:00',
    price: 700,
    seats: 90,
    posterUrl: 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=800',
    description: 'A one-act play set on the final night of a poet. Live ghazals and a cast of five.'
  },
  {
    owner: 1,
    title: 'Electric Bloom Festival',
    category: 'Concert',
    language: 'English',
    duration: 240,
    city: 'Bengaluru',
    venue: 'Palace Grounds',
    days: 16,
    time: '16:00',
    price: 2499,
    seats: 150,
    posterUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800',
    description: 'An evening of electronic music with live visuals. Three stages and a designated chill zone.'
  },
  {
    owner: 1,
    title: 'Pushpa 2: The Rule',
    category: 'Movie',
    language: 'Telugu',
    duration: 200,
    city: 'Bengaluru',
    venue: 'Lumen Screens, Indiranagar',
    days: 3,
    time: '21:15',
    price: 280,
    seats: 70,
    posterUrl: 'https://m.media-amazon.com/images/M/MV5BZjJmMjJmYWMtNTQyYy00NzcxLWE5N2EtMTY5NjRhMGZmYjNlXkEyXkFqcGc%40._V1_.jpg',
    description: 'An action drama starring Allu Arjun, directed by Sukumar.'
  },
  {
    owner: 1,
    title: 'Sunday Improv Jam',
    category: 'Comedy',
    language: 'English',
    duration: 75,
    city: 'Pune',
    venue: 'Garage Stage, Koregaon Park',
    days: 7,
    time: '18:30',
    price: 250,
    seats: 40,
    posterUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=800',
    description: 'Unscripted scenes built from audience suggestions. Small room, big laughs.'
  },
  {
    owner: 0,
    title: 'Startup Pitch Evening',
    category: 'Other',
    language: 'English',
    duration: 180,
    city: 'Hyderabad',
    venue: 'T-Hub Auditorium',
    days: 13,
    time: '17:00',
    price: 0,
    seats: 100,
    posterUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=800',
    description: 'Twelve early-stage teams pitch to a panel of investors. Networking after the pitches.'
  },
  {
    owner: 0,
    title: 'Classical Fusion: Strings and Tabla',
    category: 'Concert',
    language: 'Instrumental',
    duration: 110,
    city: 'Mumbai',
    venue: 'Nehru Centre Hall, Worli',
    days: 20,
    time: '19:30',
    price: 899,
    seats: 110,
    posterUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=800',
    description: 'Sitar, violin and tabla trade phrases in an evening that moves between raga and jazz.'
  },
  {
    owner: 1,
    title: 'Kabaddi Premier Night',
    category: 'Sports',
    language: '',
    duration: 150,
    city: 'Mumbai',
    venue: 'Dome Arena, NSCI',
    days: 5,
    time: '20:00',
    price: 399,
    seats: 120,
    posterUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800',
    description: 'Two matches back to back with a dhol band in the stands.'
  },
  {
    owner: 1,
    title: 'Pottery and Chai Workshop',
    category: 'Other',
    language: 'Hindi',
    duration: 120,
    city: 'Pune',
    venue: 'Clay Room, Baner',
    days: 8,
    time: '11:00',
    price: 800,
    seats: 20,
    posterUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800',
    description: 'Learn to throw a small cup on the wheel and take it home after firing.'
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI missing in .env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to', mongoose.connection.name);

  // 1. Create demo users
  const users = [];

  for (const acc of ACCOUNTS) {
    let user = await User.findOne({ email: acc.email });

    if (!user) {
      user = await User.create(acc);
    }

    users.push(user);
  }

  const [, org1, org2, ...buyers] = users;
  const owners = [org1, org2];

  // 2. Remove old demo events and bookings
  const oldEvents = await Event.find({
    organizer: { $in: owners.map((o) => o._id) }
  }).select('_id');

  const oldIds = oldEvents.map((e) => e._id);

  await Booking.deleteMany({ event: { $in: oldIds } });
  await Message.deleteMany({ event: { $in: oldIds } });
  await Event.deleteMany({ _id: { $in: oldIds } });

  // 3. Create events
  const created = [];

  for (const e of EVENTS) {
    created.push(
      await Event.create({
        title: e.title,
        description: e.description,
        category: e.category,
        language: e.language,
        duration: e.duration,
        venue: e.venue,
        city: e.city,
        date: inDays(e.days),
        time: e.time,
        ticketPrice: e.price,
        totalSeats: e.seats,
        posterUrl: e.posterUrl || '',
        organizer: owners[e.owner]._id,
      })
    );
  }

  // 4. Create sample bookings
  let bookingCount = 0;

  for (let i = 0; i < created.length; i += 1) {
    const event = created[i];
    const ids = allSeatIds(event.totalSeats);

    let cursor = 3 + i * 2;
    const buyersForEvent = buyers.slice(0, 2 + (i % 3));

    for (let b = 0; b < buyersForEvent.length; b += 1) {
      const count = 1 + ((i + b) % 4);
      const seats = ids.slice(cursor, cursor + count);

      cursor += count + 1;

      if (seats.length === 0) continue;

      const when = new Date();
      when.setDate(when.getDate() - ((i + b * 3) % 12));

      await Booking.create({
        user: buyersForEvent[b]._id,
        event: event._id,
        seats,
        seatsBooked: seats.length,
        totalAmount: seats.length * event.ticketPrice,
        createdAt: when,
      });

      await Event.updateOne(
        { _id: event._id },
        {
          $push: { bookedSeats: { $each: seats } },
          $inc: { availableSeats: -seats.length }
        }
      );

      bookingCount += 1;
    }
  }

  console.log(`\nDone. ${created.length} events and ${bookingCount} bookings created.\n`);

  console.log('Demo logins');

  ACCOUNTS.forEach((a) =>
    console.log(`  ${a.role.padEnd(10)} ${a.email.padEnd(30)} ${a.password}`)
  );

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
