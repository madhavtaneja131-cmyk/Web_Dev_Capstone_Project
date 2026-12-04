const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const httpError = require('../utils/httpError');
const escapeRegex = require('../utils/escapeRegex');
const seatLocks = require('../utils/seatLocks');
const bookingEvents = require('../events/bookingEvents');
const { buildLayout, MAX_PER_BOOKING } = require('../utils/seats');
const { isText } = require('../middleware/validate');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Sirf yeh fields client se update hone dete hain (organizer, bookedSeats jaise fields safe rehte hain)
const EDITABLE = [
  'title', 'description', 'category', 'language', 'duration',
  'venue', 'city', 'date', 'time', 'ticketPrice', 'totalSeats', 'posterUrl',
];

const pick = (obj, keys) =>
  keys.reduce((acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

const canManage = (user, event) =>
  user.role === 'admin' || event.organizer.toString() === user._id.toString();

// ---------- Validation ----------
exports.eventRules = (b) => {
  const errors = [];
  if (!isText(b.title, 2, 120)) errors.push('Title must be 2 to 120 characters');
  if (!isText(b.description, 10, 2000)) errors.push('Description must be at least 10 characters');
  if (!isText(b.venue, 2, 120)) errors.push('Venue is required');
  if (!isText(b.city, 2, 60)) errors.push('City is required');
  if (!b.date || Number.isNaN(new Date(b.date).getTime())) errors.push('Enter a valid date');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.time || ''))) errors.push('Time must be in HH:MM format');
  if (b.ticketPrice === undefined || b.ticketPrice === '' || Number(b.ticketPrice) < 0 || Number.isNaN(Number(b.ticketPrice))) errors.push('Ticket price must be 0 or more');
  const seats = Number(b.totalSeats);
  if (!Number.isInteger(seats) || seats < 1 || seats > 500) errors.push('Total seats must be a whole number from 1 to 500');
  if (b.category && !Event.CATEGORIES.includes(b.category)) errors.push('Invalid category');
  return errors;
};

// ---------- Public ----------
// GET /api/events?search=&city=&category=&from=&to=&minPrice=&maxPrice=&sort=&page=&limit=&includePast=
exports.getAllEvents = async (req, res) => {
  const {
    search, city, category, from, to, minPrice, maxPrice,
    sort = 'soonest', includePast,
  } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

  const filter = {};
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (category) filter.category = category;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { venue: rx }, { description: rx }];
  }

  const dateFilter = {};
  if (includePast !== 'true') dateFilter.$gte = startOfToday();
  if (from) dateFilter.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    dateFilter.$lte = end;
  }
  if (Object.keys(dateFilter).length) filter.date = dateFilter;

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (minPrice !== undefined && minPrice !== '') filter.ticketPrice.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.ticketPrice.$lte = Number(maxPrice);
  }

  const sorts = {
    soonest: { date: 1, time: 1 },
    newest: { createdAt: -1 },
    price_low: { ticketPrice: 1 },
    price_high: { ticketPrice: -1 },
  };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .select('-bookedSeats')
      .populate('organizer', 'name')
      .sort(sorts[sort] || sorts.soonest)
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  res.json({ events, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
};

// GET /api/events/meta/filters  -> filter dropdowns ke liye
exports.getFilters = async (req, res) => {
  const cities = await Event.distinct('city', { date: { $gte: startOfToday() } });
  res.json({ cities: cities.sort((a, b) => a.localeCompare(b)), categories: Event.CATEGORIES });
};

exports.getEventById = async (req, res) => {
  const event = await Event.findById(req.params.id).select('-bookedSeats').populate('organizer', 'name');
  if (!event) throw httpError(404, 'Event not found');
  res.json(event);
};

// GET /api/events/:id/seats -> seat map + booked + abhi hold ki hui seats
exports.getEventSeats = async (req, res) => {
  const event = await Event.findById(req.params.id).select('totalSeats bookedSeats availableSeats ticketPrice');
  if (!event) throw httpError(404, 'Event not found');
  res.json({
    layout: buildLayout(event.totalSeats),
    booked: event.bookedSeats,
    locks: seatLocks.snapshot(event._id),
    availableSeats: event.availableSeats,
    ticketPrice: event.ticketPrice,
    maxPerBooking: MAX_PER_BOOKING,
  });
};

// GET /api/events/:id/messages -> chat history (login zaroori)
exports.getEventMessages = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid event id');
  const messages = await Message.find({ event: req.params.id }).sort({ createdAt: -1 }).limit(50);
  res.json(messages.reverse());
};

// ---------- Organizer / Admin ----------
exports.createEvent = async (req, res) => {
  const event = await Event.create({
    ...pick(req.body, EDITABLE),
    organizer: req.user._id,
  });
  res.status(201).json(event);
};

