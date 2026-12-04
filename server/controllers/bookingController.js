const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const seatLocks = require('../utils/seatLocks');
const bookingEvents = require('../events/bookingEvents');
const { allSeatIds, MAX_PER_BOOKING } = require('../utils/seats');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const EVENT_FIELDS = 'title date time venue city ticketPrice posterUrl category';

// @desc    Book seats  (body: { eventId, seats: ["A1","A2"] }  ya purana { eventId, seatsBooked: 2 })
// @route   POST /api/bookings
exports.createBooking = async (req, res) => {
  const { eventId } = req.body || {};
  let { seats } = req.body || {};
  if (!eventId) throw httpError(400, 'eventId is required');

  const event = await Event.findById(eventId);
  if (!event) throw httpError(404, 'Event not found');
  if (event.date < startOfToday()) throw httpError(400, 'This event has already taken place');

  const validIds = new Set(allSeatIds(event.totalSeats));

  if (Array.isArray(seats) && seats.length) {
    seats = [...new Set(seats.map((s) => String(s).trim().toUpperCase()))];
  } else {
    // Purana tareeka: sirf count diya hai, to pehli khaali seats khud chun lo
    const count = Number(req.body.seatsBooked);
    if (!Number.isInteger(count) || count < 1) {
      throw httpError(400, 'Select at least one seat');
    }
    if (count > MAX_PER_BOOKING) throw httpError(400, `You can book at most ${MAX_PER_BOOKING} seats at a time`);
    const taken = new Set(event.bookedSeats);
    const free = [...validIds].filter((s) => !taken.has(s));
    const heldElsewhere = new Set(seatLocks.heldByOthers(event._id, free, req.user._id));
    seats = free.filter((s) => !heldElsewhere.has(s)).slice(0, count);
    if (seats.length < count) throw httpError(400, `Only ${seats.length} seats available`);
  }

  if (seats.length > MAX_PER_BOOKING) {
    throw httpError(400, `You can book at most ${MAX_PER_BOOKING} seats at a time`);
  }
  const unknown = seats.filter((s) => !validIds.has(s));
  if (unknown.length) throw httpError(400, `Invalid seat: ${unknown.join(', ')}`);

  const held = seatLocks.heldByOthers(event._id, seats, req.user._id);
  if (held.length) throw httpError(409, `Seat ${held.join(', ')} is being selected by someone else`);

  // ATOMIC update: seats tabhi book hongi jab koi bhi seat pehle se booked na ho.
  // Do log ek saath same seat maange to sirf ek ka update match hoga, doosre ko null milega.
  const updated = await Event.findOneAndUpdate(
    { _id: event._id, bookedSeats: { $nin: seats }, availableSeats: { $gte: seats.length } },
    { $push: { bookedSeats: { $each: seats } }, $inc: { availableSeats: -seats.length } },
    { new: true }
  );
  if (!updated) throw httpError(409, 'One or more of these seats were just booked. Please pick again.');

  let booking;
  try {
    booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      seats,
      seatsBooked: seats.length,
      totalAmount: event.ticketPrice * seats.length,
    });
  } catch (error) {
    // Booking save na ho paye to seats wapas free kar do
    await Event.updateOne(
      { _id: event._id },
      { $pull: { bookedSeats: { $in: seats } }, $inc: { availableSeats: seats.length } }
    );
    throw error;
  }

  bookingEvents.emit('booking:created', { booking, event: updated, user: req.user });

  const populated = await booking.populate('event', EVENT_FIELDS);
  res.status(201).json(populated);
};

// @desc    Logged-in user ki bookings
// @route   GET /api/bookings/my
exports.getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('event', EVENT_FIELDS)
    .sort({ createdAt: -1 });
  res.json(bookings);
};

// @route   GET /api/bookings/:id
exports.getBookingById = async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('event', EVENT_FIELDS)
    .populate('user', 'name email');
  if (!booking) throw httpError(404, 'Booking not found');

  const isOwner = booking.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') throw httpError(403, 'Not authorized to view this booking');
  res.json(booking);
};

// @desc    Booking cancel karo aur seats free karo
// @route   PATCH /api/bookings/:id/cancel
exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, 'Booking not found');

  const isOwner = booking.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw httpError(403, 'Not authorized to cancel this booking');
  }
  if (booking.status === 'cancelled') throw httpError(400, 'Booking is already cancelled');

  const event = await Event.findById(booking.event);
  if (event && event.date < startOfToday()) {
    throw httpError(400, 'Past events cannot be cancelled');
  }

  // Sirf confirmed booking ko cancelled karo (double cancel se seats do baar free na hon)
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date(), cancelReason: isOwner ? 'Cancelled by user' : 'Cancelled by admin' },
    { new: true }
  );
  if (!cancelled) throw httpError(400, 'Booking is already cancelled');

  let freshEvent = event;
  if (event) {
    freshEvent = await Event.findByIdAndUpdate(
      event._id,
      { $pull: { bookedSeats: { $in: booking.seats } }, $inc: { availableSeats: booking.seatsBooked } },
      { new: true }
    );
    // Admin ne cancel kiya ho to email booking ke asli owner ko jaana chahiye
    const owner = isOwner ? req.user : await User.findById(booking.user);
    bookingEvents.emit('booking:cancelled', {
      booking: cancelled,
      event: freshEvent,
      user: owner,
      reason: isOwner ? 'You cancelled this booking.' : 'This booking was cancelled by an administrator.',
    });
  }

  res.json({ message: 'Booking cancelled and seats released', booking: cancelled });
};
