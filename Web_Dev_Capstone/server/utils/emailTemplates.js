const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const money = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;
const dateText = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const shell = (title, body) => `
<div style="font-family:Arial,Helvetica,sans-serif;background:#f3f5f9;padding:24px">
  <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e6ef">
    <div style="background:#111b33;color:#ffffff;padding:18px 24px;font-size:18px;font-weight:bold">${esc(title)}</div>
    <div style="padding:24px;color:#111b33;font-size:15px;line-height:1.6">${body}</div>
  </div>
</div>`;

function bookingConfirmation({ user, event, booking }) {
  const seats = (booking.seats && booking.seats.length ? booking.seats.join(', ') : `${booking.seatsBooked} seat(s)`);
  const subject = `Your tickets for ${event.title} (${booking.bookingCode || 'confirmed'})`;
  const text =
    `Hi ${user.name}, your booking is confirmed.\n` +
    `Event: ${event.title}\nWhen: ${dateText(event.date)} at ${event.time}\nWhere: ${event.venue}, ${event.city}\n` +
    `Seats: ${seats}\nAmount: ${money(booking.totalAmount)}\nBooking code: ${booking.bookingCode || '-'}`;
  const html = shell(
    'Booking confirmed',
    `<p>Hi ${esc(user.name)}, your seats are booked.</p>
     <table style="width:100%;border-collapse:collapse">
       <tr><td style="padding:6px 0;color:#667">Event</td><td><b>${esc(event.title)}</b></td></tr>
       <tr><td style="padding:6px 0;color:#667">When</td><td>${esc(dateText(event.date))} at ${esc(event.time)}</td></tr>
       <tr><td style="padding:6px 0;color:#667">Where</td><td>${esc(event.venue)}, ${esc(event.city)}</td></tr>
       <tr><td style="padding:6px 0;color:#667">Seats</td><td>${esc(seats)}</td></tr>
       <tr><td style="padding:6px 0;color:#667">Amount</td><td>${esc(money(booking.totalAmount))}</td></tr>
       <tr><td style="padding:6px 0;color:#667">Booking code</td><td><b>${esc(booking.bookingCode || '-')}</b></td></tr>
     </table>
     <p style="color:#667;font-size:13px">Show this code at the entry gate.</p>`
  );
  return { subject, text, html };
}

function bookingCancelled({ user, event, booking, reason }) {
  const subject = `Booking cancelled: ${event.title} (${booking.bookingCode || ''})`.trim();
  const why = reason || 'You cancelled this booking.';
  const text = `Hi ${user.name}, your booking for ${event.title} was cancelled. ${why}`;
  const html = shell(
    'Booking cancelled',
    `<p>Hi ${esc(user.name)},</p>
     <p>Your booking for <b>${esc(event.title)}</b> (code ${esc(booking.bookingCode || '-')}) has been cancelled.</p>
     <p style="color:#667">${esc(why)}</p>`
  );
  return { subject, text, html };
}

module.exports = { bookingConfirmation, bookingCancelled };