exports.updateEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw httpError(404, 'Event not found');
  if (!canManage(req.user, event)) throw httpError(403, 'Not authorized to update this event');

  const updates = pick(req.body, EDITABLE);

  if (updates.totalSeats !== undefined) {
    const newTotal = Number(updates.totalSeats);
    if (newTotal < event.bookedSeats.length) {
      throw httpError(400, `${event.bookedSeats.length} seats are already booked, total seats cannot go below that`);
    }
    updates.availableSeats = newTotal - event.bookedSeats.length;
  }

  event.set(updates);
  await event.save();
  res.json(event);
};

exports.deleteEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw httpError(404, 'Event not found');
  if (!canManage(req.user, event)) throw httpError(403, 'Not authorized to delete this event');

  // Event hatane se pehle uski confirmed bookings cancel karo aur users ko batao
  const bookings = await Booking.find({ event: event._id, status: 'confirmed' }).populate('user', 'name email');
  await Booking.updateMany(
    { event: event._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date(), cancelReason: 'Event was cancelled by the organizer' }
  );
  bookings.forEach((booking) => {
    bookingEvents.emit('booking:cancelled', {
      booking,
      event,
      user: booking.user,
      reason: 'The organizer cancelled this event.',
    });
  });

  await Message.deleteMany({ event: event._id });
  await event.deleteOne();
  res.json({ message: 'Event deleted', cancelledBookings: bookings.length });
};

// GET /api/events/organizer/mine
exports.getMyEvents = async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { organizer: req.user._id };
  const events = await Event.find(filter).select('-bookedSeats').sort({ date: -1 });

  const sales = await Booking.aggregate([
    { $match: { status: 'confirmed', event: { $in: events.map((e) => e._id) } } },
    { $group: { _id: '$event', tickets: { $sum: '$seatsBooked' }, revenue: { $sum: '$totalAmount' }, bookings: { $sum: 1 } } },
  ]);
  const byEvent = new Map(sales.map((s) => [String(s._id), s]));

  res.json(
    events.map((e) => {
      const s = byEvent.get(String(e._id));
      return { ...e.toJSON(), tickets: s?.tickets || 0, revenue: s?.revenue || 0, bookings: s?.bookings || 0 };
    })
  );
};

// GET /api/events/organizer/stats  -> dashboard (Aggregation Pipeline)
exports.getOrganizerStats = async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { organizer: req.user._id };
  const events = await Event.find(filter).select('title date totalSeats availableSeats');
  const ids = events.map((e) => e._id);
  const match = { status: 'confirmed', event: { $in: ids } };

  const since = new Date();
  since.setDate(since.getDate() - 13);
  since.setHours(0, 0, 0, 0);

  const [perEvent, daily, totals] = await Promise.all([
    Booking.aggregate([
      { $match: match },
      { $group: { _id: '$event', tickets: { $sum: '$seatsBooked' }, revenue: { $sum: '$totalAmount' }, bookings: { $sum: 1 } } },
      { $sort: { revenue: -1 } },
    ]),
    Booking.aggregate([
      { $match: { ...match, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          tickets: { $sum: '$seatsBooked' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: match },
      { $group: { _id: null, tickets: { $sum: '$seatsBooked' }, revenue: { $sum: '$totalAmount' }, bookings: { $sum: 1 } } },
    ]),
  ]);

  const titles = new Map(events.map((e) => [String(e._id), e.title]));

  // Pichle 14 din, jin dino mein sale nahi hui unhe 0 se bharo (chart ke liye)
  const dailyMap = new Map(daily.map((d) => [d._id, d]));
  const series = [];
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    series.push({ date: key, revenue: dailyMap.get(key)?.revenue || 0, tickets: dailyMap.get(key)?.tickets || 0 });
  }

  res.json({
    totals: {
      events: events.length,
      upcoming: events.filter((e) => e.date >= startOfToday()).length,
      tickets: totals[0]?.tickets || 0,
      revenue: totals[0]?.revenue || 0,
      bookings: totals[0]?.bookings || 0,
    },
    perEvent: perEvent.map((p) => ({
      eventId: p._id,
      title: titles.get(String(p._id)) || 'Deleted event',
      tickets: p.tickets,
      revenue: p.revenue,
      bookings: p.bookings,
    })),
    daily: series,
  });
};

// GET /api/events/:id/attendees
exports.getAttendees = async (req, res) => {
  const event = await Event.findById(req.params.id).select('title organizer totalSeats availableSeats date time venue city');
  if (!event) throw httpError(404, 'Event not found');
  if (!canManage(req.user, event)) throw httpError(403, 'Not authorized to view attendees');

  const bookings = await Booking.find({ event: event._id, status: 'confirmed' })
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

  res.json({
    event,
    attendees: bookings.map((b) => ({
      _id: b._id,
      name: b.user?.name || 'Deleted user',
      email: b.user?.email || '',
      seats: b.seats,
      seatsBooked: b.seatsBooked,
      totalAmount: b.totalAmount,
      bookingCode: b.bookingCode,
      bookedAt: b.createdAt,
    })),
  });
};
