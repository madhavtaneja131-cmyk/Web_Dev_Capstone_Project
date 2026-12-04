const bookingEvents = require('./bookingEvents');
const sendEmail = require('../utils/sendEmail');
const seatLocks = require('../utils/seatLocks');
const { bookingConfirmation, bookingCancelled } = require('../utils/emailTemplates');
const { getIO, broadcastLocks } = require('../socket');

const safe = (fn) => async (payload) => {
  try {
    await fn(payload);
  } catch (error) {
    console.error('[bookingListeners]', error.message);
  }
};

function registerBookingListeners() {
  // Nayi booking: email + live seat update
  bookingEvents.on(
    'booking:created',
    safe(async ({ booking, event, user }) => {
      const io = getIO();
      const eventId = String(event._id);
      seatLocks.releaseSeats(eventId, booking.seats);
      if (io) {
        io.to(`event:${eventId}`).emit('seats:booked', {
          eventId,
          seats: booking.seats,
          availableSeats: event.availableSeats,
        });
        broadcastLocks(eventId);
      }
      await sendEmail({ to: user.email, ...bookingConfirmation({ user, event, booking }) });
    })
  );

  // Booking cancel: seats free + email
  bookingEvents.on(
    'booking:cancelled',
    safe(async ({ booking, event, user, reason, notify = true }) => {
      const io = getIO();
      const eventId = String(event._id);
      if (io) {
        io.to(`event:${eventId}`).emit('seats:released', {
          eventId,
          seats: booking.seats,
          availableSeats: event.availableSeats,
        });
      }
      if (notify && user) {
        await sendEmail({ to: user.email, ...bookingCancelled({ user, event, booking, reason }) });
      }
    })
  );
}

module.exports = registerBookingListeners;
